// Estilo «investigación» (1-12-2026): decorados 3D low-poly con Three.js (WebGL; en la nube se renderiza con SwiftShader).
// Cada decorado se construye una vez por escena y en cada fotograma solo se mueven cámara, luces y pantallas:
// todo depende de `t`, nada de relojes ni azar sin semilla, así el render es determinista y paralelizable.
import React, { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { checkGl, dropGl, guardGl } from "./GlGuard";

export type InvSet = string;   // escenario base: ver BASES más abajo y cutaway/engine/locations.py
export type { InvSky } from "./invkit";
import { InvSky, Kit, M, Det, View, Built, hash, radarScreen, fadeAt, rain, airliner, LocVar, BuildOut, applyVariant } from "./invkit";
import { buildCabin, buildInflight, buildRunway, buildTerminal, buildCrashsite, buildTracon } from "./InvAir";
import { buildPress, buildCrisis } from "./InvCommon";
import { buildEngineroom, buildCorridor, buildLiferaft, buildHelo, buildPort, buildRadioroom } from "./InvSea";
import { buildRoadbridge, buildRail, buildDam, buildPlant, buildRefinery, buildMountain, buildCave, buildForest } from "./InvLand";
import { SPEC_BUILDERS } from "./InvCompose";
import { buildStreet, buildRubble, buildAtrium, buildHighrise, buildSubway, buildHospital, buildCitymap, buildCourtroom, buildNewsroom } from "./InvCity";
export type InvCam = "push" | "orbit" | "drift" | "still";
export const INV_SETS: InvSet[] = ["atc", "desk", "cockpit", "ocean", "hangar", "freighter", "bridge", "seabed", "mine", "drillsite", "ditching"];

export interface InvShot { at: number; k: number; loc?: LocVar; view?: string }
const VIEWS = ["wide", "d0", "close", "low", "d1", "left", "high", "d2", "right"];   // = cutaway/engine/shots.py VIEWS
const vk = (sh: InvShot) => (sh.view && VIEWS.includes(sh.view) ? VIEWS.indexOf(sh.view) : sh.k);
export interface Inv3DProps { set: InvSet; shots?: InvShot[]; sky?: InvSky; cam?: InvCam; alert?: boolean; lost?: number; t: number; dur: number; uid: string; dim?: number;
  /** mine: nivel del agua [inicio, fin] de 0 (seco) a 1 (hasta el techo) */ level?: [number, number];
  /** mine: tubería de aire comprimido con burbujas */ air?: boolean;
  /** mine: chorro de agua entrando por el fondo */ breach?: boolean;
  /** drillsite: la cápsula de rescate sube por el pozo */ capsule?: boolean;
  /** ditching: el avión baja planeando y se posa en el agua */ landing?: boolean;
  /** ditching: pasajeros sobre las alas y ferris llegando */ rescue?: boolean }

const W = 1080, H = 1920;
// Resolución interna del 3D (1-12-2026): el WebGL por software (SwiftShader) cuesta por píxel; a 0,5 se dibujan 4 veces menos
// píxeles y el canvas se escala por CSS. Los textos (titular, subtítulos, pruebas) son HTML y siguen nítidos a 1080×1920.
const Q = 0.5;


// ------------------------------------------------------------------ decorados
function buildAtc(k: Kit, sky: InvSky, p: Inv3DProps) {
  const s = k.s;
  k.room(0x1b2233, 0x1a2236);
  k.window(sky, -1, 3.6, -4.5, 9, 3.4);
  k.box(5.2, 0.12, 1.4, M(0x3a3f4f), -0.6, 1.0, -1.6); k.box(5.2, 0.95, 0.08, M(0x2a2e3a), -0.6, 0.5, -1.0);
  const radar = radarScreen(k, p.lost !== undefined);
  k.monitor(-0.6, 1.85, -2.0, 0, radar.mat);
  k.monitor(-2.4, 1.85, -2.0, 0.35, new THREE.MeshBasicMaterial({ color: 0x0a2a3a, toneMapped: false }));
  k.monitor(1.2, 1.85, -2.0, -0.35, new THREE.MeshBasicMaterial({ color: 0x0b2236, toneMapped: false }));
  k.box(0.9, 0.04, 0.3, M(0x22252f), -0.6, 1.08, -1.25);
  const mug = k.add(new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.2, 8), M(0xd9d4c7))); mug.position.set(0.5, 1.16, -1.3);
  k.box(0.4, 0.01, 0.55, M(0xe9e4d6), -1.6, 1.07, -1.4).rotation.y = 0.2;
  k.box(0.7, 0.08, 0.7, M(0x1f222b), -0.6, 0.6, -0.3); k.box(0.6, 0.5, 0.08, M(0x1f222b), -0.6, 0.95, 0.08);
  k.person({ x: -0.6, z: -0.45, ry: Math.PI, shirt: 0x4b6fa8, seated: true, headset: true });
  s.add(new THREE.HemisphereLight(0x5a78b8, 0x0b0e16, 0.55));
  const moon = new THREE.DirectionalLight(0x8fb2ff, sky === "day" ? 1.6 : 0.8); moon.position.set(-3, 6, -6); s.add(moon);
  const glow = new THREE.PointLight(0x46ff9a, 6, 5, 1.6); glow.position.set(-0.6, 1.9, -1.6); glow.castShadow = true; s.add(glow);
  const lamp = new THREE.SpotLight(0xffc27a, 25, 8, 0.55, 0.6, 1.5); lamp.position.set(2.4, 4.2, -0.6); lamp.target.position.set(0.3, 1, -1.4); lamp.castShadow = true; s.add(lamp, lamp.target);
  const red = new THREE.PointLight(0xff3b30, 0, 4, 2); red.position.set(1.3, 2.2, -1.7); s.add(red);
  return { pos: new THREE.Vector3(1.9, 3.0, 4.3), look: new THREE.Vector3(-0.4, 1.6, -1.6), details: [[-0.25, 2.15, -0.7, -0.6, 1.85, -2.0], [1.4, 1.5, -0.6, -0.6, 1.7, -0.4], [-1.6, 2.6, -1.0, -1.0, 3.6, -4.4]] as Det[],
    update: (t: number) => { radar.draw(-1.2 + t * 2.4, fadeAt(t, p.lost)); red.intensity = p.alert ? 2.5 + 2 * Math.max(0, Math.sin(t * 9)) : 0; } };
}

function buildDesk(k: Kit, sky: InvSky, p: Inv3DProps) {
  const s = k.s;
  k.room(0x2a2018, 0x25262e);
  k.window(sky, 2.6, 3.4, -4.5, 3.2, 2.6, false);
  // tablero de corcho con papeles y hilos rojos
  k.box(3.4, 2.2, 0.08, M(0x9a6b3f), -1.6, 3.0, -4.35);
  const papers: THREE.Vector3[] = [];
  for (let i = 0; i < 9; i++) {
    const x = -3.0 + (i % 3) * 1.1 + k.r() * 0.3, y = 3.7 - Math.floor(i / 3) * 0.7 + k.r() * 0.1;
    const pp = k.box(0.55, 0.42, 0.01, M(i % 4 === 0 ? 0xf6e7a6 : 0xeeeae0), x, y, -4.3); pp.rotation.z = (k.r() - 0.5) * 0.2; papers.push(new THREE.Vector3(x, y, -4.28));
    const pin = k.add(new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 6), M(0xd62828))); pin.position.set(x, y + 0.16, -4.27);
  }
  const strM = new THREE.LineBasicMaterial({ color: 0xd62828 }); k.disposables.push(strM);
  for (const [a, b] of [[0, 4], [4, 8], [1, 5], [5, 6], [2, 4]]) { const gm = new THREE.BufferGeometry().setFromPoints([papers[a], papers[b]]); k.disposables.push(gm); k.add(new THREE.Line(gm, strM)); }
  // mesa, portátil, lámpara
  k.box(3.4, 0.1, 1.5, M(0x5a3d26), 0, 1.0, -1.6);
  for (const x of [-1.6, 1.6]) for (const z of [-2.25, -0.95]) k.box(0.1, 1.0, 0.1, M(0x3c2a1b), x, 0.5, z);
  const lap = new THREE.Group(); k.add(lap); lap.position.set(0, 1.06, -1.7);
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.04, 0.75), M(0xb8bcc6)); lap.add(base);
  const { tx: scrTx, g: sg } = k.canvasTex(512, 320, () => undefined);
  const drawScreen = (t: number) => {
    sg.fillStyle = "#0f1726"; sg.fillRect(0, 0, 512, 320); sg.fillStyle = "#1e2b44"; sg.fillRect(0, 0, 512, 34);
    sg.fillStyle = "#ff3b30"; sg.font = "bold 20px monospace"; sg.fillText("CASE FILE", 16, 24);
    for (let i = 0; i < 6; i++) { sg.fillStyle = i === 3 ? "#ff6b5e" : "#5c6f8f"; sg.fillRect(20, 60 + i * 36, 200 + ((i * 97) % 220), 12); }
    sg.strokeStyle = "#ffd400"; sg.lineWidth = 4; sg.strokeRect(300, 70, 180, 140); sg.fillStyle = "#26344f"; sg.fillRect(304, 74, 172, 132);
    if (Math.floor(t * 2) % 2 === 0) { sg.fillStyle = "#dfe7f5"; sg.fillRect(20 + ((t * 40) % 300), 280, 12, 20); }
    scrTx.needsUpdate = true;
  };
  drawScreen(0);
  const lid = new THREE.Group(); lid.position.set(0, 0.02, -0.37); lid.rotation.x = -0.25; lap.add(lid);
  const lidB = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.72, 0.04), M(0xb8bcc6)); lidB.position.y = 0.36; lid.add(lidB);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.62), new THREE.MeshBasicMaterial({ map: scrTx, toneMapped: false })); scr.position.set(0, 0.36, 0.022); lid.add(scr);
  const lampP = k.add(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 6), M(0x222222))); lampP.position.set(1.3, 1.5, -2.0); lampP.rotation.z = 0.3;
  const shade = k.add(new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.3, 10, 1, true), M(0x2d6a4f, { side: THREE.DoubleSide }))); shade.position.set(1.12, 1.95, -1.9); shade.rotation.z = 0.9;
  for (let i = 0; i < 4; i++) k.box(0.42, 0.012, 0.56, M(0xeeeae0), -1.0 + k.r() * 0.3, 1.06 + i * 0.012, -1.4 + k.r() * 0.2).rotation.y = (k.r() - 0.5) * 0.5;
  const mug = k.add(new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.2, 8), M(0x8a2b2b))); mug.position.set(0.85, 1.15, -1.3);
  k.box(0.7, 0.08, 0.7, M(0x1f222b), 0, 0.6, -0.4); k.box(0.6, 0.6, 0.08, M(0x1f222b), 0, 1.0, -0.02);
  k.person({ x: 0, z: -0.5, ry: Math.PI, shirt: 0x3d5a80, seated: true, hair: 0x3b2416 });
  s.add(new THREE.HemisphereLight(0x6b7fb0, 0x120c08, 0.45));
  const lamp = new THREE.SpotLight(0xffc98a, 30, 7, 0.7, 0.5, 1.4); lamp.position.set(1.1, 2.0, -1.9); lamp.target.position.set(0.2, 1, -1.6); lamp.castShadow = true; s.add(lamp, lamp.target);
  const glow = new THREE.PointLight(0x7fb0ff, 3.5, 3, 1.6); glow.position.set(0, 1.5, -1.5); s.add(glow);
  const board = new THREE.SpotLight(0xfff0d6, 18, 8, 0.5, 0.6, 1.4); board.position.set(-1.6, 5.5, -2.0); board.target.position.set(-1.6, 3, -4.3); s.add(board, board.target);
  const red = new THREE.PointLight(0xff3b30, 0, 5, 2); red.position.set(-1.5, 2.5, -1); s.add(red);
  return { pos: new THREE.Vector3(1.6, 2.6, 2.6), look: new THREE.Vector3(-0.5, 1.9, -2.6), details: [[0.55, 1.75, -0.7, 0.0, 1.4, -2.0], [-0.9, 3.1, -1.6, -1.6, 3.2, -4.3], [1.4, 1.5, -0.4, 0.0, 1.6, -0.5]] as Det[],
    update: (t: number) => { drawScreen(t); red.intensity = p.alert ? 2 + 2 * Math.max(0, Math.sin(t * 8)) : 0; } };
}

