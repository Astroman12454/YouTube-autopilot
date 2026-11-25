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
const images={};
for(const [id,name] of Object.entries(project.assets||{}))images[id]=await loadImage(assetPath(name));
for(const set of Object.values(project.sets))for(const layer of set.layers)if(['image','handProp','prop'].includes(layer.type)&&!images[layer.asset])throw Error('Missing asset '+layer.asset);
for(const c of Object.values(project.cast))for(const id of actorAssetIds(c))if(!images[id])throw Error('Missing cast artwork '+id);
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
const start=Date.now();
try{for(let f=0;f<project.frames;f++){if(failure)throw failure;drawFrame(g,project,f,images);if(!ff.stdin.write(await canvas.encode('jpeg',90)))await once(ff.stdin,'drain');if(f%90===0||f===project.frames-1)console.log(`Frame ${f+1}/${project.frames}; elapsed ${((Date.now()-start)/1000).toFixed(1)}s`)}ff.stdin.end();const [code]=await finished;if(code!==0)throw Error('FFmpeg failed '+code)}catch(e){ff.stdin.destroy();ff.kill();throw e}
