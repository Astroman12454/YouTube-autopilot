const negated=/\b(?:not|never|nothing|imagines?|could|might|as if|what if|thought (?:you|he|she) saw)\b/i;

function inferReflectionDelay(line,stage,source){
 if(line.autoVisual===false||line.environment?.mirror||!stage.focus.mirror||!source||negated.test(line.text))return null;
 if(!/\b(?:you|he|she|they) (?:wave|waves|waved|(?:raise|raises|raised) (?:your|his|her|their) hand)\b/i.test(line.text))return null;
 const match=/\breflection (?:waves?|waved|moves?|moved|follows?|followed)(?: back)? (half a second|a second|one second|two seconds) (?:late|later)\b/i.exec(line.text);
 if(!match)return null;
 const delay=match[1].toLowerCase();
 return {source,mode:"copy",delayFrames:delay==="half a second"?15:delay==="two seconds"?60:30,coverage:"wide"};
}

function directWatcher(line,stage,frames){
 if(line.watcher===false||!stage.watchPoint)return null;
 const inferred=line.autoVisual!==false&&!negated.test(line.text)&&
  /\b(?:figure|silhouette) (?:suddenly |abruptly )?(?:stands?|stood|waits?|waited|appears?|appeared|lingers?|lingered|emerges?|emerged) (?:in|inside|at) (?:the |a )?(?:dark |open )?(?:doorway|door|end of the hall)\b/i.test(line.text);
 if(!inferred&&!line.watcher)return null;
 const spec=line.watcher||{};
 const reveal=spec.frame??Math.round((frames-1)*.54),exit=spec.exit??(/\b(?:vanishes?|vanished|disappears?|disappeared)\b/i.test(line.text)?Math.round((frames-1)*.84):null);
 if(!Number.isInteger(reveal)||reveal<0||reveal>=frames||exit!==null&&(!Number.isInteger(exit)||exit<=reveal||exit>=frames))throw Error("Invalid doorway watcher timing");
 return {...stage.watchPoint,reveal,exit};
}

function compileWatcher(watcher,first,last){
 if(!watcher)return null;
 const enter=first+watcher.reveal,exit=watcher.exit===null?null:first+watcher.exit;
 return {...watcher,id:"doorway_watcher",type:"watcher",depth:-6,from:watcher.abrupt?enter:enter+1,to:last,enter,exit};
}

function drawWatcher(g,l,f){
 const clamp=v=>Math.max(0,Math.min(1,v)),fade=clamp(l.abrupt?(f-l.enter+1)/2:(f-l.enter)/9)*(l.exit===null?1:1-clamp((f-l.exit)/6));
 if(fade<=0)return;
 const [x,y,w,h]=l.bounds,bodyHeight=h*.80,dy=Math.sin(f/57)*.65;
 g.save();g.beginPath();g.rect(x,y,w,h);g.clip();
 g.translate(x+w*.54+(1-fade)*w*.22,y+h*.97+dy);
 g.scale(bodyHeight/160,bodyHeight/160);
 g.globalAlpha*=fade;
 const body=g.createLinearGradient(-25,0,26,0);
 body.addColorStop(0,"#273138");body.addColorStop(.3,"#10191f");body.addColorStop(1,"#080e13");
 g.fillStyle=body;g.beginPath();
 g.moveTo(-14,-106);g.quadraticCurveTo(-31,-100,-33,-77);g.lineTo(-38,-31);
 g.quadraticCurveTo(-32,-23,-26,-37);g.lineTo(-19,-64);g.lineTo(-19,-8);
 g.lineTo(-24,0);g.lineTo(-5,0);g.lineTo(3,-56);g.lineTo(12,0);g.lineTo(31,0);
 g.lineTo(22,-8);g.lineTo(23,-60);g.lineTo(31,-29);g.quadraticCurveTo(39,-26,36,-42);
 g.lineTo(29,-83);g.quadraticCurveTo(24,-101,13,-107);g.lineTo(10,-116);g.lineTo(-8,-117);
 g.closePath();g.fill();
 g.beginPath();g.ellipse(1,-130,14,19,-.13,0,Math.PI*2);g.fill();
 g.strokeStyle="rgba(113,137,141,.20)";g.lineWidth=1.4;g.beginPath();
 g.moveTo(-10,-143);g.quadraticCurveTo(-16,-132,-11,-119);g.moveTo(-13,-106);g.quadraticCurveTo(-28,-103,-31,-84);g.stroke();
 g.restore();
}
export {inferReflectionDelay,directWatcher,compileWatcher,drawWatcher};
