function faceLayout(yaw){
 const t=Math.max(-1,Math.min(1,yaw)),a=Math.abs(t),sign=t<0?-1:1,shift=t*18;
 // Positive yaw faces right. Near eye lies left of the nose; the far eye foreshortens continuously.
 const near={x:sign*(-12+15*a),w:5.4,hScale:1,side:-sign};
 const far={x:sign*(12+15*a),w:5.4*Math.max(0,1-a*1.16),hScale:Math.max(.5,1-a*.35),side:sign};
 return {turn:t,shift,nose:shift*.96,mouth:shift*.83,eyes:[near,...(far.w>.08?[far]:[])]};
}

function documentSVG(spec,includeText=true){
 const esc=x=>String(x).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"}[c]));
 const themes={file:["#e8e0cd","#263f50","#8d5c43"],letter:["#f4ebd7","#44372f","#8c745f"],report:["#edf0e9","#344e59","#647d83"],statement:["#ede5d5","#293f4b","#8c6255"]},[paper,ink,accent]=themes[spec.style]||themes.file;
 const wrap=(v,max)=>{const words=String(v).trim().split(/\s+/),rows=[];let line="";for(const word of words){if(line&&line.length+word.length+1>max){rows.push(line);line=word;}else line+=(line?" ":"")+word;}if(line)rows.push(line);return rows;};
 const title=wrap(spec.title||"DOCUMENT",22),rows=(spec.lines||[]).flatMap(v=>String(v).trim()?wrap(v,29):[""]);
 if(title.length>2||rows.length>11||[...title,...rows].some(v=>v.length>36))throw Error("Document needs shorter readable text or a second page");
 const start=title.length===2?116:92,step=Math.min(25,Math.floor((345-start)/Math.max(1,rows.length)));
 const text=(str,x,y,size,weight,color)=>includeText?`<text x="${x}" y="${y}" font-family="sans-serif" font-size="${size}" font-weight="${weight}" fill="${color}">${esc(str)}</text>`:"";
 return `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="1200" viewBox="0 0 300 400"><rect x="2" y="2" width="296" height="396" rx="4" fill="${paper}" stroke="${accent}" stroke-width="2"/><rect x="18" y="18" width="264" height="364" fill="none" stroke="${accent}" opacity=".35"/><rect x="22" y="23" width="256" height="5" fill="${accent}"/>${title.map((v,i)=>text(v,26,55+i*23,19,"bold",ink)).join("")}<path d="M26 ${start-19}H274" stroke="${accent}" stroke-width="1.5"/>${rows.map((v,i)=>text(v,26,start+i*step,14.2,v.includes(":")?"bold":"normal",ink)).join("")}<path d="M26 355H274" stroke="${accent}" opacity=".5"/>${text(spec.footer||"FICTIONAL DOCUMENT",26,373,10,"bold",accent)}</svg>`;
}

function phoneScreenSVG(){return '<svg xmlns="http://www.w3.org/2000/svg" width="540" height="960" viewBox="0 0 180 320"><rect x="3" y="3" width="174" height="314" rx="20" fill="#11171b" stroke="#555d63" stroke-width="3"/><rect x="13" y="15" width="154" height="290" rx="12" fill="#202a30"/><rect x="68" y="22" width="44" height="6" rx="3" fill="#090c10"/><circle cx="90" cy="255" r="22" fill="#334d41"/><path d="M78 247Q81 243 86 247L91 253Q96 257 103 253L107 258Q102 269 90 265Q80 260 78 247Z" fill="#a7b8a9"/></svg>';}
function surveillanceSVG(){return '<svg xmlns="http://www.w3.org/2000/svg" width="900" height="1200" viewBox="0 0 300 400"><rect x="2" y="2" width="296" height="396" rx="8" fill="#121719" stroke="#616a6b" stroke-width="2"/><rect x="12" y="45" width="276" height="307" fill="#090d10"/><rect x="12" y="363" width="276" height="2" fill="#576265"/></svg>';}
function photoSVG(){return `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="1200" viewBox="0 0 300 400"><rect x="2" y="2" width="296" height="396" rx="4" fill="#f1eadb" stroke="#82776b" stroke-width="2"/><rect x="16" y="16" width="268" height="305" fill="#80969c"/><path d="M16 321H284" stroke="#c7bfb0" stroke-width="2"/></svg>`;}