function buildCockpit(k: Kit, sky: InvSky, p: Inv3DProps) {
  const s = k.s;
  s.background = new THREE.Color(0x0a0d14);
  // parabrisas
  const win = new THREE.Mesh(new THREE.PlaneGeometry(7, 2.6), new THREE.MeshBasicMaterial({ map: k.skyTex(sky, sky === "night"), toneMapped: false })); win.position.set(0, 2.55, -3.2); k.add(win);
  const fm = M(0x2b2f38);
  k.box(7.4, 0.5, 0.3, fm, 0, 3.95, -3.1); k.box(0.22, 2.8, 0.3, fm, 0, 2.5, -3.05);
  for (const sx of [-1, 1]) { const pil = k.box(0.5, 2.9, 0.4, fm, sx * 3.4, 2.5, -2.9); pil.rotation.z = sx * 0.12; }
  // panel de instrumentos
  const { tx, g } = k.canvasTex(1024, 256, () => undefined);
  const drawPanel = (t: number) => {
    g.fillStyle = "#15181f"; g.fillRect(0, 0, 1024, 256);
    for (let i = 0; i < 6; i++) {
      const x = 90 + i * 170; g.fillStyle = "#05070a"; g.fillRect(x - 70, 40, 140, 140);
      g.fillStyle = i % 3 === 0 ? "#1d4f91" : "#0b0d12"; g.fillRect(x - 64, 46, 128, i % 3 === 0 ? 64 : 128);
      if (i % 3 === 0) { g.fillStyle = "#7a4b1f"; g.fillRect(x - 64, 110, 128, 64); g.strokeStyle = "#fff"; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 40, 110 + Math.sin(t * 1.3 + i) * 10); g.lineTo(x + 40, 110 - Math.sin(t * 1.3 + i) * 10); g.stroke(); }
      else { g.strokeStyle = "#57ff9a"; g.lineWidth = 3; g.beginPath(); g.arc(x, 110, 44, 0.8, 5.4); g.stroke(); g.beginPath(); g.moveTo(x, 110); g.lineTo(x + Math.cos(t * 0.7 + i) * 40, 110 + Math.sin(t * 0.7 + i) * 40); g.stroke(); }
    }
    const on = p.alert && Math.floor(t * 3) % 2 === 0;
    g.fillStyle = on ? "#ff2a1a" : "#3a1512"; g.fillRect(460, 196, 104, 44); g.fillStyle = on ? "#fff" : "#7a3a35"; g.font = "bold 22px monospace"; g.fillText("WARN", 484, 226);
    tx.needsUpdate = true;
  };
  drawPanel(0);
  const panel = k.box(6.6, 1.2, 0.8, M(0x1c1f27), 0, 1.15, -2.4); panel.rotation.x = -0.25;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 1.0), new THREE.MeshBasicMaterial({ map: tx, toneMapped: false })); face.position.set(0, 1.2, -1.98); face.rotation.x = -0.25; k.add(face);
  k.box(0.45, 0.25, 1.2, M(0x1c1f27), 0, 0.85, -1.4);   // pedestal central
  for (const sx of [-1, 1]) { k.box(0.05, 0.45, 0.05, M(0x111111), sx * 0.1, 1.15, -1.3).rotation.x = -0.3; }
  for (const sx of [-1, 1]) {
    k.box(0.6, 1.0, 0.2, M(0x2e3440), sx * 0.5, 0.85, 0.35);   // respaldo bajo: no tapa al piloto
    k.person({ x: sx * 0.5, z: -0.2, ry: Math.PI, shirt: 0xf2f2f2, seated: true, headset: true, hair: sx < 0 ? 0x2a1a12 : 0x6b6b6b });
    const yoke = k.box(0.4, 0.08, 0.08, M(0x111111), sx * 0.5, 1.2, -1.15); yoke.rotation.x = -0.2;
    for (const st of [1, -1]) { const ep = k.add(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 8), M(0xd9d9d9))); ep.position.set(sx * 0.5 + st * 0.06, 1.95, -0.14); }   // charreteras
  }
  s.add(new THREE.HemisphereLight(0x8aa4d6, 0x0b0e16, sky === "day" ? 1.1 : 0.5));
  const key = new THREE.DirectionalLight(sky === "dusk" ? 0xffa060 : 0xb8ccff, sky === "day" ? 2.2 : 0.9); key.position.set(0, 4, -6); key.castShadow = true; s.add(key);
  const glow = new THREE.PointLight(0x7fd0ff, 6, 5, 1.6); glow.position.set(0, 1.6, -1.6); s.add(glow);
  const fill = new THREE.PointLight(0xb8c8ff, 5, 7, 1.5); fill.position.set(0, 3.2, 2.2); s.add(fill);   // relleno desde detrás: se leen las siluetas de los pilotos
  const red = new THREE.PointLight(0xff2a1a, 0, 6, 1.6); red.position.set(0, 2.6, -1.2); s.add(red);
  const bolt = new THREE.PointLight(0xdfe8ff, 0, 30, 1); bolt.position.set(0, 4, -6); s.add(bolt);
  return { pos: new THREE.Vector3(0.1, 2.85, 3.9), look: new THREE.Vector3(0, 1.85, -2.2), details: [[0.35, 1.95, -0.7, 0.0, 1.2, -2.0], [0.0, 2.3, 0.2, 0.0, 2.6, -3.2], [1.4, 2.2, -1.2, 0.5, 1.9, -0.2]] as Det[],
    update: (t: number) => { drawPanel(t); red.intensity = p.alert ? 3 + 3 * Math.max(0, Math.sin(t * 8)) : 0;
      bolt.intensity = sky === "storm" && (t % 3.1 < 0.12 || (t % 3.1 > 0.2 && t % 3.1 < 0.26)) ? 40 : 0; } };
}

