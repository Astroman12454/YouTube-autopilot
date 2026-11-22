/**
 * Purely fictional, non-publishable layout smoke fixtures for Remotion.
 * No case details, real persons, historic facts, or downloaded media.
 * The production payload is validated separately by Python test cases.
 */
const fs = require("node:fs");
const out = process.env.ORYNAX_SMOKE_DIR || "/tmp/orynax-narrative-smoke";
fs.mkdirSync(out,{recursive:true});

const n = (id,kind,meta={})=>({
  id,kind,claim_id:"synthetic_test_"+id,
  label:"SYNTHETIC LAYOUT TEST FACT "+id,meta
});
const rel = (from,to,type,extra={})=>({
  from,to,type,claim_id:"synthetic_relation",
  label:"Synthetic test relation (not a real claim)", ...extra
});
const samples={
  timeline_build:{nodes:[n("a","event",{date_label:"TEST YEAR A",order:0}),
                         n("b","event",{date_label:"TEST YEAR B",order:1}),
                         n("c","event",{date_label:"TEST YEAR C",order:2})]},
  map_route:{nodes:[n("a","place",{place_label:"DEMO LOCATION A"}),
                    n("b","place",{place_label:"DEMO LOCATION B"})],
             relations:[rel("a","b","route_to")],draw_route:true},
  document_reveal:{nodes:[n("a","document",{document_type:"FICTIONAL TEST DOCUMENT"})]},
  call_trace:{nodes:[n("a","communication",{channel:"telephone"})]},
  object_reveal:{nodes:[n("a","physical_object",{object_kind:"key"})]},
  layout_explain:{nodes:[n("a","layout_room"),n("b","layout_room")],
                  relations:[rel("a","b","spatial_relation")]},
  real_connection_board:{nodes:[n("a","document"),n("b","event")],
                         relations:[rel("a","b","message_about")]},
  contradiction_compare:{nodes:[n("a","statement"),n("b","statement")],
                         relations:[rel("a","b","contradicts",{topic:"FICTIONAL DISAGREEMENT"})]},
  media_escalation:{nodes:[
    n("a","coverage",{publication:"DEMO PRESS ONE",date_label:"1901",order:0}),
    n("b","coverage",{publication:"DEMO PRESS TWO",date_label:"1902",order:1})]},
  unsolved_questions:{nodes:[n("a","unknown"),n("b","unknown")]}
};
for(const [module,value] of Object.entries(samples)){
  const props={
    duration_s:4.6,shot_type:"evidence_board",evidence_family:"case_file",
    hook:false,mood:"dread",title:"FICTIONAL VISUAL TEST",
    narrative_v2:{
      version:2,module,objective:"test",idea:"FICTIONAL TEST: NO REAL HISTORICAL CLAIMS",
      nodes:value.nodes,relations:value.relations||[],draw_route:Boolean(value.draw_route),
      disclosure:"ILLUSTRATIVE · SYNTHETIC TEST FRAMES · NOT A CASE"
    }
  };
  fs.writeFileSync(out+"/"+module+".json",JSON.stringify(props));
}
console.log("Prepared",Object.keys(samples).length,"non-publishable evidence motion smoke fixtures in",out);
