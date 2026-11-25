/**
 * Planos 2D de investigación (inspirados en la guía MIT "cartoon-explainer-by-kaz", reimplementados):
 * - evidence_board: tablón de corcho con notas, sellos e hilo rojo.
 * - title_card: fondo negro con una línea en cursiva que se escribe letra a letra.
 * Todo texto en pantalla debe estar respaldado por un claim_id del storyboard (lo valida el motor).
 */
import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { GradeOverlay, gradeFilter } from "./Grade";
import { HookTitle } from "./HookTitle";
import { EvidenceCaseFile } from "./EvidenceCaseFile";
import { EvidenceMap, EvidenceNewspaper, EvidencePerson } from "./EvidenceSpecials";
import { EvidenceDuo } from "./EvidenceDuo";
import { EvidenceTriptych } from "./EvidenceTriptych";
import { NarrativeEvidence, NarrativeEvidenceData } from "./NarrativeEvidence";
import {editorialIndex} from "./EditorialCuts";

export type BoardItem = { type: "note" | "document" | "stamp" | "photo_placeholder"; text: string };
export type Board2DProps = {
  duration_s: number;
  editorial_cuts?: number[];
  shot_type: "evidence_board" | "title_card" | "document" | "calendar" | "map" | "timeline";
  points?: { label: string; x: number; y: number }[];   // map: posiciones normalizadas 0–1
  route?: number[];                                     // map: orden de los puntos a unir
  events?: { date: string; text: string }[];            // timeline
  lines?: string[];          // document: líneas mecanografiadas
  type_reveal?: boolean;     // legacy direct-preview compatibility
  legacy_typing?: {text:string;keys:{frame:number;index:number}[]};
  display_mode?: "survivor_status";  // sourced victim/survivor outcome infographic, no faux portraits
  stamp?: string | null;     // document: sello
  date?: { month: string; day: string; year: string } | null;  // calendar
  title?: string | null;
  items?: BoardItem[];
  links?: [number, number][];
  text?: string | null;
  lower_third?: string | null;
  hook?: boolean;
  mood?: string;
  hook_text?: string | null;
  evidence_family?: "case_file" | "evidence_board" | "evidence_duo" | "evidence_triptych" | "timeline" | "map_pins" | "archive_newspaper" | "person_sheet";
  person?: {name: string; role?: string; date?: string; place?: string};
  article_style?: string;
  layout_variant?: number;
  layout_seed?: number;
  hero_index?: number;
  layout_positions?: number[][];
  narrative_v2?: NarrativeEvidenceData;
};

export const defaultBoardProps: Board2DProps = {
  duration_s: 8,
  shot_type: "evidence_board",
  title: "July 19–21, 1958",
  items: [
    { type: "note", text: "4 victims" },
    { type: "document", text: "Lope de Rueda St." },
    { type: "photo_placeholder", text: "Shop" },
    { type: "stamp", text: "PAWNED" },
  ],
  links: [[0, 1], [1, 2], [2, 3]],
  lower_third: null,
};

const HAND = "'DejaVu Sans', sans-serif";
const POS = [ [120, 470], [560, 600], [150, 860], [300, 1560], [560, 1180], [560, 860] ];

/** Tamaño de letra para que un texto quepa en `width` px sin cortar palabras (DejaVu ≈ 0,58 em/carácter, cursiva). */
export function fitFont(text: string, width: number, max: number, min = 28): number {
  const longest = Math.max(...(text || "").split(/\s+/).map((w) => w.length), 1);
  const byWord = Math.floor(width / (longest * 0.6));
  const byLen = (text || "").length > 60 ? max * 0.7 : (text || "").length > 36 ? max * 0.82 : max;
  return Math.max(min, Math.min(max, byWord, Math.floor(byLen)));
}

