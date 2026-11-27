const PROFILES={"neutral":[1.3,2,1.3,0.8,0],"smile":[1.55,2.25,1.7,1.1,-0.8],"fear":[1.8,3.5,1.15,0.65,-2.3],"shock":[0.65,1.6,0.55,0.35,-2],"doubt":[1.3,2.1,2,1,1.2],"sad":[0.8,1.65,1.45,0.65,2.1],"angry":[1.65,2.7,0.9,0.55,1.4],"tired":[0.9,1.45,1.4,0.7,2.4],"relief":[1.9,1.8,1.25,0.9,-1],"focus":[1.05,1.9,0.65,0.45,0.8]};
function seedOf(a){return Array.from(a.id||a.cast||"actor").reduce((n,c)=>(n*31+c.charCodeAt(0))%997,0);}

function profileFor(a){const base=PROFILES[a.expression]||PROFILES.neutral,next=PROFILES[a.nextExpression]||base,u=Math.max(0,Math.min(1,a.expressionMix??0));return base.map((v,i)=>v+(next[i]-v)*u);}

function protectedBody(a){return !!(a.gait||a.fullBody||a.contacts?.length||a.occupiedHands?.length||a.tracks?.leftHand||a.tracks?.rightHand||a.leftHand!==undefined||a.rightHand!==undefined);}

function livingPose(p,a,f){
 if(!a.masterBody||a.secondaryMotion===false)return p;
 const rest=["idle","listen","wait","look","sit","talk"].includes(a.action||"idle");
 const t=f/30,seed=seedOf(a),phase=seed*.17,[amplitude,rate,head,lean,bias]=profileFor({...a,...p}),safe=rest&&!protectedBody(a),out={...p};
 const wave=Math.sin(t*rate+phase),oldBreath=Math.sin(((f-(a.actionStart??0))/30)*2.2+phase);
 if(p.breath===undefined&&a.breath===undefined&&!a.tracks?.breath)out.breath=safe?wave*amplitude+.18*Math.sin(t*rate*2+phase*.7):oldBreath*(rest?1.35:.55);
 const demeanor=a.humanManner;
 if(rest&&a.headTilt===undefined&&!a.tracks?.headTilt){const slow=Math.sin(t*.91+phase),tiny=Math.sin(t*2.3+phase*.5);out.headTilt=(p.headTilt||0)+head*(.76*slow+.24*tiny)*(demeanor?.gaze??1)+(demeanor?.tilt??0)*(.55+.45*Math.sin(t*.44+phase));}
 if(safe&&a.bodyLean===undefined&&!a.tracks?.bodyLean){out.bodyLean=(p.bodyLean||0)+(a.restPosture??0)+bias+lean*Math.sin(t*.67+phase)*(demeanor?.gaze??1);}
 if(safe&&!a.tracks?.hipOffset&&!a.hipOffset&&!a.seated&&a.action!=="sit"){out.hipOffset=[(a.adultAnatomy?2.8:1.6)*Math.sin(t*.58+phase),.25*Math.sin(t*rate+phase)];}
 if(safe&&a.action==="talk"){
 // Deterministic phrase-sized gesture envelopes: settle, emphasize, settle.
 // Never replace an authored limb track or a contact-constrained pose.
 const offset=(seed%19)/10,clock=t+offset,period=2.25+seed%7*.11,segment=Math.floor(clock/period),local=clock/period-segment;
 const hash=Math.sin((segment+seed+1)*73.19)*43758.5453,variant=Math.floor((hash-Math.floor(hash))*4);
 const rise=Math.min(1,Math.max(0,(local-.08)/.22)),fall=Math.min(1,Math.max(0,(.87-local)/.28)),k=Math.min(rise,fall),w=k*k*(3-2*k);
 const emph=(a.uncanny?.16:1)*(1+Math.sin(local*Math.PI*2)*.08);
 const gestures=[[[-44,105],[41,75]],[[-33,78],[34,80]],[[-50,110],[60,63]],[[-48,92],[44,100]]],goals=gestures[variant];
 for(const [i,side] of ["left","right"].entries()){
 const key=side+"Hand",h=p[key]||[(i?1:-1)*44,118],goal=goals[i];
 if(!a.tracks?.[key]&&a[key]===undefined)out[key]=h.map((v,j)=>v+(goal[j]-v)*w*emph);
 }
 }
 if(Number.isInteger(a.soundReactionFrame)&&!a.uncanny){
  const elapsed=f-a.soundReactionFrame-2;
  if(elapsed>=0&&elapsed<21){
   const attack=Math.min(1,elapsed/4),settle=Math.max(0,1-elapsed/21),response=attack*settle*settle;
   if(!a.tracks?.bodyLean)out.bodyLean=(out.bodyLean??0)-10*response;
   if(!a.tracks?.headTilt)out.headTilt=(out.headTilt??0)-8*response;
  }
 }
 if(a.reaction){const q=a.reaction,dt=f-(q.frame??a.actionStart??0),length=q.duration??18;if(dt>=0&&dt<=length){const w=Math.sin(Math.PI*dt/length);out.bodyLean=(out.bodyLean||0)+(q.lean??-8)*w;out.headTilt=(out.headTilt||0)+(q.tilt??-5)*w;}}
 return out;
}

function microGaze(a,f){
 const seed=seedOf(a),shift=(f+seed*13)/30,segment=Math.floor(shift/1.55),local=shift/1.55-segment,rand=i=>{const x=Math.sin((seed+1)*17.71+i*83.13)*43758.5453;return x-Math.floor(x);},u=Math.min(1,local*9),w=u*u*(3-2*u);
 const sample=(i,k)=>(rand(i*2+k)-.5)*2;
 return [0,1].map((k)=>((1-w)*sample(segment-1,k)+w*sample(segment,k))*(k===0?.11:.075));
}

function listenerReaction(a,actors,f){
 if(!a.masterBody||a.secondaryMotion===false||a.action!=="listen"||a.tracks?.headTilt||a.reaction)return 0;
 const speaker=actors.get(a.lookAt);if(!speaker||speaker.id===a.id||speaker.action!=="talk")return 0;
 const turn=speaker.groupTurns?.find(q=>q.speaker===speaker.id&&f>=q.from&&f<=q.to);
 const start=turn?.from??speaker.actionStart??0,age=f-start,seed=seedOf(a),period=77+seed%29,delay=12+seed%8;
 if(age<delay)return 0;
 const u=(age-delay)%period,span=19;if(u>=span)return 0;
 const w=Math.sin(Math.PI*u/span)**2;
 return (["fear","shock","doubt","sad"].includes(a.expression)?-2.6:3.8)*w;
}

function blinkAmount(a,c,f){
 if(a.blink===false)return 0;
 if(Number.isFinite(a.blinkAmount))return Math.max(0,Math.min(1,a.blinkAmount));
 if(a.uncanny===true&&a.blink!==true&&!a.humanManner)return 0;
 const seed=seedOf(a)+(c.seed||0)*31,period=(a.humanManner?.blinkPeriod??128)+seed%47,phase=f+seed*23,cycle=Math.floor(phase/period),local=((phase%period)+period)%period;
 const hash=Math.sin((cycle+seed)*83.1)*43758.5453,random=hash-Math.floor(hash),onset=12+Math.floor(random*(period-28)),duration=a.expression==="tired"||a.humanManner?8:6;
 const blink=(at)=>{const u=(local-at)/duration;return u>=0&&u<=1?Math.sin(Math.PI*u)**2:0;};
 return Math.max(blink(onset),random>.79?blink(onset+10):0);
}
export {livingPose,microGaze,listenerReaction,blinkAmount};
