// Short, independent performances. Angles are degrees; hand/foot points use the shared IK rig.
// Every clip has an anticipation, a readable action and either a held pose or a release.
const EXTRA_CLIPS={};
const R=[44,118],L=[-44,118],H=[0,0],F=[-18,201],G=[18,201];
const tracks=(start,peak,end=start)=>[[0,start],[.17,start],[.58,peak],[.82,peak],[1,end]];
const pulse=(peak)=>tracks(0,peak,0);
const add=(id,duration,keys,meta={})=>{if(EXTRA_CLIPS[id])throw Error("Duplicate motion "+id);EXTRA_CLIPS[id]={duration,...keys,...meta};};
const arm=(id,goal,opts={})=>{const side=opts.side||"right",base=side==="left"?L:R;add(id,opts.duration||34,{[side+"Hand"]:tracks(base,goal,opts.hold?goal:base),...(opts.tilt?{headTilt:pulse(opts.tilt)}:{}),...(opts.lean?{bodyLean:pulse(opts.lean)}:{})},{...(opts.expression?{expression:opts.expression}:{}),...(opts.grip?{[side+"Grip"]:opts.grip}:{}),...(opts.cues?{cues:opts.cues}:{})});};
const both=(id,l,r,opts={})=>add(id,opts.duration||38,{leftHand:tracks(L,l,opts.hold?l:L),rightHand:tracks(R,r,opts.hold?r:R),...(opts.lean?{bodyLean:pulse(opts.lean)}:{}),...(opts.tilt?{headTilt:pulse(opts.tilt)}:{})},{expression:opts.expression||"neutral",...(opts.grip?{leftGrip:opts.grip,rightGrip:opts.grip}:{})});
const head=(id,duration,angle,gaze,meta={})=>add(id,duration,{headTilt:tracks(0,angle,meta.hold?angle:0),gazeX:tracks(0,gaze[0],meta.hold?gaze[0]:0),gazeY:tracks(0,gaze[1],meta.hold?gaze[1]:0)},meta);
// 1–16: attention, listening, facial reactions.
head("look_left_slow",42,-5,[-.45,0],{hold:true});
head("look_right_slow",42,5,[.45,0],{hold:true});
head("look_up_light",34,-9,[0,-.5],{hold:true});
head("look_down_floor",36,12,[0,.5],{hold:true});
head("look_over_shoulder",27,8,[.45,-.13],{expression:"fear"});
add("scan_room",65,{headTilt:[[0,0],[.22,-7],[.44,-3],[.72,8],[1,0]],gazeX:[[0,0],[.22,-.45],[.44,-.2],[.72,.45],[1,0]]},{expression:"doubt"});
add("double_take",32,{headTilt:[[0,0],[.2,5],[.4,0],[.65,9],[1,5]],gazeX:[[0,0],[.2,.45],[.4,0],[.65,.45],[1,.45]]},{expression:"shock"});
head("listen_left",44,-9,[-.35,-.05],{hold:true,expression:"focus"});
head("listen_right",44,9,[.35,-.05],{hold:true,expression:"focus"});
add("slow_blink",36,{blinkAmount:[[0,0],[.35,0],[.48,1],[.63,1],[.8,0],[1,0]]});
add("blink_twice",24,{blinkAmount:[[0,0],[.19,1],[.35,0],[.55,1],[.75,0],[1,0]]});
add("squint_suspicion",34,{expressionMix:tracks(0,1,1),headTilt:pulse(4)},{expression:"neutral",expressionTo:"focus"});
add("fear_dawns",48,{expressionMix:tracks(0,1,1),headTilt:tracks(0,-5,-5),gazeY:pulse(-.2)},{expression:"neutral",expressionTo:"fear"});
add("shock_dawns",25,{expressionMix:tracks(0,1,1),bodyLean:tracks(0,-7,-3)},{expression:"neutral",expressionTo:"shock"});
add("smile_fades",42,{expressionMix:tracks(0,1,1)},{expression:"smile",expressionTo:"focus"});
add("slow_uncanny_smile",60,{expressionMix:tracks(0,1,1),headTilt:tracks(0,3,3)},{expression:"focus",expressionTo:"smile",blink:false});
// 17–32: full-body emotion and breathing.
add("startle_jump",22,{hipOffset:[[0,H],[.16,[0,4]],[.31,[0,-8]],[.55,[0,5]],[1,H]],leftFoot:[[0,F],[.16,F],[.31,[-18,193]],[.55,F],[1,F]],rightFoot:[[0,G],[.16,G],[.31,[18,193]],[.55,G],[1,G]],leftHand:tracks(L,[-33,65]),rightHand:tracks(R,[33,65]),bodyLean:pulse(-9)},{expression:"shock"});
add("flinch",18,{bodyLean:pulse(-10),headTilt:pulse(-8),leftHand:tracks(L,[-29,72]),rightHand:tracks(R,[29,72])},{expression:"fear"});
add("freeze_in_fear",45,{breath:[[0,2],[.18,.1],[1,.1]],bodyLean:tracks(0,-3,-3),headTilt:tracks(0,-2,-2)},{expression:"fear"});
add("hold_breath",60,{breath:[[0,0],[.18,2.6],[.28,3],[.82,3],[1,0]]},{expression:"focus"});
add("deep_inhale",48,{breath:[[0,0],[.2,.2],[.58,4],[.8,4],[1,0]],headTilt:pulse(-2)});
add("gasp",20,{breath:[[0,0],[.2,5],[.46,2],[1,0]],headTilt:pulse(-6)},{expression:"shock"});
add("slow_exhale",54,{breath:[[0,3],[.16,3],[.75,-1],[1,0]],headTilt:pulse(4)},{expression:"relief"});
add("rapid_breath",48,{breath:[[0,0],[.12,3],[.25,-1],[.38,3],[.5,-1],[.63,3],[.75,-1],[.88,3],[1,0]]},{expression:"fear",loop:true});
add("shiver",36,{headTilt:[[0,0],[.15,-1.7],[.3,1.7],[.45,-1.7],[.6,1.7],[.75,-1],[1,0]],breath:pulse(2),leftHand:tracks(L,[-31,99]),rightHand:tracks(R,[31,99])},{expression:"fear"});
add("hands_tremble",38,{leftHand:[[0,L],[.22,[-34,80]],[.39,[-32,82]],[.56,[-36,79]],[.73,[-33,82]],[1,[-34,80]]],rightHand:[[0,R],[.22,[34,80]],[.39,[36,82]],[.56,[32,79]],[.73,[35,82]],[1,[34,80]]]},{expression:"fear"});
both("brace_for_impact",[-34,47],[34,47],{expression:"fear",lean:-6,hold:true,grip:"open"});
both("curl_inward",[-25,79],[25,79],{expression:"sad",lean:12,hold:true});
both("defensive_hands",[-49,58],[49,58],{expression:"fear",lean:-5,hold:true,grip:"open"});
add("weight_shift_left",36,{hipOffset:tracks(H,[-7,1],[-7,1]),bodyLean:tracks(0,-4,-4)});
add("weight_shift_right",36,{hipOffset:tracks(H,[7,1],[7,1]),bodyLean:tracks(0,4,4)});
add("stagger_in_place",32,{hipOffset:[[0,H],[.25,[-8,4]],[.55,[8,2]],[1,H]],bodyLean:[[0,0],[.25,-10],[.55,7],[1,0]],leftHand:tracks(L,[-60,75]),rightHand:tracks(R,[60,75])},{expression:"shock"});
// 33–48: hands and communicative intent.
arm("wave_greeting",[48,5],{duration:42,grip:"open",expression:"smile"});
add("wave_repeat",54,{rightHand:[[0,R],[.2,[48,3]],[.35,[59,6]],[.5,[43,2]],[.65,[59,6]],[.8,[43,2]],[1,R]]},{rightGrip:"open"});
arm("stop_gesture",[53,45],{grip:"open",hold:true,expression:"focus"});
arm("shush",[5,23],{grip:"point",hold:true,expression:"focus"});
arm("point_left",[-25,58],{side:"left",grip:"point",hold:true});
arm("point_right",[76,53],{grip:"point",hold:true});
arm("point_up",[43,4],{grip:"point",hold:true});
arm("point_down",[59,141],{grip:"point",hold:true});
arm("thumb_self",[10,61],{grip:"grip"});
arm("palm_up_question",[53,78],{grip:"open",tilt:5,expression:"doubt"});
both("pleading_hands",[-10,63],[10,63],{expression:"fear",hold:true,grip:"open"});
both("open_arms_explain",[-65,72],[65,72],{grip:"open"});
both("shrug_question",[-56,76],[56,76],{expression:"doubt",tilt:6,grip:"open"});
both("clench_fists",[-30,110],[30,110],{expression:"angry",grip:"fist",hold:true});
both("unclench_fists",[-45,115],[45,115],{grip:"open",hold:true});
both("hands_behind_head",[-28,0],[28,0],{expression:"shock",hold:true});
// 49–64: self-contact and everyday detailed gestures.
arm("touch_chin",[5,30],{tilt:4,hold:true,expression:"doubt"});
arm("touch_forehead",[5,-7],{tilt:7,hold:true});
arm("touch_cheek",[19,11],{hold:true,expression:"sad"});
arm("wipe_tear",[13,6],{duration:38,expression:"sad"});
arm("rub_neck",[23,36],{duration:42,tilt:-5});
arm("scratch_head",[22,-12],{duration:40,expression:"doubt"});
arm("adjust_glasses",[17,-3],{grip:"pinch",duration:28});
arm("wipe_brow",[7,-13],{duration:36});
arm("touch_ear",[25,2],{expression:"focus",hold:true});
arm("cover_ear_left",[-23,1],{side:"left",hold:true,expression:"fear"});
both("cover_ears",[-24,2],[24,2],{expression:"fear",hold:true});
both("cover_eyes",[-12,-2],[12,-2],{expression:"fear",hold:true});
arm("hand_on_heart",[0,60],{expression:"fear",hold:true});
both("hug_self",[23,69],[-23,77],{expression:"fear",hold:true});
add("rub_palms",45,{leftHand:[[0,L],[.2,[-9,78]],[.4,[5,78]],[.6,[-9,78]],[.8,[5,78]],[1,L]],rightHand:tracks(R,[5,78])},{cues:[["cloth",.4],["cloth",.8]]});
arm("adjust_collar",[7,43],{grip:"pinch",cues:[["cloth",.58]]});
// 65–80: object-ready and expressive contact gestures. Actual contact remains handled by existing constraints.
arm("reach_high",[54,-2],{grip:"open",hold:true});
arm("reach_low",[57,141],{grip:"open",hold:true,lean:9});
arm("touch_wall_left",[-71,64],{side:"left",grip:"open",hold:true});
arm("touch_wall_right",[71,64],{grip:"open",hold:true});
arm("press_button",[61,54],{grip:"point",duration:28,cues:[["switch",.58]]});
arm("pull_handle",[65,82],{grip:"grip",duration:38,cues:[["latch",.58]]});
arm("push_door",[72,69],{grip:"open",lean:8,duration:44,cues:[["door",.58]]});
add("knock_three",55,{rightHand:[[0,R],[.2,[62,40]],[.29,[54,40]],[.36,[62,40]],[.45,[54,40]],[.52,[62,40]],[.61,[54,40]],[.72,[62,40]],[1,R]]},{rightGrip:"fist",cues:[["knock",.29],["knock",.45],["knock",.61]]});
both("push_with_both",[-62,61],[62,61],{lean:12,grip:"open",hold:true});
both("hold_box_ready",[-28,80],[28,80],{grip:"grip",hold:true});
arm("show_palm",[22,34],{grip:"open",hold:true});
arm("offer_hand",[68,86],{grip:"open",hold:true});
arm("withdraw_hand",[22,65],{expression:"fear",duration:24});
both("raise_hands_surrender",[-44,4],[44,4],{expression:"fear",grip:"open",hold:true});
both("steady_object",[-28,85],[28,85],{grip:"pinch",hold:true});
add("checking_surroundings",52,{headTilt:[[0,0],[.25,-8],[.55,8],[1,0]],gazeX:[[0,0],[.25,-.45],[.55,.45],[1,0]],leftHand:tracks(L,[-38,104]),rightHand:tracks(R,[38,104])},{expression:"fear"});
const ACTION_RULES=[
 ["wave_repeat",/\b(?:waves?|waved|waving) (?:at|to)\b/i],
 ["double_take",/\b(?:does?|did) a double take\b/i],
 ["scan_room",/\b(?:scans?|scanned) (?:the|a|your) room\b/i],
 ["slow_blink",/\b(?:blinks?|blinked) slowly\b/i],
 ["blink_twice",/\b(?:blinks?|blinked) twice\b/i],
 ["startle_jump",/\b(?:jumps?|jumped) (?:in fear|with fright|at the sound)\b/i],
 ["flinch",/\b(?:flinches|flinched|flinching)\b/i],
 ["freeze_in_fear",/\b(?:freezes?|froze) (?:in fear|in terror|in place)\b/i],
 ["hold_breath",/\b(?:holds?|held) (?:his|her|your|their) breath\b/i],
 ["deep_inhale",/\b(?:takes?|took) a deep breath\b/i],
 ["gasp",/\b(?:gasps?|gasped|gasping)\b/i],
 ["slow_exhale",/\b(?:exhales?|exhaled) slowly\b/i],
 ["shiver",/\b(?:shivers?|shivered|shivering)\b/i],
 ["hands_tremble",/\b(?:hands? (?:tremble|trembled|shake|shook))\b/i],
 ["clench_fists",/\b(?:clenches|clenched|clench) (?:his|her|your|their) fists\b/i],
 ["cover_ears",/\b(?:covers?|covered) (?:his|her|your|their) ears\b/i],
 ["cover_eyes",/\b(?:covers?|covered) (?:his|her|your|their) eyes\b/i],
 ["adjust_glasses",/\b(?:adjusts?|adjusted) (?:his|her|your|their) glasses\b/i],
 ["rub_neck",/\b(?:rubs?|rubbed) (?:his|her|your|their) neck\b/i],
 ["wipe_tear",/\b(?:wipes?|wiped) (?:away )?a tear\b/i],
 ["raise_hands_surrender",/\b(?:raises?|raised) (?:both |his |her |your )?hands in surrender\b/i],
 ["shush",/\b(?:puts?|placed|places?) (?:a|his|her|your) finger (?:to|against) (?:his|her|your) lips\b/i],
 ["shrug_question",/\b(?:shrugs?|shrugged)\b/i],
 ["look_up_light",/\b(?:looks?|looked) up at (?:the|a) light\b/i],
 ["look_down_floor",/\b(?:looks?|looked) down at (?:the|a) floor\b/i],
 ["slow_uncanny_smile",/\b(?:smiles?|smiled) (?:slowly|unnaturally)\b/i]
];
function inferredPerformance(text){return ACTION_RULES.filter(([,re])=>re.test(text)).map(([id])=>id);}
export {EXTRA_CLIPS,inferredPerformance};