/** Pictogramas ilustrados (tinta ORYNAX) que sustituyen a la antigua "foto" gris vacía. Se eligen por palabras clave. */
const PICTO_KEYS: [RegExp, string][] = [
  // Specific, explicitly documented forensic objects take priority over
  // generic terms such as "evidence", "file" or "records".
  [/\b(?:fingerprints?|finger[- ]?marks?)\b/i, "fingerprint"],
  [/\b(?:footprints?|shoeprints?|bootprints?|shoe[- ]?marks?|boot[- ]?marks?)\b/i, "footprint"],
  [/\b(?:key|keys|keyring|house key|door key)\b/i, "key"],
  [/\b(?:clock|watch|pocket watch|timepiece)\b/i, "clock"],
  [/\b(?:letters?|envelopes?|postcards?|telegrams?)\b/i, "letter"],
  [/\b(?:farmhouse|house|cottage|barn|residence|homestead|cabin)\b/i, "house"],
  [/\b(?:gloves?|handprints?)\b/i, "glove"],
  [/\b(?:flashlight|torch|lantern)\b/i, "flashlight"],
  // Other already-supported concrete objects; match whole words so
  // "scar" never becomes "car" and "cartridge" never becomes "car".
  [/\b(?:bottles?|capsules?|medicine|pills?|cyanide)\b/i, "bottle"],
  [/\b(?:cash|money|dollars?|ransom|bills?|funds?|investor|ponzi)\b|\$/i, "cash"],
  [/\b(?:frames?|paintings?|artwork|museum|rembrandt|vermeer)\b/i, "frame"],
  [/\b(?:ladders?)\b/i, "ladder"],
  [/\b(?:raft|rafts|boats?|bay|water|island)\b/i, "raft"],
  [/\b(?:radio|shortwave|transmitter|signal)\b/i, "radio"],
  [/\b(?:camera|film|surveillance|mirror)\b/i, "camera"],
  [/\b(?:car|cars|vehicle|automobile|sedan|motorcar|getaway car)\b/i, "car"],
  [/\b(?:badge|agent|fbi|police|g-men)\b/i, "badge"],
  [/\b(?:court|trial|verdict|sentence|convict|jury|judge)\b/i, "gavel"],
  [/\b(?:jail|prison|cell|escape|bars|alcatraz)\b/i, "bars"],
  [/\b(?:computer|virus|worm|code|email|network)\b/i, "computer"],
  [/\b(?:theater|theatre|cinema|movie)\b/i, "theater"],
  [/\b(?:head|dummy|decoy)\b/i, "head"],
  [/\b(?:suit|stain|cleaner)\b/i, "suit"],
  // Last-resort generic cartons only if the source literally mentions them;
  // otherwise use a neutral illustrated dossier rather than inventing props.
  [/\b(?:box|boxes|crate|crates)\b/i, "boxes"],
];
export function pictoFor(text: string): string | null {
  for (const [re, k] of PICTO_KEYS) if (re.test(text || "")) return k;
  return null;
}
const INKC = "#1d1a17";
export const Pictogram: React.FC<{ kind: string }> = ({ kind }) => {
  const st = { stroke: INKC, strokeWidth: 6, strokeLinejoin: "round" as const };
  const g: Record<string, React.ReactNode> = {
    bottle: <g {...st}><rect x={110} y={70} width={80} height={36} fill="#f4f1ea" /><rect x={92} y={104} width={116} height={150} rx={16} fill="#c86a2a" /><rect x={104} y={150} width={92} height={56} fill="#f4f1ea" /></g>,
    cash: <g {...st}>{[0, 1, 2].map((i) => <g key={i} transform={`translate(${40 + i * 18} ${80 + i * 34}) rotate(${-8 + i * 6})`}><rect width={200} height={92} rx={6} fill="#a9b996" /><circle cx={100} cy={46} r={24} fill="#cfd9bf" /></g>)}</g>,
    frame: <g {...st}><rect x={50} y={50} width={200} height={220} fill="#d8b465" /><rect x={76} y={76} width={148} height={168} fill="#3a3328" /></g>,
    ladder: <g {...st} fill="#a07a4c"><rect x={90} y={30} width={18} height={250} transform="rotate(-8 99 155)" /><rect x={190} y={30} width={18} height={250} transform="rotate(-8 199 155)" />{[0, 1, 2, 3, 4].map((i) => <rect key={i} x={92} y={60 + i * 48} width={110} height={12} />)}</g>,
    raft: <g {...st}><path d="M 20 230 Q 150 270 280 230" fill="none" stroke="#3d6d8a" strokeWidth={10} /><ellipse cx={150} cy={190} rx={120} ry={30} fill="#d4a63a" /><ellipse cx={150} cy={180} rx={96} ry={18} fill="#e8c35a" /></g>,
    radio: <g {...st}><rect x={50} y={110} width={200} height={140} rx={18} fill="#7a5233" /><circle cx={110} cy={180} r={36} fill="#d8c9a3" /><rect x={170} y={150} width={50} height={60} fill="#3a2a1a" /><line x1={200} y1={110} x2={240} y2={40} /></g>,
    camera: <g {...st}><rect x={60} y={110} width={180} height={110} rx={12} fill="#3a3a3a" /><circle cx={150} cy={165} r={38} fill="#8aa0b0" /><rect x={90} y={86} width={60} height={28} fill="#3a3a3a" /><line x1={150} y1={220} x2={110} y2={290} /><line x1={150} y1={220} x2={190} y2={290} /></g>,
    car: <g {...st}><path d="M 30 220 L 30 170 Q 50 150 90 146 L 120 100 L 200 100 L 230 146 Q 270 150 280 170 L 280 220 Z" fill="#3b4250" /><circle cx={90} cy={222} r={28} fill="#111" /><circle cx={220} cy={222} r={28} fill="#111" /></g>,
    badge: <g {...st}><path d="M 150 40 L 240 80 L 220 200 L 150 260 L 80 200 L 60 80 Z" fill="#c9a24f" /><circle cx={150} cy={145} r={40} fill="#e8d08a" /></g>,
    gavel: <g {...st}><rect x={70} y={80} width={130} height={56} rx={10} fill="#7a5233" transform="rotate(-25 135 108)" /><rect x={140} y={120} width={20} height={150} fill="#5a3a20" transform="rotate(-25 150 195)" /><rect x={60} y={250} width={180} height={24} fill="#5a3a20" /></g>,
    bars: <g {...st}><rect x={40} y={40} width={220} height={240} fill="#2c3036" />{[0, 1, 2, 3, 4].map((i) => <rect key={i} x={60 + i * 44} y={40} width={14} height={240} fill="#9aa0a6" />)}</g>,
    computer: <g {...st}><rect x={50} y={60} width={200} height={150} rx={14} fill="#d9d4c4" /><rect x={72} y={80} width={156} height={104} fill="#2d4a3a" /><rect x={40} y={226} width={220} height={34} fill="#cfc9b8" /></g>,
    boxes: <g {...st}><rect x={40} y={150} width={130} height={110} fill="#b38f5a" /><rect x={150} y={170} width={110} height={90} fill="#a07a4c" /><rect x={80} y={70} width={120} height={84} fill="#c49d68" /></g>,
    theater: <g {...st}><rect x={40} y={120} width={220} height={150} fill="#5a2a24" /><rect x={30} y={60} width={240} height={70} fill="#2a2420" />{[0, 1, 2, 3, 4, 5].map((i) => <circle key={i} cx={56 + i * 38} cy={95} r={9} fill="#ffd46a" />)}</g>,
    head: <g {...st}><ellipse cx={150} cy={150} rx={70} ry={86} fill="#e2c3a0" /><path d="M 80 120 Q 150 40 220 120" fill="#6a4a30" /><rect x={60} y={230} width={180} height={40} fill="#ece6da" /></g>,
    suit: <g {...st}><path d="M 70 60 L 150 100 L 230 60 L 260 270 L 40 270 Z" fill="#9aa0a6" /><path d="M 150 100 L 120 180 L 150 270 L 180 180 Z" fill="#7a8086" /><circle cx={190} cy={200} r={10} fill="#6b2a22" stroke="none" /></g>,
    // No object inferred when a sourced clue has no recognizable visual keyword.
    generic: <g {...st} fill="#e5dcca">
      <path d="M70 42H192L235 85V259H70Z"/>
      <path d="M192 42V85H235" fill="#cbbda8"/>
      <path d="M93 125H211M93 154H207M93 184H194M93 213H170" stroke="#81776b" strokeWidth={7}/>
      <circle cx={219} cy={234} r={32} fill="none" stroke="#a04434" strokeWidth={8}/>
    </g>,
    fingerprint: <g fill="none" stroke="#3d342b" strokeWidth={8} strokeLinecap="round">
      <path d="M70 148 C64 82 106 48 150 48 C203 48 238 94 231 150"/>
      <path d="M92 161 C82 104 111 75 151 75 C189 75 213 110 210 158"/>
      <path d="M116 180 C105 130 119 101 151 101 C182 101 187 129 184 170"/>
      <path d="M144 203 C136 171 134 127 154 127 C173 127 159 194 180 223"/>
      <path d="M81 187 C83 213 94 239 119 256 M203 192 C209 223 220 238 234 248"/>
      <path d="M111 209 C121 237 133 254 151 268 M172 244 C176 253 185 262 192 267"/>
    </g>,
    footprint: <g fill="#3c3835" stroke="none">
      <path d="M115 110 C75 107 64 160 75 210 C87 263 152 264 169 218 C184 172 160 117 115 110Z"/>
      <ellipse cx={66} cy={91} rx={18} ry={25} transform="rotate(-24 66 91)"/>
      <ellipse cx={99} cy={70} rx={17} ry={24} transform="rotate(-8 99 70)"/>
      <ellipse cx={134} cy={68} rx={15} ry={21} transform="rotate(8 134 68)"/>
      <ellipse cx={165} cy={80} rx={13} ry={18} transform="rotate(23 165 80)"/>
    </g>,
    key: <g {...st} fill="#b79964">
      <circle cx={96} cy={104} r={45}/><circle cx={96} cy={104} r={20} fill="#efe6d2"/>
      <path d="M128 136 L235 245 L257 225 L238 206 L255 190 L238 172 L221 190 L152 115Z"/>
    </g>,
    clock: <g {...st}>
      <circle cx={150} cy={150} r={111} fill="#e6dbc6"/>
      <circle cx={150} cy={150} r={87} fill="none" stroke="#8e7756" strokeWidth={4}/>
      <path d="M150 80V150L203 180" fill="none" stroke="#332c26" strokeWidth={12} strokeLinecap="round"/>
      <circle cx={150} cy={150} r={9} fill="#332c26"/>
    </g>,
    letter: <g {...st}>
      <rect x={35} y={75} width={230} height={153} rx={9} fill="#efe7d5"/>
      <path d="M35 85L150 163L265 85M35 225L110 162M265 225L190 162" fill="none" stroke="#8e7355"/>
      <circle cx={150} cy={174} r={17} fill="#a43d32" stroke="none"/>
    </g>,
    house: <g {...st}>
      <path d="M40 135L150 49L260 135" fill="none" stroke="#5b4030" strokeWidth={16} strokeLinecap="round"/>
      <path d="M68 126V262H232V126L150 70Z" fill="#cbb797"/>
      <rect x={129} y={177} width={45} height={85} fill="#655044"/>
      <rect x={82} y={148} width={38} height={41} fill="#526673"/>
      <rect x={183} y={148} width={38} height={41} fill="#526673"/>
    </g>,
    glove: <g {...st}>
      <path d="M85 257L67 145Q61 123 78 118Q95 112 103 131L115 163L103 68Q100 45 117 43Q135 42 140 66L154 145L151 55Q153 35 170 36Q186 39 187 57L191 150L198 86Q205 68 219 73Q235 77 231 98L218 199Q211 243 184 264Z" fill="#b9aa89"/>
    </g>,
    flashlight: <g {...st}>
      <path d="M84 88L157 70L193 107L167 132L211 221L172 243L122 153L91 151Z" fill="#737e83"/>
      <path d="M190 94L262 58L244 144Z" fill="#e6c66e" opacity={0.55} stroke="none"/>
      <rect x={89} y={78} width={80} height={58} rx={9} fill="#b4b9ba" transform="rotate(-15 129 107)"/>
    </g>,
  };
  return <svg width={300} height={300} viewBox="0 0 300 300">{g[kind] ?? g.generic}</svg>;
};

