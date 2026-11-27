// The authored locations use the same coordinate space as the illustrated cast.
// Each entry defines the background subject, camera mark, actor scale and room motion.
const NOIR_LOCATIONS={
 horror_forest:{name:"Woodland trail",family:"outdoor",aliases:["forest trail","woods","pine forest","woodland trail"],surface:"gravel",ambience:"wind",ground:824,scale:1.54,focus:"trail",mark:[296,522,1.6],motion:{kind:"fog",bounds:[0,497,576,278],amount:.18}},
 horror_cemetery:{name:"Cemetery path",family:"outdoor",aliases:["cemetery","graveyard","burial ground"],surface:"grass",ambience:"wind",ground:810,scale:1.55,focus:"gate",mark:[287,483,1.65],motion:{kind:"fog",bounds:[0,472,576,249],amount:.17}},
 horror_lake_dock:{name:"Lakeside landing",family:"outdoor",aliases:["lake dock","lakeside dock","wooden pier","lake pier"],surface:"wood",ambience:"wind",ground:817,scale:1.55,marks:[172,288,404],focus:"water",mark:[316,448,1.65],motion:{kind:"water",bounds:[0,440,576,196],amount:.21}},
 horror_service_tunnel:{name:"Service tunnel",family:"industrial",aliases:["service tunnel","maintenance tunnel","utility tunnel"],surface:"concrete",ambience:"horror_hall",ground:790,scale:1.67,focus:"doorway",mark:[289,433,1.82],fixture:[289,170],motion:{kind:"dust",bounds:[177,184,221,520],amount:.26}},
 horror_boiler_room:{name:"Boiler room",family:"industrial",aliases:["boiler room","furnace room"],surface:"concrete",ambience:"warehouse",ground:790,scale:1.69,focus:"boiler",mark:[414,414,1.85],fixture:[278,100],pipe:[416,214],motion:{kind:"steam",bounds:[390,232,128,296],amount:.28}},
 horror_storm_drain:{name:"Storm drain",family:"industrial",aliases:["storm drain","drainage tunnel","sewer tunnel"],surface:"concrete",ambience:"rain",ground:791,scale:1.60,marks:[112,171,458],rearX:191,focus:"grate",mark:[288,422,1.75],motion:{kind:"water",bounds:[205,646,162,190],amount:.22}},
 horror_morgue:{name:"Mortuary",family:"institutional",aliases:["morgue","mortuary","autopsy room"],surface:"tile",ambience:"tile",ground:796,scale:1.70,focus:"drawers",mark:[337,392,1.7],fixture:[287,124],motion:{kind:"fixture",bounds:[171,119,233,56],amount:.14}},
 horror_hospital_ward:{name:"Abandoned ward",family:"institutional",aliases:["abandoned hospital ward","hospital ward","abandoned ward"],surface:"tile",ambience:"horror_hall",ground:792,scale:1.70,focus:"bed",mark:[373,501,1.58],fixture:[289,113],motion:{kind:"curtain",bounds:[440,161,87,448],amount:.32}},
 horror_school_hall:{name:"School corridor",family:"institutional",aliases:["school hallway","school corridor","school hall"],surface:"tile",ambience:"horror_hall",ground:791,scale:1.73,focus:"doorway",mark:[289,408,1.75],fixture:[288,102],motion:{kind:"fixture",bounds:[209,94,157,70],amount:.19}},
 horror_archive_vault:{name:"Basement archive",family:"institutional",aliases:["basement archive","archive vault","records vault"],surface:"concrete",ambience:"horror_study",ground:800,scale:1.69,focus:"shelves",mark:[357,399,1.62],fixture:[293,126],motion:{kind:"dust",bounds:[192,145,192,504],amount:.28}},
 horror_motel_room:{name:"Roadside motel room",family:"interior",aliases:["motel room","roadside motel room"],surface:"carpet",ambience:"horror_room",ground:799,scale:1.74,focus:"window",mark:[394,331,1.66],fixture:[102,406],motion:{kind:"passing_light",bounds:[304,165,217,255],amount:.20}},
 horror_cabin:{name:"Woodland cabin",family:"interior",aliases:["abandoned cabin","wooden cabin","cabin"],surface:"wood",ambience:"horror_room",ground:798,scale:1.73,focus:"hearth",mark:[163,479,1.72],fixture:[155,486],motion:{kind:"embers",bounds:[102,429,102,135],amount:.3}},
 horror_chapel:{name:"Empty chapel",family:"interior",aliases:["abandoned chapel","chapel","abandoned church"],surface:"wood",ambience:"horror_hall",ground:811,scale:1.67,focus:"altar",mark:[285,443,1.60],fixture:[356,467],motion:{kind:"dust",bounds:[213,214,158,428],amount:.25}},
 horror_bus_shelter:{name:"Roadside bus shelter",family:"outdoor",aliases:["bus shelter","bus stop","roadside shelter"],surface:"pavement",ambience:"night_street",ground:808,scale:1.60,focus:"shelter",mark:[300,418,1.55],fixture:[294,205],motion:{kind:"passing_light",bounds:[124,243,335,244],amount:.19}},
 horror_funfair:{name:"Closed funfair",family:"outdoor",aliases:["closed funfair","abandoned carnival","abandoned amusement park","funfair"],surface:"pavement",ambience:"wind",ground:805,scale:1.63,focus:"carousel",mark:[287,439,1.58],fixture:[290,351],motion:{kind:"fixture",bounds:[137,335,310,72],amount:.15}},
 horror_greenhouse:{name:"Overgrown greenhouse",family:"interior",aliases:["overgrown greenhouse","abandoned greenhouse","greenhouse"],surface:"concrete",ambience:"rain",ground:795,scale:1.64,focus:"doorway",mark:[286,464,1.64],motion:{kind:"water",bounds:[18,661,541,148],amount:.20}},
 horror_laundry:{name:"Night laundromat",family:"interior",aliases:["laundromat","laundry room","all-night laundry"],surface:"tile",ambience:"office",ground:800,scale:1.68,focus:"washer",mark:[380,454,1.9],fixture:[287,124],motion:{kind:"drum",bounds:[343,415,105,105],amount:.25}},
 horror_underground_garage:{name:"Underground garage",family:"industrial",aliases:["underground garage","underground parking garage"],surface:"concrete",ambience:"warehouse",ground:815,scale:1.64,focus:"ramp",mark:[289,449,1.68],fixture:[289,135],motion:{kind:"fixture",bounds:[195,127,182,65],amount:.15}}
};

function noirLocationCues(text){
 const lead=/\b(?:in|inside|into|at|on|onto|across|along|approaches?|approached|enters?|entered) (?:the |a |an |your |his |her )?/gi;
 const found=new Set(),ranges=[];
 for(const match of text.matchAll(lead)){
  const rest=text.slice(match.index+match[0].length).toLowerCase();
  const options=Object.entries(NOIR_LOCATIONS).flatMap(([id,location])=>location.aliases
    .filter(alias=>rest.startsWith(alias)&&!/^[a-z]/.test(rest.slice(alias.length))).map(alias=>({id,alias})));
  options.sort((a,b)=>b.alias.length-a.alias.length);
  if(options.length){
   const offset=match.index+match[0].length;
   found.add(options[0].id);ranges.push([offset,offset+options[0].alias.length]);
  }
 }
 let remaining=text;
 for(const [start,end] of ranges.sort((a,b)=>b[0]-a[0]))remaining=remaining.slice(0,start)+" ".repeat(end-start)+remaining.slice(end);
 return {ids:[...found],remaining};
}

export {NOIR_LOCATIONS,noirLocationCues};
