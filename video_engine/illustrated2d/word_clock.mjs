function tokens(text){return (String(text).toLowerCase().replace(/[’]/g,"'").match(/[a-z0-9]+(?:['-][a-z0-9]+)*/g)||[]);}

function attachWordRows(input,rows){
 if(!Array.isArray(rows)||!Array.isArray(input.lines))throw Error("Word alignment requires timed lines and words.json rows");
 const used=new Set();
 const lines=input.lines.map((line,i)=>{
 if(line.sequence||(!line.intent&&input.semantic&&/\b(?:and then|then)\b|;/.test(line.text)))throw Error("Word aligned lines must be individually timed before semantic splitting");
 const index=line.narrationRow??(rows.length===input.lines.length?i:null),row=rows[index];
 if(!Number.isInteger(index)||!row||used.has(index)||!Array.isArray(row.words)||!Array.isArray(row.confirmed_indices))throw Error("Missing or reused narration row "+i);used.add(index);
 const direct=new Set(row.confirmed_indices);if([...direct].some(j=>!Number.isInteger(j)||j<0||j>=row.words.length))throw Error("Invalid confirmed word index");
 const expected=tokens(line.text),clock=[],tempo=line.narrationTempo??1,offset=line.narrationOffsetFrames??0;
 if(!Number.isFinite(tempo)||tempo<=0||!Number.isInteger(offset)||offset<0||!Number.isInteger(line.frames)||line.frames<15)throw Error("Invalid narration placement");
 let prev=-1;
 for(const [j,pair] of row.words.entries()){
 if(!Array.isArray(pair)||pair.length!==2||!Number.isFinite(pair[0])||pair[0]<0||pair[0]<prev||typeof pair[1]!=="string")throw Error("Invalid word clock");
 prev=pair[0];const f=offset+Math.round(pair[0]*30/tempo),parts=tokens(pair[1]);
 if(f>=line.frames)throw Error("Word timestamp outside measured sentence");
 // A direct ASR match of a multi-token row does not establish individual onsets.
 for(const word of parts)clock.push({word,frame:f,confirmed:direct.has(j)&&parts.length===1});
 }
 if(clock.length!==expected.length||clock.some((v,j)=>v.word!==expected[j]))throw Error("Narration text differs from alignment at line "+i);
 return {...line,wordClock:clock};
 });
 return {...input,lines};
}

function resolveWordCue(line,spec){
 if(typeof spec==="string")spec={phrase:spec};
 if(!spec||!line.wordClock?.length)throw Error("Word cue requires narration alignment");
 const needle=tokens(spec.phrase),matches=[],c=line.wordClock;
 if(!needle.length)throw Error("Empty word cue");
 for(let i=0;i<=c.length-needle.length;i++)if(needle.every((w,j)=>w===c[i+j].word))matches.push(i);
 const occurrence=spec.occurrence??(matches.length===1?1:null);
 if(!Number.isInteger(occurrence)||occurrence<1||occurrence>matches.length)throw Error("Missing or ambiguous word cue "+spec.phrase);
 const i=matches[occurrence-1];if(!c.slice(i,i+needle.length).every(q=>q.confirmed))throw Error("Unconfirmed word cue "+spec.phrase);
 const f=c[i].frame+(spec.offsetFrames??0);if(!Number.isInteger(f)||f<0||f>=line.frames)throw Error("Word cue outside sentence");
 return f;
}

function timedSounds(line){return (line.wordSounds||[]).map(({word,...event})=>({...event,frame:resolveWordCue(line,word)}));}
export {tokens,attachWordRows,resolveWordCue,timedSounds};