const Item: React.FC<{ it: BoardItem; i: number; appear: number; at?: number[]; hero?: boolean; compact?: boolean }> = ({ it, i, appear, at, hero, compact }) => {
  const [x, y] = at ?? POS[i % POS.length];
  const rot = ((i * 37) % 9) - 4;
  const base: React.CSSProperties = {
    position: "absolute", left: x, top: y, transform: `rotate(${rot}deg) scale(${appear})`, opacity: Math.min(1, appear * 1.3),
    fontFamily: HAND, fontStyle: "italic", boxShadow: hero ? "0 18px 44px rgba(0,0,0,.60)" : "0 10px 24px rgba(0,0,0,.45)",
  };
  if (it.type === "stamp") {
    return <div style={{ ...base, left: x, maxWidth: compact ? 270 : 395, boxSizing: "border-box",
      border: "8px solid #b3261e", color: "#b3261e", padding: compact ? "10px 12px" : "12px 20px",
      fontSize: fitFont(it.text, compact ? 220 : 335, compact ? 34 : 50), whiteSpace: "nowrap",
      fontWeight: 800, fontStyle: "normal", letterSpacing: 6, boxShadow: "none", background: "rgba(255,255,255,.06)" }}>{it.text}</div>;
  }
  if (it.type === "photo_placeholder") {
    // antes: rectángulo gris vacío ("foto" sin contenido). Ahora: pictograma ilustrado del objeto mencionado.
    return <div style={{ ...base, background: "#f4f1ea", padding: compact ? "12px 12px 50px" : "18px 18px 76px", width: compact ? 280 : 320 }}>
      <div style={{ height: compact ? 170 : 250, background: "radial-gradient(circle at 50% 40%, #efe6d2, #cdbf9f)", display: "flex", justifyContent: "center", alignItems: "center" }}>
        <div style={{ transform: `scale(${compact ? 0.55 : 0.8})` }}><Pictogram kind={pictoFor(it.text) ?? "generic"} /></div>
      </div>
      <div style={{position: "absolute", top: compact ? 16 : 23, left: 20, zIndex: 2, fontFamily: "'DejaVu Sans Mono',monospace", fontSize: compact ? 12 : 15, letterSpacing: 1.5, fontWeight: 800, color: "#6f4b40", background: "rgba(244,241,234,.9)", padding: "4px 6px"}}>EDITORIAL ILLUSTRATION</div>
      <div style={{ position: "absolute", bottom: 16, left: 0, right: 0, textAlign: "center", fontSize: fitFont(it.text, compact ? 245 : 290, 28, 20), color: "#222", padding: "0 8px" }}>{it.text}</div>
    </div>;
  }
  const bg = it.type === "note" ? "#f3d36b" : "#efe9dc";
  return <div style={{ ...base, background: bg, padding: compact ? "18px 22px" : "26px 30px", maxWidth: compact ? 280 : 400, fontSize: fitFont(it.text, compact ? 240 : 340, compact ? 38 : 50), color: "#1b1b1b", lineHeight: 1.15 }}>{it.text}</div>;
};

