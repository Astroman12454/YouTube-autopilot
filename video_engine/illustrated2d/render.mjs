import {usedArt} from './render_resources.mjs';
import {performance} from 'node:perf_hooks';
// Render a complete authored film with a CPU 2D canvas; no browser or WebGL.
import {createCanvas,loadImage,Path2D} from '@napi-rs/canvas';
import {readFile,mkdir,stat} from 'node:fs/promises';
import {resolve,dirname,relative,isAbsolute} from 'node:path';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {validateProject,drawFrame} from './engine.mjs';
import {actorAssetIds} from './rig.mjs';
globalThis.Path2D=Path2D;
const [,,projectFile,output,confirmation]=process.argv;
if(!projectFile||!output||confirmation!=='INICIAR')throw Error('Usage: node render.mjs project.json output.mp4 INICIAR');
const project=validateProject(JSON.parse(await readFile(projectFile,'utf8')));
const root=dirname(resolve(projectFile));
function assetPath(name){const file=resolve(root,name),r=relative(root,file);if(r.startsWith('..')||isAbsolute(r))throw Error('Asset escapes project');return file}
const startLoad=performance.now(),images={};const ids=usedArt(project,actorAssetIds);await Promise.all(ids.map(async id=>{const name=project.assets[id];if(!name)throw Error('Missing declared asset '+id);images[id]=await loadImage(assetPath(name));}));console.log(JSON.stringify({stage:'asset_load',seconds:(performance.now()-startLoad)/1000,used:ids.length,available:Object.keys(project.assets).length}));
for(const set of Object.values(project.sets))for(const layer of set.layers)if(['image','handProp','prop'].includes(layer.type)&&!images[layer.asset])throw Error('Missing asset '+layer.asset);

const audio=project.audio?assetPath(project.audio):null;
if(audio)await stat(audio);
const width=project.outputWidth||1080,height=project.outputHeight||1920;
const canvas=createCanvas(width,height),g=canvas.getContext('2d');
await mkdir(dirname(resolve(output)),{recursive:true});
const args=['-hide_banner','-loglevel','error','-n','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','pipe:0'];
if(audio)args.push('-i',audio,'-map','0:v:0','-map','1:a:0','-af','apad','-c:a','aac','-b:a','192k');
else args.push('-an');
args.push('-t',String(project.frames/30),'-c:v','libx264','-preset','veryfast','-crf','19','-pix_fmt','yuv420p','-movflags','+faststart',output);
const ff=spawn('ffmpeg',args,{stdio:['pipe','inherit','inherit']});const finished=once(ff,'close');let failure=null;ff.stdin.on('error',e=>{failure=e});
const start=Date.now(),timing={draw:0,jpeg:0,pipe:0,finalize:0};
try{for(let f=0;f<project.frames;f++){if(failure)throw failure;let t=performance.now();drawFrame(g,project,f,images);timing.draw+=performance.now()-t;t=performance.now();const bytes=await canvas.encode('jpeg',90);timing.jpeg+=performance.now()-t;t=performance.now();if(!ff.stdin.write(bytes))await once(ff.stdin,'drain');timing.pipe+=performance.now()-t;if(f%90===0||f===project.frames-1)console.log(`Frame ${f+1}/${project.frames}; elapsed ${((Date.now()-start)/1000).toFixed(1)}s`)}const t=performance.now();ff.stdin.end();const [code]=await finished;timing.finalize=performance.now()-t;if(code!==0)throw Error('FFmpeg failed '+code);console.log(JSON.stringify({stage:'render_profile',frames:project.frames,wallSeconds:(Date.now()-start)/1000,...Object.fromEntries(Object.entries(timing).map(([k,v])=>[k+'Seconds',Math.round(v)/1000]))}));}catch(e){ff.stdin.destroy();ff.kill();throw e}