function buildOcean(k: Kit, sky: InvSky, p: Inv3DProps) {
  const s = k.s;
  const bg = { night: 0x060a14, dusk: 0x2a1f35, day: 0x7fa6c9, storm: 0x1b2029 }[sky];
  s.background = new THREE.Color(bg); s.fog = new THREE.Fog(bg, 10, 40);
  const geo = new THREE.PlaneGeometry(60, 60, 60, 60); geo.rotateX(-Math.PI / 2); k.disposables.push(geo);
  const sea = new THREE.Mesh(geo, M(sky === "day" ? 0x2d6c8f : 0x0f2a44, { roughness: 0.4, metalness: 0.1 })); sea.receiveShadow = true; k.add(sea);
  const base = (geo.attributes.position.array as Float32Array).slice();
  const amp = sky === "storm" ? 0.55 : 0.22;
  const debris: { m: THREE.Mesh; x: number; z: number; ph: number }[] = [];
  for (let i = 0; i < 9; i++) {
    const w = 0.3 + k.r() * 0.9; const m = k.box(w, 0.1, 0.25 + k.r() * 0.5, M(i % 3 === 0 ? 0xd8dde3 : 0x8b94a1), 0, 0, 0);
    debris.push({ m, x: -3 + k.r() * 7, z: -4 + k.r() * 6, ph: k.r() * 6 });
  }
  const ring = k.add(new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.1, 6, 14), M(0xff6a1a))); debris.push({ m: ring, x: 1.2, z: -1.5, ph: 1 });
  // barco de búsqueda con foco
  const ship = new THREE.Group(); k.add(ship); ship.position.set(-6, 0, -12);
  const hull = new THREE.Mesh(new THREE.BoxGeometry(4, 0.9, 1.3), M(0xc94a2a)); hull.position.y = 0.4; ship.add(hull);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.9, 1.0), M(0xeeeeee)); cab.position.set(0.6, 1.3, 0); ship.add(cab);
  const spot = new THREE.SpotLight(0xfff3d0, 22, 30, 0.2, 0.6, 1.5); spot.position.set(-4.8, 2.2, -12); spot.castShadow = true; k.add(spot); k.add(spot.target);
  const beamGeo = new THREE.ConeGeometry(1.6, 12, 16, 1, true); beamGeo.translate(0, -6, 0); beamGeo.rotateX(-Math.PI / 2); k.disposables.push(beamGeo);
  const beam = new THREE.Mesh(beamGeo, new THREE.MeshBasicMaterial({ color: 0xfff3d0, transparent: true, opacity: 0.05, depthWrite: false })); k.add(beam);
  if (sky === "night") { const moon = new THREE.Mesh(new THREE.SphereGeometry(1.2, 16, 12), new THREE.MeshBasicMaterial({ color: 0xeef2ff })); moon.position.set(10, 12, -35); k.add(moon); }
  s.add(new THREE.HemisphereLight(0x7f9cd6, 0x050810, sky === "day" ? 1.2 : 0.45));
  const moonL = new THREE.DirectionalLight(0xbfd0ff, sky === "day" ? 2 : 0.7); moonL.position.set(10, 12, -20); s.add(moonL);
  const red = new THREE.PointLight(0xff3b30, 0, 8, 1.5); red.position.set(1.2, 1, -1.5); s.add(red);
  const pos = geo.attributes.position;
  return { pos: new THREE.Vector3(2.5, 2.6, 7.5), look: new THREE.Vector3(-0.5, 0.2, -4), details: [[3.0, 1.3, 2.0, 1.2, 0.0, -1.5], [-2.0, 2.2, -4.0, -6.0, 1.0, -12.0], [0.5, 0.8, 3.0, -1.0, 0.2, -2.0]] as Det[],
    update: (t: number) => {
      const a = pos.array as Float32Array;
      for (let i = 0; i < a.length; i += 3) { const x = base[i], z = base[i + 2]; a[i + 1] = amp * (Math.sin(x * 0.45 + t * 1.2) + 0.6 * Math.sin(z * 0.7 - t * 0.9) + 0.3 * Math.sin((x + z) * 1.3 + t * 2)); }
      pos.needsUpdate = true; geo.computeVertexNormals();
      for (const d of debris) { const y = amp * (Math.sin(d.x * 0.45 + t * 1.2) + 0.6 * Math.sin(d.z * 0.7 - t * 0.9)); d.m.position.set(d.x, y + 0.05, d.z); d.m.rotation.set(Math.sin(t + d.ph) * 0.15, d.ph, Math.cos(t * 0.8 + d.ph) * 0.15); }
      ship.position.y = amp * 0.6 * Math.sin(t * 1.1); ship.rotation.z = 0.04 * Math.sin(t * 0.9);
      const tx = -2 + 4 * Math.sin(t * 0.45), tz = -3 + 1.5 * Math.cos(t * 0.3);
      spot.target.position.set(tx, 0, tz); beam.position.copy(spot.position); beam.lookAt(tx, 0, tz);
      red.intensity = p.alert ? 3 + 3 * Math.max(0, Math.sin(t * 7)) : 0;
    } };
}

function buildHangar(k: Kit, _sky: InvSky, p: Inv3DProps) {
  const s = k.s;
  s.background = new THREE.Color(0x0c0f15); s.fog = new THREE.Fog(0x0c0f15, 12, 30);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), M(0x4a4e57)); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; k.add(fl);
  // cuadrícula en el suelo donde se ordenan los restos
  const gm = new THREE.LineBasicMaterial({ color: 0xe8c547 }); k.disposables.push(gm);
  for (let i = -4; i <= 4; i++) { const g1 = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(i * 1.2, 0.01, -8), new THREE.Vector3(i * 1.2, 0.01, 2)]); k.disposables.push(g1); k.add(new THREE.Line(g1, gm)); }
  for (let j = -6; j <= 1; j++) { const g2 = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-4.8, 0.01, j * 1.2), new THREE.Vector3(4.8, 0.01, j * 1.2)]); k.disposables.push(g2); k.add(new THREE.Line(g2, gm)); }
  // fuselaje reconstruido sobre andamio: anillos con huecos
  const fus = new THREE.Group(); k.add(fus); fus.position.set(0, 2.2, -5.5); fus.rotation.y = 0.35;
  for (let i = 0; i < 9; i++) {
    const missing = [2, 5, 6].includes(i);
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 0.75, 16, 1, true, missing ? 0.6 : 0, missing ? Math.PI * 1.1 : Math.PI * 2), M(i % 2 ? 0xc9ced6 : 0xb7bdc7, { side: THREE.DoubleSide }));
    seg.rotation.z = Math.PI / 2; seg.position.x = -3.2 + i * 0.8; seg.castShadow = true; fus.add(seg);
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.25, 0.05), M(0x1d2735)); win.position.set(-3.2 + i * 0.8, 0.5, 1.6); if (!missing) fus.add(win);
  }
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.14, 0.02), M(0xc0392b)); stripe.position.set(0, 0.15, 1.62); fus.add(stripe);
  for (let i = 0; i < 5; i++) { const sc = k.box(0.08, 2.2, 0.08, M(0x6f747d), -2.8 + i * 1.4, 0.0, 0, fus); sc.position.y = -1.1 - 0.5; sc.position.z = 1.0; const sc2 = sc.clone(); sc2.position.z = -1.0; fus.add(sc2); }
  // restos etiquetados en el suelo
  for (let i = 0; i < 10; i++) {
    const x = -4 + (i % 5) * 2 + k.r() * 0.5, z = -1.5 + Math.floor(i / 5) * 1.6 + k.r() * 0.4;
    const d = k.box(0.5 + k.r() * 0.8, 0.08 + k.r() * 0.15, 0.4 + k.r() * 0.6, M(i % 3 ? 0xa9afb9 : 0x7c838e), x, 0.08, z); d.rotation.y = k.r() * 3;
    const tag = k.box(0.12, 0.01, 0.08, M(0xffd400), x + 0.3, 0.2, z + 0.2); tag.rotation.y = 0.3;
  }
  k.person({ x: -1.1, z: -1.4, ry: 2.6, shirt: 0x1f3b73, hardhat: true, cap: 0xffffff });
  k.person({ x: 0.8, z: -0.4, ry: 3.6, shirt: 0x1f3b73, hardhat: true, cap: 0xffffff, face: true });
  s.add(new THREE.HemisphereLight(0x8a96ad, 0x141418, 0.5));
  const lights: THREE.SpotLight[] = [];
  for (const x of [-4, 0, 4]) { const l = new THREE.SpotLight(0xeef3ff, 60, 16, 0.6, 0.5, 1.3); l.position.set(x, 9, -3); l.target.position.set(x * 0.6, 0, -3); l.castShadow = x === 0; s.add(l, l.target); lights.push(l);
    const fx = k.add(new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.6, 0.3, 10), M(0x30343c))); fx.position.set(x, 9, -3); }
  const red = new THREE.PointLight(0xff3b30, 0, 8, 1.5); red.position.set(0, 3, -2); s.add(red);
  return { pos: new THREE.Vector3(2.6, 3.4, 8.5), look: new THREE.Vector3(0, 1.7, -3.2), details: [[2.2, 2.6, -1.2, 0.0, 2.2, -5.5], [0.6, 1.6, 2.4, -1.0, 0.1, -1.0], [2.0, 2.0, 2.5, 0.8, 1.6, -0.4]] as Det[],
    update: (t: number) => { red.intensity = p.alert ? 3 + 3 * Math.max(0, Math.sin(t * 7)) : 0; lights[2].intensity = 60 * (0.92 + 0.08 * Math.sin(t * 13)); } };
}

