const PALETTES={"city_day":["#b9d6dc","#94aeb8","#6b8792","#4b6772","#a9b1a5","#687a80"],"city_night":["#253b52","#344d63","#465d70","#3c4d5a","#647078","#39454f"],"suburb":["#c4d9db","#95ada7","#77978c","#617c6f","#a9b19a","#728078"],"country":["#bad7de","#98b9ba","#739b91","#4e7868","#a5b79a","#728382"],"coast":["#bddce1","#8bbbc8","#6da0af","#698c86","#b9bea6","#7b8989"],"industrial":["#abbfc7","#8298a3","#71858d","#526873","#9ca9aa","#64747a"]};
const VEHICLES={"car":{"asset":"prop_car_side","w":340,"h":145,"wheels":[[75,122,10],[274,122,10]],"radius":23},"bus":{"asset":"prop_bus","w":365,"h":185,"wheels":[[77,151,11],[282,151,11]],"radius":23},"train":{"asset":"prop_train_side","w":390,"h":180,"wheels":[[70,151,9],[321,151,9]],"radius":20}};
const WINDOWS={"car_interior":[[84,99,408,324]],"bus_interior":[[37,185,142,285],[227,185,142,285],[417,185,142,285]]};
function sceneryPosition(distance,depth,period){return ((distance*depth%period)+period)%period;}

function travelLayers(spec,stage,first,last,assets,journeys,scope){
 if(!spec)return {layers:[],events:[]};const scene=spec.scene||"city_day",view=spec.view||"exterior",speed=spec.speed??80;
 if(!PALETTES[scene]||!["exterior","interior"].includes(view)||!Number.isFinite(speed)||Math.abs(speed)>500)throw Error("Invalid travel scenery");
 const key=scope+":"+(spec.id||"default"),distance=spec.distance??journeys.get(key)??0;
 if(!Number.isFinite(distance))throw Error("Invalid travel distance");
 const windows=view==="interior"?WINDOWS[stage]:[[0,0,576,1024]];
 if(!windows)throw Error("Travel interior needs car or bus stage");
 journeys.set(key,distance+speed*(last-first+1)/30);
 const layers=[{id:"travel_scenery",type:"travel_scenery",x:0,y:0,w:576,h:1024,depth:-9,scene,view,windows,from:first,to:last,distance,speed}],events=[];
 for(const [i,v] of (spec.vehicles||[]).entries()){
 const model=VEHICLES[v.kind],keys=v.route;if(!model||!assets[model.asset]||view!=="exterior")throw Error("Unknown travel vehicle");
 if(!Array.isArray(keys)||keys.length<2||keys[0].frame!==0||keys.at(-1).frame!==last-first||keys.some((q,j)=>!Number.isInteger(q.frame)||j&&q.frame<=keys[j-1].frame||![q.x,q.y,q.scale].every(Number.isFinite)||q.scale<=0||q.scale>3))throw Error("Invalid vehicle route");
 let roll=0;const tracks={x:[],y:[],scale:[],wheelAngle:[],direction:[]};
 keys.forEach((q,j)=>{if(j)roll+=(q.x-keys[j-1].x)/(model.radius*(q.scale+keys[j-1].scale)/2);const next=keys[j+1],prev=keys[j-1],direction=(next?next.x-q.x:q.x-prev.x)<0?-1:1;for(const [k,value] of Object.entries({x:q.x,y:q.y,scale:q.scale,wheelAngle:roll,direction}))tracks[k].push({f:first+q.frame,v:value,ease:k==="direction"?"hold":q.ease||"linear"});});
 const id=v.id||"travel_vehicle_"+i;layers.push({id,type:"travel_vehicle",asset:model.asset,kind:v.kind,x:keys[0].x,y:keys[0].y,w:model.w,h:model.h,scale:keys[0].scale,depth:v.depth??-1,tracks});
 if(v.startSound)events.push({type:v.kind==="train"?"train_roll":"engine_start",frame:first,source:id,gain:.65});if(v.stopSound)events.push({type:"brake",frame:Math.max(first,last-5),source:id,gain:.5});
 }return {layers,events};
}