function drawEvidenceAsset(g,img,spec,cast,x,y,w,h,drawActor,images){
 g.drawImage(img,x,y,w,h);
 if(spec?.type==="surveillance"){
  const bg=images[spec.background];if(!bg)throw Error("Missing surveillance background "+spec.background);
  g.save();g.translate(x,y);g.scale(w/300,h/400);
  g.save();g.beginPath();g.rect(12,45,276,307);g.clip();
  const z=spec.zoom||1,cx=spec.center?.[0]??288,cy=spec.center?.[1]??535,scale=276/576*z;
  g.translate(150,198.5);g.scale(scale,scale);g.translate(-cx,-cy);g.drawImage(bg,0,0,576,1024);
  for(const q of spec.actors||[]){const c=cast[q.subject];if(!c)throw Error("Missing surveillance actor "+q.subject);drawActor(g,{id:q.subject,cast:q.subject,masterBody:!!c.masterBody,bodyWidth:c.bodyWidth??1,x:q.x,y:q.y,scale:q.scale||1.15,action:"idle",expression:q.expression||"neutral",uncanny:!!q.uncanny,view:"front",facing:1,secondaryMotion:false,groundShadow:false,headTilt:0,_posed:true},c,30,images);}
  g.restore();g.fillStyle="#82969817";g.fillRect(12,45,276,307);g.fillStyle="#00000028";for(let j=47;j<350;j+=4)g.fillRect(12,j,276,1);
  g.fillStyle="#b54136";g.fillRect(16,18,7,7);g.font="bold 12px monospace";g.fillStyle="#c5cdc6";g.textAlign="left";g.textBaseline="middle";g.fillText(spec.label||"CAM 01",29,22,125);g.textAlign="right";g.fillText(spec.timestamp||"02:13:00",282,22,125);g.font="11px sans-serif";g.textAlign="left";g.fillText(spec.caption||"MOTION DETECTED",17,380,266);g.restore();return;
 }
 if(spec?.type==="phone_screen"){
  g.save();g.translate(x,y);g.scale(w/180,h/320);g.textAlign="center";g.textBaseline="middle";g.fillStyle="#a7b9bb";g.font="bold 12px sans-serif";g.fillText("INCOMING CALL",90,65,145);g.fillStyle="#e6e4dd";g.font="bold 22px sans-serif";g.fillText(String(spec.caller||"UNKNOWN").slice(0,24),90,114,144);g.fillStyle="#859497";g.font="12px sans-serif";g.fillText("Calling...",90,151,145);g.restore();return;
 }
 if(spec?.type==="document"){
  // Native Canvas text is reliable even when the SVG loader has no font support.
  const wrap=(v,max)=>{const rows=[];let line="";for(const word of String(v).trim().split(/\s+/)){if(line&&line.length+word.length+1>max){rows.push(line);line=word;}else line+=(line?" ":"")+word;}if(line)rows.push(line);return rows;};
  const title=wrap(spec.title||"DOCUMENT",22),rows=(spec.lines||[]).flatMap(v=>String(v).trim()?wrap(v,29):[""]);
  const start=title.length===2?116:92,step=Math.min(25,Math.floor((345-start)/Math.max(1,rows.length))),ink=({file:"#263f50",letter:"#44372f",report:"#344e59",statement:"#293f4b"})[spec.style]||"#263f50";
  g.save();g.translate(x,y);g.scale(w/300,h/400);
  const paper=g.createLinearGradient(4,4,296,396);paper.addColorStop(0,'rgba(255,255,255,.10)');paper.addColorStop(.58,'rgba(255,255,255,0)');paper.addColorStop(1,'rgba(52,42,31,.12)');g.fillStyle=paper;g.fillRect(4,4,292,392);g.strokeStyle='rgba(74,59,45,.18)';g.lineWidth=.8;g.beginPath();g.moveTo(278,384);g.lineTo(292,370);g.lineTo(292,390);g.stroke();g.textAlign="left";g.textBaseline="alphabetic";g.fillStyle=ink;
  g.font="bold 19px sans-serif";title.forEach((v,i)=>g.fillText(v,26,55+i*23,248));
  rows.forEach((v,i)=>{g.font=(v.includes(":")?"bold ":"")+"14.2px sans-serif";g.fillText(v,26,start+i*step,248);});
  g.font="bold 10px sans-serif";g.fillText(spec.footer||"FICTIONAL DOCUMENT",26,373,248);g.restore();return;
 }
 if(spec?.type!=="photo")return;
 const c=cast[spec.subject];if(!c)throw Error("Missing photographed actor "+spec.subject);
 g.save();g.translate(x,y);g.scale(w/300,h/400);g.beginPath();g.rect(16,16,268,305);g.clip();
 const gr=g.createLinearGradient(16,16,284,321);gr.addColorStop(0,"#b8c7c8");gr.addColorStop(1,"#5b737f");g.fillStyle=gr;g.fillRect(16,16,268,305);
 g.fillStyle="#d8ddd6";g.fillRect(16,250,268,71);
 const a={id:spec.subject,cast:spec.subject,masterBody:!!c.masterBody,bodyWidth:c.bodyWidth??1,x:150,y:132,scale:c.adultAnatomy?3.1:2.35,action:"idle",expression:spec.expression||"neutral",view:"front",facing:1,yaw:spec.yaw??.18,secondaryMotion:false,groundShadow:false,headTilt:0,_posed:true};
 drawActor(g,a,c,30,images);g.restore();
 g.save();g.translate(x,y);g.scale(w/300,h/400);g.fillStyle="#384850";g.textBaseline="top";g.font="bold 15px sans-serif";g.fillText(spec.caption||"PHOTOGRAPH",24,337,252);if(spec.detail){g.font="12px sans-serif";g.fillText(spec.detail,24,359,252);}g.restore();
}