const Board2DInner: React.FC<Board2DProps> = (props) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const p = frame / Math.max(durationInFrames - 1, 1);
  const zoom = 1 + 0.05 * p;

  // Fully animated, source-validated narrative evidence has priority over
  // legacy decorative boards. This payload is constructed by Python's source
  // gate, never inferred from an untrusted numeric board.links array.
  if (props.narrative_v2?.version === 2)
    return <NarrativeEvidence data={props.narrative_v2} duration_s={props.duration_s} />;
  // A four-person outcome is an EXPLANATION, not four recycled sticky notes.
  // This is opt-in and reads only the explicitly supplied, source-checked
  // items. Never invent names, likenesses, who was where or a culprit.
  if (props.display_mode === "survivor_status" && props.shot_type === "evidence_board"
      && props.items?.length === 4
      && props.items.filter(x => /died|killed|survived/i.test(x.text)).length === 4) {
    const outcomes = props.items;
    const beatGap = Math.max(7, Math.min(15,
      Math.floor(durationInFrames / Math.max(5, outcomes.length + 3))));
    const countDied = outcomes.filter(x => /died|killed/i.test(x.text)).length;
    const countSurvived = outcomes.filter(x => /survived/i.test(x.text)).length;
    return <AbsoluteFill style={{background:"radial-gradient(ellipse at 52% 43%,#254451,#0b1824 75%)",
      overflow:"hidden",fontFamily:HAND,color:"#eee6d8"}}>
      <AbsoluteFill style={{opacity:.12,backgroundImage:
        "repeating-linear-gradient(0deg,transparent 0 86px,#a5ccd3 88px 90px)"}}/>
      <div style={{position:"absolute",top:125,left:88,fontSize:24,letterSpacing:4,
        fontWeight:800,color:"#80c4c2"}}>ORYNAX / CASE OUTCOMES</div>
      <div style={{position:"absolute",top:220,left:84,right:84,fontSize:70,
        fontWeight:900,lineHeight:1.06,textTransform:"uppercase"}}>{props.title||"FOUR CAMPERS"}</div>
      <div style={{position:"absolute",left:90,top:330,width:900,height:4,
        background:"#caa16f"}}/>
      <div style={{position:"absolute",left:88,right:88,top:382,padding:"24px 18px",
        border:"2px solid #41606c",background:"#142e3a",borderRadius:22,
        textAlign:"center",fontSize:44,fontWeight:900}}>
        <span style={{color:"#ed9584"}}>{countDied} DIED</span>
        <span style={{color:"#668a8f",padding:"0 26px"}}> / </span>
        <span style={{color:"#80d2be"}}>{countSurvived} SURVIVED</span>
      </div>
      <svg viewBox="0 0 1080 1920" width="1080" height="1920"
        style={{position:"absolute",inset:0,pointerEvents:"none"}}>
        <path d="M 540 505 V 553 M 310 553 H 770 M 310 553 V 603 M 770 553 V 603"
          fill="none" stroke="#c6a16f" strokeWidth={7} opacity={.72}
          strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M 540 553 V 1000 M 310 1000 H 770 M 310 1000 V 1030 M 770 1000 V 1030"
          fill="none" stroke="#c6a16f" strokeWidth={5} opacity={.22}
          strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
      {outcomes.map((item,idx)=>{
        const isSurvivor=/survived/i.test(item.text);
        const accent=isSurvivor?"#78cbb5":"#d47b75";
        const on=Math.max(0,Math.min(1,spring({frame:frame-5-idx*beatGap,
          fps,config:{damping:14,stiffness:140}})));
        const left=idx%2===0?86:554, top=idx<2?617:1070;
        return <div key={idx} style={{position:"absolute",left,top,width:442,height:408,
          border:"4px solid "+accent,borderRadius:25,boxSizing:"border-box",
          boxShadow:"0 14px 45px #0008",background:isSurvivor?"#173c3c":"#39282d",
          opacity:on,transform:`translateY(${(1-on)*45}px) scale(${.93+.07*on})`,
          display:"flex",flexDirection:"column",alignItems:"center"}}>
          <div style={{fontSize:23,fontWeight:800,letterSpacing:3,color:"#e9dfd1",
            marginTop:26}}>ANONYMOUS CAMPER</div>
          <svg width="190" height="190" viewBox="0 0 190 190"
            style={{marginTop:14}}>
            <circle cx="95" cy="63" r="44" fill="#b6b9b3" stroke="#101f27" strokeWidth="7"/>
            <path d="M 18 187 Q 20 119 95 121 Q 170 119 172 187 Z"
              fill="#a2a9a5" stroke="#101f27" strokeWidth="7"/>
            <circle cx="95" cy="95" r="85" fill="none" stroke={accent}
              strokeWidth="6" opacity={.3}/>
          </svg>
          <div style={{fontSize:45,fontWeight:950,lineHeight:1.06,
            color:accent,letterSpacing:1,textAlign:"center",marginTop:15}}>
            {isSurvivor?"SURVIVED":"DIED"}
          </div>
          <div style={{fontFamily:"'DejaVu Sans Mono',monospace",fontSize:20,
            color:"#b3c3c1",marginTop:8}}>{item.text.split(":")[0]}</div>
        </div>;
      })}
      <div style={{position:"absolute",left:95,right:95,top:1586,
        borderTop:"2px solid #476876",paddingTop:42,textAlign:"center",
        fontFamily:"'DejaVu Sans Mono',monospace",letterSpacing:1,
        fontSize:24,color:"#c6d0cf"}}>SOURCE-BACKED OUTCOMES • ILLUSTRATIVE ICONS</div>
      <div style={{position:"absolute",left:92,right:92,bottom:102,
        textAlign:"center",fontSize:19,letterSpacing:2,
        color:"#95aeb3"}}>NOT IDENTIFIABLE PORTRAITS · NOT ORIGINAL EVIDENCE</div>
    </AbsoluteFill>;
  }
  if (props.evidence_family === "map_pins") return <EvidenceMap {...props} />;
  if (props.evidence_family === "archive_newspaper") return <EvidenceNewspaper {...props} />;
  if (props.evidence_family === "person_sheet") return <EvidencePerson {...props} />;
  if (props.evidence_family === "evidence_duo") return <EvidenceDuo {...props} />;
  if (props.evidence_family === "evidence_triptych") return <EvidenceTriptych {...props} />;

  if (props.shot_type === "map") {
    const pts = (props.points ?? []).slice(0, 6);
    const route = (props.route ?? []).filter((i) => Number.isInteger(i) && i >= 0 && i < pts.length); // no inferred route
    const MX = (x: number) => 110 + x * 860;
    const MY = (y: number) => 420 + y * 1000;
    const prog = interpolate(frame, [0, durationInFrames * 0.6], [0.15, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    const segs = route.slice(1).map((b, k) => [route[k], b]);
    const lens = segs.map(([a, b]) => Math.hypot(MX(pts[b].x) - MX(pts[a].x), MY(pts[b].y) - MY(pts[a].y)));
    const totalLen = lens.reduce((x, y) => x + y, 0) || 1;
    let left = prog * totalLen;
    const rng = (i: number) => ((Math.sin(i * 91.7) * 43758.5) % 1 + 1) % 1;
    return (
      <AbsoluteFill style={{ background: "#e9dfc6" }}>
        <svg width={1080} height={1920} style={{ transform: `scale(${zoom})` }}>
          <defs><filter id="mg"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={3} /><feColorMatrix type="saturate" values="0" /></filter></defs>
          {/* agua y tierra genéricas, sin pretender ser un mapa real */}
          <path d="M 0 1500 Q 300 1380 520 1460 T 1080 1400 L 1080 1920 L 0 1920 Z" fill="#b9cdd0" />
          {Array.from({ length: 16 }).map((_, i) => <line key={`h${i}`} x1={0} y1={300 + i * 80 + rng(i) * 30} x2={1080} y2={290 + i * 80 + rng(i + 50) * 40} stroke="#cdbf9f" strokeWidth={i % 4 ? 3 : 7} />)}
          {Array.from({ length: 12 }).map((_, i) => <line key={`v${i}`} x1={60 + i * 90 + rng(i + 9) * 20} y1={250} x2={40 + i * 90 + rng(i + 19) * 40} y2={1480} stroke="#cdbf9f" strokeWidth={i % 3 ? 3 : 7} />)}
          {Array.from({ length: 9 }).map((_, i) => <rect key={`b${i}`} x={80 + rng(i + 3) * 850} y={350 + rng(i + 7) * 1000} width={70 + rng(i) * 90} height={50 + rng(i + 1) * 70} fill="#bfd0a5" opacity={0.6} />)}
          {/* ruta */}
          {segs.map(([a, b], k) => {
            const take = Math.max(0, Math.min(1, left / (lens[k] || 1)));
            left -= lens[k];
            const x1 = MX(pts[a].x), y1 = MY(pts[a].y), x2 = MX(pts[b].x), y2 = MY(pts[b].y);
            return <line key={k} x1={x1} y1={y1} x2={x1 + (x2 - x1) * take} y2={y1 + (y2 - y1) * take} stroke="#b3261e" strokeWidth={10} strokeDasharray="26 16" strokeLinecap="round" />;
          })}
          {pts.map((pt, i) => {
            const a = Math.max(0.6, spring({ frame: frame - i * 4, fps, config: { damping: 12 } }));
            return (
              <g key={i} transform={`translate(${MX(pt.x)} ${MY(pt.y)}) scale(${a})`}>
                <path d="M 0 0 C -30 -40 -36 -70 0 -90 C 36 -70 30 -40 0 0 Z" fill="#b3261e" stroke="#1d1a17" strokeWidth={5} />
                <circle cx={0} cy={-62} r={13} fill="#f4f1ea" />
                <g transform={`translate(${pt.x > 0.6 ? -24 : 24} -40)`}>
                  <rect x={pt.x > 0.6 ? -420 : 0} y={-40} width={420} height={72} rx={8} fill="#f4f1ea" stroke="#1d1a17" strokeWidth={4} />
                  <text x={pt.x > 0.6 ? -210 : 210} y={10} textAnchor="middle" fontFamily={HAND} fontSize={fitFont(pt.label, 390, 42, 26)} fill="#1b1b1b">{pt.label}</text>
                </g>
              </g>
            );
          })}
          <rect width={1080} height={1920} filter="url(#mg)" opacity={0.12} />
        </svg>
        {props.title ? <div style={{ position: "absolute", top: 230, left: 0, right: 0, textAlign: "center", fontFamily: HAND, fontSize: 54,
          fontWeight: 700, color: "#1b1b1b", letterSpacing: 2 }}>{props.title}</div> : null}
        <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(40,25,10,.55) 100%)" }} />
      </AbsoluteFill>
    );
  }

  if (props.shot_type === "timeline") {
    const evs = (props.events ?? []).slice(0, 7);
    const timelineVariant = (props.layout_variant ?? 0) % 3;
    const spineX = timelineVariant === 0 ? 200 : timelineVariant === 1 ? 135 : 265;
    const startY = timelineVariant === 2 ? 340 : 380;
    // Allocate a fixed row per sourced event. Long dates wrap inside their row
    // instead of extending past the right edge on a vertical phone screen.
    const step = 1120 / Math.max(evs.length, 1);
    const dense = evs.length >= 5;
    const detailWidth = Math.max(500, 930 - spineX);
    const active = Math.min(evs.length - 1, Math.floor(interpolate(frame, [0, durationInFrames * 0.6], [0, evs.length], { extrapolateRight: "clamp" })));
    return (
      <AbsoluteFill style={{ background: timelineVariant === 1 ? "radial-gradient(circle at 55% 40%, #384956, #18242f)" : timelineVariant === 2 ? "radial-gradient(circle at 50% 35%, #746953, #28231e)" : "radial-gradient(circle at 50% 35%, #6e5a46, #33281f)" }}>
        <div style={{ position: "absolute", left: spineX, top: startY, width: 8, height: 1120 * interpolate(frame, [0, durationInFrames * 0.6], [0.15, 1], { extrapolateRight: "clamp" }), background: "#c8372d" }} />
        {props.title ? <div style={{ position: "absolute", top: 230, left: 0, right: 0, textAlign: "center", fontFamily: HAND, fontSize: fitFont(props.title, 900, 58, 36), color: "#f2e6c9", letterSpacing: 4, textTransform: "uppercase" }}>{props.title}</div> : null}
        {evs.length > 0 && active >= 0 && <div style={{
          position:"absolute",left:105,right:105,top:1540,minHeight:220,
          boxSizing:"border-box",background:"rgba(20,21,23,.94)",
          borderLeft:"10px solid #c8372d",padding:"24px 30px",
          boxShadow:"0 18px 45px rgba(0,0,0,.5)"
        }}>
          <div style={{fontFamily:"'DejaVu Sans Mono', monospace",color:"#ffb4a8",
            fontSize:27,fontWeight:800,overflowWrap:"anywhere"}}>{evs[active].date}</div>
          <div style={{fontFamily:HAND,color:"#f2e6c9",fontWeight:700,marginTop:10,
            fontSize:fitFont(evs[active].text,750,43,29),lineHeight:1.17,
            overflowWrap:"anywhere"}}>{evs[active].text}</div>
        </div>}
        {evs.map((e, i) => {
          const a = Math.max(0, Math.min(1, spring({ frame: frame - 4 - (i * durationInFrames * 0.5) / Math.max(evs.length, 1), fps, config: { damping: 14 } })));
          const on = i === active;
          return (
            <div key={i} style={{ position: "absolute", left: spineX - 40, top: startY + i * step - 10, opacity: a, transform: `translateX(${(1 - a) * 60}px)` }}>
              <div style={{ position: "absolute", left: 22, top: 6, width: 40, height: 40, borderRadius: 20, background: on ? "#c8372d" : "#f2e6c9", border: "5px solid #1d1a17" }} />
              <div style={{ position: "absolute", left: 110, top: -8, width: detailWidth, fontFamily: "'DejaVu Sans Mono', monospace",
                fontSize: fitFont(e.date, detailWidth, dense ? 33 : 43, dense ? 25 : 30),
                lineHeight: 1.12, overflowWrap: "anywhere", color: on ? "#ffb4a8" : "#e8dcc0",
                textShadow: "0 2px 6px rgba(0,0,0,.5)" }}>{e.date}</div>
              <div style={{ position: "absolute", left: 110, top: dense ? 40 : 54, width: detailWidth,
                maxHeight: dense ? Math.max(64, step - 46) : step - 50, overflow: "hidden",
                fontFamily: HAND, fontSize: fitFont(e.text, detailWidth, dense ? 34 : 46, dense ? 25 : 30),
                lineHeight: 1.13, overflowWrap: "anywhere", color: "#f2e6c9",
                opacity: on ? 1 : 0.7 }}>{e.text}</div>
            </div>
          );
        })}
      </AbsoluteFill>
    );
  }

  if (props.evidence_family === "case_file") {
    return <EvidenceCaseFile {...props} />;
  }

  if (props.shot_type === "document") {
    const lines = props.lines ?? [];
    // Evidencia documental estática: texto completo; solo teclear si el plano lo solicita.
    // Una tecla audible equivale a la aparición de un carácter visible en ese frame.
    const fullText = lines.join("\n");
    const chars = fullText.length;
    const typingStartFrame = Math.round(fps * 0.2);
    const typingWindow = Math.floor(durationInFrames * 0.72) - typingStartFrame;
    const canType = Boolean(props.type_reveal && chars > 0 && chars <= typingWindow);
    const framesPerChar = Math.max(1, Math.floor(typingWindow / Math.max(1, chars)));
    // monoespaciada: 0,6 em por carácter; la línea más larga debe caber entera en 660 px (sin saltos raros)
    const lineSize = Math.max(32, Math.min(48, ...lines.map((ln) => Math.floor(660 / (Math.max(ln.length, 1) * 0.61)))));
    const typing=props.legacy_typing;
    const visibleIndex=typing?typing.keys.reduce((last,k)=>k.frame<=frame?k.index:last,-1):undefined;
    let left = typing ? (visibleIndex===undefined?0:visibleIndex+1) : canType
      ? Math.min(chars, Math.max(0, Math.floor((frame - typingStartFrame) / framesPerChar) + 1))
      : chars;
    const stampIn = spring({ frame: frame - Math.floor(Math.min(durationInFrames * 0.45, 48)), fps, config: { damping: 9 } });
    return (
      <AbsoluteFill style={{ background: "#2a211b", justifyContent: "center", alignItems: "center" }}>
        <div style={{ transform: `rotate(-2deg) scale(${zoom})`, width: 820, minHeight: 1050, background: "#efe6d2",
          boxShadow: "0 30px 60px rgba(0,0,0,.6)", padding: "90px 80px", position: "relative",
          backgroundImage: "repeating-linear-gradient(0deg, rgba(0,0,0,0.03) 0 2px, transparent 2px 46px)" }}>
          {props.title ? <div style={{ fontFamily: "'DejaVu Sans Mono', monospace", fontSize: fitFont(props.title, 660, 44, 30), fontWeight: 700,
            color: "#2b2b2b", letterSpacing: 4, marginBottom: 50, textAlign: "center" }}>{props.title}</div> : null}
          {lines.map((ln, i) => {
            const glyphs=Array.from(ln),n=Math.max(0,left);
            const shown=glyphs.slice(0,n).join(""); left-=glyphs.length+1;
            return <div key={i} style={{ fontFamily: "'DejaVu Sans Mono', monospace", fontSize: lineSize, color: "#262626",
              lineHeight: 1.5, minHeight: lineSize * 1.5 }}>{shown}<span style={{visibility:"hidden"}}>{glyphs.slice(n).join("")}</span></div>;
          })}
          {props.stamp ? <div style={{ position: "absolute", right: 60, bottom: 110, transform: `rotate(-12deg) scale(${1.6 - 0.6 * stampIn})`,
            opacity: stampIn, border: "8px solid #b3261e", color: "#b3261e", padding: "10px 24px", fontSize: 58, fontWeight: 800,
            fontFamily: HAND, letterSpacing: 4 }}>{props.stamp}</div> : null}
        </div>
        <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, rgba(0,0,0,0) 45%, rgba(0,0,0,.75) 100%)" }} />
        {props.lower_third ? <div style={{ position: "absolute", top: 140, left: 80, fontFamily: HAND, fontSize: 34, color: "#fff",
          borderLeft: "6px solid #c8372d", paddingLeft: 18 }}>{props.lower_third}</div> : null}
      </AbsoluteFill>
    );
  }

  if (props.shot_type === "calendar") {
    const d = props.date ?? { month: "JULY", day: "4", year: "1959" };
    const flip = spring({ frame: frame - 6, fps, config: { damping: 14 } });
    const circle = interpolate(frame, [durationInFrames * 0.4, durationInFrames * 0.75], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    return (
      <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 40%, #54483c, #261f19)", justifyContent: "center", alignItems: "center" }}>
        <div style={{ width: 640, background: "#f1ece2", boxShadow: "0 30px 70px rgba(0,0,0,.7)", transform: `scale(${zoom}) rotateX(${(1 - flip) * 80}deg)`,
          transformOrigin: "top center", borderRadius: 10, overflow: "hidden" }}>
          <div style={{ background: "#9c2a22", color: "#fff", fontFamily: HAND, fontSize: 64, fontWeight: 700, textAlign: "center",
            padding: "26px 0", letterSpacing: 8 }}>{d.month}</div>
          <div style={{ position: "relative", textAlign: "center", fontFamily: HAND, fontSize: 300, fontWeight: 800, color: "#1d1d1d", padding: "20px 0 0" }}>
            {d.day}
            <svg width={420} height={330} style={{ position: "absolute", left: 110, top: 0 }}>
              <ellipse cx={210} cy={170} rx={180} ry={140} fill="none" stroke="#b3261e" strokeWidth={10}
                strokeDasharray={1010} strokeDashoffset={1010 * (1 - circle)} />
            </svg>
          </div>
          <div style={{ textAlign: "center", fontFamily: HAND, fontSize: 64, color: "#444", padding: "0 0 34px" }}>{d.year}</div>
        </div>
        {props.title ? <div style={{ position: "absolute", top: 260, left: 0, right: 0, textAlign: "center", fontFamily: HAND,
          fontStyle: "italic", fontSize: fitFont(props.title, 900, 58, 34), color: "#fff", textShadow: "0 3px 10px #000" }}>{props.title}</div> : null}
      </AbsoluteFill>
    );
  }

  if (props.shot_type === "title_card") {
    const text = props.text ?? props.title ?? "";
    const words = text.split(/\s+/).filter(Boolean);
    const size = fitFont(text, 660, 84, 44);
    const stampIn = spring({ frame: frame - 14, fps, config: { damping: 10 } });
    return (
      <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 42%, #4a3a2c, #1a1410 75%)", justifyContent: "center", alignItems: "center" }}>
        {/* carpeta del caso (ilustración, sin logos ni sellos oficiales) */}
        <div style={{ position: "absolute", top: 520, left: 110, width: 860, height: 900, transform: `rotate(-2deg) scale(${zoom})`, background: "#c9a36a",
          borderRadius: 14, boxShadow: "0 40px 80px rgba(0,0,0,.65)", border: "6px solid #1d1a17" }}>
          <div style={{ position: "absolute", top: -60, left: 40, width: 300, height: 70, background: "#c9a36a", borderRadius: "14px 14px 0 0", border: "6px solid #1d1a17", borderBottom: "none" }} />
          <div style={{ position: "absolute", top: 40, left: 40, right: 40, bottom: 40, background: "#efe6d2", border: "4px solid #1d1a17",
            backgroundImage: "repeating-linear-gradient(0deg, rgba(0,0,0,0.04) 0 2px, transparent 2px 48px)" }} />
        </div>
        <div style={{ position: "relative", maxWidth: 680, textAlign: "center", fontFamily: HAND, fontWeight: 800, fontSize: size, lineHeight: 1.15, color: "#1b1b1b" }}>
          {words.map((w, i) => <span key={i} style={{ opacity: Math.min(1, Math.max(0, (frame - i * 0.8) / 3)) }}>{w} </span>)}
        </div>
        {props.lower_third ? <div style={{ position: "absolute", top: 1230, transform: `rotate(-8deg) scale(${1.5 - 0.5 * stampIn})`, opacity: stampIn,
          border: "8px solid #b3261e", color: "#b3261e", padding: "10px 26px", fontSize: fitFont(props.lower_third, 640, 54, 30), fontWeight: 800,
          fontFamily: HAND, letterSpacing: 3, whiteSpace: "nowrap" }}>{props.lower_third}</div> : null}
        <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(0,0,0,.6) 100%)" }} />
      </AbsoluteFill>
    );
  }

  const items = props.items ?? [];
  // Sequence each supported clue, rather than popping all notes at once.
  // A connection is drawn only after its endpoint clue becomes visible.
  const revealGap = Math.max(7, Math.min(15, Math.floor(durationInFrames / Math.max(5, items.length + 3))));
  const appearAt = (i: number) => Math.max(0, Math.min(1,
    spring({ frame: frame - 5 - i * revealGap, fps, config: { damping: 15 } })));
  // Sparse boards are deliberately composed as a vertical evidence sequence.
  // The old six-item grid left two clues stranded in the upper third of 9:16.
  // Never fabricate additional documents merely to fill empty space.
  const sparsePositions: number[][] = items.length === 1 ? [[340, 880]]
    : items.length === 2 ? [[115, 625], [570, 1070]]
    : [[95, 520], [575, 850], [245, 1200]];
  const positions = props.layout_positions ?? (items.length <= 3 ? sparsePositions : POS);
  const compact = items.length >= 5;
  const center = (i: number) => { const [x, y] = positions[i % positions.length] ?? POS[i % POS.length]; return [x + (compact ? 140 : 170), y + 70]; };
  return (
    <AbsoluteFill style={{ background: "#7a5a3a" }}>
      <AbsoluteFill style={{ transform: `scale(${zoom})`,
        background: "radial-gradient(circle at 30% 20%, #b0895c, #8a6640 60%, #6b4c2f)" }}>
        <svg width={1080} height={1920} style={{ position: "absolute" }}>
          {(props.links ?? []).filter(([a,b]) => Number.isInteger(a) && Number.isInteger(b) && a !== b && a >= 0 && b >= 0 && a < items.length && b < items.length).map(([a, b], k) => {
            const t = Math.min(1, Math.max(0, appearAt(Math.max(a, b)) ));
            const [x1, y1] = center(a); const [x2, y2] = center(b);
            return <line key={k} x1={x1} y1={y1} x2={x1 + (x2 - x1) * t} y2={y1 + (y2 - y1) * t} stroke="#c0221b" strokeWidth={6} />;
          })}
        </svg>
        {items.slice(0, 7).map((it, i) => <Item key={i} it={it} i={i} at={positions[i]} compact={compact} hero={i === (props.hero_index ?? 0)} appear={appearAt(i)} />)}
        {props.title ? <div style={{ position: "absolute", top: 230, left: 0, right: 0, textAlign: "center", fontFamily: HAND,
          fontStyle: "italic", fontSize: fitFont(props.title, 900, 64, 36), color: "#fff", textShadow: "0 3px 10px #000" }}>{props.title}</div> : null}
      </AbsoluteFill>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, rgba(0,0,0,0) 50%, rgba(0,0,0,.7) 100%)" }} />
      {props.lower_third ? <div style={{ position: "absolute", top: 140, left: 80, fontFamily: HAND, fontSize: 34, color: "#fff",
        borderLeft: "6px solid #c8372d", paddingLeft: 18, textShadow: "0 2px 6px #000" }}>{props.lower_third}</div> : null}
    </AbsoluteFill>
  );
};