function drawTravelScenery(g,l,f){
 const [sky,far,mid,near,ground,road]=PALETTES[l.scene],distance=l.distance+(f-l.from)*l.speed/30,night=l.scene==="city_night",city=l.scene.startsWith("city")||l.scene==="industrial";
 const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
 const poly=(pts,c)=>{g.beginPath();pts.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.closePath();g.fillStyle=c;g.fill();};
 const circle=(x,y,r,c)=>{g.beginPath();g.ellipse(x,y,r,r,0,0,Math.PI*2);g.fillStyle=c;g.fill();};
 // All windows share one virtual view; geometry never appears over pillars.
 g.save();g.beginPath();for(const q of l.windows)g.rect(...q);g.clip();
 if(l.view==="interior"){const top=Math.min(...l.windows.map(q=>q[1])),bottom=Math.max(...l.windows.map(q=>q[1]+q[3]));g.translate(0,top);g.scale(1,(bottom-top)/1024);}
 const grad=g.createLinearGradient(0,0,0,680);grad.addColorStop(0,sky);grad.addColorStop(1,far);g.fillStyle=grad;g.fillRect(0,0,576,1024);
 circle(440,135,night?35:47,night?"#d5e3e4":"#f7e6b8");
 const tile=(period,depth,fn)=>{const shift=distance*depth,base=Math.floor(shift/period),off=sceneryPosition(distance,depth,period);for(let i=-2;i<Math.ceil(576/period)+2;i++)fn(i*period-off,i+base);};
 tile(168,.14,(x)=>poly([[x,480],[x+55,225],[x+112,375],[x+168,270],[x+220,480]],far));
 rect(0,480,576,544,ground);
 tile(112,.42,(x,i)=>{if(city||l.scene==="suburb"){const bh=(l.scene==="suburb"?80:155)+((i%3+3)%3)*38;rect(x,570-bh,94,bh,mid);if(l.scene==="suburb")poly([[x-5,570-bh],[x+47,535-bh],[x+99,570-bh]],near);for(let j=0;j<6;j++)rect(x+13+(j%3)*25,590-bh+Math.floor(j/3)*35,13,22,night&&j%2?"#e2c18a":"#c3d4d4");}else if(l.scene==="coast"){rect(x,492,112,65,"#76a8b6");poly([[x,552],[x+55,510],[x+112,552]],mid);}else{circle(x+30,505,55,mid);rect(x+26,505,8,70,near);}});
 rect(0,640,576,384,road);rect(0,646,576,4,"#d5d4c2");rect(0,956,576,4,"#d5d4c2");
 tile(112,1,x=>rect(x,804,60,6,"#e7dfc3"));
 tile(180,1.35,x=>{if(city){rect(x,542,7,105,near);rect(x,539,35,5,near);if(night)circle(x+30,546,7,"#efd29c");}else{rect(x,528,12,126,near);circle(x+6,522,45,near);}});
 g.restore();
}

function drawTravelVehicle(g,l,img){
 const model=VEHICLES[l.kind],s=l.scale??1,d=l.direction===-1?-1:1;
 g.save();g.translate(l.x,l.y);g.scale(s*d,s);const moving=l.tracks?.wheelAngle?.length>1,roll=l.wheelAngle||0;const ground=Math.max(...model.wheels.map(q=>q[1]))-model.h+model.radius;g.save();g.beginPath();g.ellipse(0,ground+3,model.w*.44,Math.max(4,model.radius*.23),0,0,Math.PI*2);g.fillStyle="rgba(24,35,43,.24)";g.fill();g.restore();g.drawImage(img,-model.w/2,-model.h,model.w,model.h);
 for(const [x,y,r] of model.wheels){g.save();g.translate(x-model.w/2,y-model.h);g.rotate((l.wheelAngle||0)*d);g.strokeStyle="#53656b";g.lineWidth=2;for(let i=0;i<4;i++){g.rotate(Math.PI/2);g.beginPath();g.moveTo(0,0);g.lineTo(r-1,0);g.stroke();}g.restore();}
 g.restore();
}
export {PALETTES,VEHICLES,sceneryPosition,travelLayers,drawTravelScenery,drawTravelVehicle};
