import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {buildCatalog} from './art_library.mjs';
import {buildStageCatalog} from './stage_library.mjs';
import {compileFilm} from './director.mjs';
import {validateProject} from './engine.mjs';
const [,,planFile,out,dialogueFile]=process.argv;
if(!planFile||!out)throw Error('Usage: node prepare.mjs plan.json output-directory');
const plan=JSON.parse(await readFile(planFile,'utf8'));
const {project,files}=compileFilm(plan,buildCatalog(),buildStageCatalog());
if(dialogueFile){const dialogue=JSON.parse(await readFile(dialogueFile,"utf8"));if(dialogue.fps!==30||!Array.isArray(dialogue.cues))throw Error("Invalid dialogue envelope");for(const c of dialogue.cues){if(!project.cast[c.actor]||!Number.isInteger(c.from)||!Number.isInteger(c.to)||c.from<0||c.to>=project.frames||c.to<c.from||!Array.isArray(c.amplitude)||c.amplitude.length!==c.to-c.from+1||c.amplitude.some(v=>!Number.isFinite(v)||v<0||v>1))throw Error("Invalid dialogue cue");}project.dialogue=dialogue.cues;}
validateProject(project);
const dir=resolve(out);await mkdir(join(dir,'art'),{recursive:true});
for(const [name,body] of Object.entries(files))await writeFile(join(dir,'art',name),body);
await writeFile(join(dir,'project.json'),JSON.stringify(project,null,2));
await writeFile(join(dir,'events.json'),JSON.stringify({fps:30,frames:project.frames,events:project.events},null,2));
console.log(JSON.stringify({id:project.id,frames:project.frames,shots:project.shots.length,assets:Object.keys(files).length,events:project.events.length,renderStarted:false}));
