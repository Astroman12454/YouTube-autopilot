import {usedArt} from './render_resources.mjs';
import {performance} from 'node:perf_hooks';
import {availableParallelism} from 'node:os';
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
import {createCanvas,loadImage,Path2D} from '@napi-rs/canvas';
import {readFile,mkdir,stat,rename,rm} from 'node:fs/promises';
import {resolve,dirname,relative,isAbsolute} from 'node:path';
import {spawn} from 'node:child_process';
import {validateProject,drawFrame} from './engine.mjs';
import {actorAssetIds} from './rig.mjs';
globalThis.Path2D=Path2D;

function workerCount(cores,requested,frames){
 const fallback=Math.min(3,Math.max(1,Math.floor(cores*2/3)));
 if(requested!==undefined&&(!Number.isInteger(Number(requested))||Number(requested)<1||Number(requested)>8))throw Error('ORYNAX_RENDER_WORKERS must be 1..8');
 return Math.min(frames,requested===undefined?fallback:Number(requested));
}
function secondsBudget(value){
 if(value===undefined)return 1200;
 const n=Number(value);
 if(!Number.isFinite(n)||n<0)throw Error('Invalid ORYNAX_RENDER_MAX_SECONDS');
 return n;
}
function assetPath(root,name){const file=resolve(root,name),r=relative(root,file);if(r.startsWith('..')||isAbsolute(r))throw Error('Asset escapes project');return file;}
async function makeRenderer(project,root){
 const images={},ids=usedArt(project,actorAssetIds);
 await Promise.all(ids.map(async id=>{const name=project.assets[id];if(!name)throw Error('Missing declared asset '+id);images[id]=await loadImage(assetPath(root,name));}));
 for(const set of Object.values(project.sets))for(const layer of set.layers)if(['image','handProp','prop','travel_vehicle'].includes(layer.type)&&!images[layer.asset])throw Error('Missing asset '+layer.asset);
 const canvas=createCanvas(project.outputWidth||1080,project.outputHeight||1920),g=canvas.getContext('2d');
 return async (first,last)=>{
  const buffers=[],timing={draw:0,jpeg:0};
  for(let f=first;f<last;f++){
   let t=performance.now();drawFrame(g,project,f,images);timing.draw+=performance.now()-t;
   t=performance.now();const bytes=await canvas.encode('jpeg',90);timing.jpeg+=performance.now()-t;
   buffers.push(Uint8Array.from(bytes));
  }
  return {first,last,buffers,timing};
 };
}
// Keep one pending batch per renderer and consume in frame order.
async function orderedBatches(renderers,total,batchSize,consume){
 let next=0;
 const launch=renderer=>{if(next>=total)return null;const first=next,last=Math.min(total,first+batchSize);next=last;
  return {renderer,first,last,job:Promise.resolve().then(()=>renderer(first,last)).then(result=>({result}),error=>({error}))};};
 const queue=renderers.map(launch).filter(Boolean);
 while(queue.length){
  const task=queue.shift(),{result,error}=await task.job;
  if(error)throw error;
  if(result.first!==task.first||result.last!==task.last||result.buffers.length!==task.last-task.first)throw Error('Invalid render batch');
  await consume(result);
  const replacement=launch(task.renderer);if(replacement)queue.push(replacement);
 }
}
function workerRenderer(project,root,workers){
 const worker=new Worker(new URL(import.meta.url),{workerData:{project,root}});
 workers.push(worker);let pending=null,dead=null,ready=false;
 const fail=e=>{dead=e;if(pending){const p=pending;pending=null;p.reject(e);}};
 const init=new Promise((resolve,reject)=>{
  worker.once('error',reject);
  worker.once('exit',code=>{if(!ready)reject(Error('Render worker exited during initialization: '+code));});
  worker.on('message',m=>{
   if(m.ready){ready=true;resolve();return;}
   if(m.error){const e=Error(m.error);if(!ready)reject(e);fail(e);return;}
   if(pending){const p=pending;pending=null;p.resolve(m);}
  });
 });
 worker.on('error',fail);worker.on('exit',code=>fail(Error('Render worker exited: '+code)));
 return {init,render:(first,last)=>new Promise((resolve,reject)=>{if(dead)return reject(dead);if(pending)return reject(Error('Concurrent batch on one worker'));pending={resolve,reject};try{worker.postMessage({first,last});}catch(e){fail(e);}})};
}
async function workerMain(){
 try{
  const render=await makeRenderer(workerData.project,workerData.root);
  parentPort.on('message',async ({first,last})=>{
   try{const result=await render(first,last);parentPort.postMessage(result,result.buffers.map(b=>b.buffer));}
   catch(e){parentPort.postMessage({error:String(e.stack||e)});}
  });
  parentPort.postMessage({ready:true});
 }catch(e){parentPort.postMessage({error:String(e.stack||e)});}
}
async function main(){
 const [,,projectFile,output,confirmation]=process.argv;
 if(!projectFile||!output||confirmation!=='INICIAR')throw Error('Usage: node render.mjs project.json output.mp4 INICIAR');
 const budget=secondsBudget(process.env.ORYNAX_RENDER_MAX_SECONDS),start=performance.now();
 const project=validateProject(JSON.parse(await readFile(projectFile,'utf8'))),root=dirname(resolve(projectFile));
 const cores=availableParallelism(),count=workerCount(cores,process.env.ORYNAX_RENDER_WORKERS,project.frames);
 const audio=project.audio?assetPath(root,project.audio):null;if(audio)await stat(audio);
 await mkdir(dirname(resolve(output)),{recursive:true});
 try{await stat(output);throw Error('Output already exists: '+output);}catch(e){if(e.code!=='ENOENT')throw e;}
 const temporary=resolve(output)+'.partial-'+process.pid+'.mp4',workers=[];
 let ff=null,failure=null,watchdog=null;const timing={draw:0,jpeg:0,pipe:0,finalize:0};let written=0,lastReport=0;
 const fail=e=>{failure??=e;ff?.stdin.destroy();ff?.kill();for(const w of workers)void w.terminate();};
 if(budget>0){watchdog=setTimeout(()=>fail(Error('Render exceeded '+budget+'s budget; no automatic retry or partial publication')),budget*1000);watchdog.unref();}
 const check=()=>{if(failure)throw failure;if(budget&&performance.now()-start>budget*1000)throw Error('Render budget exceeded');};
 try{
  const startLoad=performance.now();
  const pool=Array.from({length:count},()=>workerRenderer(project,root,workers));await Promise.all(pool.map(w=>w.init));const renderers=pool.map(w=>w.render);
  check();console.log(JSON.stringify({stage:'asset_load',seconds:(performance.now()-startLoad)/1000,used:usedArt(project,actorAssetIds).length,workers:count,cores,budgetSeconds:budget}));
  const args=['-hide_banner','-loglevel','error','-n','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','pipe:0'];
  if(audio)args.push('-i',audio,'-map','0:v:0','-map','1:a:0','-af','apad','-c:a','aac','-b:a','192k');else args.push('-an');
  args.push('-t',String(project.frames/30),'-c:v','libx264','-preset','veryfast','-crf','19','-threads',String(Math.max(1,Math.min(4,cores-count+1))),'-pix_fmt','yuv420p','-movflags','+faststart',temporary);
  ff=spawn('ffmpeg',args,{stdio:['pipe','inherit','inherit']});
  const finished=new Promise(resolve=>{ff.once('error',e=>{failure??=e;resolve(-1);});ff.once('close',code=>{if(code!==0)failure??=Error('FFmpeg failed '+code);resolve(code);});});
  const drain=()=>new Promise((resolve,reject)=>{const input=ff.stdin;const cleanup=()=>{input.off('drain',onDrain);input.off('error',onError);input.off('close',onClose);};const onDrain=()=>{cleanup();resolve();};const onError=e=>{cleanup();reject(e);};const onClose=()=>onError(failure||Error('Encoder input closed'));input.once('drain',onDrain);input.once('error',onError);input.once('close',onClose);if(input.destroyed)onClose();});
  ff.stdin.on('error',e=>{failure??=e;});
  await orderedBatches(renderers,project.frames,6,async result=>{
   check();timing.draw+=result.timing.draw;timing.jpeg+=result.timing.jpeg;
   for(const bytes of result.buffers){check();const t=performance.now();if(!ff.stdin.write(bytes))await drain();timing.pipe+=performance.now()-t;written++;}
   if(written-lastReport>=90||written===project.frames){const elapsed=(performance.now()-start)/1000,rate=written/Math.max(.001,elapsed),eta=(project.frames-written)/rate;console.log(JSON.stringify({stage:'render_progress',frames:written,total:project.frames,elapsedSeconds:+elapsed.toFixed(1),fps:+rate.toFixed(2),estimatedRemainingSeconds:Math.round(eta),overBudget:budget>0&&elapsed+eta>budget}));lastReport=written;}
  });
  const t=performance.now();ff.stdin.end();const code=await finished;timing.finalize=performance.now()-t;check();if(code!==0)throw Error('FFmpeg failed '+code);
  await rename(temporary,resolve(output));
  console.log(JSON.stringify({stage:'render_profile',frames:project.frames,wallSeconds:(performance.now()-start)/1000,workers:count,...Object.fromEntries(Object.entries(timing).map(([k,v])=>[k+'Seconds',Math.round(v)/1000]))}));
 }catch(e){fail(e);if(ff&&!ff.killed)ff.kill();await rm(temporary,{force:true});throw failure||e;}
 finally{if(watchdog)clearTimeout(watchdog);await Promise.allSettled(workers.map(w=>w.terminate()));}
}
if(isMainThread)await main();else await workerMain();
