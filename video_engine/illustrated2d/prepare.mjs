import {buildScp087Episode} from './scp087_episode.mjs';
import {usedArt} from './render_resources.mjs';
import {actorAssetIds} from './rig.mjs';
import {attachWordRows} from './word_clock.mjs';
import {normalizeNarrative} from './semantic_script.mjs';
import {expandResources} from './resource_factory.mjs';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,join,dirname} from 'node:path';
import {buildCatalog} from './art_library.mjs';
import {buildStageCatalog} from './stage_library.mjs';
import {directNarrative,inferIntent} from './auto_director.mjs';
import {compileFilm} from './director.mjs';
import {validateProject} from './engine.mjs';
const [,,planFile,out,dialogueFile]=process.argv;
if(!planFile||!out)throw Error('Usage: node prepare.mjs plan.json output-directory');
let input=JSON.parse(await readFile(planFile,'utf8'));
const scp087=input.scenario==='scp087-exploration';
if(input.wordAlignmentFile&&!scp087){
 input=attachWordRows(input,JSON.parse(await readFile(resolve(dirname(planFile),input.wordAlignmentFile),'utf8')));
}
const {art,stages,report}=expandResources(input,buildCatalog(),buildStageCatalog());
const episode=scp087?buildScp087Episode(input,stages):null;
const semantic=input.lines&&!episode?normalizeNarrative(input,inferIntent,stages):{script:input,report:null};
const directed=input.lines&&!episode?directNarrative(semantic.script,art,stages):null;
const plan=episode||directed?.plan||input;
const {project,files}=compileFilm(plan,art,stages);
if(dialogueFile){const dialogue=JSON.parse(await readFile(dialogueFile,"utf8"));if(dialogue.fps!==30||!Array.isArray(dialogue.cues))throw Error("Invalid dialogue envelope");for(const c of dialogue.cues){if(!project.cast[c.actor]||!Number.isInteger(c.from)||!Number.isInteger(c.to)||c.from<0||c.to>=project.frames||c.to<c.from||!Array.isArray(c.amplitude)||c.amplitude.length!==c.to-c.from+1||c.amplitude.some(v=>!Number.isFinite(v)||v<0||v>1))throw Error("Invalid dialogue cue");}for(const c of dialogue.cues){if(c.round!==undefined&&(!Array.isArray(c.round)||c.round.length!==c.amplitude.length||c.round.some(v=>!Number.isFinite(v)||v<0||v>1)))throw Error('Invalid dialogue mouth-shape cue');}project.dialogue=dialogue.cues;}
validateProject(project);
const used=usedArt(project,actorAssetIds);
const wanted=new Set();
for(const id of used){
 const name=project.assets[id]?.split('/').at(-1);
 if(!name||!Object.hasOwn(files,name))throw Error('Missing compiled artwork (no render): '+id);
 wanted.add(name);
}
const dir=resolve(out);await mkdir(join(dir,'art'),{recursive:true});
await Promise.all([...wanted].map(name=>writeFile(join(dir,'art',name),files[name])));
project.assets=Object.fromEntries(used.map(id=>[id,project.assets[id]]));
if(semantic.report)await writeFile(join(dir,'semantic-coverage.json'),JSON.stringify(semantic.report,null,2));
if(directed){await writeFile(join(dir,'directed-plan.json'),JSON.stringify(plan,null,2));await writeFile(join(dir,'sentence-coverage.json'),JSON.stringify(directed.coverage,null,2));}
await writeFile(join(dir,'resource-report.json'),JSON.stringify(report,null,2));
await writeFile(join(dir,'project.json'),JSON.stringify(project,null,2));
await writeFile(join(dir,'events.json'),JSON.stringify({id:project.id,fps:30,frames:project.frames,events:project.events,sections:project.audioSections||[],score:project.scoreSections||[]},null,2));
console.log(JSON.stringify({id:project.id,frames:project.frames,shots:project.shots.length,assets:used.length,availableAssets:Object.keys(files).length,events:project.events.length,renderStarted:false}));