/** Carguero de los Grandes Lagos (casco largo, puente a proa, castillo a popa, escotillas): se usa en `freighter` y `seabed`. */
function lakeFreighter(k: Kit, hullColor = 0x5a1d1a) {
  const g = new THREE.Group();
  const hull = new THREE.Mesh(new THREE.BoxGeometry(14, 1.6, 1.9), M(hullColor)); hull.position.y = 0.3; hull.castShadow = true; g.add(hull);
  const bowShape = new THREE.Shape(); bowShape.moveTo(0, -0.95); bowShape.lineTo(1.4, 0); bowShape.lineTo(0, 0.95); bowShape.closePath();
  const bowGeo = new THREE.ExtrudeGeometry(bowShape, { depth: 1.6, bevelEnabled: false }); bowGeo.rotateX(Math.PI / 2); bowGeo.translate(7, 1.1, 0);
  const bow = new THREE.Mesh(bowGeo, M(hullColor)); g.add(bow); k.disposables.push(bowGeo);
  const boot = new THREE.Mesh(new THREE.BoxGeometry(14.1, 0.5, 1.95), M(0x1b1b1f)); boot.position.y = -0.35; g.add(boot);   // franja oscura en la flotación
  const deck = new THREE.Mesh(new THREE.BoxGeometry(13.6, 0.05, 1.8), M(0x6b2a24)); deck.position.y = 1.12; g.add(deck);
  for (let i = 0; i < 14; i++) { const h = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, 1.3), M(0x8d9096)); h.position.set(-4.6 + i * 0.68, 1.2, 0); g.add(h); }
  const pilot = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.3, 1.7), M(0xf0efe9)); pilot.position.set(6.1, 1.8, 0); pilot.castShadow = true; g.add(pilot);
  const pw = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.3, 1.5), new THREE.MeshBasicMaterial({ color: 0xffe2a0 })); pw.position.set(6.66, 2.2, 0); g.add(pw);
  const stern = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.2, 1.8), M(0xf0efe9)); stern.position.set(-6.0, 1.7, 0); stern.castShadow = true; g.add(stern);
  const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 0.9, 10), M(0x1b1b1f)); stack.position.set(-6.4, 2.7, 0); g.add(stack);
  const sw = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.25, 1.6), new THREE.MeshBasicMaterial({ color: 0xffd38a })); sw.position.set(-5.08, 1.9, 0); g.add(sw);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.4, 6), M(0xdedede)); mast.position.set(6.1, 3.1, 0); g.add(mast);
  return k.add(g);
}

/** Lluvia: segmentos que caen en un volumen delante de la cámara (determinista con t). */

function buildFreighter(k: Kit, sky: InvSky, p: Inv3DProps) {
  const s = k.s; const storm = sky === "storm";
  const bg = { night: 0x060a14, dusk: 0x2a1f35, day: 0x7fa6c9, storm: 0x161b24 }[sky];
  s.background = new THREE.Color(bg); s.fog = new THREE.Fog(bg, 14, 48);
  const geo = new THREE.PlaneGeometry(90, 90, 90, 90); geo.rotateX(-Math.PI / 2); k.disposables.push(geo);
  const sea = new THREE.Mesh(geo, M(storm ? 0x1d3a4f : 0x123049, { roughness: 0.35, metalness: 0.15 })); sea.receiveShadow = true; k.add(sea);
  const base = (geo.attributes.position.array as Float32Array).slice(); const amp = storm ? 0.9 : 0.3;
  const wave = (x: number, z: number, t: number) => amp * (Math.sin(x * 0.32 + t * 1.3) + 0.7 * Math.sin(z * 0.55 - t * 1.0) + 0.35 * Math.sin((x - z) * 0.9 + t * 2.2));
  const ship = lakeFreighter(k); ship.position.set(0, 0, -6); ship.rotation.y = -0.95;   // proa hacia la cámara en diagonal: se ve el barco entero
  // espuma y rociones que rompen sobre la cubierta
  const spray: { m: THREE.Mesh; ph: number; x: number }[] = [];
  const sprayM = M(0xe8eef5, { transparent: true, opacity: 0.85 });
  for (let i = 0; i < 26; i++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.18 + k.r() * 0.22, 0), sprayM); ship.add(m); spray.push({ m, ph: k.r(), x: -6 + k.r() * 13 }); }
  const rainUp = storm ? rain(k, 500, new THREE.Vector3(0, 5, 0), new THREE.Vector3(22, 14, 14)) : null;
  s.add(new THREE.HemisphereLight(0x7f9cd6, 0x050810, storm ? 0.7 : 0.5));
  const key = new THREE.DirectionalLight(0xbfd0ff, storm ? 1.1 : 0.8); key.position.set(8, 14, 6); key.castShadow = true; s.add(key);
  const bolt = new THREE.PointLight(0xdfe8ff, 0, 80, 0.8); bolt.position.set(-10, 18, -20); s.add(bolt);
  const red = new THREE.PointLight(0xff3b30, 0, 10, 1.5); red.position.set(6, 3, -5); s.add(red);
  const pos = geo.attributes.position;
  return { pos: new THREE.Vector3(7.5, 5.5, 13), look: new THREE.Vector3(0.5, 1.2, -5.5), details: [[8.0, 3.6, 4.0, 4.0, 1.8, -0.3], [0.5, 4.2, -4.0, -4.0, 2.0, -11.5], [4.5, 1.0, 6.0, 1.0, 1.4, -3.0]] as Det[],
    update: (t: number) => {
      const a = pos.array as Float32Array;
      for (let i = 0; i < a.length; i += 3) a[i + 1] = wave(base[i], base[i + 2], t);
      pos.needsUpdate = true; geo.computeVertexNormals();
      // cabeceo y balance siguiendo el oleaje bajo proa y popa
      const bowY = wave(3, -1, t), sternY = wave(-3, -11, t);
      ship.position.y = (bowY + sternY) / 2 - 0.15; ship.rotation.z = Math.atan2(bowY - sternY, 12) * 1.4; ship.rotation.x = (storm ? 0.09 : 0.03) * Math.sin(t * 1.1);
      for (const sp of spray) { const c = ((t * 0.7 + sp.ph) % 1); const burst = storm ? Math.max(0, Math.sin((t * 0.9 + sp.ph * 0.3) * Math.PI)) : 0.2;
        sp.m.position.set(sp.x + c * 0.8, 1.2 + c * 2.2 * burst, (sp.ph - 0.5) * 2.4 * (1 + c)); sp.m.scale.setScalar(Math.max(0.01, (1 - c) * burst)); }
      rainUp?.(t);
      bolt.intensity = storm && (t % 3.7 < 0.1 || (t % 3.7 > 0.18 && t % 3.7 < 0.24)) ? 120 : 0;
      red.intensity = p.alert ? 4 + 4 * Math.max(0, Math.sin(t * 7)) : 0;
    } };
}

