import {inferredPerformance} from './performance_expansion.mjs';
import {resolveWordCue} from './word_clock.mjs';
const RULES=[
["scroll_phone",/\b(?:scrolls?|scrolled|scrolling|swipes?|swiped) (?:through|on) (?:the|a|his|her|your) (?:phone|messages|screen)\b/],
["turn_page",/\b(?:turns?|turned|turning|flips?|flipped) (?:the|a|another) page\b/],
["drop_object",/\b(?:drops?|dropping|dropped) (?:the|a|his|her|your) (?:phone|book|letter|mug|box|object)\b/],
["nod",/\b(?:nods?|nodding|nodded)(?: (?:slowly|in agreement|his head|her head|your head))?\b/],
["shake_head",/\b(?:shakes?|shaking|shook) (?:his|her|your|their|the) head\b/],
["cover_mouth",/\b(?:covers?|covering|covered) (?:his|her|your|their) mouth\b/],
["search_pocket",/\b(?:searches?|searched|searching|checks?|checked|checking) (?:his|her|your|their) pockets?\b/],
["facepalm",/\b(?:facepalms?|facepalming|facepalmed)\b/],
["rub_eyes",/\b(?:rubs?|rubbed|rubbing) (?:his|her|their|your) eyes\b/],
["cross_arms",/\b(?:crosses|crossed|crossing) (?:his|her|their|your) arms\b/],
["hands_on_hips",/\b(?:puts?|placed|places?) (?:his|her|their|your) hands on (?:his|her|their|your) hips\b/],
["yawn",/\b(?:yawns?|yawned|yawning)\b/],
["stretch",/\b(?:stretches|stretched|stretching) (?:his|her|their|your) arms\b/],
["crouch",/\b(?:crouches|crouched|crouching) down\b/],
["kneel",/\b(?:kneels?|knelt|kneeling) down\b/],
["lie_down",/\b(?:lies|lay|lying) down\b/],
["stand_up",/\b(?:stands?|stood|standing) up\b/],
["check_watch",/\b(?:checks?|checked|checking) (?:his|her|their|your) watch\b/]
];
function inferredVisualActions(text){const t=text.toLowerCase().replace(/[’]/g,"'");return [...new Set([...RULES.filter(([,r])=>r.test(t)).map(([id])=>id),...inferredPerformance(t)])];}

function nonLiteral(text){return /\b(?:not|never|cannot|can't|don't|doesn't|didn't|won't|wouldn't|shouldn't|without|instead of|pretends? to|imagines?|dreams? of|almost|might|could|would)\b/i.test(text.replace(/[’]/g,"'"));}

function objectRecipe(intent,line,a,pos,n,prop){
 if(!a||!pos)return null;
 const scale=a.scale||pos.scale||1;
 if(intent==="scroll_phone"){
 const id=prop("featured_phone","prop_phone",{holder:a.id,side:"left",w:29*scale,h:51*scale,angle:-8});
 return {insert:id,action:"scroll_phone"};
 }
 if(intent==="turn_page"){
 const id=prop("featured_book","prop_book",{holder:a.id,side:"left",w:76*scale,h:52*scale,gripAnchor:[-.34,0],angle:0});
 return {insert:id,action:"turn_page"};
 }
 if(intent==="drop_object"){
 const catalog={phone:["prop_phone",29,51,"plastic"],book:["prop_book",63,48,"paper"],letter:["prop_letter",52,68,"paper"],mug:["prop_mug",44,40,"glass"],box:["prop_box",50,45,"wood"]};
 const matched=line.text.toLowerCase().match(/\b(?:drops?|dropping|dropped) (?:the|a|his|her|your) (phone|book|letter|mug|box|object)\b/)?.[1],entry=catalog[matched];
 const asset=line.asset||entry?.[0];if(!asset)throw Error("Drop requires an identified object");
 const w=(line.objectSize?.[0]??entry?.[1]??40)*scale,h=(line.objectSize?.[1]??entry?.[2]??40)*scale;
 const id=prop(line.objectId||"featured_dropped_object",asset,{holder:a.id,side:"right",w,h,persistent:true,...(line.portable?{portable:true}:{})});
 const release=line.actionWord!==undefined?resolveWordCue(line,line.actionWord):Math.min(n-6,Math.max(6,Math.round(n*.28))),floor=line.drop?.floor??pos.y+210*scale;
 if(n<30||release<6||release>n-6)throw Error("Dropping an object needs time before and after release");
 a.tracks={...a.tracks,rightHand:[{f:0,v:[40,78]},{f:release,v:[40,78]},{f:Math.min(n-1,release+8),v:[56,110]}]};
 return {insert:id,action:"reach",physics:[{prop:id,frame:release,floor,material:entry?.[3]||"wood",...line.drop}],release};
 }
 return null;
}

function chooseVisualContext(line,intent){
 if(line.autoVisual===false)return {};
 const t=line.text.toLowerCase(),literal=!nonLiteral(t),context={};
 if(!line.audio&&intent==="reaction"){
 const expression=line.expression||({terrified:"fear",afraid:"fear",shocked:"shock",relieved:"relief",sad:"sad"}[t.match(/\b(terrified|afraid|shocked|relieved|sad)\b/)?.[1]]);
 if(expression)context.audio={mood:expression==="relief"?"hope":expression==="sad"?"grief":"tension"};
 }
 if(!line.atmosphere&&literal&&/\b(?:foggy|thick fog|dense fog|fog fills)\b/.test(t)&&["street","city_day","city_night","station_platform"].includes(line.stage)){
 context.atmosphere={effects:[{kind:"fog",origin:[288,685],radius:135,opacity:.28,count:10},{kind:"fog",origin:[288,895],radius:110,opacity:.15,count:7,front:true}]};
 }
 return context;
}
export {inferredVisualActions,nonLiteral,objectRecipe,chooseVisualContext};