/** Entrada con golpe de zoom y destello (sin fundido a negro); más fuerte si es el primer plano del vídeo. */
export const Board2D: React.FC<Board2DProps> = (props) => {
  const frame = useCurrentFrame();
  const { durationInFrames: total } = useVideoConfig();
  // empuje lento continuo: el panel nunca se queda congelado cuando terminan sus animaciones internas
  const detail = [1,1.045,1.015,1.035][editorialIndex(frame,props.editorial_cuts)%4];
  const drift = detail * (1 + 0.018 * Math.min(1, frame / Math.max(total - 1, 1)));
  const kick = props.hook ? 0.06 : 0.015;
  const punch = 1 + kick * (1 - Math.min(1, frame / (props.hook ? 10 : 7)) ** 0.5);
  const flash = interpolate(frame, [0, props.hook ? 6 : 3], [props.hook ? 0.10 : 0.03, 0], { extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <AbsoluteFill style={{ transform: `scale(${punch * drift}) translateY(${-14 * (drift - 1) / 0.07}px)`, filter: gradeFilter(props.mood, frame).replace(/saturate\(([\d.]+)\)/, (_, v) => `saturate(${Math.min(1, Number(v) + 0.25)})`) }}><Board2DInner {...props} /></AbsoluteFill>
      <GradeOverlay mood={props.mood} strength={0.6} />
      <HookTitle text={props.hook ? props.hook_text : null} />
      <AbsoluteFill style={{ background: "#fff", opacity: flash }} />
    </AbsoluteFill>
  );
};