function evidenceShots({line,n,primary,other,insert,resource,rhythm}){
 if(!resource||!["document","photo","phone_screen","surveillance"].includes(resource.type)||!insert||line.montage===false||line.cameraSequence||line.actionSequence||line.groupMotion||line.objectActions||line.objectPhysics||line.pairActions)return null;
 const reaction=other?.id||primary;
 const words=line.wordClock||[],pattern=resource.type==='photo'?/^(?:photo|photograph|picture|image)$/i:/^(?:file|folder|document|letter|statement|statements|report|note|paper)$/i;const hits=words.filter(q=>q.confirmed&&pattern.test(q.word));const confirmed=rhythm?.timing==='confirmed_word'&&rhythm.kind==='reveal'?rhythm.cue:hits.length===1?hits[0].frame:null;const detailWords=resource.type==="document"?[resource.title,...(resource.lines||[])].filter(Boolean).join(" ").trim().split(/\s+/).filter(Boolean).length:0;const desired=resource.type==="surveillance"?54:resource.type==="document"?Math.max(36,Math.min(150,Math.ceil(detailWords*30/3))):42;const tail=Math.max(15,Math.min(24,Math.round(n*.20)));const latest=Math.max(15,n-30);const intro=confirmed===null?Math.max(15,Math.min(30,Math.round(n*.23))):Math.max(15,Math.min(latest,confirmed));
 if(n-intro-tail<desired){if(n-intro<30)return null;return [{frames:intro,focus:primary,framing:"medium",follow:true,role:"present_evidence"},{frames:n-intro,focus:insert,graphic:{kind:"object",subject:insert,palette:"paper",evidence:true},role:"evidence_insert"}];}
 return [{frames:intro,focus:primary,framing:"medium",follow:true,role:"present_evidence"},{frames:n-intro-tail,focus:insert,graphic:{kind:"object",subject:insert,palette:"paper",evidence:true},role:"evidence_insert"},{frames:tail,focus:reaction,framing:"portrait",follow:true,role:"evidence_reaction"}];
}
export {faceLayout,documentSVG,photoSVG,phoneScreenSVG,surveillanceSVG,drawEvidenceAsset,evidenceShots};