function buildBridge(k: Kit, sky: InvSky, p: Inv3DProps) {
  const s = k.s;
  s.background = new THREE.Color(0x0b0e14); s.fog = null;
  k.room(0x3b3a36, 0x2b2f36, -3.6);
  // ventanas de proa con mar embravecido
  const { tx: seaTx } = k.canvasTex(1024, 512, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, sky === "storm" ? "#1a1f29" : "#0a1020"); gr.addColorStop(0.55, sky === "storm" ? "#3a4150" : "#16264a"); gr.addColorStop(0.56, "#13283a"); gr.addColorStop(1, "#0b1622");
    g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(220,235,245,${0.15 + k.r() * 0.35})`; const x = k.r() * 1024, y = 290 + k.r() * 200; g.fillRect(x, y, 30 + k.r() * 90, 3 + k.r() * 4); }
  });
  for (const x of [-2.4, 0, 2.4]) {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.6), new THREE.MeshBasicMaterial({ map: seaTx, toneMapped: false })); w.position.set(x, 2.7, -3.48); k.add(w);
  }
  for (const x of [-3.5, -1.2, 1.2, 3.5]) k.box(0.2, 1.8, 0.15, M(0x1a1d24), x, 2.7, -3.42);
  k.box(7.4, 0.2, 0.2, M(0x1a1d24), 0, 1.8, -3.42); k.box(7.4, 0.2, 0.2, M(0x1a1d24), 0, 3.6, -3.42);
  const rainUp = sky === "storm" ? rain(k, 220, new THREE.Vector3(0, 2.7, -3.3), new THREE.Vector3(7, 1.8, 0.1)) : null;
  // consola con radar, timón y radio
  k.box(5.6, 1.0, 0.8, M(0x4a5260), 0, 0.5, -2.7);
  const radar = radarScreen(k, false);
  const rs = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.7), radar.mat); rs.position.set(1.6, 1.25, -2.45); rs.rotation.x = -0.6; k.add(rs);
  k.box(1.0, 0.1, 0.8, M(0x2b2f36), 1.6, 1.02, -2.6);
  const wheel = new THREE.Group(); wheel.position.set(0.55, 1.45, -2.15); k.add(wheel);
  wheel.add(new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.04, 6, 20), M(0x6b4423)));
  for (let i = 0; i < 8; i++) { const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.05, 5), M(0x6b4423)); sp.rotation.z = (i * Math.PI) / 8; wheel.add(sp); }
  k.box(0.12, 0.9, 0.12, M(0x2b2f36), 0.55, 0.95, -2.25);
  // capitán de pie con el micrófono de la radio
  const cap = k.person({ x: -0.55, z: -1.3, ry: 0.55, shirt: 0x1f2a44, hair: 0xd8d8d8, face: true });
  const mic = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.16, 0.06), M(0x111111)); mic.position.set(0.18, 2.02, 0.18); cap.add(mic);
  const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.4, 4, 6), M(0x1f2a44)); arm.position.set(0.26, 1.75, 0.12); arm.rotation.x = -0.4; arm.rotation.z = 0.5; cap.add(arm);
  const capHat = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.25, 0.12, 12), M(0x1f2a44)); capHat.position.set(0, 2.2, 0.02); cap.add(capHat);
  const cord = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.012, 4, 12, Math.PI), M(0x111111)); cord.position.set(0.5, 1.6, 0.0); cord.rotation.y = 1.2; cap.add(cord);
  s.add(new THREE.HemisphereLight(0x8090b0, 0x141210, 0.6));
  const glow = new THREE.PointLight(0x46ff9a, 5, 3.5, 1.6); glow.position.set(1.6, 1.6, -2.2); s.add(glow);
  const lamp = new THREE.SpotLight(0xffc98a, 26, 8, 0.6, 0.6, 1.4); lamp.position.set(0.2, 4.2, 0.8); lamp.target.position.set(-0.5, 1.5, -1.3); lamp.castShadow = true; s.add(lamp, lamp.target);
  const bolt = new THREE.PointLight(0xdfe8ff, 0, 20, 1); bolt.position.set(0, 4, -6); s.add(bolt);
  const red = new THREE.PointLight(0xff2a1a, 0, 7, 1.5); red.position.set(0, 3.4, -1); s.add(red);
  return { pos: new THREE.Vector3(1.2, 2.4, 3.2), look: new THREE.Vector3(-0.2, 1.8, -2.0), details: [[0.45, 2.25, 0.3, -0.55, 2.0, -1.3], [1.35, 2.1, -1.1, 1.6, 1.25, -2.45], [-0.4, 2.4, 0.2, 0.0, 2.7, -3.5]] as Det[], bounds: { x: [-3.3, 3.3] as [number, number], y: [0.8, 3.6] as [number, number] }, roll: (t: number) => (sky === "storm" ? 0.045 : 0.015) * Math.sin(t * 0.9),
    update: (t: number) => { radar.draw(-1 + t * 2.2, fadeAt(t, p.lost)); wheel.rotation.z = 0.35 * Math.sin(t * 0.8); rainUp?.(t);
      bolt.intensity = sky === "storm" && (t % 3.3 < 0.1 || (t % 3.3 > 0.17 && t % 3.3 < 0.22)) ? 30 : 0;
      red.intensity = p.alert ? 2.5 + 2.5 * Math.max(0, Math.sin(t * 7)) : 0; } };
}

function buildSeabed(k: Kit, _sky: InvSky, p: Inv3DProps) {
  const s = k.s;
  s.background = new THREE.Color(0x05203a); s.fog = new THREE.FogExp2(0x05203a, 0.05);
  const geo = new THREE.PlaneGeometry(60, 60, 40, 40); geo.rotateX(-Math.PI / 2); k.disposables.push(geo);
  const a = geo.attributes.position.array as Float32Array; for (let i = 0; i < a.length; i += 3) a[i + 1] = 0.25 * Math.sin(a[i] * 0.4) * Math.cos(a[i + 2] * 0.3) + 0.1 * k.r();
  geo.computeVertexNormals();
  k.add(new THREE.Mesh(geo, M(0x4a4a3a)));
  // dos mitades: proa derecha y popa volcada a cierta distancia
  const bow = lakeFreighter(k); bow.scale.setScalar(0.8); bow.position.set(2.5, 0.9, -5); bow.rotation.set(0.08, -0.5, 0.1);
  bow.children.forEach((c) => { if (c.position.x < -1) c.visible = false; });
  const sternG = lakeFreighter(k); sternG.scale.setScalar(0.8); sternG.position.set(-4, 1.1, -9); sternG.rotation.set(Math.PI, 0.6, 0.15);
  sternG.children.forEach((c) => { if (c.position.x > -1) c.visible = false; });
  for (let i = 0; i < 14; i++) { const d = k.box(0.3 + k.r() * 0.6, 0.1, 0.3 + k.r() * 0.5, M(0x3a2a24), -3 + k.r() * 7, 0.1, -9 + k.r() * 7); d.rotation.y = k.r() * 3; }
  // haces de luz desde la superficie y partículas en suspensión
  const shafts: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) { const sg = new THREE.ConeGeometry(1.2, 18, 12, 1, true); sg.translate(0, -9, 0); k.disposables.push(sg);
    const m = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ color: 0x7fb4d6, transparent: true, opacity: 0.05, depthWrite: false, side: THREE.DoubleSide })); m.position.set(-4 + i * 3, 14, -6 + (i % 2) * 2); m.rotation.z = 0.15; k.add(m); shafts.push(m); }
  const n = 300, pp = new Float32Array(n * 3); for (let i = 0; i < n; i++) pp.set([-8 + k.r() * 16, k.r() * 7, -12 + k.r() * 16], i * 3);
  const pg = new THREE.BufferGeometry(); pg.setAttribute("position", new THREE.BufferAttribute(pp, 3)); k.disposables.push(pg);
  const pts = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0xbfd8e8, size: 0.05, transparent: true, opacity: 0.6 })); k.add(pts);
  s.add(new THREE.HemisphereLight(0x6f9fc8, 0x0a1018, 1.2));
  const top = new THREE.DirectionalLight(0x9cc8e8, 1.6); top.position.set(0, 20, 0); s.add(top);
  const rov = new THREE.SpotLight(0xfff3d6, 140, 22, 0.4, 0.5, 1.2); rov.position.set(4, 3, 3); rov.target.position.set(1.5, 0.8, -5); s.add(rov, rov.target);
  const red = new THREE.PointLight(0xff3b30, 0, 8, 1.5); red.position.set(1, 2, -4); s.add(red);
  return { pos: new THREE.Vector3(4.5, 3.2, 6.5), look: new THREE.Vector3(-0.5, 0.8, -6.5), details: [[4.5, 2.0, -1.5, 2.5, 0.9, -5.0], [-1.5, 2.5, -5.0, -4.0, 1.1, -9.0], [3.0, 3.5, 1.0, 0.0, 0.5, -6.0]] as Det[],
    update: (t: number) => { pts.position.y = 0.15 * Math.sin(t * 0.4); pts.rotation.y = t * 0.01; shafts.forEach((m, i) => { (m.material as THREE.MeshBasicMaterial).opacity = 0.04 + 0.025 * Math.sin(t * 0.7 + i); });
      rov.target.position.set(1.5 + 1.5 * Math.sin(t * 0.35), 0.8, -5 - 1.5 * Math.cos(t * 0.3)); red.intensity = p.alert ? 2 + 2 * Math.max(0, Math.sin(t * 7)) : 0; } };
}

function buildMine(k: Kit, _sky: InvSky, p: Inv3DProps) {
  const s = k.s;
  s.background = new THREE.Color(0x07080b); s.fog = new THREE.FogExp2(0x07080b, 0.045);
  const rockM = M(0x5a5048), coalM = M(0x34323a), woodM = M(0x8a6238);
  // galería larga hacia el fondo (donde está la brecha); suelo rugoso
  const floorGeo = new THREE.PlaneGeometry(6, 34, 12, 60); floorGeo.rotateX(-Math.PI / 2); k.disposables.push(floorGeo);
  const fa = floorGeo.attributes.position.array as Float32Array; for (let i = 0; i < fa.length; i += 3) fa[i + 1] = 0.08 * k.r();
  floorGeo.computeVertexNormals(); const floor = new THREE.Mesh(floorGeo, coalM); floor.position.z = -12; floor.receiveShadow = true; k.add(floor);
  for (let i = 0; i < 46; i++) { const z = -28 + i * 0.75; for (const sx of [-1, 1]) { const bx = k.box(0.6 + k.r() * 0.5, 3.6 + k.r() * 0.6, 0.8, i % 3 ? rockM : coalM, sx * (2.9 + k.r() * 0.25), 1.8, z); bx.rotation.y = (k.r() - 0.5) * 0.3; }
    const c = k.box(6.4, 0.5, 0.8, rockM, 0, 3.95 + k.r() * 0.15, z); c.rotation.x = (k.r() - 0.5) * 0.1; }
  for (let i = 0; i < 15; i++) { const z = -27 + i * 2.2; k.box(0.18, 3.6, 0.18, woodM, -2.35, 1.8, z); k.box(0.18, 3.6, 0.18, woodM, 2.35, 1.8, z); k.box(5.0, 0.2, 0.22, woodM, 0, 3.62, z); }
  // el terreno más alto: un montículo donde se refugian
  const mound = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 2.4, 0.6, 12), M(0x4a4440)); mound.position.set(0, 0.3, -4.2); mound.receiveShadow = true; k.add(mound);
  // agua: sube según `level` (1 = casi la cima del montículo y más)
  const wGeo = new THREE.PlaneGeometry(6, 34, 24, 60); wGeo.rotateX(-Math.PI / 2); k.disposables.push(wGeo);
  const water = new THREE.Mesh(wGeo, M(0x2f5b78, { roughness: 0.2, metalness: 0.25, transparent: true, opacity: 0.9 })); water.position.z = -12; k.add(water);
  const wBase = (wGeo.attributes.position.array as Float32Array).slice();
  const jets: { m: THREE.Mesh; ph: number }[] = [];
  if (p.breach) { const jm = M(0x9cc4dc, { transparent: true, opacity: 0.8 });
    for (let i = 0; i < 50; i++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.16 + k.r() * 0.22, 0), jm); k.add(m); jets.push({ m, ph: k.r() }); } }
  // mineros sobre el montículo, de cara a la cámara; el del casco amarillo es el jefe de turno
  const crew = [[0.0, -3.4], [-0.75, -3.7], [0.75, -3.6], [-1.3, -4.3], [-0.4, -4.5], [0.4, -4.4], [1.25, -4.2], [-0.8, -5.1], [0.7, -5.1]];
  const lamps: THREE.SpotLight[] = [];
  crew.forEach(([x, z], i) => {
    k.person({ x, y: 0.6, z, ry: (k.r() - 0.5) * 0.7, shirt: i === 0 ? 0x3a4a6a : 0x2b3a55, pants: 0x1f2430, hardhat: true, cap: i === 0 ? 0xffcc1a : 0xe8e8e8, face: true });
    if (i < 4) { const l = new THREE.SpotLight(0xfff1c8, 18, 12, 0.35, 0.5, 1.3); l.position.set(x, 2.75, z + 0.2); l.target.position.set(x * 0.5, 0.2, z + 5); s.add(l, l.target); lamps.push(l); }
  });
  const bubbles: { m: THREE.Mesh; ph: number; x: number; z: number }[] = [];
  if (p.air) { const pipe = k.add(new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 2.2, 10), M(0xb0b8c0, { metalness: 0.6, roughness: 0.4 }))); pipe.position.set(1.9, 2.6, -3.0);
    const bm = M(0xe6f6ff, { transparent: true, opacity: 0.75 });
    for (let i = 0; i < 36; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.05 + k.r() * 0.06, 6, 6), bm); k.add(m); bubbles.push({ m, ph: k.r(), x: 1.9 + (k.r() - 0.5) * 0.9, z: -3.0 + (k.r() - 0.5) * 0.9 }); } }
  s.add(new THREE.HemisphereLight(0x8090a8, 0x141210, 0.8));
  const bulb = new THREE.PointLight(0xffc27a, 16, 10, 1.3); bulb.position.set(0.3, 3.3, -2.4); bulb.castShadow = true; s.add(bulb);
  const bulbM = k.add(new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffe0a0 }))); bulbM.position.copy(bulb.position);
  const deep = new THREE.PointLight(0x6fa8d8, 12, 18, 1.2); deep.position.set(0, 2, -16); s.add(deep);
  const red = new THREE.PointLight(0xff3b30, 0, 9, 1.5); red.position.set(0, 2.4, -2); s.add(red);
  const [l0, l1] = p.level ?? [0.15, 0.15];
  return { pos: new THREE.Vector3(2.0, 2.9, 8.5), look: new THREE.Vector3(-0.1, 1.5, -4.6), details: [[0.6, 2.5, -0.3, 0.0, 2.3, -3.8], [0.8, 2.0, -6.0, 0.0, 0.6, -14.0], [1.2, 1.8, 0.3, 1.9, 1.2, -3.0]] as Det[], bounds: { x: [-2.1, 2.1] as [number, number], y: [0.9, 3.5] as [number, number] },
    update: (t: number) => {
      const lv = l0 + (l1 - l0) * Math.min(1, t / Math.max(0.5, p.dur)); const wy = 0.05 + lv * 1.2;
      bulb.intensity = 16 * (0.9 + 0.1 * Math.sin(t * 17));
      const a = wGeo.attributes.position.array as Float32Array;
      for (let i = 0; i < a.length; i += 3) a[i + 1] = wy + 0.05 * Math.sin(wBase[i] * 2 + t * 3) + 0.04 * Math.sin(wBase[i + 2] * 1.5 - t * 2.5) + (p.breach ? 0.12 * Math.exp(-((wBase[i + 2] + 13) ** 2) / 12) * Math.sin(t * 9 + wBase[i]) : 0);
      wGeo.attributes.position.needsUpdate = true; wGeo.computeVertexNormals();
      for (const j of jets) { const c = (t * 1.3 + j.ph) % 1; j.m.position.set((j.ph - 0.5) * 2.8, 3.2 - c * 3.0 + Math.sin(j.ph * 9) * 0.2, -26 + c * 6); j.m.scale.setScalar(0.6 + c); }
      for (const b of bubbles) { const c = (t * 0.6 + b.ph) % 1; b.m.position.set(b.x + Math.sin(t * 2 + b.ph * 7) * 0.05, wy - 0.15 + c * 0.4, b.z); b.m.visible = c < 0.95; }
      lamps.forEach((l, i) => { l.target.position.x = Math.sin(t * 0.6 + i) * 1.0; });
      red.intensity = p.alert ? 3 + 3 * Math.max(0, Math.sin(t * 7)) : 0;
    } };
}

function buildDrillsite(k: Kit, _sky: InvSky, p: Inv3DProps) {
  const s = k.s;
  s.background = new THREE.Color(0x070b16); s.fog = new THREE.Fog(0x070b16, 14, 40);
  const g = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), M(0x3b3326)); g.rotation.x = -Math.PI / 2; g.receiveShadow = true; k.add(g);
  for (let i = 0; i < 30; i++) { const m = k.box(0.3 + k.r() * 0.6, 0.08, 0.3 + k.r() * 0.6, M(0x4a4130), -8 + k.r() * 16, 0.02, -10 + k.r() * 14); m.rotation.y = k.r() * 3; }
  // torre de perforación de celosía sobre un camión
  const rig = new THREE.Group(); k.add(rig); rig.position.set(0, 0, -3);
  const truck = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.0, 1.6), M(0xd9a21b)); truck.position.set(-1.2, 0.6, 0); rig.add(truck);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.0, 1.5), M(0xd9a21b)); cab.position.set(-3.2, 0.9, 0); rig.add(cab);
  for (const [x, z] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 7, 0.1), M(0xc8c8c8)); leg.position.set(x * (1 - 0.0), 4.4, z); leg.castShadow = true; rig.add(leg); }
  for (let i = 0; i < 10; i++) { const y = 1.4 + i * 0.7; for (const rot of [0, Math.PI / 2]) { const b = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.06, 0.06), M(0xb0b0b0)); b.position.set(0, y, 0); b.rotation.y = rot; rig.add(b); const d = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.04, 0.04), M(0x9a9a9a)); d.position.set(0, y + 0.35, rot ? 0.5 : -0.5); d.rotation.set(0, rot, 0.6); rig.add(d); } }
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 6.5, 12), M(0x6f747d, { metalness: 0.5 })); pipe.position.set(0, 4.0, 0); rig.add(pipe);
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 0.3, 16), M(0x2a2a2a)); collar.position.set(0, 0.15, 0); rig.add(collar);
  // cápsula de rescate
  const cap = new THREE.Group(); rig.add(cap);
  const capB = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 2.4, 14), M(0xffd21a)); cap.add(capB);
  const capT = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.4, 14), M(0xd9a21b)); capT.position.y = 1.4; cap.add(capT);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.04, 6, 16), M(0xe8322b)); ring.rotation.x = Math.PI / 2; ring.position.y = 0.4; cap.add(ring);
  cap.visible = !!p.capsule;
  // focos en postes, rescatadores, generador, polvo
  const flood: THREE.SpotLight[] = [];
  for (const [x, z] of [[-5, 1], [4.5, -0.5], [-2, -8]]) { k.box(0.12, 5, 0.12, M(0x555555), x, 2.5, z);
    const head = k.box(0.8, 0.4, 0.3, M(0xeeeeee, { emissive: new THREE.Color(0xfff6d8), emissiveIntensity: 1.5 }), x, 5, z);
    head.lookAt(0, 0, -3); const l = new THREE.SpotLight(0xfff3d6, 70, 30, 0.5, 0.5, 1.3); l.position.set(x, 5, z); l.target.position.set(0, 0, -3); l.castShadow = x === -5; s.add(l, l.target); flood.push(l); }
  k.box(1.4, 1.0, 0.9, M(0x3d5a3a), 3.2, 0.5, -1.5);
  const crew = [[-2.6, -1.2, 0.9], [-1.8, -0.4, 0.6], [1.7, -1.0, -0.7], [2.5, -0.2, -0.9], [-3.3, 0.4, 1.0], [1.1, 0.6, -0.5]];
  crew.forEach(([x, z, r]) => k.person({ x, z, ry: Math.PI + r, shirt: 0xff7a1a, pants: 0x283044, hardhat: true, cap: 0xffffff }));
  const dust: { m: THREE.Mesh; ph: number }[] = []; const dm = M(0x8a7a62, { transparent: true, opacity: 0.5 });
  for (let i = 0; i < 24; i++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.15 + k.r() * 0.15, 0), dm); k.add(m); dust.push({ m, ph: k.r() }); }
  s.add(new THREE.HemisphereLight(0x5a6a90, 0x0b0a08, 0.5));
  const moon = new THREE.DirectionalLight(0x8fb2ff, 0.5); moon.position.set(-6, 10, 4); s.add(moon);
  const red = new THREE.PointLight(0xff3b30, 0, 10, 1.5); red.position.set(0, 3, -1); s.add(red);
  const flash = new THREE.PointLight(0xffffff, 0, 20, 1.2); flash.position.set(1, 3, 2); s.add(flash);
  return { pos: new THREE.Vector3(5.0, 3.6, 11.5), look: new THREE.Vector3(0, 2.8, -3), details: [[2.2, 2.0, 1.5, 0.0, 0.6, -3.0], [3.0, 1.5, 3.0, 0.0, 6.0, -3.0], [1.2, 2.4, 4.0, -2.0, 1.6, -1.5]] as Det[],
    update: (t: number) => {
      pipe.rotation.y = p.capsule ? 0 : t * 6; pipe.visible = !p.capsule;
      if (p.capsule) { const k2 = Math.min(1, t / Math.max(1, Math.min(p.dur, 3.0))); cap.position.y = -1.3 + k2 * 2.9; }
      for (const d of dust) { const c = (t * 0.5 + d.ph) % 1; d.m.position.set(Math.sin(d.ph * 12) * (0.6 + c * 1.6), 0.2 + c * 1.6, -3 + Math.cos(d.ph * 12) * (0.6 + c * 1.6)); d.m.scale.setScalar(p.capsule ? 0.01 : 1 - c); }
      flood.forEach((l, i) => { l.intensity = 70 * (0.95 + 0.05 * Math.sin(t * 11 + i)); });
      red.intensity = p.alert ? 3 + 3 * Math.max(0, Math.sin(t * 7)) : 0;
      flash.intensity = p.capsule ? Math.max(0, 30 * Math.sin(t * 13) * Math.sin(t * 5)) * (t > 2.5 ? 1 : 0) : 0;   // flashes de cámaras de prensa
    } };
}

/** Avión de pasillo único low-poly (tipo A320): fuselaje, alas, motores y deriva; mira hacia +x. */

function buildDitching(k: Kit, _sky: InvSky, p: Inv3DProps) {
  const s = k.s;
  const bg = 0xaab6c4; s.background = new THREE.Color(bg); s.fog = new THREE.Fog(bg, 22, 70);
  const geo = new THREE.PlaneGeometry(90, 90, 70, 70); geo.rotateX(-Math.PI / 2); k.disposables.push(geo);
  const sea = new THREE.Mesh(geo, M(0x4d6b80, { roughness: 0.3, metalness: 0.2 })); sea.receiveShadow = true; k.add(sea);
  const base = (geo.attributes.position.array as Float32Array).slice();
  const wave = (x: number, z: number, t: number) => 0.12 * (Math.sin(x * 0.5 + t * 1.1) + 0.6 * Math.sin(z * 0.7 - t * 0.8));
  // skyline de Manhattan al fondo y orilla de Nueva Jersey a la izquierda
  const { tx: winTx } = k.canvasTex(64, 128, (g) => { g.fillStyle = "#6f7b8a"; g.fillRect(0, 0, 64, 128); for (let y = 4; y < 128; y += 8) for (let x = 4; x < 64; x += 10) { g.fillStyle = k.r() < 0.3 ? "#d8e2ee" : "#55606e"; g.fillRect(x, y, 6, 4); } });
  winTx.wrapS = winTx.wrapT = THREE.RepeatWrapping;
  for (let i = 0; i < 46; i++) { const h = 2 + k.r() * (i % 7 === 3 ? 14 : 7); const w = 1.2 + k.r() * 1.6;
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), new THREE.MeshStandardMaterial({ map: winTx, color: 0xc8d0da, roughness: 0.9 }));
    m.position.set(-34 + i * 1.6 + k.r(), h / 2, -32 - k.r() * 6); k.add(m); }
  k.box(90, 0.6, 6, M(0x5d6a5a), 0, 0.2, -30);
  // el avión
  const plane = airliner(k); plane.rotation.y = 1.05;   // morro hacia la cámara en diagonal: se ve el avión entero
  const spray: { m: THREE.Mesh; ph: number }[] = []; const sm = M(0xf2f6fa, { transparent: true, opacity: 0.85 });
  for (let i = 0; i < 40; i++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2 + k.r() * 0.3, 0), sm); k.add(m); spray.push({ m, ph: k.r() }); }
  // pasajeros en las alas
  if (p.rescue) for (let i = 0; i < 10; i++) { const sz = i % 2 ? 1 : -1; const d = 1.0 + (i >> 1) * 0.45;
    const pr = k.person({ x: 0.2 - d * 0.35 * sz * 0, y: -0.15, z: sz * d, ry: k.r() * 6, shirt: [0x2b3a55, 0x7a2b2b, 0x3d5a3a, 0x555555, 0x8a6a2a][i % 5], hardhat: false });
    pr.scale.setScalar(0.42); plane.add(pr); pr.position.set(0.2 + (k.r() - 0.5) * 0.6, -0.12, sz * d); }
  // ferris que llegan
  const ferries: THREE.Group[] = [];
  if (p.rescue) for (let i = 0; i < 2; i++) { const f = new THREE.Group(); k.add(f);
    const hull = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.9, 1.6), M(0xf2f2f2)); hull.position.y = 0.3; f.add(hull);
    const band = new THREE.Mesh(new THREE.BoxGeometry(4.25, 0.25, 1.65), M(0x1f4fa8)); band.position.y = 0.1; f.add(band);
    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.8, 1.3), M(0xffffff)); cab.position.y = 1.1; f.add(cab);
    const win = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.25, 1.35), M(0x1d2735)); win.position.y = 1.2; f.add(win);
    ferries.push(f); }
  s.add(new THREE.HemisphereLight(0xdfe7f0, 0x3a4652, 1.1));
  const sun = new THREE.DirectionalLight(0xffffff, 1.4); sun.position.set(10, 16, 8); sun.castShadow = true; s.add(sun);
  const red = new THREE.PointLight(0xff3b30, 0, 12, 1.4); red.position.set(0, 3, 0); s.add(red);
  const pos = geo.attributes.position;
  return { pos: new THREE.Vector3(7.5, 6.5, 20), look: new THREE.Vector3(-0.5, 1.6, -2), details: [[4.5, 2.6, 5.0, 0.0, 0.8, -1.5], [2.0, 2.0, 7.0, 0.0, 4.0, -32.0], [-3.5, 1.6, 4.5, 0.0, 0.6, -1.5]] as Det[],
    update: (t: number) => {
      const a = pos.array as Float32Array;
      for (let i = 0; i < a.length; i += 3) a[i + 1] = wave(base[i], base[i + 2], t);
      pos.needsUpdate = true; geo.computeVertexNormals();
      const land = p.landing ? Math.min(1, t / Math.max(1.5, p.dur * 0.6)) : 1;   // 0 = en el aire, 1 = posado
      const e = land * land;
      plane.position.set(-2.5 * (1 - land), 0.05 + 4.0 * (1 - e) + wave(0, 0, t) * land, -1.5 - 3 * (1 - land));
      plane.rotation.z = p.landing && land < 1 ? 0.08 : 0.06 + 0.02 * Math.sin(t * 0.8);
      const touch = p.landing ? Math.max(0, Math.min(1, (t - Math.max(1.5, p.dur * 0.6)) / 2.5)) : 0;
      for (const sp of spray) { const c = (t * 0.9 + sp.ph) % 1; const on = p.landing ? (land >= 1 ? 1 - touch : 0) : 0.15;
        sp.m.position.set(plane.position.x + (sp.ph - 0.5) * 7, 0.2 + c * 2.2 * on, plane.position.z + Math.sin(sp.ph * 20) * (1 + c * 3)); sp.m.scale.setScalar(Math.max(0.01, (1 - c) * on * 1.4)); }
      ferries.forEach((f, i) => { const k2 = Math.min(1, t / Math.max(2, p.dur)); f.position.set(-14 + i * 6 + k2 * (7 - i * 2), wave(0, 0, t + i) * 0.6, 3 - i * 6 + k2 * (i ? 2 : -1)); f.rotation.y = i ? -0.3 : 0.4; });
      red.intensity = p.alert ? 4 + 4 * Math.max(0, Math.sin(t * 7)) : 0;
    } };
}

type Builder = (k: Kit, sky: InvSky, p: Inv3DProps, v: LocVar) => BuildOut;
/** Todos los escenarios base. Las variantes (locations.json) eligen uno de estos y le cambian paleta, luz, clima, ángulo y distribución. */
export const BASES: Record<string, Builder> = {
  atc: buildAtc, desk: buildDesk, cockpit: buildCockpit, ocean: buildOcean, hangar: buildHangar, freighter: buildFreighter, bridge: buildBridge, seabed: buildSeabed, mine: buildMine, drillsite: buildDrillsite, ditching: buildDitching,
  cabin: buildCabin, inflight: buildInflight, runway: buildRunway, terminal: buildTerminal, crashsite: buildCrashsite, tracon: buildTracon,
  press: buildPress, crisis: buildCrisis,
  engineroom: buildEngineroom, corridor: buildCorridor, liferaft: buildLiferaft, helo: buildHelo, port: buildPort, radioroom: buildRadioroom,
  roadbridge: buildRoadbridge, rail: buildRail, dam: buildDam, plant: buildPlant, refinery: buildRefinery, mountain: buildMountain, cave: buildCave, forest: buildForest,
  street: buildStreet, rubble: buildRubble, atrium: buildAtrium, highrise: buildHighrise, subway: buildSubway, hospital: buildHospital, citymap: buildCitymap, courtroom: buildCourtroom, newsroom: buildNewsroom,
  ...SPEC_BUILDERS,   // escenarios desde datos: src/scenarios/*.json (InvCompose.ts)
};
export const INV_BASES = Object.keys(BASES);

const plainVar = (base: string, sky: InvSky): LocVar => ({ id: base, base, sky, hue: 0, lit: 0, mood: "neutral", weather: "none", ang: 0, hgt: 0, lay: 0, seed: 0 });

function build(p: Inv3DProps, v: LocVar): Built {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x070b16); scene.fog = new THREE.Fog(0x070b16, 9, 22);
  const k = new Kit(scene, hash(p.uid + v.id + v.seed));
  const sky = p.sky ?? v.sky ?? "night";
  const main = v.base === p.set;   // los efectos de la historia (nivel del agua, cápsula, amerizaje…) solo en el escenario principal
  const pp: Inv3DProps = main ? p : { ...p, lost: undefined, level: undefined, air: undefined, breach: undefined, capsule: undefined, landing: undefined, rescue: undefined };
  const b = (BASES[v.base] ?? BASES[p.set])(k, sky, pp, v);
  const area = b.area ?? [b.look.clone(), new THREE.Vector3(16, 8, 16)];
  const plain = v.hue === 0 && v.lit === 0 && v.mood === "neutral" && v.weather === "none";
  const wx = plain ? () => undefined : applyVariant(k, v, area[0], area[1]);
  // la variante gira la posición base de la cámara alrededor del punto de interés y cambia la altura
  const pos = b.look.clone().add(b.pos.clone().sub(b.look).applyAxisAngle(new THREE.Vector3(0, 1, 0), (v.ang * Math.PI) / 180)); pos.y += v.hgt;
  const camera = new THREE.PerspectiveCamera(42, W / H, 0.1, 160);
  return { scene, camera, base: { pos, look: b.look }, views: makeViews(pos, b.look, b.details ?? []), update: (t: number) => { b.update(t); wx(t); k.tickers.forEach((f) => f(t)); }, roll: b.roll, bounds: b.bounds,
    dispose: () => { scene.traverse((o) => { const m = o as THREE.Mesh; if (m.geometry) m.geometry.dispose(); const mat = m.material as THREE.Material | THREE.Material[] | undefined; if (Array.isArray(mat)) mat.forEach((x) => x.dispose()); else mat?.dispose(); }); k.disposables.forEach((d) => d.dispose()); } };
}

/** Encuadres de cada decorado (2-12-2026, norma de ≤2,2 s por composición): general, primer plano, contrapicado,
 *  laterales, picado y los detalles propios del decorado (radar, caras, motor, agua…). El orden alterna tipos para que
 *  dos planos seguidos nunca se parezcan. */
function makeViews(pos: THREE.Vector3, look: THREE.Vector3, details: [number, number, number, number, number, number][]): View[] {
  const v = (p: THREE.Vector3, l: THREE.Vector3 = look) => ({ pos: p, look: l.clone() });
  const around = (deg: number, k = 1) => { const off = pos.clone().sub(look).applyAxisAngle(new THREE.Vector3(0, 1, 0), (deg * Math.PI) / 180).multiplyScalar(k); return look.clone().add(off); };
  const D = details.map(([px, py, pz, lx, ly, lz]) => v(new THREE.Vector3(px, py, pz), new THREE.Vector3(lx, ly, lz)));
  const wide = v(pos.clone());
  const close = v(pos.clone().lerp(look, 0.5));
  const low = v(pos.clone().lerp(look, 0.3).add(new THREE.Vector3(0, -0.9, 0)), look.clone().add(new THREE.Vector3(0, 0.4, 0)));
  const left = v(around(-24, 0.8));
  const high = v(pos.clone().lerp(look, 0.2).add(new THREE.Vector3(0, 1.6, 0)));
  const right = v(around(22, 0.7));
  const seq: View[] = [wide, D[0] ?? close, close, low, D[1] ?? left, left, high, D[2] ?? right, right];
  return seq.filter((x, i) => i === 0 || x !== seq[i - 1]);
}

/** Pose de cámara dentro de un plano: deriva continua y visible (nunca quieta: el QA mide ≥95 % de fotogramas con movimiento). */
function poseIn(b: Built, view: View, cam: InvCam, lt: number, len: number, kk: number): { pos: THREE.Vector3; look: THREE.Vector3 } {
  const { pos, look } = view;
  const d = Math.min(1, lt / Math.max(0.6, len));
  const dir = pos.clone().sub(look);
  const side = new THREE.Vector3(-dir.z, 0, dir.x).normalize();
  const sgn = kk % 2 ? -1 : 1;   // la deriva alterna de lado en cada plano
  const p = pos.clone();
  const push = cam === "still" ? 0.04 : 0.16;
  p.lerp(look, push * d);
  p.add(side.multiplyScalar((cam === "push" ? 0.25 : 0.45) * sgn * (d - 0.5) * dir.length() * 0.12));
  p.y += 0.12 * dir.length() * 0.05 * (d - 0.5) * (kk % 3 === 0 ? 1 : -1);
  return { pos: p, look: look.clone().add(new THREE.Vector3(0, 0.05 * Math.sin(lt * 0.9), 0)) };
}

const FADE = 0.3;   // cambio de escenario dentro de una escena: fundido corto (el QA lo cuenta como cambio de composición, no como corte seco)
const sameLoc = (a?: InvShot, b?: InvShot) => (a?.loc?.id ?? "") === (b?.loc?.id ?? "");
const shotIndex = (shots: InvShot[], t: number) => { let i = 0; for (let j = 0; j < shots.length; j++) if (t >= shots[j].at) i = j; return i; };

function cameraPose(b: Built, cam: InvCam, t: number, dur: number, shots: InvShot[] | undefined, force?: { i: number; lt: number }) {
  const viewOf = (k: number) => b.views[((k % b.views.length) + b.views.length) % b.views.length];
  if (!shots || !shots.length) return { pose: poseIn(b, b.base, cam, t, dur, 0), prog: Math.min(1, t / Math.max(0.6, dur)) };
  const end = (j: number) => (j + 1 < shots.length ? shots[j + 1].at : dur);
  const i = force ? force.i : shotIndex(shots, t);
  const lt = force ? force.lt : t - shots[i].at, len = end(i) - shots[i].at;
  let pose = poseIn(b, viewOf(vk(shots[i])), cam, lt, len, shots[i].k);
  if (!force && i > 0 && lt < 0.45 && sameLoc(shots[i - 1], shots[i])) {   // mismo escenario: viaje rápido de cámara (no corte seco)
    const pl = end(i - 1) - shots[i - 1].at;
    const prev = poseIn(b, viewOf(vk(shots[i - 1])), cam, pl, pl, shots[i - 1].k);
    const x = lt / 0.45; const e = x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    pose = { pos: prev.pos.lerp(pose.pos, e), look: prev.look.lerp(pose.look, e) };
  }
  return { pose, prog: Math.min(1, lt / Math.max(0.6, len)) };
}

function applyCamera(b: Built, pose: { pos: THREE.Vector3; look: THREE.Vector3 }, prog: number, t: number) {
  const c = b.camera;
  c.position.copy(pose.pos);
  c.position.y += 0.035 * Math.sin(t * 1.7); c.position.x += 0.03 * Math.sin(t * 1.1 + 0.6);   // cámara en mano
  if (b.bounds) { c.position.x = Math.min(b.bounds.x[1], Math.max(b.bounds.x[0], c.position.x)); c.position.y = Math.min(b.bounds.y[1], Math.max(b.bounds.y[0], c.position.y)); }
  c.lookAt(pose.look);
  // zoom lento en cada plano: se nota aunque la cámara esté lejos (el QA no admite tramos quietos de más de 0,7 s)
  c.fov = 44 - 6 * prog; c.updateProjectionMatrix();
  if (b.roll) c.rotateZ(b.roll(t));   // el barco se balancea: la cámara va a bordo
}

/** Decorado 3D a pantalla completa. Una escena puede alternar varios escenarios (shots[].loc): se construyen una vez y en
 *  cada fotograma solo se dibuja el activo; al cambiar de escenario hay un fundido de 0,3 s con un leve zoom. */
export const Inv3D: React.FC<Inv3DProps> = (p) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const over = useRef<HTMLCanvasElement>(null);
  const rRef = useRef<THREE.WebGLRenderer | null>(null);
  const locKey = (p.shots ?? []).map((s) => s.loc?.id ?? "").join("|");
  const builts = useMemo(() => {
    const m = new Map<string, Built>();
    const locs = (p.shots ?? []).map((s) => s.loc).filter((x): x is LocVar => !!x);
    if (!locs.length) m.set("", build(p, plainVar(p.set, p.sky ?? "night")));
    for (const v of locs) if (!m.has(v.id)) m.set(v.id, build(p, v));
    return m;
  }, [p.set, p.sky, p.uid, p.alert, p.lost, p.air, p.breach, p.capsule, p.landing, p.rescue, p.dur, p.level?.[0], p.level?.[1], locKey]);   // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(() => () => builts.forEach((b) => b.dispose()), [builts]);
  useLayoutEffect(() => () => { dropGl(rRef.current); rRef.current = null; }, []);
  useLayoutEffect(() => {
    if (!ref.current) return;
    if (!rRef.current) {
      const r = guardGl(new THREE.WebGLRenderer({ canvas: ref.current, antialias: true, preserveDrawingBuffer: true }));
      r.setSize(W * Q, H * Q, false); r.setPixelRatio(1); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
      r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.15; rRef.current = r;
    }
    const r = rRef.current, cam = p.cam ?? "push", shots = p.shots;
    const get = (s?: InvShot) => builts.get(s?.loc?.id ?? "") ?? builts.values().next().value!;
    const i = shots && shots.length ? shotIndex(shots, p.t) : 0;
    const cur = get(shots?.[i]);
    const lt = shots && shots.length ? p.t - shots[i].at : p.t;
    const fading = !!shots && i > 0 && lt < FADE && !sameLoc(shots[i - 1], shots[i]);
    const ov = over.current;
    if (fading && ov) {   // el plano anterior sigue su deriva, se copia encima y se funde
      const prev = get(shots![i - 1]); const pl = shots![i].at - shots![i - 1].at;
      prev.update(p.t); const pp = cameraPose(prev, cam, p.t, p.dur, shots, { i: i - 1, lt: pl + lt }); applyCamera(prev, pp.pose, Math.min(1, (pl + lt) / Math.max(0.6, pl)), p.t);
      r.render(prev.scene, prev.camera);
      const g = ov.getContext("2d")!; g.clearRect(0, 0, ov.width, ov.height); g.drawImage(ref.current, 0, 0);
      const x = lt / FADE; ov.style.opacity = String(1 - x * x); ov.style.transform = `scale(${1 + 0.06 * x})`; ov.style.display = "block";
    } else if (ov) ov.style.display = "none";
    cur.update(p.t);
    const cp = cameraPose(cur, cam, p.t, p.dur, shots); applyCamera(cur, cp.pose, cp.prog, p.t);
    if (fading) cur.camera.fov += 6 * (1 - lt / FADE), cur.camera.updateProjectionMatrix();   // entra con un leve zoom hacia dentro
    r.render(cur.scene, cur.camera); checkGl(r);
  });
  const filt = p.dim ? `blur(${4 * p.dim}px) brightness(${1 - 0.5 * p.dim})` : undefined;
  return <>
    <canvas ref={ref} width={W * Q} height={H * Q} style={{ position: "absolute", inset: 0, width: W, height: H, filter: filt }} />
    <canvas ref={over} width={W * Q} height={H * Q} style={{ position: "absolute", inset: 0, width: W, height: H, filter: filt, display: "none", transformOrigin: "50% 50%" }} />
  </>;
};
