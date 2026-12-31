import { setTown } from "./Town";
import { karaoke } from "./Karaoke";
import { setNoCaptions } from "./Framing";
import { ownsMoon, setStoryMoon } from "./Kin";
import { ClayCaptions, captionAt } from "./ClayCaptions";
import { setNarrator, setSecondary } from "./Toon3D";
import { has, setUpgrades } from "./upgrades";
import React from "react";
import { CameraMotionBlur } from "@remotion/motion-blur";
import { SpeechCtx, SpeakerCtx, TurnCtx, turnAt, mouthAt, visemeAt, NoTitlesCtx } from "./Speech";
import { setViseme } from "./ClaySpeech";
import { BUZZ, hushes } from "./Tipsy";
import { VOICE } from "./Natural";
import { AbsoluteFill, Freeze, Sequence, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { noise2D } from "@remotion/noise";
import { Card } from "./Card";
import { MapScene } from "./MapScene";
import { InfoScene } from "./InfoScene";
import { InvScene } from "./InvScene";
import { World } from "./World";
import { TexDefs } from "./Textures";
import { CaptionWord, EpisodeProps, Hud, SceneProps } from "./types";
import { EASE, clamp } from "./util";
import { HTR, TrFx, TrWrap, trAhead, trBehind, trPre } from "./Transitions";
import { SceneIdCtx } from "./HeroSpot";
import { FILES, wearLetters } from "./Letters";

// ------------------------------------------------------------------ fuentes locales (OFL), sin red
const FONTS: [string, string, string][] = [["700", "normal", "montserrat-latin-700-normal"], ["800", "italic", "montserrat-latin-800-italic"],
  ["900", "normal", "montserrat-latin-900-normal"], ["900", "italic", "montserrat-latin-900-italic"]];
if (typeof window !== "undefined" && typeof FontFace !== "undefined") {
  const h = delayRender("fonts");
  Promise.all(FONTS.map(([w, s, f]) => new FontFace("Montserrat", `url(${staticFile(`fonts/${f}.woff2`)}) format('woff2')`, { weight: w, style: s }).load()
    .then((ff) => { (document.fonts as unknown as { add: (f: FontFace) => void }).add(ff); })))
    .then(() => continueRender(h)).catch(() => continueRender(h));
  // fuentes del estilo investigación (periódico, informe, transcripción); OFL salvo DejaVu (licencia libre de Bitstream Vera)
  const EXTRA: [string, string, string][] = [["Anton", "anton-regular.ttf", "400"], ["Bitter", "bitter-wght.ttf", "100 900"], ["Crimson Text", "crimson-text-regular.ttf", "400"], ["DejaVu Sans Mono", "dejavu-sans-mono.ttf", "400 700"]];
  const h2 = delayRender("fonts-inv");
  Promise.all(EXTRA.map(([fam, f, w]) => new FontFace(fam, `url(${staticFile(`fonts/${f}`)}) format('truetype')`, { weight: w }).load()
    .then((ff) => { (document.fonts as unknown as { add: (f: FontFace) => void }).add(ff); })))
    .then(() => continueRender(h2)).catch(() => continueRender(h2));
  // la letra de cada letrero (Letters.ts): la panadería, el juzgado, la nota de la nevera…; OFL y Apache, con su licencia al lado
  const h3 = delayRender("fonts-letreros"); wearLetters();
  Promise.all(FILES.map(([fam, f, w]) => new FontFace(fam, `url(${staticFile(`fonts/${f}.woff2`)}) format('woff2')`, { weight: w }).load()
    .then((ff) => { (document.fonts as unknown as { add: (f: FontFace) => void }).add(ff); })))
    .then(() => continueRender(h3)).catch(() => continueRender(h3));
}

const FADE = 5;
const MORPH = 16;   // transición «morph»: la escena nueva se abre en iris sobre la anterior mientras se asienta (sin corte)

// ------------------------------------------------------------------ subtítulos: 1–2 palabras
function chunks(words: CaptionWord[]): CaptionWord[][] {
  const out: CaptionWord[][] = []; let cur: CaptionWord[] = [];
  for (const w of words) {
    const len = cur.map((x) => x.w).join(" ").length + w.w.length + 1;
    // 1–2 palabras por subtítulo (≤ 14 caracteres), como en los Shorts de referencia; corta siempre tras puntuación
    if (cur.length && (cur.length >= 2 || len > 14 || /[.!?;:,]$/.test(cur[cur.length - 1].w))) { out.push(cur); cur = []; }
    cur.push(w);
  }
  if (cur.length) out.push(cur);
  return out;
}

const Captions: React.FC<{ scenes: SceneProps[]; mode?: string; pos?: string }> = ({ scenes, mode, pos }) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const vis = mode === "karaoke" || mode === "word" ? scenes : scenes.filter((s) => s.visual.kind !== "info");   // en infografía el titular ya cuenta la historia (salvo humor)
  if (has("pop_words") && (mode === "karaoke" || mode === "word")) {
    const scene = vis.find(s => frame >= s.start && frame < s.start + s.frames);
    const word = scene?.words[scene.words.length - 1];
    if (word && frame >= word.s && frame < word.e && !word.w.startsWith("^")) {
      const text = word.w.replace(/[.,;:!?"]+$/g, "").toUpperCase();
      const elapsed = frame - word.s;
      const pop = 1 + 0.12 * Math.sin(Math.min(1, elapsed / 7) * Math.PI);
      return <div style={{ position: "absolute", top: 1450, width: 1080, textAlign: "center",
        transform: `scale(${pop}) rotate(-3deg)` }}>
        <span style={{ display: "inline-block", background: "#ffd536", color: "#161022",
          border: "9px solid #161022", borderRadius: 28, padding: "4px 26px",
          boxShadow: "0 9px 0 #fff", fontFamily: "Montserrat", fontWeight: 900,
          fontSize: Math.min(115, 810 / Math.max(1, text.length)) }}>{text}</span>
      </div>;
    }
  }
  if (has("clay_depth") && (mode === "karaoke" || mode === "word")) {
    const cue = captionAt(vis, frame, fps, mode);
    if (cue !== undefined) return cue ? <ClayCaptions cue={cue} top={mode === "word" && pos === "top"} /> : null;
  }
  if (mode === "karaoke") {   // humor (referencia @elrizoloco, 11-12-2026): 2–3 palabras bajo el personaje, la que suena en amarillo
    const ws = vis.flatMap((s) => s.words);
    const i = ws.findIndex((x, j) => frame >= x.s && frame < (ws[j + 1]?.s ?? x.e + 6) && frame <= x.e + 10);
    if (i < 0) return null;
    const {start: a, labels, fontSize} = karaoke(ws, i);
    const k = EASE.out(clamp((frame - ws[a].s) / 3));
    return <div style={{ position: "absolute", left: 40, right: 40, top: 1600, textAlign: "center", transform: `scale(${0.85 + 0.15 * k})` }}>
      {labels.map((label, j) => <span key={j} style={{ fontFamily: "Montserrat", fontWeight: 900, fontSize, whiteSpace: "nowrap", fontKerning: "none", margin: "0 12px", color: a + j === i ? "#FFE14D" : "#fff",
        WebkitTextStroke: "12px #000", paintOrder: "stroke fill", textShadow: "0 5px 0 rgba(0,0,0,.5)" }}>{label}</span>)}
    </div>;
  }
  if (mode === "word") {   // una sola palabra cada vez, grande y amarilla (medido en explicativos virales: obliga a seguir mirando)
    const ws = vis.flatMap((s) => s.words);
    const w = ws.find((x, i) => frame >= x.s && frame < (ws[i + 1]?.s ?? x.e + 6) && frame <= x.e + 10);
    if (!w) return null;
    const k = EASE.out(clamp((frame - w.s) / 3));
    const txt = w.w.startsWith("^") ? "#$%!" : w.w.replace(/[.,;:!?"]+$/g, "").toUpperCase();
    return <div style={{ position: "absolute", left: 40, right: 40, top: pos === "top" ? 250 : vis.some(s => s.visual.kind === "info") ? 1560 : 1300, textAlign: "center", transform: `scale(${0.8 + 0.2 * k}) rotate(${-2 + 2 * k}deg)` }}>
      <span style={{ fontFamily: "Montserrat", fontWeight: 900, fontStyle: "italic", fontSize: Math.min(pos === "top" ? 96 : 120, 950 / Math.max(4, txt.length)), color: pos === "top" ? "#fff" : "#FFE14D",
        WebkitTextStroke: "14px #000", paintOrder: "stroke fill", textShadow: "0 6px 0 rgba(0,0,0,.55)" }}>{txt}</span></div>;
  }
  const all = vis.flatMap((s) => chunks(s.words));
  const cur = all.find((c) => frame >= c[0].s && frame <= c[c.length - 1].e + 4);
  if (!cur) return null;
  const pop = EASE.out(clamp((frame - cur[0].s) / 4));
  const lines: string[] = []; let line = "";
  for (const w of cur) { if ((line + " " + w.w).trim().length > 14 && line) { lines.push(line); line = w.w; } else line = (line + " " + w.w).trim(); }
  if (line) lines.push(line);
  return (
    <div style={{ position: "absolute", left: 50, right: 50, top: pos === "top" ? 250 : 1240, textAlign: "center", transform: `scale(${0.88 + 0.12 * pop})` }}>
      {lines.map((l, i) => <div key={i} style={{ fontFamily: "Montserrat", fontWeight: 900, fontStyle: "italic", fontSize: 92, lineHeight: 1.05, color: "#FFE14D",
        WebkitTextStroke: "16px #000", paintOrder: "stroke fill", textShadow: "0 6px 0 rgba(0,0,0,.55)", letterSpacing: 0.5 }}>{l.toUpperCase()}</div>)}
    </div>
  );
};

const clockStr = (sec: number) => { const s = Math.max(0, Math.round(sec)); const hh = Math.floor(s / 3600), mm = Math.floor((s % 3600) / 60), ss = s % 60;
  return hh ? `${hh}:${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}` : `${mm}:${String(ss).padStart(2, "0")}`; };

const HudBox: React.FC<{ h: Hud; t: number; dur: number; i: number }> = ({ h, t, dur, i }) => {
  const [w0, w1] = h.when ?? [0, Math.max(0.5, dur * 0.85)];
  const lin = h.format === "clock";   // un reloj corre a ritmo constante
  const q = clamp((t - w0) / Math.max(0.1, w1 - w0));
  const v = h.from + (h.to - h.from) * (lin ? q : EASE.inOut(q));
  const pos = h.pos ?? "tl";
  const style: React.CSSProperties = { position: "absolute", top: pos.startsWith("t") ? 210 + i * 150 : undefined, bottom: pos.startsWith("b") ? 560 + i * 150 : undefined,
    left: pos.endsWith("l") ? 60 : undefined, right: pos.endsWith("r") ? 60 : undefined, padding: "14px 26px", borderRadius: 18,
    border: "4px solid rgba(255,255,255,.9)", background: "rgba(0,0,0,.45)", color: "#fff", fontFamily: "Montserrat", fontWeight: 900, opacity: clamp((t - (h.when ? w0 - 0.3 : 0)) / 0.3) };
  if (h.alert && Math.floor(t * 2.5) % 2 === 0) { style.borderColor = "#ff3b30"; style.background = "rgba(120,0,0,.55)"; }
  const txt = h.format === "clock" ? clockStr(v) : v.toLocaleString("en-US", { maximumFractionDigits: h.decimals ?? 0, minimumFractionDigits: h.decimals ?? 0 });
  return <div style={style}><div style={{ fontSize: 26, letterSpacing: 3, opacity: 0.85 }}>{h.label.toUpperCase()}</div>
    <div style={{ fontSize: 64, lineHeight: 1, fontVariantNumeric: "tabular-nums" }}>{txt}{h.unit ? " " + h.unit : ""}</div></div>;
};

/** Mapas y tarjetas tampoco se quedan quietos: composición nueva cada ~2 s (empuje rápido + deriva) con algo de inclinación. */
function drift(t: number, dur: number, id: string): string {
  const n = Math.max(1, Math.round(dur / 2)); const seg = dur / n; const k = Math.min(n - 1, Math.floor(t / seg)); const lt = t - k * seg;
  const Z = [1.0, 1.1, 1.04, 1.14]; const sd = id.length;
  const z0 = k === 0 ? 1.12 : Z[(k - 1 + sd) % 4], z1 = Z[(k + sd) % 4];
  const q = EASE.out(clamp(lt / 0.45));
  const z = (z0 + (z1 - z0) * q) * (1 + 0.12 * lt / seg);
  const r = 1.4 * Math.sin(t * 0.6 + sd) + (k % 2 ? 0.8 : -0.8) * q;
  const x = ((k + sd) % 2 ? 1 : -1) * (lt / seg - 0.5) * 80, y = 8 * Math.cos(t * 0.5 + sd);
  return `translate(${x}px, ${y}px) rotate(${r}deg) scale(${z})`;
}

/** La etiqueta con la que acabó la escena de antes («DAY 5»): si esta sigue siendo del mismo día, no vuelve a salir. */
const tagBefore = (p: EpisodeProps, s: SceneProps): string | undefined => { const i = p.scenes.findIndex((q) => q.id === s.id), v = i > 0 ? (p.scenes[i - 1].visual as { tag?: string; beats?: { tag?: string }[] }) : undefined; return v ? ([...(v.beats ?? [])].reverse().find((b) => b.tag !== undefined)?.tag ?? v.tag) : undefined; };
const SceneBody: React.FC<{ s: SceneProps; p: EpisodeProps; first: boolean }> = ({ s, p, first }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps, dur = s.frames / fps;
  const v = s.visual;
  const tr = first ? "cut" : ((v as { transition?: string }).transition ?? "fade");
  const q = EASE.out(clamp(frame / 9));
  const opacity = tr === "cut" || tr === "flash" || HTR[tr] ? 1 : tr === "morph" ? clamp(frame / 6) : clamp(frame / (tr === "fade" ? FADE : 7));
  const mq = tr === "morph" ? EASE.inOut(clamp(frame / MORPH)) : 1;   // fundido corto también en barridos: cuenta como movimiento, no como corte
  const transform = tr === "whip" ? `translateX(${(1 - q) * 1080}px)` : tr === "slide" ? `translateY(${(1 - q) * 1920}px)` : tr === "zoom" ? `scale(${1 + (1 - q) * 0.35})`
    : tr === "morph" && mq < 1 ? `scale(${0.9 + 0.1 * mq})` : undefined;
  const clip = tr === "morph" && mq < 1 ? `circle(${mq * 120}% at 50% 52%)` : undefined;
  const blur = tr === "whip" && frame < 9 ? `blur(${(1 - q) * 14}px)` : undefined;
  // sobresalto cada 2–3 s (19-12-2026): golpe de zoom corto en los tramos largos sin cambio (timeline.nudges)
  const nd = ((v as { nudges?: number[] }).nudges ?? []).reduce((m, n) => { const u = t - n; return u < 0 || u > 0.45 ? m : Math.max(m, u < 0.07 ? u / 0.07 : Math.exp(-(u - 0.07) * 9)); }, 0);
  const tf = nd > 0.001 ? `${transform ?? ""} scale(${(1 + 0.07 * nd).toFixed(4)}) rotate(${(0.6 * nd * (Math.round(t * 10) % 2 ? 1 : -1)).toFixed(3)}deg)` : transform;
  return (
    <AbsoluteFill style={{ opacity, transform: tf, filter: blur, clipPath: clip }}>
      {tr === "flash" && frame < 8 ? <AbsoluteFill style={{ background: "#fff", opacity: 1 - frame / 8, zIndex: 5 }} /> : null}
      {v.kind === "world" ? <World v={v} t={t} dur={dur} uid={s.id} chars={p.characters} /> : null}
      {v.kind === "info" ? <InfoScene v={v} t={t} dur={dur} uid={s.id} tagBefore={tagBefore(p, s)} opener={first} closer={!!(p as { autoFace?: boolean }).autoFace && p.scenes[p.scenes.length - 1]?.id === s.id} action={first && !!(p as { hookAction?: boolean }).hookAction} ready={first && !!(p as { hookReady?: boolean }).hookReady} fps={fps} upperCaption={!!p.captions && p.captionsStyle === "word" && p.captionsPosition === "top"} /> : null}
      {v.kind === "inv" ? <InvScene v={v} t={t} dur={dur} uid={s.id} opener={first} /> : null}
      {v.kind === "map" || v.kind === "card" ? <AbsoluteFill style={{ transform: drift(t, dur, s.id) }}>
        {v.kind === "map" ? <MapScene v={v} t={t} dur={dur} /> : null}
        {v.kind === "card" ? <Card v={v} t={t} dur={dur} uid={s.id} /> : null}
      </AbsoluteFill> : null}
      {v.kind === "world" ? (v.hud ?? []).map((h, i) => <HudBox key={i} h={h} t={t} dur={dur} i={i} />) : null}
    </AbsoluteFill>
  );
};

/** Barridos, deslizamientos y zooms de entrada con desenfoque de cámara real (@remotion/motion-blur): solo sus primeros
 *  fotogramas, porque cada muestra vuelve a dibujar la escena. `motion_blur: false` en el episodio lo desactiva. */
const MB_FRAMES = 9;
const Scene: React.FC<{ s: SceneProps; p: EpisodeProps; first: boolean; next?: SceneProps; preroll?: boolean }> = ({ s, p, first, next, preroll }) => { const id = preroll ? `${s.id}~` : s.id; return <SceneIdCtx.Provider value={id}><SceneIn s={s} p={p} first={first} next={next} preroll={preroll} id={id} /></SceneIdCtx.Provider>; };
const SceneIn: React.FC<{ s: SceneProps; p: EpisodeProps; first: boolean; next?: SceneProps; preroll?: boolean; id: string }> = ({ s, p, first, next, preroll, id }) => {
  const frame = useCurrentFrame();
  const tr = first ? "cut" : ((s.visual as { transition?: string }).transition ?? "fade");
  const body = <SceneBody s={s} p={p} first={first} />;
  if (p.motionBlur !== false && frame < MB_FRAMES && (tr === "whip" || tr === "slide" || tr === "zoom")) {
    return <CameraMotionBlur shutterAngle={180} samples={6}>{body}</CameraMotionBlur>;
  }
  // transiciones del humor (19-12-2026): entra con la suya y sale con la de la siguiente escena
  const nv = next?.visual as { transition?: string; tr_dir?: number } | undefined, sv = s.visual as { tr_dir?: number };
  const loops = !next && !!p.loop && p.scenes.length > 1 && s.id === p.scenes[p.scenes.length - 1].id;   // la última sale con el barrido del bucle
  if (HTR[tr] || loops || (nv?.transition && HTR[nv.transition])) {
    // con preroll: la mitad de la transición antes del corte, con la escena nueva quieta en su primer fotograma
    if (preroll) return <TrWrap id={id} inKind={tr} inDir={sv.tr_dir ?? 1} frames={1e9}><Freeze frame={0}>{body}</Freeze></TrWrap>;
    return <TrWrap id={id} inKind={HTR[tr] ? tr : undefined} inDir={sv.tr_dir ?? 1} inOffset={HTR[tr] ? trPre(tr) : 0} outKind={loops ? LOOP_TR : nv?.transition && HTR[nv.transition] ? nv.transition : undefined} outDir={loops ? 1 : nv?.tr_dir ?? 1}
      frames={s.frames} outAt={loops ? p.total_frames - s.start - LOOP : undefined}>{body}</TrWrap>;
  }
  return body;
};

/** Avance del clímax (opening teaser, 19-12-2026): los primeros 0,8 s enseñan, a cámara lenta, el plano más loco del vídeo con «⏪ REWIND»;
 *  al final se rebobina (giro hacia atrás con rayas de vídeo) y empieza la historia. */
type Teaser = { scene: number; frame: number; frames: number; hi?: string };

/** Quién habla en este fotograma: el turno de `says` (21-12-2026: cada personaje con su voz y su boca) o el hablante de la escena. */
function speakerAt(scenes: Array<{ start: number; frames: number }>, frame: number): string {
  const s = scenes.find((x) => frame >= x.start && frame < x.start + x.frames) as { speaker?: string; turns?: Array<{ from: number; who: string }> } | undefined;
  const tr = s?.turns;
  if (tr?.length) { const t = [...tr].reverse().find((x) => x.from <= frame) ?? tr[0]; return t.who; }
  return s?.speaker ?? "main";
}

export const teaserLocal = (at: number, f: number, sceneFrames: number) => Math.max(0, Math.min(sceneFrames - 1, at - 4 + Math.round(f * 0.5)));
const TeaserOpen: React.FC<{ tz: Teaser; s: SceneProps; p: EpisodeProps }> = ({ tz, s, p }) => {
  const f = useCurrentFrame(), N = tz.frames, out = clamp((f - (N - 7)) / 7);
  const shake = f < 6 ? ((f % 2 ? 1 : -1) * 18 * (1 - f / 6)) : 0;
  return <AbsoluteFill style={{ background: "#000" }}>
    <AbsoluteFill style={{ transform: `translate(${shake}px, 0) scale(${(1.08 - 0.04 * clamp(f / N) + 0.35 * out * out).toFixed(3)}) rotate(${(-out * out * 160).toFixed(1)}deg)`, filter: out > 0 ? `blur(${(out * 16).toFixed(1)}px) saturate(1.3)` : "saturate(1.2) contrast(1.08)" }}>
      {/* 20-12-2026: el avance ya no es una foto fija (0,7 s quietos en el primer segundo es justo donde TikTok se va): el plano sigue
          vivo a cámara lenta (media velocidad, desde 4 fotogramas antes del momento elegido), sin salirse de su escena. */}
      <Freeze frame={teaserLocal(tz.frame - s.start, f, s.frames)}><SceneBody s={s} p={p} first={false} /></Freeze>
    </AbsoluteFill>
    <AbsoluteFill style={{ background: "repeating-linear-gradient(0deg, rgba(255,255,255,.07) 0 2px, transparent 2px 6px)", pointerEvents: "none" }} />
    <div style={{ position: "absolute", left: 0, right: 0, top: 1240, textAlign: "center", fontFamily: "Montserrat", fontWeight: 900, fontSize: 92, color: "#fff",
      WebkitTextStroke: "12px #000", paintOrder: "stroke fill", transform: `scale(${(1 + 0.25 * (1 - EASE.out(clamp(f / 5)))).toFixed(3)})`, opacity: 1 - out }}>⏪ REWIND</div>
  </AbsoluteFill>;
};

/** FINAL EN BUCLE (25-12-2026): eran 14 fotogramas de fundido, con dos imágenes fantasma una encima de otra en el último medio segundo. Ahora la primera escena entra
 *  barriendo, como cualquier otra, y se queda en su primer fotograma con su titular: al repetirse el vídeo no se nota el salto. */
const LOOP_TR = "whippan", LOOP = HTR[LOOP_TR];
const LoopIn: React.FC<{ s: SceneProps; p: EpisodeProps }> = ({ s, p }) => <><TrWrap id="loop" inKind={LOOP_TR} inDir={1} frames={1e9}><Freeze frame={0}><SceneBody s={s} p={p} first /></Freeze></TrWrap><TrFx kind={LOOP_TR} dir={1} n={p.scenes.length} who={(p as { narrator?: string }).narrator} /></>;

const Title: React.FC<{ text: string; part?: number; frames: number }> = ({ text, part, frames }) => {
  const f = useCurrentFrame();
  const a = EASE.out(clamp(f / 6)), out = clamp((frames - f) / 6);
  const words = text.toUpperCase().split(" "); const lines: string[] = []; let l = "";
  for (const w of words) { if ((l + " " + w).trim().length > 13 && l) { lines.push(l); l = w; } else l = (l + " " + w).trim(); }
  if (l) lines.push(l);
  return <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", opacity: out }}>
    <div style={{ transform: `scale(${0.8 + 0.2 * a})`, textAlign: "center", marginTop: -180 }}>
      {lines.map((x, i) => <div key={i} style={{ fontFamily: "Montserrat", fontWeight: 900, fontSize: 104, lineHeight: 1.02, color: "#fff", WebkitTextStroke: "14px #000", paintOrder: "stroke fill", textShadow: "0 8px 0 rgba(0,0,0,.5)" }}>{x}</div>)}
      {part ? <div style={{ fontFamily: "Montserrat", fontWeight: 900, fontSize: 84, color: "#FFC93C", WebkitTextStroke: "12px #000", paintOrder: "stroke fill", marginTop: 18 }}>PART {part}</div> : null}
    </div>
  </AbsoluteFill>;
};

/** Cabecera fija de serie (recopilatorios «Every Way…»): quien llega a mitad de vídeo sabe de qué va; etiqueta «Part N» abajo. */
const Header: React.FC<{ text: string; label?: string }> = ({ text, label }) => {
  const f = useCurrentFrame(); const a = EASE.out(clamp(f / 8));
  const words = text.split(" "); const lines: string[] = []; let l = "";
  for (const w of words) { if ((l + " " + w).trim().length > 24 && l) { lines.push(l); l = w; } else l = (l + " " + w).trim(); }
  if (l) lines.push(l);
  return <>
    <div style={{ position: "absolute", top: 118, width: "100%", display: "flex", flexDirection: "column", alignItems: "center", opacity: a }}>
      {lines.map((x, i) => <div key={i} style={{ fontFamily: "Montserrat", fontWeight: 800, fontSize: 46, lineHeight: 1.12, color: "#111", background: "#fff",
        padding: "2px 22px", borderRadius: 12, marginTop: i ? -4 : 0, boxShadow: "0 4px 14px rgba(0,0,0,.3)" }}>{x}</div>)}
    </div>
    {label ? <div style={{ position: "absolute", top: 1556, width: "100%", display: "flex", justifyContent: "center", opacity: a }}>
      <div style={{ fontFamily: "Montserrat", fontWeight: 800, fontSize: 44, color: "#111", background: "#fff", padding: "4px 26px", borderRadius: 12, boxShadow: "0 4px 14px rgba(0,0,0,.3)" }}>{label}</div>
    </div> : null}
  </>;
};

/** Gancho fijo arriba (5-12-2026): titular del desastre visible desde el FOTOGRAMA 0 y durante todo el vídeo, legible sin sonido.
 *  Los Shorts virales de referencia llevan el titular fijo arriba; nuestros vídeos se abandonan en 1–4 s (TikTok) con un primer
 *  fotograma que no dice qué pasa. Entra ya visible (golpe de escala, sin fundido) y queda por debajo de la barra de TikTok/Reels. */
export const HOOK_TOP = 236;
const HookHeader: React.FC<{ text: string; hi?: string }> = ({ text, hi }) => {
  const f = useCurrentFrame();
  const punch = 1 + 0.08 * (1 - EASE.out(clamp(f / 7)));
  const line = (t: string, color: string, key: string) => <div key={key} style={{ fontFamily: "Montserrat", fontWeight: 900, fontSize: 64, lineHeight: 1.04,
    color, WebkitTextStroke: "10px #000", paintOrder: "stroke fill", textShadow: "0 6px 0 rgba(0,0,0,.45)", textAlign: "center", letterSpacing: 0.5 }}>{t}</div>;
  return <>
    <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: HOOK_TOP + 260, pointerEvents: "none",
      background: "linear-gradient(180deg, rgba(0,0,0,.38) 0%, rgba(0,0,0,.22) 60%, rgba(0,0,0,0) 100%)" }} />
    <div style={{ position: "absolute", top: HOOK_TOP, left: 60, right: 60, display: "flex", flexDirection: "column", alignItems: "center",
      transform: `scale(${punch})`, transformOrigin: "50% 0%" }}>
      {line(text.toUpperCase(), "#fff", "t")}
      {hi ? line(hi.toUpperCase(), "#FF3B30", "h") : null}
    </div>
  </>;
};

/** Cuenta atrás arriba a la derecha (humor, referencia @elrizoloco): segundos que quedan de vídeo; en rojo los dos últimos. */
const Countdown: React.FC<{ total: number; fps: number }> = ({ total, fps }) => {
  const f = useCurrentFrame(); const left = Math.max(0, Math.ceil((total - f) / fps));
  return <div style={{ position: "absolute", top: 120, right: 56, fontFamily: "Montserrat", fontWeight: 900, fontSize: 52, color: left <= 2 ? "#FF3B30" : "#fff",
    WebkitTextStroke: "9px #000", paintOrder: "stroke fill" }}>{`0:${String(left).padStart(2, "0")}`}</div>;
};

/** Viñeta de todo el vídeo. 24-12-2026: a la mitad y sin parpadeo. Con la del acabado 3D sumaban casi un 60 % de negro en las esquinas y las
 *  salas claras se veían grises y sucias en el móvil, al lado de cualquier otro vídeo del feed. */
const Grain: React.FC = () => <AbsoluteFill style={{ pointerEvents: "none", background: "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 60%, rgba(0,0,0,.18) 100%)" }} />;

/** Marco de grabadora (pieza frame «rec», 15-12-2026, referencia de 300.000 likes): punto rojo REC que parpadea, esquinas y contador. */
/** ¿Hay ahora un rótulo pegado al borde de arriba (el logro)? Entonces el REC y el contador se quitan: salían escritos encima (25-12-2026). */
export const topBusy = (scenes: SceneProps[], f: number, fps: number): boolean => { const s = scenes.find((q) => f >= q.start && f < q.start + q.frames), bs = (s?.visual as { beats?: { at: number; achievement?: string }[] } | undefined)?.beats; if (!s || !bs) return false;
  const t = (f - s.start) / fps, b = [...bs].reverse().find((q) => q.at <= t); return !!b?.achievement && t - b.at < 2.8; };
const RecFrame: React.FC<{ fps: number; scenes: SceneProps[] }> = ({ fps, scenes }) => {
  const f = useCurrentFrame(), busy = topBusy(scenes, f, fps); const s = Math.floor(f / fps); const tc = `00:${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  const c = (x: number, y: number, sx: number, sy: number) => <path d={`M ${x} ${y + sy * 70} V ${y} H ${x + sx * 70}`} stroke="#fff" strokeWidth={7} fill="none" opacity={0.85} />;
  return <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
    {c(50, 220, 1, 1)}{c(1030, 220, -1, 1)}{c(50, 1830, 1, -1)}{c(1030, 1830, -1, -1)}
    {busy ? null : <><circle cx={92} cy={268} r={14} fill="#ff2a2a" opacity={Math.floor(f / (fps / 2)) % 2 ? 0.25 : 1} />
    <text x={118} y={281} fontFamily="Montserrat" fontWeight={900} fontSize={36} fill="#fff" opacity={0.9}>REC</text>
    <text x={1000} y={281} textAnchor="end" fontFamily="monospace" fontWeight={700} fontSize={32} fill="#fff" opacity={0.85}>{tc}</text></>}
  </svg>;
};

// No mantener vivo un segundo mundo WebGL invisible detrás de un corte seco.
function overlap(next?: SceneProps) {
  if (!next) return 0;
  const tr = (next.visual as { transition?: string }).transition;
  return tr === "cut" ? 0 : tr === "morph" ? MORPH : HTR[tr ?? ""] ? trBehind(tr!) : FADE;
}

export const Episode: React.FC<EpisodeProps> = (p) => {
  setNarrator((p as { narrator?: string }).narrator);
  setSecondary((p as { secondary?: string }).secondary);   // personaje secundario del canal (cast: secondary, 14-12-2026)   // personaje de humor del canal (motor común, 13-12-2026)
  const titleFrames = Math.round((p.title?.seconds ?? 2.4) * p.fps);
  const frame = useCurrentFrame();
  setUpgrades(p.upgrades, frame, p.fps); setTown((p as { town?: number }).town);   // la calle y las casas de este vídeo (Town.ts)
  setStoryMoon(p.scenes.some((s) => { const v = s.visual as { bg?: string; beats?: { bg?: string }[] }; return ownsMoon(v.bg) || (v.beats ?? []).some((b) => ownsMoon(b.bg)); }), (p.scenes[0]?.visual as { bg?: string } | undefined)?.bg);
  setNoCaptions(!p.captions);   // sin subtítulos el encuadre usa el hueco de abajo (Framing.NOCAP_K)
  const words = React.useMemo(() => p.scenes.flatMap((s) => s.words ?? []), [p.scenes]);
  // forma de la boca del sonido que suena: medida en la voz (26-12-2026, lips.track) o, en las vistas previas viejas, por la letra (19-12-2026)
  if (p.mouth) setViseme(p.mouth[frame] ?? ".", p.mouth[frame - 1] ?? "."); else setViseme(visemeAt(words, frame));
  VOICE.now = frame / p.fps; VOICE.list = p.accents ?? null; VOICE.turns = React.useMemo(() => p.scenes.flatMap((s) => ((s as { turns?: { from: number; who: string }[] }).turns ?? [{ from: s.start, who: "main" }]).map((x) => ({ at: x.from / p.fps, who: x.who }))), [p.scenes, p.fps]);
  // cómo va el protagonista (fumado, borracho…), cuándo le da el hipo y cuánto lleva callada la voz (Tipsy.ts, 28-12-2026)
  const hics = React.useMemo(() => p.scenes.flatMap((s) => (s as { hics?: number[] }).hics ?? []), [p.scenes]), hush = React.useMemo(() => hushes(p.mouth, words, p.fps), [p.mouth, words, p.fps]);
  { const s = p.scenes.find((x) => frame >= x.start && frame < x.start + x.frames) as { buzz?: string } | undefined, q = hush.find(([a, b]) => frame >= a && frame < b); Object.assign(BUZZ, { state: s?.buzz ?? null, now: frame / p.fps, hics, quiet: q ? [(frame - q[0]) / p.fps, (q[1] - q[0]) / p.fps] : [-1, 0] }); }
  return (
    <SpeechCtx.Provider value={p.mouth ? p.voiceLevel?.[frame] ?? 0 : mouthAt(words, frame, p.voiceLevel?.[frame])}>
    <SpeakerCtx.Provider value={speakerAt(p.scenes, frame)}>
    <TurnCtx.Provider value={turnAt(p.scenes, frame)}>
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <TexDefs />
      {p.scenes.map((s, i) => (
        <Sequence key={s.id} from={s.start} durationInFrames={s.frames + overlap(p.scenes[i + 1])} layout="none">
          <Scene s={s} p={p} first={i === 0} next={p.scenes[i + 1]} />
        </Sequence>
      ))}
      {p.scenes.map((s, i) => { const tv = s.visual as { transition?: string; tr_dir?: number; tr_tint?: string }; return i > 0 && tv.transition && HTR[tv.transition] ? (
        <React.Fragment key={`tr-${s.id}`}>
          {trAhead(tv.transition) > 0 ? <Sequence from={s.start - trAhead(tv.transition)} durationInFrames={trAhead(tv.transition)} layout="none"><Scene s={s} p={p} first={false} preroll /></Sequence> : null}
          <Sequence from={s.start - trPre(tv.transition)} durationInFrames={HTR[tv.transition]} layout="none"><TrFx kind={tv.transition} dir={tv.tr_dir ?? 1} tint={tv.tr_tint} n={i} from={p.scenes[i - 1].id} to={s.id} who={(p as { narrator?: string }).narrator} /></Sequence>
        </React.Fragment>) : null; })}
      {(p as { teaser?: Teaser }).teaser ? <Sequence from={0} durationInFrames={(p as { teaser?: Teaser }).teaser!.frames} layout="none">
        <TeaserOpen tz={(p as { teaser?: Teaser }).teaser!} s={p.scenes[(p as { teaser?: Teaser }).teaser!.scene]} p={p} /></Sequence> : null}
      {p.loop && p.scenes.length > 1 ? (   // final en bucle: los últimos fotogramas se funden con el principio, así al repetirse no hay salto
        <Sequence from={Math.max(0, p.total_frames - LOOP)} durationInFrames={LOOP} layout="none"><LoopIn s={p.scenes[0]} p={p} /></Sequence>) : null}
      {has("clean_frame") ? null : <Grain />}
      {p.title ? <Sequence from={0} durationInFrames={titleFrames}><Title text={p.title.text} part={p.title.part} frames={titleFrames} /></Sequence> : null}
      {(p as { countdown?: boolean }).countdown && !has("clean_frame") ? <Countdown total={p.total_frames} fps={p.fps} /> : null}
      {(p as { frame?: string }).frame === "rec" ? <RecFrame fps={p.fps} scenes={p.scenes} /> : null}
      {p.captions ? <Captions scenes={p.scenes} mode={p.captionsStyle} pos={p.captionsPosition} /> : null}
      {p.header ? <Header text={p.header.text} label={p.header.label} /> : p.hookHeader ? <HookHeader text={p.hookHeader.text} hi={p.hookHeader.hi} /> : null}
      {p.watermark ? <div style={{ position: "absolute", top: 120, width: "100%", textAlign: "center", fontFamily: "Montserrat", fontWeight: 900, fontSize: 30, letterSpacing: 6, color: "rgba(255,255,255,.55)" }}>{p.watermark}</div> : null}
    </AbsoluteFill>
    </TurnCtx.Provider>
    </SpeakerCtx.Provider>
    </SpeechCtx.Provider>
  );
};
