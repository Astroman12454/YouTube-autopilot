// Escenarios 3D de dibujos animados para el humor (Luis, 11-12-2026: «el personaje en 2D y los paisajes y objetos en 3D de dibujos»).
// Three.js con sombreado «toon» (3 tonos planos), contorno negro por casco invertido y sombras arrojadas. El cielo es el SVG de
// ComedySets (detrás) y Earl es SVG 2D (delante): este lienzo es transparente y va entre los dos.
// Todo depende de `t` (determinista). Earl pisa en pantalla y ≈ 1500 px: la cámara está ajustada para que ahí caiga el césped (z ≈ 2).
import { claim } from "./Letters";
import { isDigits, segText, segWidth } from "./Digits";
import { inked } from "./Props28";
import React, { useContext, useLayoutEffect, useMemo, useRef } from "react";
import { buildCrowd, LINEUP_DX, type CrowdView } from "./Crowd3D";
import { hisDoing, howSeen, namedPieces, starFor, starsRead, starsTold, starsOf, type Body, type Piece } from "./Named";
import { clayArm, poseArm, skinLike, strideArms, HAND_RIG } from "./ClayArms";
import { hemLid, overLegs } from "./Skirt";
import { trunkFolds } from "./Creases";
import { ballTop, cartoonHand, HANDS, limb, pinHand, rings, shoulderOf, type Grip } from "./Limbs";
import { actEars, bushyTail, TUCKED } from "./Critter";
import { drapedSkirt } from "./Skirt";
import { headsApart, headsBack } from "./Heads";
import { faceAudience, faceBack, keepFace, type Turned } from "./Cheat";
import { expression, squash, moodBody } from "./Acting";
import { drawLips, setGestureMouth, shapeLips } from "./ClaySpeech";
import { drawEyes, faceSurface, setAsleep } from "./ClayEyes";
import { BUZZ, buzzOf, swayIn } from "./Tipsy";
import { buildParticles, type Burst } from "./Particles";
import { checkGl, dropGl, guardGl } from "./GlGuard";
import { cartoonShoe } from "./Shoes";
import { dayPane, hourPanes } from "./WallLife";
import type { Scene } from "./Outlook";
import { nightLamps, PAINT_GLSL, paintUniforms, poolAt, setBeam, setNight, wallLight, type WallLight } from "./Paint"; import { airOf, ENSAYO, ensayar, folkOf, namedSeen, veiled } from "./Ensayo"; import { glare, glareOn, sights, worse } from "./Sight"; import type { Role } from "./EyeLine"; import { SEAT_IN, seatedHow, seatThem, sitPass, type Sit } from "./SitFit";
import { cartoonEar, chinBeard, curvedPatch, farSide, mulletGeo, sidesBack } from "./HeadBits";
import { setPoseAlias } from "./Attitudes";
import { BACK_S, buildSmears } from "./Smear";
import { ROOM_M, drawnFloor } from "./RoomPaint";
import { noLine, CEL_INK_GLSL, castLight, castMaterials, celLines, installCel, keepIds, MOONLIT, paintMask, poolGlow, screenGlow, softMaterial } from "./Cel";
import { cloudRing, farBackdrop, farKind, paintedSky } from "./ClaySky";
import { foreGround, surfaceOf } from "./Dressing";
import { floorKind, groundGrid, groundKind, groundMaterial } from "./Ground";
import { paintPlate } from "./Art";
import { clearArms, lastArms, OWN_WAY } from "./Clear"; import { fitThing, lastThings } from "./Things"; import { layersOf, onSheets, type Layers } from "./Layers"; import { cinePass, cineStage, type CinePass } from "./Cine"; import { plainSet } from "./CineSet"; import { buildCineStreet, CINE_DAY, CINE_TINT, type CineSet } from "./CineStreet"; import { buildCineKitchen } from "./CineKitchen"; import { acted, buildStairs, buildTable, TABLE_AT } from "./Moves"; import { armsBack, armsPlain, floorSpot, thingsTrue } from "./TrueThings"; import { dripOff, LOW_TOOLS, toolBody, TOOLS, useTool } from "./Tools"; import * as HP from "./HandProps"; import * as FP from "./FoodProps"; import * as HG from "./HandGear"; import { fallingThing } from "./Falling"; import { buildBench, buildSmashDrawn } from "./Smash"; import { phoneBeat, type PhoneSay } from "./PhoneHand"; import { tvSet } from "./TvSet";
import { VOICE, cueArms, cueMood, hash, headNod, listenNod, headTilt, idle, noise, seedOf, swell, talkGesture, warp } from "./Natural";
import { buildAtmos, buildNightKey } from "./Atmos";
import { buildParty } from "./Party";
import { avoid, buildDoor, buildSeat, fitSeat, seatKind, type DoorKind } from "./Actions3D";
import { brickFinish, pastryParts, sunsetPrint } from "./ClayDecor";
import { homeCeiling, roomKey, lightGrid, panelCeiling } from "./ClayInterior";
import { setStudio, SPOTS_N, studioShader, studioUniforms } from "./ClayDepth";
import { feetOf, longShade, fineTurn, homeSigns, isProp, lowStripe, passBy, raiseScreens, selfShade, wholeSigns, solidBox, stepIn } from "./Tidy";
import { beardGeo, billGeo, combHair, mustache, tuftGeo } from "./Hair";
import { clayFigure } from "./ClayFigures";
import { openCoat, patch, pelvisGeo, profile, stick, trunkGeo, type Trunk } from "./Wear";
import { inSocks, pajamas } from "./Sleepwear"; import { knightWrap, mummyWrap, seamMat } from "./Mummy"; import { bellyPass, bothHands, pawPass, restArms, type BellySpec } from "./Belly";
import { apron, braces, collar, copShirt, hoodieBits, jacket, nameTag, necktie, pearls, policeCap, ribbon, santaBeard, santaHat, santaTrim, shirtPocket, stethoscope, stripes, swatGear } from "./Roles";
import { coverage } from "./RayCoverage";
import { sweep, SWEEP } from "./CutMotion";
import { perform, blended, flatPush, liveCamera, JUMP_H } from "./Body"; import { calmly, dozes, HOLD_POSES, SWAPS } from "./Keys";
import { carryClear, ownPlace } from "./Carry"; import { cycleOf, gaitLegs as gait, stepOf, RUN_K, STOP_RUN, STOP_WALK, WALK_K, solesOf, type Step } from "./Gait";
import { sameHeight } from "./FloorCheck";
import { buildPet, rescueVest, type PetSpec } from "./Pets";
import { cloudShape, leafShape, bloomGeo, firTier, grassTuft, rockGeo } from "./FxShapes"; import { leafBall, poplarTop } from "./Garden";
import { BACK, backTimes, boxOf, canHoldBoth, fromBack, holdBoth, liftBoth, padAtRest, pullFromBack, restHeight, writeOn } from "./Hold2"; import { eatFrom, eatWay } from "./Eating"; import { DISHES } from "./FoodPlates"; import { type Thing, type ThingName, THINGS } from "./HandThings";
import { planeSeat } from "./Pieces6";
import { dressFig, FIG_LIVE, figSpec, figState, type FigInfo } from "./FigureCast";
import { dressStage, filmArm, readArms, STAGE_PROP, stageArms, stageDo, stageHands, stageItem, stageSpec } from "./StageCast";
import { CAR_ACT, carSpec, dressCar } from "./CaricatureCast";
import { celOutfits, chestText, floral } from "./Outfits";
import { celRide, gripRide, RIM, type Ride } from "./Rides"; import { PUSH_TURN, PUSH_YAW } from "./Push";
import { asSpill, hitAt, lastThud, spillClose, spillKind, spillDrop, spillFit, spillPhase, spillRest, spillSpan, spillSpot, SPILL_AIR } from "./Spills"; import type { Lay } from "./Lying"; import { quickRays } from "./Rays"; import { hammerAt, hammerHits, hammerNail, nailX, hammerUp, carryOffset, FALL_AT, FREE_HANDS, handTo, handWorld, HOP_W, JAB_T0, jabHit, mouthFor, POLE_GRIP, rocked, seatedAct, SHOVE_AT, SNEAK_W, SOLO, SPEAK_POSES, SPEAK_PROPS, LIE, LYING } from "./Gestures";
import { cornField } from "./Pieces";
import { heady } from "./Kin";
import type { SkySpec } from "./Sky";
import { everyone, frameOf, over, riseOf } from "./Rise";
import { boardsFor, fitWords, frameWords, onlyCut, putWords, pxOf, signsFor, type WordFix } from "./Words";
import { between2, closeOnFallen, chinsFree, chinUp, covered, handFaces, looseOf, momentOf, reframe, slide as slideAll, slidesOf, type Reframe, type Slide, headOf, headSpot, holdHeads, holdSpots, spotOf, frameCast, followIn, BIG, keepBrowsClear, keepHeadsBelowTitle, textsFar, textsUp, setWideFrame, punchIn, TITLE_CARD_SAFE_Y, OVERLAY_SAFE_Y, noCaptions, NOCAP_K, PUNCH, PUNCH_TWO, setClean, clean as cleanShot, openFrame, under, AGAIN_ONE, AGAIN_TWO, CLOSE_ONE, FULL_FIGURE, closeOn, zoomSeeing, keepReach, reachOf, rideFrame, STAGE_FEET, closeOnBox, fitBeside, wholeFaces, cutFaces, thingAndFace, seenPoints, centerHead, actorUp, actorFill, holdMain, freeMain, closeOnTwo, headAt, reactor, singleZoom, lieShot, bedShot, how } from "./Framing";
import { buildJets, flyLift, flyTilt } from "./Flight";
import { CAR_YAW, jiggle, hatPass, setHatKit, OVER_INK, buildPow, SMASH_AT, buildBirds, buildStepDust, buildClones, buildCostumes, BOOM_AT, buildBoom, buildShock, buildSoul, buildStream, buildStink, buildFeetFx, buildBreach, buildDustCloud, buildSweat, buildThink, buildZap, STREAMS, sweatOn, buildCrack, buildDizzy, buildEmanata, buildFireworks, buildMotes, buildPoof, buildRide, buildSmash, buildSpeed, cartoonPass, crackAt, dizzyOn, headWorld, otherFaces, popScale, takePass, setTakeNear, throwArc, throwHit, THROW_AT } from "./Cartoon";
import { has, cutFix } from "./upgrades";
import { VIEW, ballSeen } from "./View";
import { crisp, FACE_HD, fine, signPx } from "./Hd";
import { SceneIdCtx, setHead } from "./HeroSpot";
import { bigScrew } from "./Pieces4";
import { installKitSets, kitPiece, ALARM, BEAT, CROWD, freshBeat, WEATHER, setSnowfall, type CrowdUp, nobodyHolds } from "./KitSets";
import { animateStage, buildStage, detailCam, fitStage, placeStage, stageFocus, stageStep, STAGES } from "./Stage3D";
import { initPhysics, physicsDrop, usePhysics } from "./rapier3d"; import { AIM_GAP, doorClosing, DOOR_SHUT, DOOR_PULL, DOOR_S, DOOR_STAND, FALL_FIXED, TUG_GAP, flutter, kickFly, kickHit, knockSlide, lastHit, SPILL_ON, spillGo, spillY, STRUCK_FROM } from "./Contact";
export { initPhysics };
import { flatFoot } from "./Feet"; import { clasp } from "./Clasp";
import * as THREE from "three";
import { SpeechCtx, SpeakerCtx, TurnCtx } from "./Speech";
import { ballSegments, boxSegments, roundedBox, roundSegments } from "./RBox";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { anyCar, buildCar, type CarStyle, slab, softShape } from "./Cars";
import { suburbHouse } from "./Pieces2";
import { homeOf, TOWN } from "./Town";
import { sameSpot, saysOf } from "./Same";
import { boxRect, buildFore, foreHits, placeFore, rectOf, standRect, type Rect } from "./Fore";
import { buildUpper, FILL, hideUpper, placeUpper, upperSeen } from "./Upper";
import { bookshelf } from "./Pieces8";

const W = 1080, H = 1920, Q = 0.75;   // 3D a 810×1440 y escalado: igual a la vista (comparado) y −30 % de tiempo
/** `hd_3d` (21-12-2026, Luis: «que los vídeos se vean de más calidad»): el 3D se dibuja a la resolución final (1080×1920) en vez de al 75 %
 *  y ampliado. Los efectos que se miden en píxeles (tinta, resplandor, nitidez, desenfoque) siguen en píxeles de 810 de ancho: se ven igual de
 *  gruesos, solo que más finos y limpios. */
/** `REMOTION_Q`: tamaño del dibujo pedido desde fuera (29-12-2026): 0,3 para mirar deprisa si un plano cambia (tools/mirar.mjs); más de 1 dibuja más grande de lo que se ve y se reduce, que deja las líneas lisas. */
const Q_ENV = (() => { try { return Number(process.env.REMOTION_Q) || 0; } catch { return 0; } })();
const Qr = () => Q_ENV || (has("draft_3d") ? 0.6 : has("hd_3d") ? 1 : Q);   // `draft_3d`: solo la vista previa animada (`scripts/dev/animatica.py` lo añade): sale a medio tamaño, dibujarla al 100 % era tirar el tiempo
/** El tono de su piel, más colorado: la nariz de patata (26-12-2026: era siempre la rosada del padre, y en una piel oscura parecía postiza). */
const ruddy = (c: number) => (Math.round((c >> 16) * 0.967) << 16) | (Math.round(((c >> 8) & 255) * 0.856) << 8) | Math.round((c & 255) * 0.914);
const shade = (c: number, k: number) => { const f = (v: number) => Math.max(0, Math.min(255, Math.round(v * k))); return (f(c >> 16) << 16) | (f((c >> 8) & 255) << 8) | f(c & 255); };
const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// ------------------------------------------------------------------ material toon + contorno
let GRAD: THREE.DataTexture | null = null;
const grad = () => {
  if (!GRAD) { GRAD = new THREE.DataTexture(new Uint8Array([110, 110, 110, 255, 190, 190, 190, 255, 255, 255, 255, 255]), 3, 1, THREE.RGBAFormat); GRAD.minFilter = GRAD.magFilter = THREE.NearestFilter; GRAD.needsUpdate = true; }
  return GRAD;
};
/** Acabado: «toon» (3 tonos planos + contorno) o «clay» (prueba 11-12-2026 con los ajustes del taller de ChatGPT: luz de estudio suave,
 *  plástico mate, bordes más redondeados, paleta algo apagada y contorno fino). */
export const LOOK = "clay" as "toon" | "clay";   // Luis 11-12-2026: elige «clay» (forma tipo taller de ChatGPT) para el humor
const KEEP_COLORS = true;   // Luis: los colores dan igual, lo que importa es la forma
const mute = (c: number) => { if (LOOK !== "clay" || KEEP_COLORS) return c; const r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255, l = 0.3 * r + 0.59 * g + 0.11 * b, f = (v: number) => Math.round(v * 0.84 + l * 0.16); return (f(r) << 16) | (f(g) << 8) | f(b); };
const mats = new Map<string, THREE.Material>();
const T = (c: number, emissive = 0) => { const k = `${c}-${emissive}`; if (!mats.has(k)) mats.set(k, LOOK === "clay"
  ? new THREE.MeshStandardMaterial({ color: mute(c), roughness: 0.62, metalness: 0, emissive: emissive ? c : 0x000000, emissiveIntensity: emissive })
  : new THREE.MeshToonMaterial({ color: c, gradientMap: grad(), emissive: emissive ? c : 0x000000, emissiveIntensity: emissive })); return mats.get(k)!; };
/** Suelo grande con detalle (Ground.ts): solo con el acabado clay; si no hay lienzo de verdad (pruebas en Node), el material liso de siempre. */
const groundMat = (c: number, w: number, d: number): THREE.Material => { const b = T(c), g = LOOK === "clay" && b instanceof THREE.MeshStandardMaterial && groundMaterial(b, mute(c), c, w, d); if (g) g.userData.street = c; return g || b; };
/** 25-12-2026: en los interiores hechos a mano, el suelo de un color liso llevaba la textura de la calle (losas de hormigón con grietas en una cafetería). Lleva el dibujado que le toca por su color; el
 *  garaje y el túnel de lavado sí son de hormigón. */
function indoorFloors(k: { s: THREE.Scene }, name: string) {
  if (!has("cel_look") || /garage|carwash|stash/.test(name)) return;
  k.s.traverse((o) => { const x = o as THREE.Mesh, m = x.material as THREE.MeshStandardMaterial | undefined, raw = m?.userData?.street as number | undefined; if (raw === undefined || !m?.map) return; const t = drawnFloor(floorKind(raw)); if (!t) return;
    const g = (x.geometry as THREE.PlaneGeometry).parameters, q = m.clone(), u = t.clone(); u.needsUpdate = true; u.repeat.set(g.width / ROOM_M, g.height / ROOM_M); q.map = u; x.material = q; });
}
/** Cristal de las ventanas de las casas: material propio (no el compartido del color) para que de noche se encienda solo él (Atmos.ts). */
let WINM: THREE.Material | null = null;
const WIN = () => { if (!WINM) { WINM = (T(0x9fd8ff) as THREE.Material).clone(); WINM.userData.nightLit = true; } return WINM; };
/** Sombras suaves con salida temprana (24-12-2026): el filtro de Three lee 17 veces el mapa de sombras en CADA píxel, y en casi todos el
 *  resultado es «todo al sol» o «todo en sombra». Se miran primero las cuatro esquinas y el centro de la misma zona (6 lecturas): si
 *  coinciden, ya está; si no, la cuenta completa de siempre. Misma penumbra, un tercio menos de tiempo en el pase de color. */
{ const C = THREE.ShaderChunk as unknown as Record<string, string>, src = C.shadowmap_pars_fragment, i = src.indexOf("#elif defined( SHADOWMAP_TYPE_PCF_SOFT )"), j = src.indexOf("#elif defined( SHADOWMAP_TYPE_VSM )");
  if (i > 0 && j > i && !src.includes("sombraRapida")) C.shadowmap_pars_fragment = src.slice(0, i) + `#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
			vec2 tx = vec2( 1.0 ) / shadowMapSize, uv = shadowCoord.xy, f = fract( uv * shadowMapSize + 0.5 ); uv -= f * tx;   // sombraRapida
			#define SH( X, Y ) texture2DCompare( shadowMap, uv + vec2( X, Y ) * tx, shadowCoord.z )
			float s00 = SH( 0.0, 0.0 ), s11 = SH( 1.0, 1.0 ), a = SH( -1.0, -1.0 ), b = SH( 2.0, -1.0 ), c = SH( -1.0, 2.0 ), d = SH( 2.0, 2.0 ), all6 = s00 + s11 + a + b + c + d;
			if ( all6 < 0.5 ) shadow = 0.0;
			else if ( all6 < 5.5 ) shadow = ( s00 + s11 + SH( 1.0, 0.0 ) + SH( 0.0, 1.0 )
				+ mix( SH( -1.0, 0.0 ), SH( 2.0, 0.0 ), f.x ) + mix( SH( -1.0, 1.0 ), SH( 2.0, 1.0 ), f.x )
				+ mix( SH( 0.0, -1.0 ), SH( 0.0, 2.0 ), f.y ) + mix( SH( 1.0, -1.0 ), SH( 1.0, 2.0 ), f.y )
				+ mix( mix( a, b, f.x ), mix( c, d, f.x ), f.y ) ) / 9.0;
			#undef SH
		` + src.slice(j); }
const OUTS = new Map<number, THREE.Material>(), OUTSET = new Set<THREE.Material>();
const OUT = (w: number) => {
  if (!OUTS.has(w)) {
    const m = new THREE.MeshBasicMaterial({ color: 0x1d1d22, side: THREE.BackSide });
    // la cáscara va 2,5 cm más atrás en profundidad, sin moverse en pantalla (24-12-2026): en las piezas medio hundidas en otra (nariz, orejas,
    // botones, pomos) su borde asomaba suelto y dejaba un anillo fino alrededor. Contra el fondo se ve igual
    m.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace("#include <begin_vertex>", `vec3 transformed = position + normal * ${w.toFixed(4)};`)
      .replace("#include <project_vertex>", `#include <project_vertex>
      { vec4 back = projectionMatrix * vec4(mvPosition.xyz * (1. + 0.025 / max(0.3, -mvPosition.z)), 1.); gl_Position.z = back.z / back.w * gl_Position.w; }`); };
    m.visible = !has("cel_look");   // con el acabado de serie la línea sale toda de la imagen (Cel.ts): la cáscara la hacía doble
    OUTS.set(w, m); OUTSET.add(m);
  }
  return OUTS.get(w)!;
};

/** CÁSCARAS TORNEADAS, TAMBIÉN POR DENTRO (26-12-2026, la barbacoa del 2009): una tapa abierta es media esfera hueca, y solo se dibujaba su cara de fuera. Vista desde delante quedaba un arco finísimo
 *  y el asa flotando en el aire. Todo perfil torneado con un extremo abierto lleva las dos caras. */
const hollow = (g: THREE.BufferGeometry) => { const p = (g as THREE.LatheGeometry).parameters?.points as THREE.Vector2[] | undefined; return g.type === "LatheGeometry" && !!p && p.length > 1 && (p[0].x > 0.02 || p[p.length - 1].x > 0.02); };
const both = new Map<string, THREE.Material>(), insideOut = (c: number, em = 0) => { const k = `${c}|${em}`; if (!both.has(k)) { const src = T(c, em) as THREE.Material, m = src.clone(); m.onBeforeCompile = (sh, r) => { src.onBeforeCompile(sh, r); sh.fragmentShader = sh.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\n\tif ( ! gl_FrontFacing ) diffuseColor.rgb *= 0.5;"); }; m.customProgramCacheKey = () => "hueco"; m.side = THREE.DoubleSide; m.shadowSide = THREE.BackSide; both.set(k, m); } return both.get(k)!; };
class Kit {
  s = new THREE.Scene();
  focus: THREE.Object3D | null = null;   // lo que enseña un plano de detalle (pantalla de propinas)
  ups: ((t: number) => void)[] = [];
  mesh(g: THREE.BufferGeometry, c: number, x: number, y: number, z: number, line = 0.035, parent: THREE.Object3D = this.s, em = 0) {
    if (g.type === "LatheGeometry" && has("clean_frame")) g = fineTurn(g);
    const m = new THREE.Mesh(g, hollow(g) ? insideOut(c, em) : T(c, em)); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
    if (line > 0) m.add(new THREE.Mesh((g.userData.hull as THREE.BufferGeometry | undefined) ?? g, OUT(LOOK === "clay" ? line * 0.45 : line)));   // `hull`: la misma forma soldada, para que el contorno no se abra en las esquinas
    parent.add(m); return m;
  }
  box(w: number, h: number, d: number, c: number, x: number, y: number, z: number, r = 0.08, p?: THREE.Object3D) { const lo = Math.min(w, h, d), rr = Math.max(LOOK === "clay" ? Math.max(r, 0.06) * 1.6 : r, has("cel_look") ? Math.min(0.16 * lo, 0.115 + 0.012 * lo) : 0.16 * lo); /* bisel proporcional (forma de juguete), con tope en lo grande: un edificio de cuatro metros no tiene esquinas de medio metro (25-12-2026) */ const R = Math.min(rr, w / 2.1, h / 2.1, d / 2.1); return this.mesh(roundedBox(w, h, d, boxSegments(R), R), c, x, y, z, 0.035, p); }
  ball(r: number, c: number, x: number, y: number, z: number, p?: THREE.Object3D) { return this.mesh(new THREE.SphereGeometry(r, ...ballSegments(r)), c, x, y, z, 0.035, p); }
  cyl(r1: number, r2: number, h: number, c: number, x: number, y: number, z: number, p?: THREE.Object3D, seg = roundSegments(Math.max(r1, r2))) { return this.mesh(new THREE.CylinderGeometry(r1, r2, h, seg), c, x, y, z, 0.03, p); }
  /** Construye `fn` dentro de un grupo escalado `f` (posiciones incluidas): así los decorados se hacen a tamaño real y se alejan solos. */
  zone(f: number, fn: () => void) {
    const real = this.s, G = new THREE.Group(); real.add(G); this.s = G as unknown as THREE.Scene;
    try { fn(); } finally { this.s = real; } G.scale.setScalar(f); G.userData.zone = true; return G;
  }
  group(x = 0, y = 0, z = 0, p: THREE.Object3D = this.s) { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; }
  ground(c: number, y = 0, w = 1200, d = 1200, z = 0) { const m = new THREE.Mesh(groundGrid(w, d), groundMat(c, w, d)); m.rotation.x = -Math.PI / 2; m.position.set(0, y, z); m.receiveShadow = true; m.userData.plane = true; m.userData.ground = c; this.s.add(m); return m; }
  light(sun = 0xfff1d6, amb = 0xbcd6ff, gnd = 0x6a7a4a, x = 6, y = 10, z = 6, k = 2.2) {
    this.s.add(new THREE.HemisphereLight(amb, gnd, LOOK === "clay" ? 2.1 : 1.3));
    if (LOOK === "clay") { this.s.add(new THREE.AmbientLight(0xffffff, 0.35)); const f = new THREE.DirectionalLight(0xdfe8ff, 0.6); f.position.set(-x, y * 0.6, z); this.s.add(f); }
    const d = new THREE.DirectionalLight(sun, LOOK === "clay" ? k * 0.75 : k); d.position.set(x, y, z); d.castShadow = true; d.shadow.mapSize.set(2048, 2048);
    const c = d.shadow.camera, R = has("cel_look") ? 12.5 : 22; c.left = -R; c.right = R; c.top = R; c.bottom = -R; c.near = 1; c.far = 70;   /* con el corte limpio, el mapa de sombras se gasta donde actúan: 1,2 cm por punto en vez de 2,1 */ d.shadow.bias = -0.0006; d.shadow.radius = 2;
    this.s.add(d);
  }
  /** Marca una pieza sólida (se comprueba que no atraviese a otra ni pise la calzada). */
  solid<O extends THREE.Object3D>(o: O, kind: string) { o.userData.kind = kind; return o; }
  // ---- piezas de dibujos
  tree(x: number, z: number, s = 1, c = 0x4caf50, i = 0) {
    const g = this.group(x, 0, z); g.scale.setScalar(s); g.userData.kind = "tree"; g.rotation.y = has("clean_frame") ? (rnd(i + 40) - 0.5) * 1.5 : rnd(i + 40) * 6.28;   // las hojas claras, hacia la cámara: a la mitad de los árboles solo se les veía la masa oscura de detrás (30-12-2026)
    const dark = shade(c, 0.78), light = shade(c, 1.12);
    this.cyl(0.13, 0.22, 1.25, 0x7a4e2c, 0, 0.62, 0, g, 10);
    const br = this.cyl(0.05, 0.08, 0.6, 0x7a4e2c, 0.2, 1.05, 0, g, 8); br.rotation.z = -0.7;
    const top = this.group(0, 1.2, 0, g);
    if (i % 3 === 2) {   // álamo alto y estrecho
      if (has("clean_frame")) poplarTop(this, top, c, Math.abs(Math.round(i))); else { this.mesh(new THREE.SphereGeometry(0.55, 18, 14), c, 0, 0.95, 0, 0.035, top).scale.set(1, 1.9, 1);
      this.mesh(new THREE.SphereGeometry(0.4, 16, 12), light, 0.12, 1.5, 0.18, 0.03, top).scale.set(1, 1.4, 1); }
    } else {             // copa redonda en racimos: abajo más oscura, arriba con brillo
      // copa festoneada (24-12-2026, repaso entero del motor: los árboles eran globos lisos): tres masas de hojas, la luz arriba
      const j = Math.abs(Math.round(i)); this.mesh(leafShape(j, 12), dark, 0.02, 0.38, -0.14, 0.02, top).scale.setScalar(1.78);
      this.mesh(leafShape(j + 2, has("clean_frame") ? 12 : 10), c, -0.12, 0.68, 0.14, 0, top).scale.setScalar(1.4); this.mesh(leafShape(j + 4, has("clean_frame") ? 13 : 8), light, 0.16, 1.04, 0.3, 0, top).scale.setScalar(0.86);
      if (j % 5 === 3) [[-0.5, 0.35, 0.62], [0.36, 0.3, 0.72], [0.62, 0.72, 0.45], [-0.2, 0.86, 0.72]].forEach(([ax, ay, az]) => this.ball(0.085, 0xd6262e, ax, ay, az, top));   // manzano
    }
    if (has("clean_frame")) g.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.receiveShadow = false; });   // la sombra que se hacía a sí mismo salía a manchas con dientes en la copa y en el tronco: cada masa de hojas, con su luz y su lado oscuro (31-12-2026)
    this.ups.push((t) => { top.rotation.z = 0.04 * Math.sin(t * 1.4 + i); top.rotation.x = 0.02 * Math.sin(t * 1.1 + i); });
    return g;
  }
  /** Miembro de la secta (vídeo «Bless you», 11-12-2026): túnica morada con capucha, cara con los ojos cerrados y vela. 1,8 m. */
  cultist(x: number, z: number, i = 0, bow = 0) {
    const g = this.solid(this.group(x, 0, z), "person"), b = this.group(0, 0, 0, g); g.rotation.y = 0.25 * (rnd(i + 3) - 0.5);
    const robe = i % 3 === 2 ? 0x6a3a8a : 0x4a2a6a;
    this.mesh(new THREE.ConeGeometry(0.4, 1.5, 14), robe, 0, 0.75, 0, 0.03, b);
    this.box(0.5, 0.06, 0.06, 0xf2c84a, 0, 0.9, 0.2, 0.01, b);                                   // cordón dorado
    this.ball(0.19, 0xe8b48a, 0, 1.58, 0.02, b);
    this.mesh(new THREE.SphereGeometry(0.25, 16, 12, 0, Math.PI * 2, 0, 1.9), robe, 0, 1.6, -0.03, 0.03, b).rotation.x = -0.35;   // capucha
    [-0.07, 0.07].forEach((ex) => this.box(0.07, 0.015, 0.01, 0x2a1a1a, ex, 1.6, 0.2, 0, b));     // ojos cerrados
    const c = this.cyl(0.04, 0.04, 0.22, 0xfff6e0, 0.0, 1.0, 0.36, b, 8); this.mesh(new THREE.ConeGeometry(0.04, 0.1, 8), 0xffb02a, 0, 1.17, 0.36, 0, b).material = T(0xffb02a, 0.9); void c;
    this.ups.push((t) => { b.rotation.x = bow + 0.05 * Math.sin(t * 3 + i); });   // se balancean al cantar
    return g;
  }
  /** Aspiradora robot (vídeo del CAPTCHA, 12-12-2026): disco de 34 cm × 9 cm, parachoques, botón y luz azul que parpadea. Escala real. */
  vacuum(x: number, z: number, i = 0) {
    const g = this.solid(this.group(x, 0, z), "robot"); g.rotation.y = rnd(i + 9) * 6.28;
    this.cyl(0.17, 0.17, 0.075, 0xf4f4f2, 0, 0.0475, 0, g, 28);
    this.cyl(0.172, 0.172, 0.03, 0x2a2c32, 0, 0.03, 0, g, 28);                                  // parachoques
    this.cyl(0.12, 0.12, 0.012, 0xc8ccd2, 0, 0.09, 0, g, 24);                                   // tapa
    this.cyl(0.03, 0.03, 0.012, 0xc8ccd2, 0, 0.098, 0.07, g, 12);                               // botón
    const led = this.ball(0.018, 0x3aa0ff, 0, 0.09, 0.13, g); led.material = T(0x3aa0ff, 0.9);
    this.ups.push((t) => { led.visible = Math.sin(t * 6 + i) > -0.3; });
    return g;
  }
  bush(x: number, z: number, s = 1, c = 0x3f9a44, i = 0) {
    const g = this.group(x, 0, z); g.scale.setScalar(s); g.userData.kind = "plant";
    const j = Math.abs(Math.round(i)); this.mesh(leafShape(j + 1, has("clean_frame") ? 12 : 10), shade(c, 0.85), 0, 0.27, -0.04, 0.02, g).scale.set(1.2, 0.97, 0.95);   /* hasta el suelo: quedaba a 10 cm */   // mata festoneada (24-12-2026)
    this.mesh(leafShape(j + 3, 9), c, 0.06, 0.4, 0.16, 0, g).scale.set(0.92, 0.72, 0.8); this.mesh(leafShape(j + 5, 7), shade(c, 1.14), -0.04, 0.58, 0.24, 0, g).scale.set(0.52, 0.42, 0.5);
    if (i % 2) { const q = (((i >> 1) % 3) + 3) % 3, fc = [0xff6a8a, 0xffffff, 0xffd23a][q]; [[-0.36, 0.42, 0.46, 0.15], [0.33, 0.36, 0.5, 0.16], [-0.06, 0.52, 0.56, 0.17], [0.16, 0.66, 0.44, 0.13], [-0.22, 0.7, 0.36, 0.12]].forEach(([fx, fy, fz, r], j) => { const f = this.group(fx, fy, fz, g); f.rotation.set(-0.3, fx * 0.9, j); f.scale.setScalar(r); this.mesh(bloomGeo(), fc, 0, 0, 0, 0.09, f); this.ball(0.17, q === 2 ? 0xe8862a : 0xffb62a, 0, 0, 0.12, f).scale.z = 0.6; }); }   // flores de verdad (25-12-2026; eran tres bolitas)
    return g;
  }
  pine(x: number, z: number, s = 1, c = 0x2e8b4a, i = 0) {
    const g = this.group(x, 0, z); g.scale.setScalar(s); g.userData.kind = "tree";
    this.cyl(0.12, 0.16, 0.8, 0x7a4a2a, 0, 0.4, 0, g);
    const top = this.group(0, 0.6, 0, g);
    if (has("cel_look")) [0, 1, 2].forEach((k) => this.mesh(firTier(k, Math.abs(Math.round(i)) % 3), shade(c, 0.86 + 0.13 * k), 0, k * 0.61, 0, 0.022, top)); else
    [0, 1, 2].forEach((k) => this.mesh(new THREE.ConeGeometry(0.9 - k * 0.22, 1.1, 10), c, 0, 0.5 + k * 0.62, 0, 0.035, top));
    this.ups.push((t) => { top.rotation.z = 0.03 * Math.sin(t * 1.3 + i); });
  }
  /** Casa de barrio (Pieces2.ts, 24-12-2026). Tejado blanco = sitio nevado: nieve, luces de colores y corona en la puerta. */
  house(x: number, z: number, wall: number, roof: number, ry = 0, s = 1, chimney = false) {
    const g = this.group(x, 0, z); g.rotation.y = ry; g.scale.setScalar(s); g.userData.kind = "house";
    suburbHouse(this, g, { ...homeOf(wall, roof), chimney, seed: Math.abs(Math.round(x * 3 + z * 7)), glass: WIN() });   // cada vídeo, sus casas (Town.ts)
    return g;
  }
  /** Coche de dibujo a escala real (Cars.ts). `style`: carrocería; con `truck` es camioneta; `two`, techo y puertas de otro color. */
  car(c: number, x: number, z: number, ry = 0, truck = false, style: CarStyle = truck ? "pickup" : "sedan", o: { two?: number } = {}) {
    const g = this.group(x, 0, z); g.rotation.y = ry; g.userData.kind = "car";
    const body = this.group(0, 0, 0, g), wheels = buildCar(this, g, body, c, style, o);
    return { g, body, wheels };
  }
  fence(x0: number, x1: number, z: number) { const g = this.solid(this.group(0, 0, 0), "fence"); for (let x = x0; x <= x1; x += 0.45) this.box(0.14, 0.7, 0.06, 0xffffff, x, 0.35, z, 0.03, g); this.box(x1 - x0 + 0.3, 0.08, 0.05, 0xffffff, (x0 + x1) / 2, 0.5, z + 0.04, 0.02, g); return g; }
  flag(x: number, z: number, h = 3) {
    this.solid(this.cyl(0.04, 0.05, h, 0xb8bcc4, x, h / 2, z), "pole"); this.ball(0.08, 0xf2c84a, x, h + 0.05, z);
    const geo = new THREE.PlaneGeometry(1.2, 0.7, 16, 6); const base = geo.attributes.position.array.slice() as Float32Array;
    const cvs = document.createElement("canvas"); cvs.width = 128; cvs.height = 72; const c = cvs.getContext("2d")!;
    for (let i = 0; i < 7; i++) { c.fillStyle = i % 2 ? "#fff" : "#d6262e"; c.fillRect(0, i * 72 / 7, 128, 72 / 7 + 1); }
    c.fillStyle = "#2a3f8a"; c.fillRect(0, 0, 54, 40); c.fillStyle = "#fff"; for (let i = 0; i < 12; i++) c.fillRect(6 + (i % 4) * 12, 6 + Math.floor(i / 4) * 12, 4, 4);
    const tex = new THREE.CanvasTexture(cvs); tex.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(geo, new THREE.MeshToonMaterial({ map: tex, gradientMap: grad(), side: THREE.DoubleSide })); m.position.set(x + 0.6, h - 0.4, z); m.castShadow = true; this.s.add(m);
    this.ups.push((t) => { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const bx = base[i * 3]; const k = (bx + 0.6) / 1.2; p.setZ(i, 0.16 * k * Math.sin(t * 5 - bx * 4)); p.setY(i, base[i * 3 + 1] - 0.05 * k * k); } p.needsUpdate = true; geo.computeVertexNormals(); });
  }
  fire(x: number, z: number, s = 1, i = 0) {
    const g = this.group(x, 0, z); g.scale.setScalar(s);
    const drop = (r: number, h: number) => new THREE.LatheGeometry([...Array(13)].map((_, j) => { const u = j / 12; return new THREE.Vector2(r * Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.25)), 0.9) * (1 - u * 0.75) + 0.001, h * u); }), 14);
    const a = this.mesh(drop(0.5, 1.5), 0xff5a14, 0, 0, 0, 0.035, g, 0.75);
    const b = this.mesh(drop(0.3, 0.95), 0xffd23a, 0, 0, 0.18, 0.0, g, 0.9);
    const c2 = this.mesh(drop(0.28, 0.9), 0xff8a1a, 0.42, 0, -0.1, 0.03, g, 0.8);
    this.ups.push((t) => { const k = 1 + 0.22 * Math.sin(t * 13 + i * 2) + 0.1 * Math.sin(t * 29 + i); a.scale.set(1 + 0.08 * Math.sin(t * 17 + i), k, 1); b.scale.set(1, 2 - k, 1); c2.scale.set(1, 0.8 + 0.3 * Math.sin(t * 11 + i * 3), 1); a.rotation.z = 0.12 * Math.sin(t * 7 + i); c2.rotation.z = -0.2 + 0.1 * Math.sin(t * 9 + i); });
    return g;
  }
  smoke(x: number, y: number, z: number, c = 0x8a8a8a, i = 0) {
    // bocanadas de dibujos (24-12-2026): nubecitas de varios lóbulos que salen pequeñas, suben ondulando y se deshacen; eran cinco discos translúcidos de casi dos metros
    if (has("cel_look")) {   // con el acabado de serie, bocanadas de un solo color y con su línea: transparentes, los lóbulos se veían unos a través de otros, como pompas de jabón
      const n = 6, hot = new THREE.MeshToonMaterial({ color: new THREE.Color(c).lerp(new THREE.Color(0xffffff), 0.35), gradientMap: grad() }); hot.emissive.copy(hot.color); hot.emissiveIntensity = 0.3;
      const list = Array.from({ length: n }, (_, k) => { const m = new THREE.Mesh(cloudShape(k + i), hot); m.userData.air = true; this.s.add(m); return m; });
      this.ups.push((t) => list.forEach((m, k) => { const p = (t * 0.21 + k / n + i * 0.13) % 1, w = Math.sin(p * 6.5 + k * 1.9 + i); m.position.set(x + 0.5 * p * p + 0.16 * w * p, y + 2.3 * p, z + 0.02 * k); m.rotation.z = 0.35 * w + k; m.scale.setScalar(Math.max(0.01, (0.3 + 0.75 * p) * Math.min(1, p / 0.08) * Math.min(1, Math.sqrt((1 - p) / 0.45)))); })); return;
    }
    const N = 7, lob = mergeGeometries([[0, 0, 0.5], [0.42, -0.06, 0.36], [-0.4, -0.1, 0.34], [0.12, 0.34, 0.34], [-0.2, 0.24, 0.28]].map(([a, b, r]) => new THREE.SphereGeometry(r, 12, 9).translate(a, b, 0)), false)!;
    const puffs = Array.from({ length: N }, () => { const m = new THREE.Mesh(lob, new THREE.MeshToonMaterial({ color: new THREE.Color(c).lerp(new THREE.Color(0xffffff), 0.35), gradientMap: grad(), transparent: true, depthWrite: false })); m.userData.air = true; this.s.add(m); return m; });   // sin profundidad: la tinta no le dibuja borde
    this.ups.push((t) => puffs.forEach((m, k) => { const p = (t * 0.21 + k / N + i * 0.13) % 1, w = Math.sin(p * 6.5 + k * 1.9 + i); m.position.set(x + 0.5 * p * p + 0.16 * w * p, y + 2.4 * p, z + 0.01 * k); m.rotation.z = 0.5 * w + k; m.scale.setScalar(0.12 + 0.62 * Math.pow(p, 0.75)); (m.material as THREE.MeshToonMaterial).opacity = 0.62 * Math.min(1, p / 0.1) * Math.pow(1 - p, 1.25); }));
  }
}

type Built = { s: THREE.Scene; cam: THREE.PerspectiveCamera; ups: ((t: number) => void)[]; base: THREE.Vector3; look: THREE.Vector3; name: string; focus?: THREE.Object3D | null };

// ------------------------------------------------------------------ cámara y normas comunes de tamaño (cutaway/engine/world_rules.py)
// Una sola definición de cámara por escenario: la usan el render 3D y la colocación del personaje 2D, así Earl está DENTRO del mundo:
// pisa el suelo a la profundidad `stand` y mide lo que mide una persona (1,8 m) junto a casas y coches de tamaño real.
type CamDef = { pos: [number, number, number]; look: [number, number, number]; fov: number; stand: number; orbit?: number; walk?: [number, number]; shots?: [number, number, number][] };   // walk: x permitidas al personaje (fuera de la calzada)
const CAMS: Record<string, CamDef> = {
  toon_suburb: { pos: [0, 3.0, 11], look: [0, 2.1, 0], fov: 42, stand: 1.1 },
  toon_river: { pos: [0, 4.2, 11.5], look: [0, 1.6, -3], fov: 42, stand: 0.2 },
  toon_nursery: { pos: [0, 2.6, 8.5], look: [0, 1.7, -1.5], fov: 44, stand: 0.6, orbit: 0.9 },
  toon_corn: { pos: [0, 3.2, 11], look: [0, 2.0, -2], fov: 42, stand: 0.0 },
  toon_cornroad: { pos: [0, 3.2, 11], look: [0, 2.0, -2], fov: 42, stand: 1.4 },
  toon_driveway: { pos: [0, 3.0, 11], look: [-1, 2.1, 0], fov: 42, stand: 1.1 },
  toon_locked: { pos: [0, 3.0, 11], look: [-1, 2.1, 0], fov: 42, stand: 1.1, orbit: 1.0 },
  toon_airport: { pos: [0, 3.0, 11], look: [0, 2.0, -2], fov: 42, stand: 0.6 },
  toon_whitehouse: { pos: [0, 3.5, 26], look: [0, 6, -36], fov: 42, stand: 0.0 },
  toon_launch: { pos: [0, 4, 16], look: [0, 12, -26], fov: 48, stand: 0.6 },
  toon_liftoff: { pos: [0, 4, 16], look: [0, 16, -26], fov: 50, stand: 0.6, orbit: 1.0 },
  toon_living: { pos: [0, 2.6, 8.5], look: [0, 1.6, -1.5], fov: 44, stand: 0.6, orbit: 0.9 },
  toon_highway: { pos: [0, 2.8, 10], look: [2.6, 2.0, -8], fov: 42, stand: 1.0, orbit: 1.2, walk: [-8, 1.3], shots: [[0, 0, 0], [-2.6, -0.8, 0], [1.0, 0.3, 0.3], [-1.4, -0.4, -0.5]] },
  toon_forest: { pos: [0, 3.0, 11], look: [0, 2.2, -3], fov: 42, stand: 1.0 },
  toon_coffee: { pos: [0, 2.6, 8.5], look: [0, 1.7, -1.5], fov: 44, stand: 0.6, orbit: 0.9 },
  toon_garage: { pos: [0, 2.6, 8.5], look: [0, 1.6, -1.5], fov: 44, stand: 0.6, orbit: 0.9 },
  toon_trailer: { pos: [0, 3.0, 11], look: [0, 2.0, -1], fov: 42, stand: 1.1 },
  toon_mall: { pos: [0, 3.2, 11], look: [0, 3.0, -20], fov: 44, stand: 0.0 },
  toon_oval: { pos: [0, 2.6, 8.5], look: [0, 1.7, -1.5], fov: 44, stand: 0.6, orbit: 0.9 },
  toon_kitchen: { pos: [0, 2.6, 8.5], look: [0, 1.6, -1.5], fov: 44, stand: 0.6, orbit: 0.9 },
  toon_gas: { pos: [0, 3.0, 11], look: [0, 2.4, -2], fov: 44, stand: 1.2 },
  toon_bowling: { pos: [0, 2.4, 8.5], look: [0, 1.4, -6], fov: 46, stand: 0.8, orbit: 0.9 },
  toon_laundro: { pos: [0, 2.6, 8.5], look: [0, 1.6, -1.5], fov: 44, stand: 0.6, orbit: 0.9 },
  toon_rodeo: { pos: [0, 3.2, 11], look: [0, 3.2, -10], fov: 46, stand: 1.0 },
  toon_xmasyard: { pos: [0, 3.0, 11], look: [0, 2.6, -4], fov: 44, stand: 1.1 },
  toon_hardware: { pos: [0, 2.4, 8.5], look: [0, 1.5, -6], fov: 46, stand: 0.6, orbit: 0.9 },
  toon_substation: { pos: [0, 3.0, 11], look: [0, 2.6, -5], fov: 44, stand: 0.9 },
  toon_checkout: { pos: [0, 2.4, 8.5], look: [0, 1.5, -6], fov: 46, stand: 0.6, orbit: 0.9 },
  toon_lot: { pos: [0, 3.2, 11], look: [0, 3.0, -8], fov: 44, stand: 1.1 },
  toon_dmv: { pos: [0, 2.4, 8.5], look: [0, 1.6, -6], fov: 46, stand: 0.6, orbit: 0.9 },
  toon_heaven: { pos: [0, 3.2, 11], look: [0, 3.0, -8], fov: 44, stand: 1.1 },
  toon_cabin: { pos: [0, 1.85, 8.5], look: [0, 1.25, -6], fov: 46, stand: 0.7, orbit: 0.5 },
  toon_baggage: { pos: [0, 2.4, 8.5], look: [0, 1.4, -6], fov: 46, stand: 0.8, orbit: 0.9 },
  toon_hoa: { pos: [0, 3.0, 11], look: [0, 2.4, -4], fov: 44, stand: 1.1 },
  toon_clubhouse: { pos: [0, 2.4, 8.5], look: [0, 1.5, -6], fov: 46, stand: 0.6, orbit: 0.9 },
  toon_carwash: { pos: [0, 2.4, 8.5], look: [0, 1.5, -6], fov: 46, stand: 0.6, orbit: 0.9 },
  toon_washlot: { pos: [0, 3.0, 11], look: [0, 2.4, -5], fov: 44, stand: 1.1 },
  toon_curb: { pos: [0, 3.0, 11], look: [0, 2.2, -4], fov: 44, stand: 1.1 },
  toon_saucerlot: { pos: [0, 3.0, 11], look: [0, 2.4, -4], fov: 44, stand: 1.1 },
  toon_stash: { pos: [0, 2.6, 8.5], look: [0, 1.6, -1.5], fov: 44, stand: 0.6, orbit: 0.9 },
  toon_attic: { pos: [0, 2.2, 8.5], look: [0, 1.4, -1.5], fov: 46, stand: 0.6, orbit: 0.9 },
};
/** Dirección del sol de cada escenario (la misma que su k.light): el personaje 2D se sombrea y proyecta sombra igual que el 3D. */
const SUN: Record<string, [number, number, number]> = {
  toon_suburb: [6, 10, 6], toon_river: [-6, 9, 5], toon_nursery: [3, 9, 7], toon_corn: [-5, 10, 6], toon_airport: [6, 10, 6],
  toon_driveway: [6, 10, 6], toon_locked: [6, 10, 6], toon_cornroad: [-5, 10, 6],
  toon_whitehouse: [6, 10, 6], toon_launch: [-6, 8, 6], toon_liftoff: [-6, 8, 6], toon_living: [4, 9, 6], toon_highway: [6, 10, 6], toon_forest: [4, 10, 4], toon_coffee: [3, 9, 7], toon_garage: [4, 9, 6], toon_trailer: [6, 10, 6], toon_mall: [6, 10, 6], toon_oval: [3, 9, 7], toon_kitchen: [4, 9, 6], toon_gas: [6, 10, 6], toon_bowling: [3, 9, 6], toon_laundro: [4, 9, 6], toon_rodeo: [-6, 12, 4], toon_xmasyard: [5, 10, 7], toon_hardware: [3, 9, 6], toon_substation: [-5, 10, 6], toon_checkout: [3, 9, 6], toon_lot: [6, 10, 6], toon_dmv: [3, 9, 6], toon_heaven: [5, 10, 7], toon_cabin: [2, 9, 8], toon_baggage: [3, 9, 6], toon_hoa: [6, 10, 6], toon_clubhouse: [3, 9, 6], toon_carwash: [3, 9, 6], toon_washlot: [6, 10, 6], toon_curb: [5, 10, 7], toon_attic: [3, 9, 6], toon_saucerlot: [5, 10, 7], toon_stash: [3, 9, 6],
};
export const sunOf = (name: string) => SUN[toonBase(name)] ?? SUN.toon_suburb;
const SIGN_V = new THREE.Vector3();
const SIGN_V2 = new THREE.Vector3();
export const EDGE_MIN = 0.6, EDGE_HALF_M = 0.38;   // fracción mínima del cuerpo en plano y medio ancho de una persona (m)
export const CAPTION_BAND: [number, number] = [1452, 1548];   // px de alto (de 1920) que ocupa el subtítulo
export const OVERLAY_BAND = 960;   // px: hasta dónde baja la tarjeta que va debajo del titular (chat, mensajes, votación…)
export const TITLE_BOX: [number, number, number, number] = [150, 930, 300, 600];   // px: izquierda, derecha, arriba y abajo de las letras del titular (dos líneas)
const PLATES = new WeakMap<THREE.Object3D, THREE.Mesh[]>();
const STAR_B = new THREE.Box3(), STAR_ONE = new THREE.Box3(), HANDS_ON = new Set(["use", "push", "shove", "pull", "grab", "give", "open_door", "throw", "punch", "hug", "kiss", "lean", "sit", "ride", "drive", "carry", "lift", "write", "shake"]);
const nearPiece = (o: THREE.Object3D, set: THREE.Object3D) => { for (let q: THREE.Object3D | null = o; q && q !== set; q = q.parent) if (q.userData.near || q.userData.nearX !== undefined) return true; return false; };
const within = (o: THREE.Object3D, top: THREE.Object3D | null | undefined) => { if (!top) return false; for (let q: THREE.Object3D | null = o; q; q = q.parent) if (q === top) return true; return false; };
const platesOf = (set: THREE.Object3D) => { let l = PLATES.get(set); if (!l) { l = []; set.traverse((o) => { if ((o.userData.plate || o.userData.page) && (o as THREE.Mesh).isMesh) l!.push(o as THREE.Mesh); }); PLATES.set(set, l); } return l; };
/** Letras pintadas en las piezas de los planos a mano (`Props28.inked`). */
const INKED = new WeakMap<THREE.Object3D, THREE.Mesh[]>(), inkedOf = (set: THREE.Object3D) => { let l = INKED.get(set); if (!l) { l = []; set.traverse((o) => { if (o.userData.letras) l!.push(o as THREE.Mesh); }); INKED.set(set, l); } return l; };
/** A qué lado flota su alma: al contrario del otro; solo, hacia donde hay sitio. */
/** El alma del que se desmaya sale cuando ya está en el suelo, no mientras cae (28-12-2026). */
const soulOf = (p: Person3D) => (p.pose === "fall" && has("clean_frame") ? p.bt - hitAt(p) + 0.1 : p.bt);
const soulSide = (p: Person3D, w1: { X: number }, w2: { X: number } | null) => (w2 ? -0.62 * (w2.X > w1.X ? 1 : -1) : p.fx > 0.55 ? -0.78 : 0.78);
export const SIGN_SIDE = 260;   // px fuera de cuadro hasta donde cuenta el centro de un letrero (asoma medio cortado bajo el titular)
export const PICTURE_BAND = 612;   // px: un cuadro sin letras puede empezar justo debajo de las del titular (25-12-2026)
export const SIGN_BAND: [number, number] = [150, 655];   // px de alto (de 1920) que ocupa el titular con su paño: un letrero o un cuadro que lo pise se quita
/** Medio alto de un letrero o un cuadro (se mide una vez). */
const signHalf = (o: THREE.Object3D) => { const b = new THREE.Box3(); o.updateWorldMatrix(true, true); o.traverse((m) => { if ((m as THREE.Mesh).isMesh && m.layers.test(CAM_LAYER)) b.expandByObject(m); }); return b.isEmpty() ? 0.3 : (b.max.y - b.min.y) / 2; };
const CAM_LAYER = new THREE.Layers();
export const PERSON_M = 1.8, MAX_PERSON_FRAC = 0.25;
export const SMALL_FILL = 0.3;   // alto de pantalla de quien mide medio metro cuando sale solo
/** Cuántas veces su tamaño mide el protagonista en este instante (campo «scale»; con take «grow» crece en 1,1 s con rebote). Se calcula
 *  del guion y no de la pose: el encuadre se hace antes de posar a nadie y cada fotograma se dibuja por separado. */
/** Altura con la que se encuadra al gigante: un 45 % de aire por encima para que se vea el barrio a su lado y la cabeza no llegue al titular. */
export const giantFrame = (h: { scale?: number; take?: string; bt: number } | null | undefined) => { const g = giantK(h); return g > 1 ? g * 0.95 : 1; };
export function giantK(h: { scale?: number; take?: string; bt: number } | null | undefined) {
  if (!h?.scale) return 1; if (h.take !== "grow") return h.scale;
  const u = Math.min(1, h.bt / 1.1); return 1 + (h.scale - 1) * (1 - Math.exp(-u * 5) * Math.cos(u * 9) * (1 - u)) * Math.min(1, u * 1.6);
}
/** Luces de Navidad enrolladas al cuerpo (23-12-2026): espiral de bombillas de colores de la cadera a los hombros y una tira por los
 *  hombros; se encienden una a una en el primer segundo y luego parpadean. Hijas de la raíz: crecen con él. */
function bodyLights(root: THREE.Object3D, on: boolean, bt: number, t: number) {
  let g = root.getObjectByName("bodyLights") as THREE.Group | undefined;
  if (!g) { if (!on) return; g = new THREE.Group(); g.name = "bodyLights"; root.add(g);
    const COL = [0xff3b30, 0x3ad06a, 0xffd23a, 0x2a8af6, 0xf28ab8], geo = new THREE.SphereGeometry(0.045, 10, 8);
    const wire = new THREE.MeshToonMaterial({ color: 0x1d4a2a });
    for (let i = 0; i < 34; i++) { const u = i / 33, a = u * Math.PI * 2 * 3.2, y = 0.72 + u * 0.78, r = 0.36 - 0.05 * Math.sin(u * Math.PI);
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: COL[i % 5] })); m.position.set(Math.sin(a) * r, y, Math.cos(a) * r); m.userData.i = i; g.add(m);
      const w = new THREE.Mesh(new THREE.SphereGeometry(0.012, 4, 3), wire); w.position.copy(m.position).multiplyScalar(1.0); g.add(w); }
    for (let i = 0; i < 10; i++) { const x = -0.42 + i * 0.093; const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: COL[(i + 2) % 5] })); m.position.set(x, 1.52 - 0.05 * Math.sin((i / 9) * Math.PI), 0.12); m.userData.i = 34 + i; g.add(m); } }
  g.visible = on; if (!on) return;
  const shown = Math.floor(Math.min(1, bt / 1.0) * 44), ph = Math.floor(t * 3);
  g.children.forEach((c) => { const i = c.userData.i as number | undefined; if (i === undefined) return; c.visible = i <= shown; c.scale.setScalar((i + ph) % 3 === 0 ? 0.6 : 1.15); });
}
   // = world_rules.py: persona de 1,8 m y nunca más de 1/4 del alto de pantalla
/** Variantes «_tip»: el mismo escenario con la pantalla de propinas que persigue al personaje (vídeo de las propinas). */
export const toonBase = (name: string) => name.replace(/^(toon_[a-z]+)_[a-z]+$/, "$1");   // variantes: toon_<sitio>_<variante>
const camDef = (name: string) => CAMS[toonBase(name)] ?? CAMS.toon_suburb;
// Plano por beat (norma de ritmo: composición nueva cada ≤ 4,5 s): cada cambio de titular mueve la cámara a otro sitio a la misma
// distancia (de lado o más baja), así Earl sigue al 33 % y el fondo cambia de verdad. [desplazamiento x, desvío de la mirada x, altura]
const SHOTS: [number, number, number][] = [[0, 0, 0], [3.2, 1.0, 0], [-3.2, -1.0, 0], [1.6, 0.4, -0.5]];
/** Sitios de cámara para enseñar lo que nombra el titular (Named.ts): de lado casi en paralelo, o girando hacia la pieza. Se piden con `shot` ≥ SIDE_FROM. */
export const SIDE_FROM = 100;
export const SIDE_STEPS: [number, number, number][] = [...[1.3, 2.4, 3.6, 5].flatMap((q) => [[q, q * 0.85, 0], [-q, -q * 0.85, 0]]), ...[2.4, 4.2].flatMap((q) => [[q, q * 0.2, 0], [-q, -q * 0.2, 0]]), ...[1.6, 3].flatMap((q) => [[-q * 0.4, q, 0], [q * 0.4, -q, 0]])] as [number, number, number][];
/** A QUÉ ALTURA MIRA LA CÁMARA (24-12-2026, repaso entero del motor). Miraba desde 2,3–2,6 m, 5–7° hacia abajo, en todos los planos de todos los
 *  sitios: medio cuadro de suelo vacío, y el cartel del sitio, los cuadros y las ventanas, arriba, detrás del titular. Ahora baja a la altura de los
 *  ojos (EYE_PITCH) y el mundo rodea al personaje. `fitPerson` recoloca la cámara para que los pies sigan en su sitio.
 *  Con intención: desde abajo (LOW) cuando se crece —enfadado, triunfal, chulo— y desde arriba (HIGH) cuando se hunde —triste, suplicando,
 *  escondido—. Es la altura de cada plano, no un movimiento: la cámara sigue quieta. */
export const EYE_PITCH = 2.3, ANGLE_LOW = -3.6, ANGLE_HIGH = 5;   // grados hacia abajo, y lo que se suma en cada caso
let CAM_ANG = 0;
export const setCamAngle = (a: number) => { CAM_ANG = a; };
const LOW_MOOD = new Set(["angry", "evil", "smug"]), LOW_POSE = new Set(["cheer", "flex", "salute", "cross_arms", "thumbs_up", "scream", "punch"]), HIGH_MOOD = new Set(["sad", "cry"]), HIGH_POSE = new Set(["plead", "kneel", "hide", "cover", "shiver", "facepalm"]);
export function angleOf(pose?: string, mood?: string, plain = true): number {
  if (!plain) return 0; if (HIGH_POSE.has(String(pose)) || HIGH_MOOD.has(String(mood)) && !LOW_POSE.has(String(pose))) return ANGLE_HIGH; return LOW_POSE.has(String(pose)) || LOW_MOOD.has(String(mood)) ? ANGLE_LOW : 0;
}
function poseCamera(c: THREE.PerspectiveCamera, d: CamDef, t: number, dy = 0, shot = 0, room?: RoomDef) {
  const SH = d.shots ?? SHOTS, [sx, lx, sy] = shot >= SIDE_FROM ? SIDE_STEPS[(shot - SIDE_FROM) % SIDE_STEPS.length] : SH[((shot % SH.length) + SH.length) % SH.length];
  // tight_frame (NORMA desde el 20-12-2026, aprobado por Luis 09:57; lo añade validate.hook_upgrades): plano un 19 % más cerrado. El personaje pasa de ~1/3 a ~0,39 del alto y queda
  // menos suelo vacío bajo los pies; la cabeza no sube (sigue bajo el titular). Cambia la norma de tamaño: solo con su nombre.
  c.fov = d.fov * (has("tight_frame") ? 0.84 : 1); c.aspect = W / H; c.near = 0.1; c.far = 400;
  // Cámara QUIETA de base (Luis, 21-12-2026: «aunque los personajes estén parados, se mueve el suelo debajo o se mueven ellos: sensación
  // de falso movimiento»). Antes derivaba siempre ±1,1 m de lado, ±0,15 m de alto y se acercaba 1,2 m en 5 s, también en los planos sin `cam`:
  // con la mirada fija en el personaje, el suelo de delante se deslizaba bajo sus pies (paralaje) y, cerca del borde, el ajuste al encuadre
  // le movía a él. Ahora la cámara solo se mueve cuando el beat pide un movimiento (`cam`), cuando el personaje anda (le sigue) o en los golpes.
  void t;
  const eye = has("tight_frame") && Math.atan2(d.pos[1] - d.look[1] + 0.28, Math.abs(d.pos[2] - d.look[2])) * 180 / Math.PI, low = eye !== false && eye > EYE_PITCH && eye < 9;   // sitios que se miraban desde arriba (el río, a 11°, se queda: es a propósito)
  const up = low && CAM_ANG < 0 ? 0 : sy, y0 = d.pos[1] + dy, D = PERSON_M / (0.66 * Math.tan(c.fov * Math.PI / 360));   // D: a qué distancia está el personaje
  c.position.set(d.pos[0] + sx, Math.max(0.6, y0 + up), d.pos[2]);
  // con el plano cerrado se mira 0,28 m más abajo: el mundo sube un 4 % y los pies no rozan los subtítulos (la cabeza sigue bajo el titular)
  // 21-12-2026: en una sala, el plano lateral (±3,2 m) tampoco saca la cámara fuera de las paredes (en la cabina del avión, de 3,8 m de
  // ancho, los planos 1 y 2 enseñaban el exterior entre dos paredes); se queda dentro y sigue mirando al mismo punto
  if (room) confine(c.position, room);
  const ly = d.look[1] + dy + sy * 0.5 - (has("tight_frame") ? 0.28 : 0), far = Math.hypot(d.look[0] + lx - c.position.x, d.look[2] - c.position.z);
  // al subir o bajar en los planos de recambio, el cabeceo compensa y los pies siguen en su sitio
  const p1 = low ? Math.min(eye as number, EYE_PITCH + CAM_ANG) + (Math.atan2(c.position.y, D) - Math.atan2(y0, D)) * 180 / Math.PI : 0;
  c.lookAt(new THREE.Vector3(d.look[0] + lx, low ? c.position.y - Math.tan(p1 * Math.PI / 180) * far : ly, d.look[2])); c.updateProjectionMatrix(); c.updateMatrixWorld();
}
/** Personaje más grande (Luis, 11-12-2026: «lo veo muy pequeño»): se acerca a la cámara (sigue midiendo 1,8 m junto a casas y coches)
 *  y la cámara baja o sube para que sus pies sigan en y ≈ FEET_Y (encima de los subtítulos). Devuelve profundidad y ajuste de altura. */
export const FEET_Y = 1400;   // 23-12-2026: 80 px más arriba (antes 1480) para que los subtítulos quepan por encima de lo que tapan TikTok, Reels y Shorts
const FIT = new Map<string, { Z: number; dy: number }>();
function fitPerson(name: string, frac: number) {
  const key = `${name}|${frac}|${CAM_ANG}`; const hit = FIT.get(key); if (hit) return hit;
  const d = camDef(name); let Z = d.stand, dy = 0;
  for (let it = 0; it < 4; it++) {
    poseCamera(PCAM, d, 0, dy);
    const hAt = (z: number) => toScreen(new THREE.Vector3(0, 0, z)).y - toScreen(new THREE.Vector3(0, PERSON_M, z)).y;
    let lo = d.stand, hi = d.pos[2] - 2.5;
    for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (hAt(m) < frac * H) lo = m; else hi = m; }
    Z = lo;
    let a = 0.6 - d.pos[1], b = 3;   // cámara nunca por debajo de 0,6 m
    for (let i = 0; i < 30; i++) { const m = (a + b) / 2; poseCamera(PCAM, d, 0, m); if (toScreen(new THREE.Vector3(0, 0, Z)).y < FEET_Y) a = m; else b = m; }
    dy = a;
  }
  const r = { Z, dy }; FIT.set(key, r); return r;
}
const PCAM = new THREE.PerspectiveCamera();
const toScreen = (v: THREE.Vector3) => { const p = v.clone().project(PCAM); return { x: (p.x + 1) / 2 * W, y: (1 - p.y) / 2 * H }; };
/** Dónde y de qué tamaño se dibuja una persona 2D en el escenario 3D: `fx` = posición horizontal pedida (0–1 del ancho, en el plano de partida).
 *  Devuelve pies en pantalla (x, y) y alto en píxeles de 1,8 m, limitado a 1/4 de la pantalla. */
/** Andar de verdad por el escenario (Luis, 18-12-2026: «que el personaje se mueva de verdad por la tienda, no en su sitio con la
 *  cámara moviéndose»). Con pose walk/run (o con `path` en el gráfico) el personaje recorre el sitio a su velocidad real (andar 1,3 m/s,
 *  correr 3,4 m/s), mirando hacia donde va, con los pasos al ritmo de lo que avanza (sin patinar), y la cámara le sigue (el 80 %: se nota
 *  que él se mueve y que el sitio pasa). `path`: [[x de pantalla 0–1, profundidad en m (0 = su sitio, negativo = hacia el fondo)], …].
 *  Sin path, camina hacia el centro del plano. Al llegar se para (pose stand). Nunca sale de la sala ni pisa la calzada. */
export type Travel = { X: number; Z: number; X0: number; Z0: number; heading: number; dist: number; arrived: boolean; tArrive: number; u?: number; toward?: boolean; gaitK?: number; /** a qué velocidad va (m/s) y, si frena al llegar, los segundos que le faltan */ v?: number; left?: number; /** montado: cuánto más atrás empieza que lo que dice el guion (la cámara empieza ahí con él) */ shift?: number };
const WALK_MS = 1.3, RUN_MS = 3.4, WADDLE_MS = 0.8;
/** Giro sobre sí mismo cada SPIN_S: se agacha y coge impulso al revés, dos vueltas, y sale mareado mirando al público. */
export const SPIN_S = 2.9, SPIN_TURN = 1.75;
export function spinAt(bt: number) {
  const c = Math.max(0, bt) % SPIN_S, u = Math.min(1, Math.max(0, (c - 0.16) / SPIN_TURN)), w = c < 0.16 ? Math.sin((c / 0.16) * Math.PI) : 0, after = Math.max(0, c - 0.16 - SPIN_TURN);
  return { yaw: Math.PI * 4 * u * u * (3 - 2 * u) - 0.35 * w, dip: w, dizzy: after > 0 ? Math.sin(after * 8) * Math.max(0, 1 - after / (SPIN_S - 0.16 - SPIN_TURN)) : 0 };
}
/** Con `path` y poco tiempo aprieta el paso para llegar (24-12-2026: «You walk up to the house» duraba 1,2 s y la casa no se acercaba). */
export const WALK_BRISK = 2.3, WALK_AWAY_FOLLOW = 0.3, COME_FOLLOW = 0.3;
export function travelWorld(name: string, p: Person3D, frac: number | undefined, shot: number, room?: RoomDef, obst?: { x0: number; x1: number; z0: number; z1: number }[]): Travel | null {
  const run = p.pose === "run" || (p.pose === "fall" && !!p.path), walk = p.pose === "walk";   // fall con path: corre y resbala al llegar
  if (p.fixed || (!p.path && !run && !walk)) return null;   // `move` (deslizamiento antiguo en pantalla) manda: no se suma
  const d = camDef(name), base = personWorld(name, p.fx, frac, 0, shot);
  const lim = (X: number, Z: number): [number, number] => {
    if (room) return [Math.min(room.hx - 0.7, Math.max(-room.hx + 0.7, X)), Math.min(room.z1 - 1.4, Math.max(room.z0 + 0.8, Z))];
    const w = d.walk ?? [-30, 30]; return [Math.min(w[1], Math.max(w[0], X)), Math.max(-40, Math.min(base.Z + 1.5, Z))];
  };
  const st = p.ride ? undefined : stepOf(p), base1 = (run ? RUN_MS : p.gait === "waddle" ? WADDLE_MS : WALK_MS) * (p.evenly ? 1 : st?.v ?? 1); let speed = base1;   // andar de pato: más despacio; y cada ánimo, a su paso (Gait.WALKS)
  let pts: [number, number][];
  if (p.path && p.path.length >= 2) pts = p.path.map(([fx, dz]) => lim(personWorld(name, fx, frac, 0, shot).X, base.Z + (dz ?? 0)));
  else { const dir = p.dir ?? (p.fx <= 0.5 ? 1 : -1); pts = [lim(base.X, base.Z), lim(base.X + dir * speed * (p.dur ?? 2), base.Z)]; }
  // MONTADO Y CORRIENDO, NO SE PARA A MITAD DEL PLANO (26-12-2026, la moto de agua por el lago helado: hacía tres metros en siete décimas, se paraba en seco y se daba la vuelta). El camino se
  // alarga por los dos lados, en la misma dirección, hasta que dura lo que dura el plano; la cámara va con él (Framing.rideFrame) y lo que corre es el fondo.
  let shift = 0; if (has("clean_frame") && run && p.ride && p.path && p.dur && pts.length === 2) { const [a, b] = pts, ux = b[0] - a[0], uz = b[1] - a[1], L0 = Math.hypot(ux, uz), more = speed * (p.dur + 0.4) - L0;
    if (L0 > 0.5 && Math.abs(ux) > 1.5 * Math.abs(uz) && more > 0) { const q = more / 2 / L0, A = lim(a[0] - ux * q, a[1] - uz * q); shift = A[0] - a[0]; pts = [A, lim(b[0] + ux * q, b[1] + uz * q)]; speed = Math.min(speed, Math.hypot(pts[1][0] - A[0], pts[1][1] - A[1]) / (p.dur + 0.1)); } }
  if (obst && obst.length) pts = avoid(pts, obst).map(([x, z]) => lim(x, z));   // rodea muebles y gente (19-12-2026): nunca los atraviesa
  const seg = pts.slice(1).map((q, i) => Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1])), L = seg.reduce((a, b) => a + b, 0);
  if (walk && p.path && p.gait !== "waddle" && p.dur) speed = Math.min(WALK_BRISK, Math.max(speed, L / Math.max(0.5, p.dur - 0.15)));
  if (run && p.path && p.dur && speed < RUN_MS && !p.ride) speed = Math.min(RUN_MS, Math.max(speed, L / Math.max(0.5, p.dur - 0.15)));   // el que corre más despacio por su ánimo, si no llega, corre como todos
  // QUIEN VIENE HACIA NOSOTROS, LLEGA (24-12-2026, «la maratón» y «back home» del borracho a la carrera: salía a 8 m, el plano se acababa a mitad
  // de camino y se quedaba enano). Si no da tiempo a recorrerlo entero, el plano empieza con él ya más cerca.
  const toward = !!p.path && pts.length > 1 && pts[pts.length - 1][1] - pts[0][1] > 1.5, late = toward && p.dur ? Math.max(0, L - speed * Math.max(0.6, p.dur - 0.3)) : 0;
  const tRamp = 0.25, D0 = L - late, tStop = run ? STOP_RUN : STOP_WALK, tEnd = has("clean_frame") && p.path && !p.ride && p.pose !== "fall" && D0 > speed * (tRamp + tStop) / 2 ? tStop : 0, tGo = D0 / speed + (tRamp - tEnd) / 2;   // arranca en 0,25 s y, al llegar, frena
  const sAt = (tt: number) => (tt < tRamp ? (speed * tt * tt) / (2 * tRamp) : tEnd && tt > tGo ? D0 - (speed * Math.max(0, tGo + tEnd - tt) ** 2) / (2 * tEnd) : speed * (tt - tRamp / 2));
  const s = Math.min(L, late + sAt(Math.max(0, p.bt))), along = (d: number): [number, number] => { let q = d, k = 0; while (k < seg.length - 1 && q > seg[k]) { q -= seg[k]; k++; } const f = seg[k] ? Math.min(1, q / seg[k]) : 0; return [pts[k][0] + (pts[k + 1][0] - pts[k][0]) * f, pts[k][1] + (pts[k + 1][1] - pts[k][1]) * f]; };
  const from = late > 0 ? along(late) : pts[0], kk = (st?.k ?? 1) * (walk && speed > base1 ? Math.sqrt(base1 / speed) : 1);   // apretando el paso las zancadas se alargan (y los pies siguen sin resbalar)
  let acc = 0, i = 0; while (i < seg.length - 1 && acc + seg[i] < s) { acc += seg[i]; i++; }
  const a = pts[i], b = pts[i + 1] ?? pts[i], u = seg[i] ? Math.min(1, (s - acc) / seg[i]) : 1;
  const dx = b[0] - a[0], dz = b[1] - a[1], heading = Math.max(-2.4, Math.min(2.4, Math.atan2(dx, dz || 1e-6)));
  return { shift, X: a[0] + dx * u, Z: a[1] + dz * u, X0: from[0], Z0: from[1], heading: L > 0.05 ? heading : 0, dist: (s - late) * kk, arrived: tEnd ? p.bt >= tGo + tEnd : s >= L - 1e-3, v: speed, left: tEnd ? tGo + tEnd - p.bt : undefined, u: L > late ? (s - late) / (L - late) : 1, toward, gaitK: kk,
    tArrive: tEnd ? tGo + tEnd : L - late < speed * tRamp / 2 ? Math.sqrt((2 * tRamp * (L - late)) / speed) : (L - late) / speed + tRamp / 2 };
}
export function personWorld(name: string, fx: number, frac?: number, t = 0, shot = 0) {
  const d = camDef(name), f = frac ? fitPerson(name, frac) : { Z: d.stand, dy: 0 };
  // 21-12-2026 (revisión: Earl a medias en el borde en los planos laterales): el sitio en pantalla (fx) se toma con la cámara de ESE plano;
  // antes se tomaba con la del plano central y en los laterales (±3,2 m) el personaje acababa pegado al borde, cortado
  poseCamera(PCAM, d, 0, f.dy, shot);
  let a = toScreen(new THREE.Vector3(0, 0, f.Z)).x, b = toScreen(new THREE.Vector3(1, 0, f.Z)).x;
  let X = (fx * W - a) / (b - a);
  // nunca fuera del encuadre aunque la cámara gire (misma regla que el 2D): el cuerpo entero dentro de la pantalla
  poseCamera(PCAM, d, t, f.dy, shot);
  a = toScreen(new THREE.Vector3(0, 0, f.Z)).x; b = toScreen(new THREE.Vector3(1, 0, f.Z)).x;
  const h = toScreen(new THREE.Vector3(X, 0, f.Z)).y - toScreen(new THREE.Vector3(X, PERSON_M, f.Z)).y, m = 0.32 * h + 40;
  const sx = a + X * (b - a); if (sx < m) X = (m - a) / (b - a); else if (sx > W - m) X = (W - m - a) / (b - a);
  if (d.walk) X = Math.min(d.walk[1], Math.max(d.walk[0], X));   // nunca sobre la calzada
  return { X, Z: f.Z };
}

/** Dos personajes en el mismo plano (cast: secondary): se colocan con la cámara de ESE plano (no la del plano 0, que con los planos laterales
 *  los mandaba a los dos al mismo borde), a ≥ PAIR_GAP m, los dos enteros en pantalla y sin salir de la acera (walk). Fijos dentro del plano. */
export const PAIR_GAP = 1.0;
/** Alto de quien anda, para el encuadre (m): Earl con su gorra. */
const WALK_TALL = 1.72;
/** QUIEN ES PARTE DEL SITIO también cuenta como compañero (24-12-2026, vídeo real del pavo: «IT HUGS YOU» y él abrazaba el aire del otro lado).
 *  Una pieza con cara colocada junto a él (`near`: el pavo, el calcetín, la alcaldesa pelusa) hace de segundo personaje: se gira hacia ella y
 *  en los gestos de contacto se arriman. A una cosa sin cara (la secadora, la impresora) solo se gira para pegarle, abrazarla o empujarla. */
export function nearOne(s: THREE.Scene, pose: string, bt: number): { pair: number; gap: number; wrap: number; close: number; top?: number; sh?: number } | null {
  type NP = { o: THREE.Object3D; x: number; hw: number; hd: number; face: boolean; grip?: boolean };   // `grip` (25-12-2026): dónde se agarra algo grande (la puerta de la cafetería, el enchufe): se empuja o se tira de ahí sin moverlo
  const list = (s.userData.nearList ??= s.children.filter((o) => !o.userData.big && (typeof o.userData.grip === "number" || (typeof o.userData.nearX === "number" && Math.abs(o.userData.nearX as number) > 0.35 && Math.abs(o.userData.nearX as number) < 1.7))).map((o) => { if (typeof o.userData.grip === "number") return { o, x: o.userData.grip as number, hw: 0, hd: 0, face: false, grip: true }; const c = bodyBox(o), z = c.getSize(new THREE.Vector3()); return { o, x: o.userData.nearX as number, hw: Math.min(0.75, z.x / 2), hd: Math.min(0.6, z.z / 2), face: /mascot|statue/.test(String(o.userData.kind)) }; })) as NP[];
  const want = contact(pose), q = list.filter((n) => n.face || want).sort((a, c) => Number(c.face) - Number(a.face) || Math.abs(a.x) - Math.abs(c.x))[0]; if (!q) return null; if (q.grip) return want ? { pair: Math.sign(q.x), gap: Math.abs(q.x), wrap: 0, close: 1 } : null;
  const sh0 = q.face || want ? ((q.o.userData.shY ??= shoulderOf(q.o) ?? 0) as number) : 0 /* con hombros: es una persona, y las cabezas son más anchas que el cuerpo: a menos de 0,9 m la gorra le pisaba la cara (27-12-2026) */;
  const d = Math.abs(q.x), apart = Math.max(sh0 && has("clean_frame") ? 0.92 : 0, q.face ? Math.min(1.05, 0.4 + 0.82 * q.hw) : 0);   // la cabeza de uno no tapa la cara del otro: el pavo del vídeo del abrazo estaba a 0,6 m y no se le veían los ojos
  const to = want ? Math.max(0.45, Math.min(Math.max(d, apart), want - 0.27 + q.hw * 0.85)) : Math.max(d, apart), k = Math.min(1, Math.max(0, bt) / 0.3), d0 = Math.max(d, apart), gap = d0 - (d0 - to) * k * k * (3 - 2 * k);
  // a un animal se le acaricia por encima de la cabeza: la mano iba a la altura del hombro de una persona y le tapaba los ojos al perro (26-12-2026)
  const top = pose === "pat" && q.o.userData.kind === "animal" ? (q.o.userData.patTop ??= bodyBox(q.o).max.y) as number : undefined;
  const sh = pose === "pat" && !top ? sh0 || undefined : undefined;   // y a una persona, en el hombro
  return { pair: Math.sign(q.x), gap, wrap: q.hd, close: gap / d, ...(top ? { top } : {}), ...(sh ? { sh } : {}) };
}
export const CONTACT: Record<string, number> = { hug: 0.56, kiss: 0.74, punch: 0.9, give: 0.95, grab: 0.86, pull: 0.74, shove: 0.84, high_five: 0.9, handshake: 0.92, whisper: 0.72, pat: 0.78, shake: 0.72 };   // m entre los dos en las acciones de contacto
/** TOCAR A QUIEN ESTÁ EN SU SITIO (24-12-2026, vídeo de Papá Noel visto entero: «YOU SHAKE HIM» y el mapache tiraba del aire, de espaldas a él).
 *  Un personaje del decorado que no va pegado a él (el Papá Noel dormido, un `actor`, un objeto con cara a dos metros) también se toca: en los
 *  gestos de contacto el plano empieza con el protagonista ya a su lado, girado hacia él y con las manos en él, y el otro se mueve (`rocked`).
 *  Si está tumbado (`touch.feet`: hacia dónde tiene los pies), se pone delante de su barriga y no le tapa la cara. Dar, quitar, tirar y pegar
 *  solo si la frase habla de alguien («him», «her», «it»…) o nombra la pieza: «YOU PULL THE CORD» no es tirar del vecino. */
export type Touched = { o: THREE.Object3D; at: { X: number; Z: number }; X: number; Z: number; pair: number; gap: number; wrap: number; dz: number; dy: number };
/** A qué distancia se quedan los dos. Al cuchichear, con sitio para que no se le meta la nariz en la cara (26-12-2026). */
const contact = (pose: string): number | undefined => (has("clean_frame") && (pose === "whisper" || pose === "pat") ? { whisper: 0.84, pat: 0.94 }[pose] : CONTACT[pose]);   // en la palmada, con el brazo estirado: a 0,78 la gorra le tapaba un ojo al otro (27-12-2026)
const SOMEONE = /\b(him|her|them|it|his|their|santa|he|she)\b/i, SURE = new Set(["hug", "kiss", "shake", "pat", "whisper", "high_five", "handshake", "shove"]);
type Spot = { o: THREE.Object3D; x: number; y: number; z: number; hw: number; hd: number; front: number; feet: number };
export function touchOne(s: THREE.Object3D, pose: string, w: { X: number; Z: number }, text: string, room?: { hx: number; z0: number; z1: number }): Touched | null {
  const want = contact(pose); if (!want) return null; const pcs = (s.userData.piezas as Piece[] | undefined) ?? [];
  const list = (s.userData.spots ??= (() => { s.updateMatrixWorld(true); return pcs.flatMap((p): Spot[] => { const o = p.obj; if (!o || !p.own || o.userData.near) return []; const T = o.userData.touch as { x: number; y: number; z: number; front?: number; feet?: number } | undefined, bx = bodyBox(o), sz = bx.getSize(new THREE.Vector3()), c = bx.getCenter(new THREE.Vector3());
    if (T) { const q = o.localToWorld(new THREE.Vector3(T.x, T.y, T.z)); return [{ o, x: q.x, y: q.y, z: q.z, hw: T.feet ? 0.2 : Math.min(0.75, sz.x / 2), hd: 0.2, front: T.front ?? 0, feet: T.feet ?? 0 }]; }
    return o.userData.kind === "mascot" && bx.min.y < 0.35 && sz.y > 0.7 && sz.y < 2.7 && sz.x < 2 ? [{ o, x: c.x, y: 1.05, z: c.z, hw: Math.min(0.75, sz.x / 2), hd: Math.min(0.6, sz.z / 2), front: 0, feet: 0 }] : []; }); })()) as Spot[];
  const said = namedPieces(pcs, text).map((q) => q.obj), ok = list.filter((q) => Math.abs(q.x - w.X) < 3.4 && w.Z - q.z < (q.feet ? 3.2 : 1.7) && w.Z - q.z > -0.8 && (SURE.has(pose) || said.includes(q.o) || SOMEONE.test(text))).sort((a, b) => Number(said.includes(b.o)) - Number(said.includes(a.o)) || Math.abs(a.x - w.X) - Math.abs(b.x - w.X));
  for (const q of ok) for (const sd of q.feet ? [-q.feet] : w.X <= q.x ? [1, -1] : [-1, 1]) {   // sd: de qué lado de él queda el otro
    const gap = q.feet ? 0.76 : Math.max(0.45, want - 0.27 + q.hw * 0.85), X = q.x - sd * gap, Z = q.feet ? q.z + q.front : q.z + 0.08; if (room && (Math.abs(X) > room.hx - 0.55 || Z > room.z1 - 0.8)) continue;
    const me = new THREE.Box3(new THREE.Vector3(X - 0.24, 0.3, Z - 0.2), new THREE.Vector3(X + 0.24, 1.6, Z + 0.24)); if (pcs.some((p) => p.obj !== q.o && p.box.intersectsBox(me) && p.box.max.x - p.box.min.x < 7)) continue;   // ahí hay un mueble: por el otro lado
    return { o: q.o, at: { X: q.x, Z: q.z }, X, Z, pair: sd, gap, wrap: q.hd, dz: q.z - Z, dy: q.feet ? q.y - 1.05 : 0 }; }
  return null;
}
/** Dos personajes principales nunca se pisan: si quedan a menos de PAIR_GAP (misma fila), se separan a partes iguales manteniendo quién
 *  va a la izquierda; si la pared no deja (`lim` = medio ancho útil de la sala), cede el otro, y si ni así cabe, el acompañante se echa
 *  0,9 m atrás. Función pura: mismo resultado en cada fotograma. */
export function keepApart<P extends { X: number; Z: number }>(a: P, b: P, aLeft: boolean, lim?: number): [P, P] {
  const s = aLeft ? 1 : -1, gap = s * (b.X - a.X);
  if (Math.abs(a.Z - b.Z) > 0.85 || gap >= PAIR_GAP) return [a, b];
  const need = PAIR_GAP - gap; let ax = a.X - s * need / 2, bx = b.X + s * need / 2;
  if (lim !== undefined) {
    const cl = (v: number) => Math.min(lim, Math.max(-lim, v));
    const a1 = cl(ax); bx += a1 - ax; ax = a1;          // lo que no pudo moverse uno lo cede el otro
    const b1 = cl(bx); ax = cl(ax + (b1 - bx)); bx = b1;
    if (s * (bx - ax) < PAIR_GAP - 1e-6) return [{ ...a, X: ax }, { ...b, X: bx, Z: b.Z - 0.9 }];   // sala más estrecha que los dos juntos
  }
  return [{ ...a, X: ax }, { ...b, X: bx }];
}
/** Escenarios donde la acera no deja sitio a los dos en todos los planos: ahí el secundario no sale (lo bloquea experiments.py, NO_PAIR). */
export const NO_PAIR = new Set(["toon_highway"]);
export function pairWorld(name: string, fa: number, fb: number, frac?: number, t = 0, shot = 0) {
  const d = camDef(name), f = frac ? fitPerson(name, frac) : { Z: d.stand, dy: 0 }, Z = f.Z;
  const sx = (X: number) => toScreen(new THREE.Vector3(X, 0, Z)).x;
  poseCamera(PCAM, d, 0, f.dy, shot);
  let a0 = sx(0), k = sx(1) - a0;
  let A = (fa * W - a0) / k, B = (fb * W - a0) / k;
  const side = fb >= fa ? 1 : -1;
  if ((B - A) * side < PAIR_GAP) { const mid = (A + B) / 2; A = mid - (side * PAIR_GAP) / 2; B = mid + (side * PAIR_GAP) / 2; }
  poseCamera(PCAM, d, t, f.dy, shot); a0 = sx(0); k = sx(1) - a0;
  // 21-12-2026 (revisión: Gary cortado en «YOUR WALLET SAYS YES»): con dos en plano la cámara suele ir en `track` (±0,5 m de lado) y los
  // brazos en alto (cheer, give) salen más allá del cuerpo: el margen cuenta el medio recorrido del track y un brazo extendido
  const h = toScreen(new THREE.Vector3(0, 0, Z)).y - toScreen(new THREE.Vector3(0, PERSON_M, Z)).y;
  // si con ese margen no caben donde pide el guion, se acercan el uno al otro (nunca a menos de PAIR_GAP) antes que salirse por el borde
  const m0 = 0.32 * h + 40, mFull = 0.38 * h + 40 + 0.5 * Math.abs(k);
  { const sp = Math.abs(B - A) * Math.abs(k), room = W - 2 * mFull, minSp = PAIR_GAP * Math.abs(k);
    if (sp > room && sp > minSp) { const s2 = Math.max(room, minSp) / Math.abs(k), mid = (A + B) / 2; A = mid - (side * s2) / 2; B = mid + (side * s2) / 2; } }
  const lo = Math.min(A, B), hi = Math.max(A, B), slo = a0 + lo * k, shi = a0 + hi * k;
  const m = Math.max(m0, Math.min(mFull, (W - (shi - slo)) / 2));   // el margen extra solo hasta donde caben los dos con su hueco
  if (shi - slo > W - 2 * m) {   // no caben con ese hueco: cada uno en su borde
    const L = (m - a0) / k, R = (W - m - a0) / k; if (side > 0) { A = L; B = R; } else { A = R; B = L; }
  } else { const dx = slo < m ? (m - slo) / k : shi > W - m ? (W - m - shi) / k : 0; A += dx; B += dx; }
  // perspectiva: la pantalla no es lineal en X si la cámara mira de lado; se corrige con unas pasadas sobre la posición real
  const slope = (X: number) => (sx(X + 0.05) - sx(X)) / 0.05;
  for (let it = 0; it < 6; it++) {
    const sa = sx(A), sb = sx(B), out = (q: number) => (q < m ? m - q : q > W - m ? W - m - q : 0), oa = out(sa), ob = out(sb);
    if (!oa && !ob) break;
    if (oa && ob && Math.sign(oa) !== Math.sign(ob)) { A += oa / slope(A); B += ob / slope(B); continue; }   // cada uno a su borde
    const o = Math.abs(oa) > Math.abs(ob) ? oa : ob, sl = slope(Math.abs(oa) > Math.abs(ob) ? A : B); A += o / sl; B += o / sl;
  }
  let ZB = Z;
  if (d.walk) {
    const l2 = Math.min(A, B), h2 = Math.max(A, B), sh = l2 < d.walk[0] ? d.walk[0] - l2 : h2 > d.walk[1] ? d.walk[1] - h2 : 0; A += sh; B += sh;
    A = Math.min(d.walk[1], Math.max(d.walk[0], A)); B = Math.min(d.walk[1], Math.max(d.walk[0], B));
    if (Math.abs(B - A) < PAIR_GAP * 0.8) ZB = Z - 1.2;   // acera más estrecha que los dos: el secundario un paso por detrás (nunca en la calzada)
  }
  return [{ X: A, Z }, { X: B, Z: ZB }] as const;
}

export function personOnSet(name: string, t: number, fx: number, frac?: number, shot = 0): { x: number; y: number; h: number } {
  const d = camDef(name), ang0 = CAM_ANG; CAM_ANG = 0;   // para los rótulos 2D: siempre con la altura normal (los pies y la cabeza caen en el mismo sitio), sin depender de quién se pintó antes
  const f = frac ? fitPerson(name, frac) : { Z: d.stand, dy: 0 }, Z = f.Z;
  poseCamera(PCAM, d, 0, f.dy);
  const a = toScreen(new THREE.Vector3(0, 0, Z)).x, b = toScreen(new THREE.Vector3(1, 0, Z)).x;
  let X = (fx * W - a) / (b - a);   // x del mundo que en el plano de partida cae en fx
  if (d.walk) X = Math.min(d.walk[1], Math.max(d.walk[0], X));   // nunca sobre la calzada
  poseCamera(PCAM, d, t, f.dy, shot);
  const feet = toScreen(new THREE.Vector3(X, 0, Z)), head = toScreen(new THREE.Vector3(X, PERSON_M, Z));
  const h = Math.min(feet.y - head.y, (frac ?? MAX_PERSON_FRAC) * H);
  // nunca sale del encuadre cuando la cámara gira: su cuerpo (≈ 0,45 × alto de ancho) cabe siempre en pantalla
  CAM_ANG = ang0;
  const m = 0.32 * h + 40;
  return { x: Math.min(W - m, Math.max(m, feet.x)), y: feet.y, h };
}

/** Cielo de cada escenario abajo (= ComedySets): la niebla de distancia es de ese color, así el horizonte se funde con el cielo. */
const HORIZON: Record<string, number> = { toon_saucerlot: 0x26365e, toon_curb: 0x26365e, toon_xmasyard: 0x26365e, toon_substation: 0x26365e, toon_gas: 0xf2e2c4, toon_rodeo: 0xf0c890, toon_mall: 0xdfe9f2, toon_heaven: 0xffe6ee, toon_river: 0xe8d2a8, toon_launch: 0xffd49a, toon_liftoff: 0xffd49a };
/** Habitaciones completas (Luis, 12-12-2026: «si generas una habitación tienes que generar las 4 partes… desde el techo hasta los exteriores
 *  que se ven por la ventana»): paredes laterales hasta la pared de delante, pared de delante detrás de la cámara, techo con luces y, fuera,
 *  un patio con suelo, árboles, casas y cielo (cúpula) que se ve por las ventanas. La cámara nunca sale de la sala (camBounds). */
type RoomDef = { hx: number; z0: number; z1: number; ceil: number; side: number; ceilC?: number; plane?: boolean; camTop?: number; home?: boolean };   // home: casa (techo liso con moldura y plafón, ClayInterior.homeCeiling)   // camTop: altura máxima de la cámara (vigas por debajo del techo)   // plane: cabina de avión (ventanillas ovaladas y portaequipajes en vez de cuadros)
const ROOMS: Record<string, RoomDef> = {
  toon_nursery: { hx: 5.5, z0: -3.2, z1: 9.4, ceil: 4.0, side: 0xcfe6e0 }, toon_living: { hx: 5.5, z0: -3.2, z1: 9.4, ceil: 4.0, side: 0xd8c49a, ceilC: 0xf2e6cc },
  toon_coffee: { hx: 5.5, z0: -3.2, z1: 9.4, ceil: 4.0, side: 0x5a3a2a, ceilC: 0x3a2a20 }, toon_garage: { hx: 5.5, z0: -3.2, z1: 9.4, ceil: 4.0, side: 0xc8c2b4, ceilC: 0xb8b4aa },
  toon_oval: { hx: 5.5, z0: -3.2, z1: 9.4, ceil: 4.8, side: 0xece2c4, ceilC: 0xf8f2e2 }, toon_kitchen: { hx: 5.5, z0: -3.2, z1: 9.4, ceil: 4.0, side: 0xf2e2b8 },
  toon_bowling: { hx: 6.5, z0: -20.5, z1: 9.4, ceil: 4.6, side: 0x2a2058, ceilC: 0x1a1440 }, toon_laundro: { hx: 5.5, z0: -3.2, z1: 9.4, ceil: 4.0, side: 0xbfe2e8 },
  toon_hardware: { hx: 6.5, z0: -16.2, z1: 9.4, ceil: 4.8, side: 0xe8d8b8, ceilC: 0xf2eee6 },
  toon_checkout: { hx: 6.5, z0: -14.2, z1: 9.4, ceil: 4.6, side: 0xdfeee4, ceilC: 0xf4f6f2 },
  toon_dmv: { hx: 6.5, z0: -12.2, z1: 9.4, ceil: 4.4, side: 0xd6d8c0, ceilC: 0xeeeee4 },
  toon_cabin: { hx: 1.9, z0: -14.2, z1: 9.4, ceil: 2.45, side: 0xeef0f2, ceilC: 0xf6f6f4, plane: true },
  toon_baggage: { hx: 6.5, z0: -12.2, z1: 9.4, ceil: 4.6, side: 0xdfe4ea, ceilC: 0xf2f4f6 },
  toon_clubhouse: { hx: 6.5, z0: -12.2, z1: 9.4, ceil: 4.4, side: 0xe6dcc4, ceilC: 0xf4eee2 },
  toon_carwash: { hx: 5.5, z0: -12.2, z1: 9.4, ceil: 4.8, side: 0x2a4a7a, ceilC: 0x1d2a4a },
  toon_stash: { hx: 5.5, z0: -3.2, z1: 9.4, ceil: 4.0, side: 0x8a98a8, ceilC: 0x6a7484 },
  toon_attic: { hx: 5.5, z0: -3.2, z1: 9.4, ceil: 3.4, side: 0xb08a5a, ceilC: 0x8a6a44, camTop: 2.7 },   // vigas a 3,09 m: con la grúa la cámara se metía entre ellas (cuña negra, 21-12-2026)
};
function skyDome(k: Kit, top = "#5aa8e8", bot = "#dff1ff", outdoor = false, far?: { text: string; ground: number; seed: number }) {
  const clay = outdoor && has("clay_depth");
  if (clay && has("cel_look")) k.s.userData.skyC = { top, bottom: bot, seed: far?.seed ?? 7, text: far?.text } as SkySpec;   // el cielo de serie se monta en Atmos (Sky.ts)
  if (clay) { const clouds = cloudRing(top, bot); if (clouds) { clouds.userData.clouds = true; k.s.add(clouds); } }
  if (clay && far) {   // fondo lejano por capas + cielo pintado (20-12-2026)
    const bd = farBackdrop(farKind(far.text), far.ground, bot, far.seed); if (bd) { k.s.add(bd); k.s.userData.paisaje = true; }   // con paisaje pintado, sin las cúpulas de `horizon` delante
    const m = new THREE.Mesh(new THREE.SphereGeometry(280, 32, 16), new THREE.MeshBasicMaterial({ map: paintedSky(top, bot, far.seed), side: THREE.BackSide, fog: false, toneMapped: false }));
    m.userData.decor = true; m.userData.dome = true; k.s.add(m); return;
  }
  const cv = document.createElement("canvas"); cv.width = 4; cv.height = 64; const c = cv.getContext("2d")!;
  const A = new THREE.Color(top), B = new THREE.Color(bot);
  for (let y = 0; y < 64; y++) { c.fillStyle = `#${A.clone().lerp(B, clay ? THREE.MathUtils.smoothstep(y, 22, 33) : Math.min(1, y / 35)).getHexString()}`; c.fillRect(0, y, 4, 1); }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.SphereGeometry(280, 24, 12), new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false, toneMapped: false }));
  m.userData.decor = true; m.userData.dome = true; k.s.add(m);
}
/** Pared con huecos de ventana (paneles alrededor de cada hueco) y cristal casi transparente en el hueco. holes: [x, y, ancho, alto]. */
/** 24-12-2026: la pared se hacía con un bloque por trozo (a los lados, debajo y encima de cada ventana), cada uno con sus cantos redondos y su
 *  línea: encima de la ventana se veía una losa suelta. Ahora es una sola pieza con el hueco recortado, y la ventana tiene marco, cruceta,
 *  repisa y, en las casas, cortinas (`cloth`). */
function wallWithHoles(k: Kit, w: number, h: number, z: number, color: number, holes: [number, number, number, number][], tex?: THREE.Texture, cloth?: number, snowOut = false, out?: { scene: Scene; seed: number }): THREE.Mesh {
  const sh = new THREE.Shape([[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]].map(([x, y]) => new THREE.Vector2(x, y)));
  holes.forEach(([x, y, hw, hh]) => sh.holes.push(new THREE.Path([[x - hw / 2, y - hh / 2], [x - hw / 2, y + hh / 2], [x + hw / 2, y + hh / 2], [x + hw / 2, y - hh / 2]].map(([a, b]) => new THREE.Vector2(a, b)))));
  const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.3, bevelEnabled: false }), P = geo.attributes.position, U = geo.attributes.uv; for (let i = 0; i < P.count; i++) U.setXY(i, P.getX(i) / w + 0.5, P.getY(i) / h);
  const wall = k.mesh(geo, color, 0, 0, z - 0.15, 0); if (tex) wall.material = new THREE.MeshToonMaterial({ map: tex, gradientMap: grad() });
  holes.forEach(([x, y, hw, hh], i) => { const g = new THREE.Mesh(new THREE.PlaneGeometry(hw, hh), new THREE.MeshBasicMaterial({ color: 0xcfe9ff, transparent: true, opacity: 0.18, depthWrite: false }));
    g.position.set(x, y, z + 0.12); g.userData.plane = true; g.userData.glass = true; k.s.add(g);
    if (has("cel_look")) { const v = out ?? { scene: "suburb" as Scene, seed: (color >> 3) % 97 }; [...(out && has("clean_frame") ? [dayPane(hw + 0.02, hh + 0.02, snowOut, v.scene, v.seed + i)] : []), ...hourPanes(hw + 0.02, hh + 0.02, snowOut, v.scene, v.seed + i)].forEach((m) => { m.position.set(x, y, z + 0.07 + m.position.z); k.s.add(m); }); }   // de noche, al atardecer o lloviendo, por la ventana se ve eso
    if (!has("clay_depth")) return; const f = k.group(x, y, z + 0.15), c = 0xf6f1e6; f.userData.air = true; f.name = "ventana";
    for (const sd of [-1, 1]) { k.box(0.08, hh + 0.16, 0.07, c, sd * (hw / 2 + 0.03), 0, 0, 0.01, f); k.box(hw + 0.14, 0.08, 0.07, c, 0, sd * (hh / 2 + 0.03), 0, 0.01, f); }
    k.box(0.04, hh, 0.04, c, 0, 0, -0.02, 0.006, f); k.box(hw, 0.04, 0.04, c, 0, 0.08, -0.02, 0.006, f); k.box(hw + 0.34, 0.06, 0.18, c, 0, -hh / 2 - 0.09, 0.05, 0.015, f);
    if (cloth === undefined) return; const top = hh / 2 + 0.2, L = hh + 0.42; const r = k.cyl(0.018, 0.018, hw + 0.62, 0x8a5a34, 0, top, 0.12, f, 8); r.rotation.z = Math.PI / 2; for (const sd of [-1, 1]) { k.ball(0.035, 0x8a5a34, sd * (hw / 2 + 0.33), top, 0.12, f);
      for (let i = 0; i < 4; i++) { const q = k.cyl(0.05, 0.058 + 0.008 * (i % 2), L, i % 2 ? shade(cloth, 0.86) : cloth, sd * (hw / 2 + 0.2 - i * 0.085), top - 0.02 - L / 2, 0.12, f, 10); q.scale.z = 0.7; } } });
  return wall;
}
/** Paño de cortina con sus pliegues, recogido con un lazo: `top` = altura de la barra, `h` = caída, `w` = ancho, `side` = hacia dónde se recoge (−1 izquierda, 1 derecha). */
function drape(k: Kit, x: number, top: number, h: number, w: number, z: number, c: number, side: number, parent?: THREE.Object3D) {
  const n = Math.max(4, Math.round(w / 0.1)), g = k.group(x, top, z, parent); g.userData.air = true; g.name = "cortina";
  for (let i = 0; i < n; i++) { const u = (i + 0.5) / n - 0.5, tone = i % 2 ? shade(c, 0.84) : c, r = (w / n) * 0.62;
    const a = k.cyl(r * 0.94, r * 0.8, h * 0.6, tone, u * w, -h * 0.3, 0, g, 10); a.scale.z = 0.7; const lean = side * w * 0.16 * (1 - side * u * 2) * 0.5; a.rotation.z = Math.atan2(lean, h * 0.6); a.position.x += lean / 2;   // hasta el lazo se va juntando hacia su lado
    const b = k.cyl(r * 0.8, r * 1.05, h * 0.4, tone, u * w * 0.94 + lean, -h * 0.8, 0, g, 10); b.scale.z = 0.7; b.rotation.z = -side * 0.03; }
  k.box(w * 0.92, 0.06, 0.1, shade(c, 0.66), side * w * 0.07, -h * 0.6, 0, 0.02, g);
}
/** Lo que se ve por las ventanas: patio con césped, valla, árboles y casas (escala real) detrás de la pared del fondo. */
function yard(k: Kit, z0: number) {
  const g = new THREE.Mesh(new THREE.PlaneGeometry(600, 300), T(0x7cc95a)); g.rotation.x = -Math.PI / 2; g.position.set(0, has("cel_look") ? 0.0145 : -0.01, z0 - 150.2);   /* por encima del suelo de la sala, que sigue diecisiete metros por detrás de la pared: mirando desde arriba se veían las tablas en el jardín (25-12-2026) */ g.userData.plane = true; g.userData.decor = true; k.s.add(g);
  for (let x = -12; x <= 12; x += 2.4) { const p = k.box(0.1, 1.1, 0.1, 0xf4f4f0, x, 0.55, z0 - 7, 0.01); p.userData.decor = true; }
  [0.4, 0.85].forEach((y) => { const r = k.box(24, 0.08, 0.04, 0xf4f4f0, 0, y, z0 - 7, 0.01); r.userData.decor = true; });
  [[-6, -11, 1.6], [3, -13, 1.9], [8, -10, 1.5], [-2, -18, 1.7], [-10, -15, 1.8]].forEach(([x, z, sc], i) => { const t = k.tree(x, z0 + z, sc, [0x4caf50, 0x43a047, 0x5cbf5a][i % 3], i + 50); if (t) (t as THREE.Object3D).userData.decor = true; });
  [[-7, -26], [6, -28]].forEach(([x, z], i) => { const h = k.house(x, z0 + z, [0xf2e2c4, 0xc8dcf0][i], [0x8a3a2a, 0x3a4a6a][i]); if (h) (h as THREE.Object3D).userData.decor = true; });
}
let ROOM_NAME = "";
const HOMES = new Set(["toon_nursery", "toon_living", "toon_kitchen", "toon_oval"]);
const toonBaseOf = (_k: Kit) => ROOM_NAME;
function completeRoom(k: Kit, r: RoomDef) {
  const dep = r.z1 - r.z0, lum = (0.3 * ((r.side >> 16) & 255) + 0.59 * ((r.side >> 8) & 255) + 0.11 * (r.side & 255)) / 255, top = r.ceilC ?? (has("clean_frame") && lum < 0.42 ? mix(r.side, 0xf4f2ec, 0.12 + 0.9 * lum) : 0xf4f2ec);   // en un sitio de paredes oscuras (el plató, el casino, la sala de juegos), el techo también lo es: blanco, era lo que más llamaba la atención de todo el plano (27-12-2026)
  [-r.hx, r.hx].forEach((x) => k.box(0.3, r.ceil + 0.4, dep, r.side, x, (r.ceil + 0.4) / 2, (r.z0 + r.z1) / 2, 0.02));
  k.box(2 * r.hx + 0.3, r.ceil + 0.4, 0.3, r.side, 0, (r.ceil + 0.4) / 2, r.z1, 0.02);                      // pared de delante (detrás de la cámara)
  const cl = k.box(2 * r.hx + 0.3, 0.2, dep + 0.3, top, 0, r.ceil + 0.1, (r.z0 + r.z1) / 2, 0.01); cl.userData.air = true;   // techo
  const studio = has("clay_depth") && !r.plane;
  if (studio) roomKey(k.s, cl, r);
  const home = studio && has("cel_look") && (r.home || HOMES.has(toonBaseOf(k)));
  if (home) { homeCeiling(cl, r, top).forEach(({ x, z }) => { const l = k.group(x, r.ceil, z); l.userData.air = true; l.name = "plafón"; k.cyl(0.3, 0.33, 0.06, 0xd9a441, 0, -0.03, 0, l, 32); const b = k.ball(0.27, 0xfff1cc, 0, -0.06, 0, l); b.scale.y = 0.5; b.material = T(0xfff1cc, 0.85); k.ball(0.03, 0xd9a441, 0, -0.205, 0, l); l.traverse((o) => { o.castShadow = o.receiveShadow = false; }); });
    const m = shade(r.side, 1.12); [[0, r.z0 + 0.21, 2 * r.hx, 0.12], [0, r.z1 - 0.21, 2 * r.hx, 0.12], [-r.hx + 0.21, (r.z0 + r.z1) / 2, 0.12, dep - 0.3], [r.hx - 0.21, (r.z0 + r.z1) / 2, 0.12, dep - 0.3]].forEach(([x, z, w, d]) => { const q = k.box(w, 0.13, d, m, x, r.ceil - 0.065, z, 0.03); q.userData.air = q.userData.decor = true; q.castShadow = false; }); }   // moldura
  const diffuser = home ? T(0xfff8e0, 0.9) : studio ? panelCeiling(cl, r, top) : T(0xfff8e0, 0.9);
  if (!home) for (const {x,y,z} of lightGrid(r)) {
    const l = k.box(1.2, 0.05, 0.5, 0xfff8e0, x, studio ? y : r.ceil - 0.03, z, 0.01);
    l.material = diffuser; l.userData.air = true;
    if (studio) l.castShadow = l.receiveShadow = false;
  }
  k.box(2 * r.hx, 0.12, 0.04, 0xe8e2d6, 0, 0.06, r.z1 - 0.17, 0.005);   // rodapié de la pared de delante
  // paredes con detalle (nunca un panel liso: con los giros de cámara se ven enteras)
  const trim = shade(r.side, 0.72), neon = toonBaseOf(k) === "toon_bowling" || toonBaseOf(k) === "toon_carwash";
  [-1, 1].forEach((sgn) => {
    const x = sgn * (r.hx - 0.16), ry = -sgn * Math.PI / 2;
    k.box(0.04, 0.14, r.z1 - r.z0 - 0.4, trim, x, 0.07, (r.z0 + r.z1) / 2, 0.005);                       // rodapié
    k.box(0.04, 0.06, r.z1 - r.z0 - 0.4, trim, x, 1.0, (r.z0 + r.z1) / 2, 0.005);                        // moldura
    if (r.plane) {   // cabina: ventanillas ovaladas (cielo con nubes) cada 0,8 m y portaequipajes corridos encima
      for (let z = r.z0 + 0.6, i = 0; z < r.z1 - 0.6; z += 0.8, i++) {
        const w = k.group(x, 1.25, z); w.rotation.y = ry; const fr = k.ball(0.2, 0xd8dade, 0, 0, 0.0, w); fr.scale.set(0.9, 1.25, 0.12);
        const gl = k.ball(0.15, 0x9fd0f4, 0, 0, 0.02, w); gl.scale.set(0.9, 1.25, 0.1); gl.material = T(i % 3 ? 0x9fd0f4 : 0xeaf6ff, 0.6);
      }
      const bin = k.box(0.55, 0.4, r.z1 - r.z0 - 0.6, 0xf4f4f2, x - sgn * 0.3, r.ceil - 0.32, (r.z0 + r.z1) / 2, 0.04); bin.userData.air = true;
      for (let z = r.z0 + 1.0; z < r.z1 - 0.6; z += 1.6) { const ln = k.box(0.02, 0.36, 0.02, 0xb8bcc4, x - sgn * 0.58, r.ceil - 0.32, z, 0.004); ln.userData.air = true; }
      return;
    }
    for (let z = r.z0 + 1.6, i = 0; z < r.z1 - 1.2; z += 2.6, i++) {
      if (neon) { const n = k.box(0.03, 0.06, 1.8, [0xff4ab4, 0x3ad0ff, 0xffd23a][i % 3], x, 2.6 + 0.4 * (i % 2), z, 0.005); n.material = T([0xff4ab4, 0x3ad0ff, 0xffd23a][i % 3], 0.95); continue; }
      const f = k.group(x, 1.85, z); f.rotation.y = ry; k.box(0.75, 0.55, 0.04, 0x5a3a24, 0, 0, 0, 0.01, f);
      const pc = label(k, [""], 0.65, 0.45, ["#8ac0e0", "#f2c84a", "#e88a6a", "#9ad08a"][i % 4], "#000", 0, 0, 0); pc.removeFromParent(); pc.position.set(0, 0, 0.025); f.add(pc); if (has("clay_depth")) paintPlate(pc, ["#8ac0e0", "#f2c84a", "#e88a6a", "#9ad08a"][i % 4], i * 2 + (sgn > 0 ? 1 : 0) + (toonBaseOf(k)?.length ?? 0), String(toonBaseOf(k) ?? ""));
      k.ball(0.12, [0x3f8a3a, 0xd6262e, 0x2a6ad6, 0xffffff][(i + 1) % 4], 0, -0.06, 0.03, f).scale.set(2.2, 0.6, 0.1);
      if (i % 2) { const sc = k.group(x, 2.5, z + 1.3); sc.rotation.y = ry; k.box(0.12, 0.2, 0.08, 0x8a6a3a, 0, 0, 0.04, 0.01, sc); k.ball(0.08, 0xfff2b0, 0, 0.12, 0.1, sc).material = T(0xfff2b0, 0.9); }
    }
  });
  const door = k.group(-r.hx + 1.6, 0, r.z1 - 0.16); door.rotation.y = Math.PI; k.box(1.0, 2.1, 0.05, shade(r.side, 0.6), 0, 1.05, 0, 0.02, door); k.box(1.12, 2.18, 0.03, trim, 0, 1.09, 0.02, 0.01, door); k.ball(0.035, 0xd8a838, 0.38, 1.0, -0.04, door);
  const ck = k.group(r.plane ? 1.0 : 1.5, Math.min(2.6, r.ceil - 0.55), r.z1 - 0.16); ck.rotation.y = Math.PI; k.cyl(0.25, 0.25, 0.05, 0xffffff, 0, 0, 0, ck, 20).rotation.x = Math.PI / 2; k.box(0.02, 0.16, 0.01, 0x1d1d22, 0, 0.06, -0.03, 0.005, ck);
  yard(k, r.z0 - 0.2); skyDome(k);
}
const INDOOR = new Set(["toon_nursery", "toon_living", "toon_coffee", "toon_garage", "toon_oval", "toon_kitchen", "toon_bowling", "toon_laundro", "toon_hardware", "toon_checkout", "toon_dmv", "toon_cabin", "toon_baggage", "toon_clubhouse", "toon_attic", "toon_carwash", "toon_stash"]);
const BARE = new Set<string>();   // suelos sin hierba (kit de escenarios: "bare": true)
const NO_HILLS = new Set(["toon_launch", "toon_liftoff"]);

/** Colinas lejanas en dos capas (el horizonte deja de ser una raya verde contra el cielo). */
function horizon(k: Kit, gc: number, name: string) {
  if (NO_HILLS.has(toonBase(name)) || k.s.userData.paisaje) return;
  const base = new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2);
  for (let i = 0; i < 30; i++) {   // 360°: con los giros de cámara se ve todo el horizonte (Luis, 12-12-2026)
    const far = i % 2, a = -Math.PI + (2 * Math.PI * i) / 30 + 0.08 * rnd(i), R = far ? 190 + 25 * rnd(i + 3) : 135 + 20 * rnd(i + 5), r = 30 + 26 * rnd(i + 7);
    const m = new THREE.Mesh(base, T(shade(far ? mix(gc, 0x8fb4d8, 0.45) : mix(gc, 0x3f6a3a, 0.25), 1)));
    m.position.set(Math.sin(a) * R, -1, -Math.cos(a) * R); m.scale.set(r, r * (0.22 + 0.16 * rnd(i + 9)), r * 0.8);
    m.userData.decor = true; m.receiveShadow = false; k.s.add(m);
  }
}
/** Une geometrías no indexadas en una sola (matas de hierba). */
function mergeGeos(gs: THREE.BufferGeometry[]) {
  const pos: number[] = []; gs.forEach((g) => { const ng = g.index ? g.toNonIndexed() : g; pos.push(...(ng.attributes.position.array as Float32Array)); });
  const m = new THREE.BufferGeometry(); m.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); m.computeVertexNormals(); return m;
}
const mix = (a: number, b: number, t: number) => { const c = (s: number) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t); return (c(16) << 16) | (c(8) << 8) | c(0); };

/** Detalle del suelo: matas de hierba, flores y piedras (instanciado), solo en suelo libre: ni calzada, ni agua, ni bajo los objetos,
 *  ni delante del personaje. */
function scatter(k: Kit, gc: number, stand: number, near: number, free: THREE.Box3[], name = "") {
  // franja libre a los pies del personaje (detrás y justo delante); más cerca de la cámara la hierba ya queda por debajo de sus botas
  const afar = has("clean_frame") && ((CAMS[toonBase(name)] as { pos?: number[] } | undefined)?.pos?.[2] ?? 0) - stand > 14;   // con la cámara muy atrás (la Casa Blanca), entre ella y sus pies cabía un matorral que tapaba medio jardín (27-12-2026)
  const ok = (x: number, z: number) => !(Math.abs(x) < 3.6 && z > stand - 0.8 && (z < near + 1.6 || afar)) && !free.some((b) => x > b.min.x - 0.15 && x < b.max.x + 0.15 && z > b.min.z - 0.15 && z < b.max.z + 0.15);
  const CL = has("cel_look"), put = (geo: THREE.BufferGeometry, c: number, n: number, sz: [number, number], seed: number, sy = 1, lift = 0, tilt = 0.15, soft = false, deep = 75, turn = 6.3) => {
    const im = new THREE.InstancedMesh(geo, soft ? softMaterial(T(c)) : T(c), n); let j = 0, fuera = 0; const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    for (let i = 0; i < n * 6 && j + fuera < n; i++) {
      const u = rnd(seed + i * 3.1), v = rnd(seed + i * 7.7), z = near + 5 - Math.pow(v, 1.7) * deep, x = (u - 0.5) * (24 + (stand - z) * 1.1);
      if (!ok(x, z)) continue; if (!ballSeen(x, 0.2, z, sz[1])) { fuera++; continue; }
      const s = (sz[0] + (sz[1] - sz[0]) * rnd(seed + i)) * (z > near - 1 ? 0.45 : 1), sc = new THREE.Vector3(s, s * sy, s);   // cerca de la cámara, más pequeñas
      M.compose(new THREE.Vector3(x, lift * s, z), q.setFromEuler(e.set(0, (rnd(i + seed) - 0.5) * turn, tilt * (rnd(i * 2 + seed) - 0.5))), sc); im.setMatrixAt(j++, M);
    }
    im.count = j; im.receiveShadow = true; im.userData.decor = true; if (j) k.s.add(im);
  };
  // manchas de color en el suelo (sin relieve) y matas de 3 hojas finas
  const patch = new THREE.CircleGeometry(1, has("clean_frame") ? 36 : 10); /* a este tamaño se le veían las diez esquinas */ patch.rotateX(-Math.PI / 2); patch.translate(0, 0.004, 0);
  if (groundKind(gc) === "paved") { const fix = new THREE.PlaneGeometry(1.5, 1).rotateX(-Math.PI / 2).translate(0, 0.004, 0); put(fix, shade(gc, 0.955), 26, [0.6, 1.5], 5, 1, 0, 0); }   // en el asfalto, parches de obra: los rodales de la hierba parecían sombras de nada
  else { put(patch, shade(gc, 0.92), 200, [0.5, 1.8], 5, 1, 0, 0, false, 36); put(patch, shade(gc, 1.06), 150, [0.4, 1.4], 23, 1, 0, 0, false, 36); }   // hasta 30 m: más allá eran rayitas
  const blade = (a: number) => { const g = new THREE.ConeGeometry(0.025, 0.26, 3); g.translate(0, 0.13, 0); g.rotateZ(a); return g; };
  const tuft = mergeGeos([blade(-0.35), blade(0), blade(0.4)].map((g, i) => g.translate((i - 1) * 0.04, 0, 0)));
  if (groundKind(gc) === "snow") { const rk = rockGeo(1, true).clone().scale(0.16, 0.14, 0.13); rk.translate(0, 0.05, 0); put(rk, 0x8a8e96, 70, [0.5, 1.4], 91, 0.55); return; }   // nieve o hielo (cualquier blanco frío, no solo el tono exacto): ni hierba ni flores, solo alguna piedra asomando
  const fl = new THREE.SphereGeometry(0.05, CL ? 8 : 6, CL ? 6 : 4); fl.translate(0, 0.06, 0);
  if (CL) {   // prado de dibujo: menos matas, más gordas, de un tono cercano al del suelo y sin línea (eran 1.500 garabatos negros)
    const LIT = has("clean_frame") ? 1.0 : 1.14, bush = grassTuft();   // la mata clara, al sol, salía de un verde fosforito que no tenía nada más en el jardín (27-12-2026)
      // 25-12-2026: las hojas se cerraban hacia dentro y cada mata era un pincho con falda; ahora se abren en abanico
    if (groundKind(gc) === "paved") put(bush, 0x7f9c5a, 46, [0.5, 0.95], 11, 1, 0, 0.15, true, 75, 1.6);   // en lo pavimentado, cuatro hierbajos verdes entre las losas: del color del suelo parecían matas de ceniza
    else { put(bush, shade(gc, 0.8), 330, [0.85, 1.5], 11, 1, 0, 0.15, true, 75, 1.6); put(bush, shade(gc, LIT), 230, [0.7, 1.3], 37, 1, 0, 0.15, true, 75, 1.6); }
    if (groundKind(gc) !== "paved") {   // florecillas con su tallo, cinco pétalos y botón: eran bolitas de colores y en el césped del golf parecían pelotas (25-12-2026)
      const tip = (g: THREE.BufferGeometry) => { g.rotateX(-0.55); g.translate(0, 0.17, 0); return g; }, petal = (i: number) => { const g = new THREE.SphereGeometry(0.034, 8, 5); g.scale(1, 1, 0.42); g.translate(Math.cos(i * 1.2566 + 0.3) * 0.043, Math.sin(i * 1.2566 + 0.3) * 0.043, 0); return g; };
      const petals = tip(mergeGeos([0, 1, 2, 3, 4].map(petal))), eye = tip(new THREE.SphereGeometry(0.025, 8, 6).translate(0, 0, 0.012) as THREE.BufferGeometry), stem = new THREE.CylinderGeometry(0.0075, 0.009, 0.17, 5); stem.translate(0, 0.085, 0);
      [0xffffff, 0xffd23a, 0xff9ad0].forEach((c, i) => { const q: [number, [number, number], number, number, number, number, boolean, number, number] = [40, [0.95, 1.5], 70 + i * 13, 1, 0, 0.15, true, 75, 1.7]; put(petals, c, ...q); put(eye, i === 1 ? 0xe8862a : 0xffb62a, ...q); put(stem, 0x4f8f3c, ...q); });
      // …y delante, a los pies de la imagen, unas matas con sus flores (25-12-2026: eran dibujos planos en el suelo y parecían huevos fritos). Nacen lo bastante cerca de la cámara para que ni la más alta llegue a sus zapatos
      if (groundKind(gc) === "grass" && !/football|golf|soccer|baseball|ballfield|stadium|gridiron/i.test(name)) { const sd = Math.abs(Math.round(gc % 97)) + name.length * 7, at: [number, number, number][] = []; [[-1.75, 1.25], [1.5, 1.05], [-0.7, 1.9], [2.05, 2.0], [0.75, 2.5], [-2.2, 2.6]].forEach(([x, z], i) => { const X = x + 0.5 * (rnd(sd + i) - 0.5), Z = near + z + 0.3 * rnd(sd + i + 9); if (rnd(sd + i * 3) < 0.72 && !free.some((b) => X > b.min.x - 0.1 && X < b.max.x + 0.1 && Z > b.min.z - 0.1 && Z < b.max.z + 0.1)) at.push([X, Z, rnd(sd + i * 5)]); });   // nunca encima del asfalto, la acera o una alfombra puestos sobre el campo (25-12-2026: flores en mitad del aparcamiento)
        const sow = (geo: THREE.BufferGeometry, c: number, L: number[][]) => { if (!L.length) return; const im = new THREE.InstancedMesh(geo, softMaterial(T(c)), L.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), e = new THREE.Euler(); L.forEach(([x, z, sc, ry], i) => im.setMatrixAt(i, M.compose(new THREE.Vector3(x, 0, z), Q.setFromEuler(e.set(0, ry, 0)), new THREE.Vector3(sc, sc, sc)))); im.receiveShadow = true; im.userData.decor = true; k.s.add(im); };
        sow(bush, shade(gc, 0.8), at.map(([x, z, u]) => [x, z, 0.6 + 0.25 * u, u - 0.5])); sow(bush, shade(gc, LIT - 0.02), at.map(([x, z, u]) => [x + 0.1 + 0.08 * u, z + 0.05, 0.42 + 0.2 * u, 0.4 - u]));
        const fl = at.flatMap(([x, z, u], i) => Array.from({ length: 2 + (i + sd) % 3 }, (_, j) => [x + (j - 1) * 0.13 + 0.09 * (rnd(sd + i * 9 + j) - 0.5), z + 0.06 + 0.12 * rnd(sd + i * 4 + j), 0.75 + 0.3 * rnd(sd + i + j * 3), (rnd(i + j) - 0.5) * 0.9, (i + sd) % 3] as number[]));
        [0xffffff, 0xffd23a, 0xff9ad0].forEach((c, i) => { const L = fl.filter((q) => q[4] === i); sow(petals, c, L); sow(eye, i === 1 ? 0xe8862a : 0xffb62a, L); sow(stem, 0x4f8f3c, L); }); } }
  } else {
    put(tuft, shade(gc, 0.72), 900, [0.7, 1.3], 11); put(tuft, shade(gc, 1.15), 600, [0.6, 1.1], 37);
    [0xffffff, 0xffd23a, 0xd88aff].forEach((c, i) => put(fl, c, 90, [0.8, 1.2], 70 + i * 13)); }
  const rock = rockGeo(2, true).clone().scale(0.16, 0.14, 0.13); rock.translate(0, 0.05, 0);
  put(rock, 0xa8a49a, 70, [0.5, 1.6], 91, 0.55);
}

/** Velocidad de render (Luis, 11-12-2026: «los vídeos no deberían tardar más de 10 minutos»): el coste es el número de piezas que se
 *  dibujan en cada fotograma (WebGL por software). Todo lo que no se mueve ni cambia se funde en una sola malla por material.
 *  Se detecta simulando el escenario: si en ningún momento cambia su posición, su geometría o su material, es estático. */
/** Caja de una pieza para las normas (flotar, atravesar, delante). En los figurantes no cuenta el brazo que gesticula
 *  (19-12-2026): al hablar con las manos el brazo pasa por encima de la mesa, no la atraviesa. */
function bodyBox(o: THREE.Object3D): THREE.Box3 {
  if (o.userData.kind !== "person" || !o.getObjectByName("gesto")) return new THREE.Box3().setFromObject(o);
  const b = new THREE.Box3(); o.updateWorldMatrix(true, true);
  o.traverse((m) => { const me = m as THREE.Mesh; if (!me.isMesh) return; let p: THREE.Object3D | null = me; while (p && p !== o) { if (p.name === "gesto") return; p = p.parent; } b.union(new THREE.Box3().setFromObject(me)); });
  return b;
}

function mergeStatic(k: Kit) {
  const meshes: THREE.Mesh[] = [];
  k.s.updateMatrixWorld(true);
  if (has("clean_frame") && (k.focus as THREE.Object3D | null)?.userData.plano) { signsFor(k.s); boardsFor(k.s); }   // el tablero de cada letrero, suelto: si las letras no caben en el plano, se va con ellas (1-1-2027)
  k.s.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && !(m as unknown as THREE.InstancedMesh).isInstancedMesh && m !== k.focus) meshes.push(m); });
  // Se ve de verdad: él y todo lo que lo contiene (25-12-2026: un grupo que se apaga entero, como la lechuga del taco mordido, se fundía con el resto y nunca desaparecía)
  const seen = (m: THREE.Object3D) => { for (let o: THREE.Object3D | null = m; o && o !== k.s; o = o.parent) if (!o.visible) return false; return true; };
  const snap = () => meshes.map((m) => [m.matrixWorld.elements.join(","), m.material, (m.geometry.attributes.position as THREE.BufferAttribute).version, seen(m)]);
  const ref = snap(), moving = new Set<THREE.Mesh>();
  // LA GENTE DE UN PLANO PUESTO A MANO NO SE FUNDE CON EL SITIO (29-12-2026): lo que aquí no se mueve (las piernas de quien solo saluda) se quedaba como estuviera ahora, y al sentarla en su sofá los zapatos subían y las piernas se quedaban colgando debajo
  if (has("clean_frame") && (k.focus as THREE.Object3D | null)?.userData.plano) for (const m of meshes) { for (let o: THREE.Object3D | null = m; o && o !== k.s; o = o.parent) if (o.userData.celActor) { moving.add(m); break; } }
  for (const tt of [0.37, 1.9, 4.3, 7.7, 13.1, 23.9]) {
    BEAT.on = true; BEAT.x = tt / 10; BEAT.bt = tt; ALARM.bt = tt / 4;   // lo que se coloca junto al protagonista (`near`) o pita con el beat también se mueve: no se funde
    k.ups.forEach((u) => u(tt)); k.s.updateMatrixWorld(true);
    snap().forEach((v, i) => { if (v[0] !== ref[i][0] || v[1] !== ref[i][1] || v[2] !== ref[i][2] || v[3] !== ref[i][3]) moving.add(meshes[i]); });
  }
  // LO QUE SOLO SE MUEVE UN MOMENTO (2-1-2027): con seis instantes sueltos, el zapato que da un paso de 0,3 s entre dos de ellos se quedaba fundido con la acera y la pierna se levantaba sola. En un plano puesto a mano se mira
  // además cada 0,12 s durante los cinco primeros segundos, solo con lo que mueven las piezas (la gente ya va aparte).
  if (has("clean_frame") && (k.focus as THREE.Object3D | null)?.userData.plano) {
    const U = k.ups.filter((u) => (u as { pieza?: boolean }).pieza), rest = meshes.filter((m) => !moving.has(m)); let was: { e: number[]; m: unknown; v: number; s: boolean }[] | null = null, n = 0;
    if (U.length && rest.length) for (let i = 0; i <= 42; i++) { const tt = 0.12 * i; BEAT.on = true; BEAT.x = 0; BEAT.bt = tt; U.forEach((u) => u(tt)); k.s.updateMatrixWorld(true);
      const now = rest.map((m) => ({ e: [...m.matrixWorld.elements], m: m.material as unknown, v: (m.geometry.attributes.position as THREE.BufferAttribute).version, s: seen(m) }));
      if (was) now.forEach((a, j) => { const b = was![j]; if (!moving.has(rest[j]) && (a.m !== b.m || a.v !== b.v || a.s !== b.s || a.e.some((x, q) => Math.abs(x - b.e[q]) > 1e-4))) { moving.add(rest[j]); n++; } }); else was = now; }
    k.s.userData.breves = n;
  }
  BEAT.on = false; BEAT.x = 0; BEAT.bt = 0; ALARM.bt = 99; k.ups.forEach((u) => u(0)); k.s.updateMatrixWorld(true);
  for (const m of meshes) m.userData.anchored = !moving.has(m);   // lo que no se mueve en todo el plano: solo eso hace de mesa (Tops.flats); la caja de pizza que vuela, no
  k.s.userData.anchored = true;
  // PIEZAS QUE SE PUEDEN OCULTAR (22-12-2026, Luis: «mira que atraviesan las sillas los personajes»). `stackedBehind` quita el mueble o
  // el figurante que queda pegado a un personaje poniendo `visible = false` en su grupo… pero aquí sus mallas ya se habían fundido en
  // una malla común del escenario, así que NO desaparecía nada (solo funcionaba con lo que se mueve, que no se funde). Ahora cada
  // pieza con `kind` de la zona donde actúan los personajes se funde POR SEPARADO y su malla fundida cuelga de la propia pieza:
  // ocultar la pieza la oculta de verdad. Lo de fuera de esa zona (fondo, lados lejanos) sigue fundiéndose todo junto.
  const spanC = new Map<THREE.Object3D, THREE.Box3>();
  const boxOf = (o: THREE.Object3D) => { let bx = spanC.get(o); if (!bx) { bx = new THREE.Box3().setFromObject(o); spanC.set(o, bx); } return bx; };
  const span = (o: THREE.Object3D) => { const bx = boxOf(o); return Math.max(bx.max.x - bx.min.x, bx.max.z - bx.min.z); };
  const inZone = (o: THREE.Object3D) => { const bx = boxOf(o); return !bx.isEmpty() && bx.max.x > -5.5 && bx.min.x < 5.5 && bx.max.z > -5 && bx.min.z < 3.5; };
  const backTree = (o: THREE.Object3D) => { if (!has("clean_frame") || !["tree", "seated"].includes(String(o.userData.kind))) return false; const bx = boxOf(o); return !bx.isEmpty() && bx.max.x > -7 && bx.min.x < 7 && bx.max.z > -18 && bx.min.z < 3.5; };   // el árbol que le sale de la cabeza a alguien o el cliente cortado por el borde, que se puedan quitar (27-12-2026: de la palmera quedaba el tronco)
  const backPole = (o: THREE.Object3D) => { const bx = boxOf(o); return !bx.isEmpty() && bx.max.x > -5 && bx.min.x < 5 && bx.max.z > -18 && bx.min.z < 0 && polesOf(o).length > 0; };   // farolas y mástiles del fondo (24-12-2026)
  const pieceC = new Map<THREE.Object3D, THREE.Object3D | null>();
  const pieceOf = (m: THREE.Mesh): THREE.Object3D | null => {
    let top: THREE.Object3D = m; while (top.parent && top.parent !== k.s) top = top.parent;
    if (top !== m && (top.userData.stripe || top.userData.loose || top.userData.placeSign && has("clean_frame") /* el cartel del parque, con sus postes: al quitar el cartel se quedaban dos palos grises en medio del paseo (1-1-2027) */)) return top;   // la raya de la calzada se mueve sola (Tidy.lowStripe); `loose`: lo que se quita en un plano entero (las lamparitas de una sala oscura, el corazón con su hilo)
    if (top === m || !(top.userData.kind || top.userData.wallSign) || top.parent !== k.s) return null;   // los cuadros también (24-12-2026): el marco se fundía con el resto y, al quitar el cuadro de detrás del titular, quedaba una tabla marrón vacía en la pared
    if (!pieceC.has(top)) pieceC.set(top, span(top) <= 6 && (inZone(top) || top.userData.wallSign || top.userData.kind === "sign" || backPole(top) || backTree(top) || top.userData.kind === "animal") ? top : null);   // el letrero de pared siempre es pieza propia: se oculta bajo el titular
    if (top.userData.parts) { let ch: THREE.Object3D = m; while (ch.parent && ch.parent !== top) ch = ch.parent; return ch; }   // por partes: cada una se mueve sola (la pantalla y sus patas)
    const t = pieceC.get(top); if (!t) return null;
    if (top.userData.wallSign || !(top.children.length > 3 && span(top) > 2)) return top;   // un letrero ancho es UNA pieza: al quitarlo de detrás del titular se quedaban en la pared su cable y sus enganches (25-12-2026)
    let ch: THREE.Object3D = m; while (ch.parent && ch.parent !== top) ch = ch.parent;   // conjunto grande (mesa con sus sillas): pieza = cada hijo
    return ch === m ? (has("clean_frame") ? top : null) : ch;   // el tablero de la mesa o el lomo de la vaca van con SU pieza: fundidos con el resto, al correrla se movían la cabeza y la cola y el cuerpo se quedaba (26-12-2026)
  };
  // lo que no se mueve y no cabe nunca en el plano (lo de detrás de la cámara, el otro lado de la habitación), sin dibujar; lo que da sombra se queda, aparte
  const eyes = has("clean_frame") && VIEW.on && !!(k.focus as THREE.Object3D | null)?.userData.plano, unseen = (m: THREE.Mesh) => { if (!eyes) return false; const g = m.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); const q = g.boundingSphere!.clone().applyMatrix4(m.matrixWorld); return !ballSeen(q.center.x, q.center.y, q.center.z, q.radius); };
  const groups = new Map<string, { mat: THREE.Material; cast: boolean; recv: boolean; geos: THREE.BufferGeometry[]; src: THREE.Mesh[]; piece: THREE.Object3D | null }>();
  if (has("clean_frame")) k.s.children.forEach(selfShade);   // antes de fundir: después, el cubo de basura y la casa son la misma malla
  for (const m of meshes) {
    if (moving.has(m) || !m.visible || Array.isArray(m.material) || m.userData.tablaDe || m.userData.plate && m.parent !== k.s) continue;   // las placas con texto de las piezas, sueltas: se apagan si les cae encima el subtítulo
    let p: THREE.Object3D | null = m.parent, hidden = false; while (p) { if (!p.visible) hidden = true; p = p.parent; } if (hidden) continue;
    const away = unseen(m); if (away && !m.castShadow) { m.layers.set(31); m.userData.mergedAway = true; continue; }
    const piece = pieceOf(m);
    const mat = m.material as THREE.Material, key = `${mat.uuid}|${m.castShadow}|${m.receiveShadow}|${piece ? piece.uuid : ""}|${away ? "fuera" : ""}`;
    let g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
    g.applyMatrix4(m.matrixWorld);
    for (const a of Object.keys(g.attributes)) if (!["position", "normal", "uv"].includes(a)) g.deleteAttribute(a);
    if (!g.attributes.uv) g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    g.morphAttributes = {}; g.clearGroups();
    if (!groups.has(key)) groups.set(key, { mat, cast: m.castShadow, recv: m.receiveShadow, geos: [], src: [], piece });
    const G = groups.get(key)!; G.geos.push(g); G.src.push(m);
  }
  for (const G of groups.values()) {
    if (G.src.length < 2) continue;
    const merged = mergeGeometries(G.geos, false); if (!merged) continue;
    const mm = new THREE.Mesh(merged, G.mat); mm.castShadow = G.cast; mm.receiveShadow = G.recv; mm.userData.merged = true; quickRays(mm); mm.matrixAutoUpdate = false;
    if (G.piece) { G.piece.updateWorldMatrix(true, false); mm.matrix.copy(G.piece.matrixWorld).invert(); G.piece.add(mm); }   // cuelga de su pieza: se oculta con ella
    else k.s.add(mm);
    // la pieza original deja de dibujarse (sigue en su sitio por si algo la usa de referencia)
    G.src.forEach((m) => { m.layers.set(31); m.userData.mergedAway = true; });   // capa que la cámara no dibuja (sus hijos siguen visibles)
  }
}

/** Los carteles del sitio se leen ENTEROS en vertical (24-12-2026: «CITY HALL», «GAME DAY» o «HOLLYWOOD» salían cortados por el borde: eran
 *  más anchos que lo que ve la cámara). Con la cámara del plano principal, el que no cabe se hace más pequeño y, sin salirse del hueco
 *  que ya ocupaba en su fachada, se arrima al centro. Lo que ya cabe o ni asoma no se toca. */
function fitLabels(k: Kit, name: string) {
  const cam = new THREE.PerspectiveCamera(30, W / H, 0.1, 900), f = fitPerson(name, 0.33), at = personWorld(name, 0.5, 0.33, 0, 0);
  poseCamera(cam, camDef(name), 0, f.dy, 0); frameCast(cam, [at], 1.98); cam.updateMatrixWorld(); k.s.updateMatrixWorld(true);
  const M = 0.93, list: THREE.Mesh[] = [], solid: THREE.Mesh[] = []; k.s.traverse((o) => { if (o.userData.sign) list.push(o as THREE.Mesh); else if ((o as THREE.Mesh).isMesh) solid.push(o as THREE.Mesh); });
  // el que va enmarcado (póster, pizarra, valla con su tablero a medida) no se encoge: quedaría una tarjetita en un marco enorme
  const framed = (m: THREE.Mesh) => { const b = new THREE.Box3().setFromObject(m), c = b.getCenter(new THREE.Vector3()), q = b.getSize(new THREE.Vector3()), a = Math.max(q.x, q.z);
    return solid.some((o) => { const f = new THREE.Box3().setFromObject(o); if (f.isEmpty() || !f.clone().expandByScalar(0.25).containsPoint(c)) return false; const s = f.getSize(new THREE.Vector3()); return s.y < q.y * 1.7 && s.y > q.y * 0.98 && Math.max(s.x, s.z) < a * 1.35 && Math.max(s.x, s.z) > a * 0.98; }); };
  // rótulo de fachada (Pieces2.storefront): con su tablero y sus focos, al trozo de fachada que se ve; poste con cartel: entero hacia dentro
  const ndc = (o: THREE.Object3D, x: number, y: number, z = 0) => o.localToWorld(new THREE.Vector3(x, y, z)).project(cam).x, posts: THREE.Object3D[] = [], signs: THREE.Object3D[] = []; k.s.traverse((o) => { if (o.userData.signRoom) signs.push(o); if (o.userData.signPost) posts.push(o); });
  // rectángulo en pantalla de cada cartel, para que dos no se pisen
  const rectOf = (o: THREE.Object3D, w: number, h: number) => { const q = [[-1, -1], [1, 1], [-1, 1], [1, -1]].map(([a, b]) => o.localToWorld(new THREE.Vector3(a * w / 2, b * h / 2, 0)).project(cam)); return { x0: Math.min(...q.map((v) => v.x)), x1: Math.max(...q.map((v) => v.x)), y0: Math.min(...q.map((v) => v.y)), y1: Math.max(...q.map((v) => v.y)) }; };
  const hitR = (a: ReturnType<typeof rectOf>, b: ReturnType<typeof rectOf>) => Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > 0.02 && Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > 0.006;
  const boxRect = (o: THREE.Object3D) => { const b = new THREE.Box3().setFromObject(o), q = [b.min.x, b.max.x].flatMap((x) => [b.min.y, b.max.y].map((y) => new THREE.Vector3(x, y, b.max.z).project(cam))); return { x0: Math.min(...q.map((v) => v.x)), x1: Math.max(...q.map((v) => v.x)), y0: Math.min(...q.map((v) => v.y)), y1: Math.max(...q.map((v) => v.y)) }; };
  const panels = k.s.children.filter((o) => o.userData.wallSign && !o.userData.signRoom && o.visible);   // el letrero del local
  const ray = new THREE.Raycaster(), inside = (o: THREE.Object3D, g: THREE.Object3D) => { let q: THREE.Object3D | null = o; while (q) { if (q === g) return true; q = q.parent; } return false; };
  for (const o of signs) { const [room, w, x0, h] = o.userData.signRoom as [number, number, number?, number?], own = x0 !== undefined, X = x0 ?? 0, P = o.parent!, z = o.position.z, y = o.position.y; if (Math.abs(o.rotation.y) > 0.6) continue;
    const L = ndc(P, X - room / 2, y, z), R = ndc(P, X + room / 2, y, z); if (!(R > L) || R - L > 9) continue;
    const lo = Math.max(L, -M), hi = Math.min(R, M); if (hi - lo < 0.32) continue; const per = (R - L) / room, hw = (w / 2) * per, mid = (L + R) / 2, put = (c: number, s: number, dy = 0) => { o.scale.setScalar(s); o.position.x = X + (c - mid) / per; o.position.y = y + dy; o.updateMatrixWorld(true); };
    const s0 = Math.min(1, (hi - lo) / (2 * hw)), c0 = Math.min(hi - hw * s0, Math.max(lo + hw * s0, mid)); put(c0, s0); if (!own) continue;
    // neón: el hueco más cercano a su sitio donde no pisa otro cartel ni le tapa nada (la chimenea, una lámpara)
    const others = list.filter((m) => m.visible && !inside(m, o)).map((m) => { const g = (m.geometry as THREE.PlaneGeometry).parameters; return rectOf(m, g.width, g.height); }).concat(panels.map(boxRect)).filter((q) => q.x1 > -1 && q.x0 < 1), wall = solid.filter((m) => !inside(m, o));
    const free = () => { if (others.some((q) => hitR(rectOf(o, w, h ?? 0.8), q))) return false; let bad = 0; for (const [a, b] of [[0, 0], [-0.42, 0.3], [0.42, 0.3], [-0.42, -0.3], [0.42, -0.3], [-0.2, 0], [0.2, 0]]) { const v = o.localToWorld(new THREE.Vector3(a * w, b * (h ?? 0.8), 0.03)), d = v.clone().sub(cam.position); ray.set(cam.position, d.clone().normalize()); ray.far = d.length() - 0.12; if (ray.intersectObjects(wall, false).some((q) => (q.object as THREE.Mesh).visible)) bad++; } return bad < 2; };
    if (free()) continue;
    const C: [number, number, number, number][] = []; for (const dy of [0, -0.62, 0.6]) for (const s of [1, 0.85, 0.7, 0.58]) if (hw * 2 * s <= 2 * M) for (let i = 0; i <= 16; i++) { const c = -M + hw * s + (i / 16) * (2 * M - 2 * hw * s); C.push([c, s, Math.abs(c - c0) + (1 - s) * 0.9 + (dy ? 0.45 : 0), dy]); } C.sort((a, b) => a[2] - b[2]);
    let ok = false; for (const [c, s, , dy] of C) { put(c, s, dy); if (free()) { ok = true; break; } } if (!ok) put(c0, s0); }
  for (const o of posts) { const w = o.userData.signPost as number, L = ndc(o, -w, 2.38), R = ndc(o, w, 2.38), per = (R - L) / (2 * w); if (!(per > 0) || (L >= -M && R <= M) || R < -1.5 || L > 1.5) continue;
    const x0 = o.position.x, d = (L < -M ? -M - L : M - R) / per, rest = k.s.children.filter((q) => q !== o && q.userData.kind && !q.userData.air).map((q) => bodyBox(q)); o.position.x = x0 + d; o.updateMatrixWorld(true); const b = bodyBox(o); if (rest.some((q) => q.intersectsBox(b))) o.position.x = x0; o.updateMatrixWorld(true); }
  k.s.updateMatrixWorld(true);
  for (const m of list) {
    if (m.userData.fix || m.parent?.userData.signRoom || m.parent?.userData.signPost) continue;   // `fix`: letras pintadas en su placa (la luz de salida): encogidas solas quedaba un «EXIT» diminuto en un cartel enorme (26-12-2026)
    const w = m.userData.sign as number, c = m.getWorldPosition(new THREE.Vector3()), side = new THREE.Vector3(1, 0, 0).transformDirection(m.matrixWorld), nrm = new THREE.Vector3(0, 0, 1).transformDirection(m.matrixWorld);
    if (nrm.dot(cam.position.clone().sub(c).normalize()) < 0.6 || Math.abs(side.y) > 0.05) continue;   // de canto, de espaldas o tumbado
    const sx = m.getWorldScale(new THREE.Vector3()).x, xAt = (d: number) => c.clone().addScaledVector(side, d * sx).project(cam).x, L = xAt(-w / 2), R = xAt(w / 2), hw = (R - L) / 2, cx = (L + R) / 2;
    // cortado por arriba: baja lo que le falta para verse entero (como mucho, su propio alto)
    const hh = (m.geometry as THREE.PlaneGeometry).parameters.height * m.getWorldScale(new THREE.Vector3()).y / 2, yAt = (d: number) => c.clone().add(new THREE.Vector3(0, d, 0)).project(cam).y, top = yAt(hh);
    if (hw > 0 && hw < 6 && top > 0.965 && yAt(-hh) < 0.99 && cx - hw < 0.9 && cx + hw > -0.9 && !framed(m)) { const per = (top - yAt(-hh)) / (2 * hh); m.position.y -= Math.min((top - 0.965) / per, 2.2 * hh) / (m.parent!.getWorldScale(new THREE.Vector3()).y || 1); m.userData.decor = true; }
    if (hw <= 0 || hw > 6 || (L >= -M && R <= M) || cx - hw > 1 || cx + hw < -1) continue;
    const seen = Math.min(R, 1) - Math.max(L, -1); if (seen < 0.3 * Math.min(2 * hw, 2) || framed(m)) continue;   // solo asoma una punta, o va en su marco: se deja
    // hueco que se ve de su propio sitio, y lo que tiene que medir para caber en él
    const lo = Math.max(L, -M), hi = Math.min(R, M), s = Math.max(0.3, Math.min(1, (hi - lo) / (2 * hw)));
    m.scale.x *= s; m.scale.y *= s; m.userData.decor = true; m.position.addScaledVector(side.applyQuaternion(m.parent!.getWorldQuaternion(new THREE.Quaternion()).invert()), (((lo + hi) / 2 - cx) / hw) * (w / 2) * sx / (m.parent!.getWorldScale(new THREE.Vector3()).x || 1));
  }
}
/** El cartel del sitio en la calle (dos postes y tablero) estaba siempre a 4,6 m a la izquierda: fuera de plano en el central (24-12-2026). Aquí
 *  se busca, a su misma distancia, el hueco donde se lee entero: sin atravesar nada y sin un árbol, una farola o un tejado por delante. */
function fitPole(k: Kit, name: string) {
  const g = k.s.children.find((o) => o.userData.poleSign); if (!g) return;
  const cam = new THREE.PerspectiveCamera(30, W / H, 0.1, 900), f = fitPerson(name, 0.33), at = personWorld(name, 0.5, 0.33, 0, 0);
  poseCamera(cam, camDef(name), 0, f.dy, 0); frameCast(cam, [at], 1.98); cam.updateMatrixWorld();
  const others = k.s.children.filter((o) => o !== g && o.userData.kind).map((o) => bodyBox(o).expandByScalar(0.05)), seen: THREE.Object3D[] = []; k.s.children.forEach((o) => { if (o !== g && !o.userData.plane && !o.userData.dome) seen.push(o); });
  const ray = new THREE.Raycaster(); let ok = false;
  for (const s of [1, 0.85, 0.7]) for (let i = 0; i <= 22 && !ok; i++) {
    g.position.x = (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 0.2 - 0.6; g.scale.setScalar(s); g.updateMatrixWorld(true);
    const P = [2.72, 3.1, 3.48].flatMap((py) => [...Array(15)].map((_, q) => g.localToWorld(new THREE.Vector3(-1.4 + q * 0.2, py, 0.1))));
    if (P.some((v) => { const q = v.clone().project(cam); return Math.abs(q.x) > 0.94 || q.y > 0.9; })) continue;
    const b = bodyBox(g); if (others.some((o) => o.intersectsBox(b))) continue;
    ok = P.every((v) => { const d = v.clone().sub(cam.position); ray.set(cam.position, d.clone().normalize()); ray.far = d.length() - 0.2; return !ray.intersectObjects(seen, true).length; });
  }
  // sin hueco en el plano central: a un lado, donde no choque con nada (se ve en los planos laterales)
  if (!ok) { g.scale.setScalar(1); for (let i = 0; i < 40; i++) { g.position.x = (i % 2 ? 1 : -1) * (4.6 + 0.3 * Math.floor(i / 2)); g.updateMatrixWorld(true); const b = bodyBox(g); if (!others.some((o) => o.intersectsBox(b))) break; } }
  g.updateMatrixWorld(true);
}
function camera(k: Kit, name: string): Built {
  const cam = new THREE.PerspectiveCamera(42, W / H, 0.1, 400);
  const d = camDef(name);
  const indoor = INDOOR.has(toonBase(name));
  if (has("clay_depth") && !k.focus?.userData.plano) { fitPole(k, name); fitLabels(k, name); }   // con la cámara puesta a mano (`plano`), los rótulos se quedan donde están
  if (TIP) tipStand(k, d, name);
  // suelo de delante también en los escenarios hechos a mano (21-12-2026; los del kit ya lo traen de dress): con el acabado del humor
  if (has("clay_depth") && !k.s.userData.foreDone && !k.s.children.some((o) => o.name === "suelo_delante")) {
    // el suelo que de verdad hay delante (rayo hacia abajo: un aparcamiento sobre hierba es asfalto, no hierba)
    let gc: number | undefined; k.s.updateMatrixWorld(true);
    const ray = new THREE.Raycaster(new THREE.Vector3(0, 6, d.stand + 2.3), new THREE.Vector3(0, -1, 0), 0, 6.3);
    const hit = ray.intersectObjects(k.s.children, true).find((h) => (h.object as THREE.Mesh).isMesh && h.point.y < 0.12);
    const hm = hit && ((hit.object as THREE.Mesh).material as THREE.MeshStandardMaterial);
    if (hm && hm.color) gc = hm.color.getHex();
    if (gc === undefined) k.s.traverse((o) => { if (gc === undefined && typeof o.userData.ground === "number") gc = o.userData.ground; });
    foreGround({ THREE }, k, d.stand, [...name].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7) % 9973, surfaceOf(name, indoor, gc), Math.max(0.016, (hit?.point.y ?? 0) + 0.008));   // encima del suelo que haya (arena del rodeo)
  }
  // Norma común: todo lo que se apoya toca el suelo. Cada pieza suelta del escenario debe tener su punto más bajo en y ≈ 0
  // (las que van sobre otra cosa o vuelan se marcan con userData.air). Si no, el render se para aquí con el nombre del escenario.
  k.s.updateMatrixWorld(true);
  // Apoyo: toca el suelo (y ≈ 0), o toca algo que ya está apoyado (tejado sobre la casa, tablero sobre los pilares, camión sobre el puente).
  const items = k.s.children.flatMap((o) => (o.userData.zone ? o.children : [o])).filter((o) => (o instanceof THREE.Mesh || o instanceof THREE.Group) && !o.userData.air && !o.userData.plane && !o.userData.decor)
    .map((o) => ({ o, b: bodyBox(o), ok: false })).filter((x) => !x.b.isEmpty());
  items.forEach((x) => { x.ok = x.b.min.y <= 0.03; });
  for (let changed = true; changed;) {
    changed = false;
    for (const x of items) if (!x.ok && items.some((y) => y.ok && y.b.clone().expandByScalar(0.03).intersectsBox(x.b))) { x.ok = true; changed = true; }
  }
  // Norma común (escala real): cada pieza marcada mide lo que mide de verdad junto a una persona de 1,8 m (si no, el render se para).
  const REAL: Record<string, [number, number]> = { car: [1.2, 2.2], house: [4.5, 12], tree: [3.5, 30], person: [1.4, 2.0] };
  // De una persona se mide el cuerpo, no lo que lleva: con el paraguas abierto «medía» 2,00 m y el render se paraba (27-12-2026, el entierro de la ensalada).
  const tall = (o: THREE.Object3D) => { if (o.userData.kind !== "person") return new THREE.Box3().setFromObject(o); const b = new THREE.Box3(); const walk = (q: THREE.Object3D) => { if (q.userData.propName || q.userData.upright) return; if ((q as THREE.Mesh).isMesh) { const g = (q as THREE.Mesh).geometry; if (!g.boundingBox) g.computeBoundingBox(); b.union(g.boundingBox!.clone().applyMatrix4(q.matrixWorld)); } q.children.forEach(walk); }; walk(o); return b; };
  k.s.traverse((o) => { const r = REAL[o.userData.kind as string]; if (!r) return; const h = tall(o).getSize(new THREE.Vector3()).y;
    if (h < r[0] || h > r[1]) throw new Error(`${name}: ${o.userData.kind} de ${h.toFixed(2)} m de alto (real: ${r[0]}–${r[1]} m)`); });
  const loose = items.filter((x) => !x.ok);
  if (loose.length) throw new Error(`${name}: ${loose.length} objeto(s) flotando, p. ej. a ${loose[0].b.min.y.toFixed(2)} m del suelo en x=${loose[0].b.min.x.toFixed(1)}`);
  // Calzadas (Luis, 11-12-2026: «la señal está en medio de la carretera»): nada que no sea un vehículo pisa una calzada o su arcén.
  const roads: THREE.Box3[] = []; k.s.traverse((o) => { if (o.userData.road) roads.push(new THREE.Box3().setFromObject(o)); });
  const solids = items.filter((x) => x.o.userData.kind);
  for (const x of solids) {
    if (x.o.userData.kind === "car") continue;
    const r = roads.find((b) => Math.min(b.max.x, x.b.max.x) - Math.max(b.min.x, x.b.min.x) > 0.05 && Math.min(b.max.z, x.b.max.z) - Math.max(b.min.z, x.b.min.z) > 0.05);
    if (r) throw new Error(`${name}: ${x.o.userData.kind} en x ${x.b.min.x.toFixed(1)}…${x.b.max.x.toFixed(1)}, z ${x.b.min.z.toFixed(1)}…${x.b.max.z.toFixed(1)} pisa la calzada (x ${r.min.x.toFixed(1)}…${r.max.x.toFixed(1)})`);
  }
  // Nada atraviesa nada (Luis, 11-12-2026: «los coches se atraviesan entre sí»): piezas sólidas sin solaparse, también en movimiento.
  const VEG = new Set(["tree", "plant"]), JOIN = new Set(["fence"]);   // la vegetación se entrelaza; los tramos de valla se unen
  // Un árbol no es una caja: al que pasa por debajo solo le estorba lo que baja hasta él (el tronco, las ramas de un pino) y las esquinas de la copa son aire (30-12-2026: el caimán «atravesaba» un árbol a un metro de la copa).
  const LOW = new WeakMap<THREE.Object3D, THREE.Box3>(), lowOf = (o: THREE.Object3D) => { let b = LOW.get(o); if (!b) { b = new THREE.Box3(); o.traverse((q) => { if (!(q as THREE.Mesh).isMesh) return; const m = new THREE.Box3().setFromObject(q); if (!m.isEmpty() && m.min.y < 1.4) b!.union(m); }); LOW.set(o, b); } return b; };
  const against = (x: { o: THREE.Object3D; b: THREE.Box3 }, y: { b: THREE.Box3 }) => { if (x.o.userData.kind !== "tree") return x.b; if (y.b.max.y < 1.6) return lowOf(x.o); const z = x.b.getSize(new THREE.Vector3()).multiplyScalar(-0.1); z.y = 0; return x.b.clone().expandByVector(z); };
  const clash = (bs: { o: THREE.Object3D; b: THREE.Box3 }[]) => {
    for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) {
      const A = bs[i], B = bs[j], ka = A.o.userData.kind, kb = B.o.userData.kind; if ((VEG.has(ka) && VEG.has(kb)) || (ka === kb && JOIN.has(ka))) continue;
      const I = against(A, B).clone().intersect(against(B, A)); if (I.isEmpty()) continue; const s = I.getSize(new THREE.Vector3());
      // también lo fino: una valla o un poste atravesado de lado a lado (la intersección cubre todo su grosor)
      const sa = A.b.getSize(new THREE.Vector3()), sb = B.b.getSize(new THREE.Vector3()), ax = (["x", "y", "z"] as const).reduce((m, k) => (s[k] < s[m] ? k : m), "x" as "x" | "y" | "z");
      const pierced = Math.min(s.x, s.y, s.z) > 0.02 && (s[ax] >= 0.8 * sa[ax] || s[ax] >= 0.8 * sb[ax]);
      if (Math.min(s.x, s.y, s.z) > 0.1 || pierced) return `${A.o.userData.kind} (x ${A.b.min.x.toFixed(1)}…${A.b.max.x.toFixed(1)}, z ${A.b.min.z.toFixed(1)}…${A.b.max.z.toFixed(1)}) atraviesa ${B.o.userData.kind} (x ${B.b.min.x.toFixed(1)}…${B.b.max.x.toFixed(1)}, z ${B.b.min.z.toFixed(1)}…${B.b.max.z.toFixed(1)})`;
    }
    return "";
  };
  const physObjs: THREE.Object3D[] = []; k.s.traverse((o) => { if (o.userData.physics) physObjs.push(o); });
  const physNow = () => physObjs.map((o) => ({ b: new THREE.Box3().setFromObject(o) }));
  const inFront = (bs: { b: THREE.Box3; o?: THREE.Object3D }[]) => bs.find((x) => !x.b.isEmpty() && x.b.max.z - (x.o?.userData.kind === "tree" ? 0.2 * (x.b.max.z - x.b.min.z) : 0) /* la copa es redonda: las esquinas de su caja, aire */ > d.stand - 0.25 && x.b.min.x < 3.5 && x.b.max.x > -3.5 && x.b.max.y > 0.05 && x.b.min.y < 2.5);
  // El personaje se dibuja delante: nada puede quedar delante de él (si no, una valla le «atravesaría»). Se simulan 40 s del escenario.
  // Un sitio con la cámara puesta a mano (`plano`, 26-12-2026) no lleva al protagonista del beat: va dentro como pieza, y la gente se junta y se toca a propósito (siete a gatas en corro).
  if (!k.focus?.userData.plano) for (let tt = 0; tt <= 40; tt += 0.5) {
    if (tt > 0 && !k.ups.length) break;
    BEAT.on = false; BEAT.two = null; BEAT.x = 0; BEAT.skew = 0; BEAT.bt = 0; BEAT.bd = 0; BEAT.insert = false;   // en su sitio, no donde estaba él en la escena anterior (24-12-2026: el pavo caía dentro del árbol y tumbaba el render)
    k.ups.forEach((u) => u(tt)); k.s.updateMatrixWorld(true);
    const now = items.map((x) => ({ ...x, b: bodyBox(x.o) }));
    const phys = physNow();   // escombros con física (rapier3d.ts): tampoco pueden acabar delante del personaje
    const f = (inFront(now) ?? inFront(phys)) as { b: THREE.Box3 } | undefined;
    if (f) throw new Error(`${name}: hay un objeto delante del personaje a los ${tt} s (z ${f.b.max.z.toFixed(2)} ≥ ${d.stand} − 0,25 en x ${f.b.min.x.toFixed(1)}…${f.b.max.x.toFixed(1)})`);
    const c = clash(now.filter((x) => x.o.userData.kind));
    if (c) throw new Error(`${name}: a los ${tt} s ${c}`);
  }
  k.ups.forEach((u) => u(0)); k.s.updateMatrixWorld(true);
  if (indoor) { indoorFloors(k, name); ROOM_NAME = toonBase(name); completeRoom(k, ROOMS[toonBase(name)] ?? ROOMS.toon_living); }
  // Acabado: niebla de distancia del color del horizonte, colinas lejanas y detalle del suelo (solo exteriores).
  if (!indoor) {
    const gnd = k.s.children.find((o) => o.userData.ground !== undefined) as THREE.Mesh | undefined;
    const gc = (gnd?.userData.ground as number) ?? 0x7cc95a;
    k.s.fog = new THREE.Fog(HORIZON[toonBase(name)] ?? 0xe2f3ff, 45, 230);
    horizon(k, gc, name);
    // Cielo pintado también en los exteriores hechos a mano (Luis, 20-12-2026, mejora 6 de 10): antes solo los del kit lo llevaban y
    // aquí se veía el degradado plano de detrás del lienzo. Franja luminosa en el horizonte y nubes altas, con el color de su horizonte.
    if (has("clay_depth") && !k.s.children.some((o) => o.userData.dome)) {
      const hz = new THREE.Color(HORIZON[toonBase(name)] ?? 0xe2f3ff), night = hz.r + hz.g + hz.b < 0.9;
      const top = night ? `#${hz.clone().multiplyScalar(0.55).getHexString()}` : "#5aa8e8";
      const m = new THREE.Mesh(new THREE.SphereGeometry(280, 32, 16), new THREE.MeshBasicMaterial({ map: paintedSky(top, `#${hz.getHexString()}`, name.length), side: THREE.BackSide, fog: false, toneMapped: false }));
      m.userData.decor = true; m.userData.dome = true; m.userData.handSky = true; k.s.add(m);
      if (has("cel_look")) k.s.userData.skyC = { top, bottom: `#${hz.getHexString()}`, seed: [...toonBase(name)].reduce((q, ch) => (q * 31 + ch.charCodeAt(0)) | 0, 7) >>> 0, text: toonBase(name) } as SkySpec;
    }
    const free: THREE.Box3[] = [];
    k.s.traverse((o) => { if ((o.userData.plane && o.userData.ground === undefined) || (o.userData.kind && !o.userData.air)) free.push(new THREE.Box3().setFromObject(o)); });
    items.forEach((x) => free.push(x.b));
    if (!BARE.has(toonBase(name))) scatter(k, gc, d.stand, fitPerson(name, 0.33).Z, free, name);   // arena, asfalto, azotea: sin hierba ni flores
  }
  castFigures(k, d.stand);
  mergeStatic(k);
  const byHand = !!k.focus?.userData.plano;   // con la cámara puesta a mano no se añade ni se quita nada (sin esto, las lámparas del comedor desaparecían de «You too», 27-12-2026)
  if (has("cel_look") && !byHand) buildFore(k, toonBase(name), String(k.s.userData.desc ?? ""), indoor);   // lo que asoma por delante, en la esquina de abajo (Fore.ts)
  if (has("clean_frame") && indoor && !byHand) buildUpper(k, toonBase(name), String(k.s.userData.desc ?? ""));   // y lo que cuelga del techo, por detrás de ellos (Upper.ts)
  VIEW.on = false;   // el sitio siguiente, si no lleva la cámara a mano, no hereda esta
  return { s: k.s, cam, ups: k.ups, base: new THREE.Vector3(...d.pos), look: new THREE.Vector3(...d.look), name, focus: k.focus } as Built;
}

// ------------------------------------------------------------------ escenarios
function suburb(v: "" | "driveway" | "locked" = ""): Built {
  const bowMan = CULT === "bow";
  const k = new Kit(); k.light();
  k.ground(0x7cc95a);
  // calle de dos carriles (6,4 m) detrás del jardín, con bordillo y acera; la entrada de la casa queda fuera de la calzada
  const RZ = -6.4;
  flat(k, 0x55585f, 120, 6.4, 0, 0.01, RZ, true);
  for (let x = -40; x < 40; x += 3) flat(k, 0xffd23a, 1.5, 0.12, x, 0.02, RZ);
  [RZ - 3.3, RZ + 3.3].forEach((z) => k.box(120, 0.14, 0.2, 0xc8c4bc, 0, 0.07, z, 0.02));     // bordillos
  flat(k, 0xd8d4cc, 120, 1.6, 0, 0.012, RZ + 4.3);                                              // acera
  for (let x = -40; x < 40; x += 1.6) flat(k, 0xc4c0b8, 0.04, 1.6, x, 0.014, RZ + 4.3);
  k.zone(2.2, () => {   // casas y árboles a tamaño real (puerta de 2 m)
  k.house(-3.8, -6.5, 0xf3e3c3, 0xc0392b, 0.25, 1, true); k.house(0.2, -7.2, 0xcfe3f5, 0x3f5a85, 0, 1.15); k.house(4.3, -6.5, 0xf6d0d6, 0x7a4a3a, -0.25);
  k.house(-9, -9, 0xe8f0c8, 0x8a3a2a, 0.3, 0.9); k.house(9, -9, 0xf0e0b0, 0x2a5a4a, -0.3, 0.9);
  [[-7.3, -5.6, 0.9], [7.6, -5.6, 0.9], [-1.7, -10.6, 1.3], [6.2, -12.8, 1.4], [-6.2, -12.8, 1.4]].forEach(([x, z, s], i) => k.tree(x, z, s, [0x4caf50, 0x43a047, 0x5cbf5a][i % 3], i));
  });
  if (v) {   // entrada de casa con el coche eléctrico de Earl (vídeo del coche que solo va a Ohio)
    k.fence(1.6, 8, 0.2);
    flat(k, 0xbdb8ae, 3.4, 3.6, -1.4, 0.018, -1.6);
    const ev = k.car(0xf4f4f4, -1.4, -1.9, 0.12);
    k.box(2.0, 0.05, 1.5, 0x1d1d22, -0.2, 1.47, 0, 0.02, ev.body);   // techo de cristal negro
    const lights = [0.8, -0.8].map((z) => k.box(0.06, 0.14, 0.4, 0xffffff, 2.16, 0.75, z, 0.02, ev.body));
    k.ups.push((t) => lights.forEach((l) => { const on = v === "driveway" ? Math.sin(t * 5) > 0 : true; l.material = T(on ? 0x9ad6ff : 0xdddddd, on ? 0.9 : 0); }));
    if (v === "locked") {
      k.ups.push((t) => { ev.body.rotation.z = 0.035 * Math.sin(t * 22); ev.body.rotation.x = 0.03 * Math.sin(t * 17); });   // la música a todo volumen lo hace temblar
      const notes = [...Array(6)].map((_, i) => { const g = k.group(0, 0, 0); g.userData.air = true;
        k.ball(0.12, 0x1d1d22, 0, 0, 0, g).scale.set(1.2, 0.9, 0.6); k.box(0.03, 0.45, 0.03, 0x1d1d22, 0.12, 0.22, 0, 0.01, g); if (i % 2) k.box(0.22, 0.05, 0.03, 0x1d1d22, 0.22, 0.44, 0, 0.01, g); return g; });
      k.ups.push((t) => notes.forEach((g, i) => { const p = (t * 0.6 + i / 6) % 1; g.position.set(-1.4 + (i - 2.5) * 0.5 + 0.4 * Math.sin(t * 3 + i), 1.6 + 3 * p, -1.9); g.rotation.z = 0.4 * Math.sin(t * 4 + i); g.scale.setScalar(p < 0.1 ? p * 10 : 1); }));
    }
  } else k.fence(-6, 6, 0.2);
  k.flag(-4.2, -0.2, 2.6);
  if (bowMan) k.cultist(0.9, -0.3, 4, 0.35);   // el desconocido que estornudó, ya con túnica y haciendo reverencias
  const mb = k.solid(k.group(4.6, 0, 0.6), "mailbox"); k.cyl(0.05, 0.05, 1.0, 0x8a5a32, 0, 0.5, 0, mb); k.box(0.5, 0.36, 0.3, 0x3a4a9a, 0, 1.1, 0, 0.14, mb);
  // cada carril en su sentido y a su velocidad: los coches del mismo carril nunca se alcanzan y los de carriles distintos no se tocan
  const cars = [k.car(0xe74c3c, 0, RZ - 1.6, 0), k.car(0x2e86de, 0, RZ + 1.6, Math.PI, true), k.car(0xf1c40f, 0, RZ - 1.6, 0)];
  k.ups.push((t) => cars.forEach((c, i) => { const span = 90, dir = i === 1 ? -1 : 1; const p = ((t * 6 + i * 30) % span) - span / 2; c.g.position.x = dir * p; c.body.position.y = 0.02 * Math.sin(t * 18 + i); c.wheels.forEach((w) => (w.rotation.y = t * 9 * dir)); }));
  if (BOT === "bots") {   // fila de aspiradoras robot detrás de Earl, delante de la valla (antes del buzón: nunca lo tocan); avanzan a tirones
    const vs = [...Array(8)].map((_, i) => ({ v: k.vacuum(0.2 + i * 0.45, 0.65, i), x: 0.2 + i * 0.45 }));
    k.ups.push((t) => vs.forEach(({ v, x }, i) => { v.position.x = x + 0.12 * Math.sin(t * 3); v.rotation.y = -Math.PI / 2 + 0.15 * Math.sin(t * 5 + i); }));
    // plano de detalle a ras de suelo: la cámara mira la fila desde su cabeza (34 cm a tamaño real no se leen en el plano general)
    const eye = k.group(0.2, 0.2, 0.65); eye.rotation.y = -Math.PI / 2 + 0.5; eye.userData.air = true; k.focus = eye;
    k.ups.push((t) => { eye.position.x = 0.2 + 0.12 * Math.sin(t * 3); });
  }
  [[-8.5, -1.2], [8.2, -1.4], [-5.5, -2.0]].forEach(([x, z], i) => k.bush(x, z, 1.0, 0x3f9a44, i));
  return camera(k, v === "locked" ? "toon_locked" : v ? "toon_driveway" : "toon_suburb");
}

function river(): Built {
  const k = new Kit(); k.light(0xffe2b0, 0xd8c8a8, 0x5a4a2a, -6, 9, 5, 2.0);
  k.ground(0xa08c5c);
  // río ancho entre la orilla de Earl (z > -0.5) y la de las fábricas (z < -9)
  const water = new THREE.Mesh(new THREE.PlaneGeometry(80, 8.5, 60, 10), T(0x4a6a5e)); water.rotation.x = -Math.PI / 2; water.position.set(0, 0.14, -4.8); water.receiveShadow = true; water.userData.plane = true; k.s.add(water);
  const wb = water.geometry.attributes.position.array.slice() as Float32Array;
  k.ups.push((t) => { const p = water.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.06 * Math.sin(t * 2 + wb[i * 3] * 0.8 + wb[i * 3 + 1])); p.needsUpdate = true; });
  // manchas de aceite y llamas sobre el agua
  [...Array(9)].forEach((_, i) => { const x = -7 + i * 1.75 + 0.6 * rnd(i), z = -1.8 - rnd(i + 4) * 5.5; const o = new THREE.Mesh(new THREE.CircleGeometry(0.9, 18), T(0x2a2a3a)); o.rotation.x = -Math.PI / 2; o.position.set(x, 0.22, z); o.userData.plane = true; k.s.add(o); k.fire(x, z, 0.9 + 0.8 * rnd(i + 8), i); });
  k.box(40, 0.4, 0.6, 0x8a7a4a, 0, 0.1, -0.4, 0.1);   // borde de la orilla
  for (let j = 0; j < 26; j++) { const x = -12 + j * 0.95 + 0.4 * rnd(j); if (Math.abs(x) < 3.8) continue; const r = k.group(x, 0, -0.75 - 0.25 * rnd(j + 2)); [0, 1, 2].forEach((q) => { const b = k.cyl(0.02, 0.03, 0.9 + 0.4 * rnd(j + q), 0x7a8a3a, (q - 1) * 0.08, 0.5, 0, r, 5); b.rotation.z = (q - 1) * 0.2; }); k.mesh(new THREE.CapsuleGeometry(0.04, 0.16, 3, 6), 0x6a3a1a, 0.08, 1.05, 0, 0.02, r); }
  [[-5, -0.9, 0.35], [4.6, -0.95, 0.28], [-8.5, -0.85, 0.4], [9, -0.9, 0.3]].forEach(([x, z, r]) => { const rk = k.mesh(rockGeo(Math.round(r * 20) % 5), 0x9a9488, x, r * 0.32, z); rk.scale.set(r * 1.1, r * 0.72, r); });
  // fábricas al otro lado, más lejos
  const B = -16, BY = 2.6;
  k.zone(2.5, () => {   // fábricas y puente a tamaño real
  [[-6, -13, 0x9a6a5a], [-0.5, -14.5, 0x8a6a62], [5.5, -13, 0xa07a62]].forEach(([x, z, c], i) => {
    const X = x as number, Z = z as number;
    k.box(4, 2.8, 2.4, c as number, X, 1.4, Z, 0.1);
    k.box(4.2, 0.4, 2.6, 0x6a4a3a, X, 2.95, Z, 0.08);
    [0, 1, 2].forEach((w) => k.box(0.6, 0.5, 0.06, Math.sin(i + w) > 0 ? 0xffd86b : 0xc9b28a, X - 1.2 + w * 1.2, 1.6, Z + 1.22, 0.04));
    k.cyl(0.4, 0.5, 6, 0x6a5048, X + 1.4, 3, Z - 0.4);
    [4.6, 5.3].forEach((y) => k.cyl(0.52, 0.52, 0.22, 0xd6262e, X + 1.4, y, Z - 0.4));
    k.smoke(X + 1.4, 6.1, Z - 0.4, 0x55555a, i);
  });
  // puente de celosía al fondo
  k.box(60, 0.3, 1.2, 0x5a5e66, 0, BY, B, 0.05);
  for (let x = -24; x < 24; x += 1.4) { const b = k.box(0.12, 1.6, 0.12, 0x5a5e66, x, BY + 0.85, B, 0.03); b.rotation.z = (Math.round(x / 1.4) % 2 ? 1 : -1) * 0.6; }
  k.box(60, 0.14, 1.0, 0x5a5e66, 0, BY + 1.6, B, 0.03);
  [-7, 0, 7].forEach((x) => k.box(0.7, BY, 0.7, 0x6a6e76, x, BY / 2, B, 0.06));
  });
  const truck = k.car(0xf1c40f, 0, B * 2.5, 0, true); truck.g.position.y = BY * 2.5 + 0.38; truck.g.userData.air = true;   // sobre el tablero (zona ×2,5)
  k.ups.push((t) => { truck.g.position.x = ((t * 6) % 80) - 40; truck.wheels.forEach((w) => (w.rotation.y = t * 8)); });
  [0, 1].forEach((i) => { const b = k.box(0.8, 0.28, 0.55, 0x9a7a4a, 0, 0.12, -3 - i * 2, 0.08); k.ups.push((t) => { b.position.x = ((t * 0.7 + i * 7) % 18) - 9; b.rotation.y = 0.3 * Math.sin(t + i); b.rotation.z = 0.1 * Math.sin(t * 2 + i); }); });
  [[-6.9, -0.3, 2.0], [6.8, -1.0, 2.3]].forEach(([x, z, s], i) => k.tree(x, z, s, 0x6a8a3a, i));
  return camera(k, "toon_river");
}


// ------------------------------------------------------------------ más escenarios (11-12-2026: todo el humor en 3D de dibujos)
/** Cartel o pantalla con texto: plano con textura de lienzo (se apoya en la pieza que lo sostiene). */
function label(k: Kit, text: string[], w: number, h: number, bg: string, fg: string, x: number, y: number, z: number, ry = 0, glow = false) {
  const cv = document.createElement("canvas"), px = signPx(w); cv.width = px; cv.height = Math.round(px * h / w); const c = cv.getContext("2d")!; claim(cv, text.join(" "));
  c.fillStyle = bg; c.fillRect(0, 0, cv.width, cv.height); c.fillStyle = fg; c.textAlign = "center"; c.textBaseline = "middle";
  if (text.length === 1 && isDigits(text[0]) && (glow || /:/.test(text[0]) && new THREE.Color(bg === "transparent" ? "#ffffff" : bg).getHSL({ h: 0, s: 0, l: 0 }).l < 0.2) && has("clean_frame")) segText(c, text[0], cv.width / 2, cv.height / 2, Math.min(cv.height * 0.66, (cv.width * 0.84) / (segWidth(text[0], 100) / 100)), fg, "rgba(255,255,255,0.07)");   // el reloj del microondas, de rayas (Digits.ts)
  else text.forEach((t, i) => { let fs = Math.min(cv.height / (text.length + 0.4), (900 * px) / 512 / Math.max(4, t.length)); c.font = `900 ${fs}px Montserrat, Arial`;
    const tw = c.measureText(t).width; if (tw > cv.width * 0.9) { fs *= (cv.width * 0.9) / tw; c.font = `900 ${fs}px Montserrat, Arial`; }   // el texto cabe siempre en el cartel
    c.fillText(t, cv.width / 2, cv.height * (i + 0.5 + 0.2 * (text.length > 1 ? (i ? -0.1 : 0.1) : 0)) / text.length); });
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; if (px > 512) tex.anisotropy = 4;
  const bare = bg === "transparent";   // letras sueltas, sin placa detrás (las «Z» de quien duerme salían en un cuadrado negro, 24-12-2026)
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glow || bare ? crisp(new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, transparent: bare, depthWrite: !bare })) : crisp(new THREE.MeshToonMaterial({ map: tex, gradientMap: grad() })));
  if (bare) m.userData.noInk = m.userData.bare = true;
  m.position.set(x, y, z); m.rotation.y = ry; m.userData.sign = w; m.userData.texto = text.join(" "); m.userData.plate = h / 2; k.s.add(m); return m;
}
/** Suelo de baldosas / tablas: textura de lienzo repetida (sin coste de geometría). */
/** 24-12-2026: el lienzo era de 128 puntos para 2,5 m de suelo (2 cm por punto): en primer término las juntas salían borrosas y cada tabla
 *  medía 62 cm de ancho y cada baldosa, 1,25 m. Ahora 1024 puntos, tablas de 42 cm con su veta, sus nudos y su canto, y baldosas de 62 cm con
 *  junta y brillo en el borde. Una textura por suelo (se reutiliza al volver al mismo sitio). */
const TILES = new Map<string, HTMLCanvasElement>();
function tiles(kind: "check" | "planks" | "rug", a: string, b: string, rep: number) {
  const key = `${kind}|${a}|${b}`; let cv = TILES.get(key);
  if (!cv) {
    const S = 1024; cv = document.createElement("canvas"); cv.width = cv.height = S; TILES.set(key, cv); const c = cv.getContext("2d")!, R = (i: number) => { const v = Math.sin(i * 91.7 + 17.3) * 43758.5453; return v - Math.floor(v); };
    c.fillStyle = a; c.fillRect(0, 0, S, S);
    if (kind === "check") {
      const n = 4, q = S / n; c.fillStyle = b; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if ((i + j) % 2 === 0) c.fillRect(i * q, j * q, q, q);
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { c.fillStyle = "rgba(255,255,255,.22)"; c.fillRect(i * q + 5, j * q + 5, q - 10, 4); c.fillRect(i * q + 5, j * q + 5, 4, q - 10); c.fillStyle = "rgba(0,0,0,.07)"; c.fillRect(i * q + 5, (j + 1) * q - 8, q - 10, 4); }
      c.fillStyle = "rgba(0,0,0,.20)"; for (let i = 0; i <= n; i++) { c.fillRect(i * q - 2.5, 0, 5, S); c.fillRect(0, i * q - 2.5, S, 5); }
    } else if (kind === "planks") {
      const n = 6, q = S / n, gap = 6;
      for (let r = 0; r < n; r++) { const y = r * q, x0 = ((r * 0.382 + 0.13) % 1) * S, cut = 0.42 + 0.2 * R(r + 3);   // dos tablas por fila, al tresbolillo
        [[x0, cut * S], [x0 + cut * S, (1 - cut) * S]].forEach(([x, L], t) => { const id = r * 2 + t;
          for (const dx of [0, -S]) { c.fillStyle = R(id + 20) < 0.5 ? `rgba(0,0,0,${(0.03 + 0.07 * R(id + 40)).toFixed(3)})` : `rgba(255,255,255,${(0.02 + 0.06 * R(id + 40)).toFixed(3)})`; c.fillRect(x + dx, y, L, q); }
          for (const dx of [0, -S]) { c.save?.(); c.beginPath(); c.rect?.(x + dx + 6, y + 8, L - 12, q - 14); c.clip?.();
            for (let g = 0; g < 4; g++) { const gy = y + q * (0.16 + 0.22 * g + 0.08 * R(id * 5 + g)); c.strokeStyle = "rgba(0,0,0,.075)"; c.lineWidth = 2 + 2 * R(id * 7 + g); c.beginPath(); for (let u = 0; u <= 20; u++) { const X = x + dx + (u / 20) * L, Y = gy + 5 * Math.sin(u * 0.55 + id * 2 + g); if (!u) c.moveTo(X, Y); else c.lineTo(X, Y); } c.stroke(); }
            if (R(id + 60) < 0.45) { const kx = x + dx + L * (0.25 + 0.5 * R(id + 70)), ky = y + q * (0.35 + 0.3 * R(id + 80)); c.fillStyle = "rgba(0,0,0,.20)"; c.beginPath(); c.ellipse(kx, ky, 12, 7, 0, 0, Math.PI * 2); c.fill(); c.strokeStyle = "rgba(0,0,0,.10)"; c.lineWidth = 2.5; c.beginPath(); c.ellipse(kx, ky, 24, 14, 0, 0, Math.PI * 2); c.stroke(); }
            c.restore?.();
            c.fillStyle = "rgba(0,0,0,.34)"; c.fillRect(x + dx - gap / 2, y, gap, q); c.fillStyle = "rgba(255,255,255,.12)"; c.fillRect(x + dx + gap / 2, y, 3, q); } });
        c.fillStyle = b; c.fillRect(0, y - gap / 2, S, gap); c.fillStyle = "rgba(0,0,0,.30)"; c.fillRect(0, y - gap / 2, S, gap); if (!r) { c.fillStyle = b; c.fillRect(0, S - gap / 2, S, gap / 2); c.fillStyle = "rgba(0,0,0,.30)"; c.fillRect(0, S - gap / 2, S, gap / 2); }
        c.fillStyle = "rgba(255,255,255,.13)"; c.fillRect(0, y + gap / 2, S, 3); }
    } else { c.scale?.(8, 8); c.fillStyle = b; c.lineWidth = 10; c.strokeStyle = b; c.strokeRect(10, 10, 108, 108); c.lineWidth = 4; c.strokeRect(26, 26, 76, 76); c.beginPath(); c.arc(64, 64, 16, 0, 7); c.fill(); }
  }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return new THREE.MeshToonMaterial({ map: t, gradientMap: grad() });
}
const flat = (k: Kit, c: number, w: number, d: number, x: number, y: number, z: number, road = false) => { const m = new THREE.Mesh(groundGrid(w, d), !road && w * d >= 400 ? groundMat(c, w, d) : T(c)); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true; m.userData.plane = true; if (road) m.userData.road = true; k.s.add(m); return m; };

/** Paritorio: suelo de baldosa, pared con ventana (el río ardiendo fuera), cuna, monitor de latidos, fluorescente. */
function nursery(): Built {
  const k = new Kit(); k.light(0xffffff, 0xe8f4f0, 0xb8c8c0, 3, 9, 7, 1.6);
  flat(k, 0xffffff, 40, 30, 0, 0, -6).material = tiles("check", "#eef0ea", "#cfe3dc", 20);
  k.box(14, 10, 0.3, 0xcfe6e0, 0, 5, -3.2, 0.05);                       // pared del fondo
  k.box(14, 1.1, 0.34, 0xf4f8f6, 0, 0.55, -3.04, 0.03); k.box(14, 0.08, 0.36, 0x9ac8bc, 0, 1.12, -3.03, 0.02);   // friso y moldura
  for (let x = -6.5; x < 7; x += 0.5) k.box(0.14, 0.14, 0.05, [0xf6b8c8, 0xa8d8f0, 0xf8e08a][Math.round(x * 2 + 20) % 3], x, 1.5, -3.02, 0.05);   // cenefa infantil
  // reloj de pared, cartel de la sala, enchufes y estrellas
  const clk = k.group(-0.9, 3.4, -3.02); k.cyl(0.42, 0.42, 0.08, 0xffffff, 0, 0, 0, clk, 24).rotation.x = Math.PI / 2; k.cyl(0.46, 0.46, 0.06, 0x2a3f8a, 0, 0, -0.02, clk, 24).rotation.x = Math.PI / 2;
  const hand = k.box(0.04, 0.3, 0.02, 0x1d1d22, 0, 0.13, 0.06, 0.01, clk); const hand2 = k.box(0.05, 0.22, 0.02, 0xd6262e, 0, 0.1, 0.07, 0.01, clk);
  k.ups.push((t) => { hand.rotation.z = -t * 2; hand.position.set(0.13 * Math.sin(t * 2), 0.13 * Math.cos(t * 2), 0.06); hand2.rotation.z = -t * 0.3; hand2.position.set(0.1 * Math.sin(t * 0.3), 0.1 * Math.cos(t * 0.3), 0.07); });
  label(k, ["MATERNITY", "WARD 3"], 1.6, 0.6, "#2a3f8a", "#ffffff", -3.6, 3.3, -3.03);
  [[-4.4, 2.2], [-2.8, 2.5], [-3.6, 1.9]].forEach(([x, y], i) => label(k, ["★"], 0.35, 0.35, "#cfe6e0", ["#f8c84a", "#f6a8c0", "#8ac8f0"][i], x, y, -3.03));
  // carrito con mantas y planta en maceta
  const cart = k.group(-4.2, 0, -2.3); [-0.4, 0.4].forEach((x) => [-0.25, 0.25].forEach((z) => k.cyl(0.03, 0.03, 0.8, 0xb8bcc4, x, 0.4, z, cart, 8)));
  k.box(1.0, 0.06, 0.66, 0xd8dce2, 0, 0.8, 0, 0.02, cart); k.box(1.0, 0.06, 0.66, 0xd8dce2, 0, 0.3, 0, 0.02, cart);
  [0xf6b8c8, 0xa8d8f0, 0xffffff].forEach((c, i) => k.box(0.5, 0.1, 0.4, c, -0.15 + 0.1 * i, 0.88 + 0.1 * i, 0, 0.04, cart));
  const pot = k.group(4.4, 0, -2.5); k.cyl(0.28, 0.2, 0.5, 0xc8643a, 0, 0.25, 0, pot); k.mesh(leafShape(4, 10), 0x3f9a44, 0, 0.86, 0, 0.02, pot).scale.setScalar(0.98); k.mesh(leafShape(1, 8), 0x5cbf5a, 0.12, 1.12, 0.14, 0, pot).scale.setScalar(0.66);
  k.box(14, 0.3, 0.32, 0xa8c8c0, 0, 0.15, -3.0, 0.05);                    // zócalo
  [-5.5, 5.5].forEach((x) => k.box(0.3, 10, 8, 0xc4ddd6, x, 5, 0.8, 0.05));   // paredes laterales
  // ventana con el río ardiendo detrás
  k.box(2.8, 2.0, 0.2, 0x9a8a7a, 2.2, 2.6, -3.0, 0.06);
  label(k, [""], 2.4, 1.6, "#9fbcd2", "#000", 2.2, 2.6, -2.88);
  k.box(2.4, 0.5, 0.05, 0x6a6a3e, 2.2, 1.95, -2.86, 0.02);
  [1.4, 1.9, 2.4, 2.9].forEach((x, i) => { k.fire(x, -2.82, 0.32, i).position.y = 2.2; });
  [1.5, 2.6].forEach((x) => k.box(0.3, 0.6, 0.04, 0x6a5a5a, x, 2.75, -2.87, 0.02));
  k.box(0.08, 1.6, 0.06, 0x9a8a7a, 2.2, 2.6, -2.84, 0.02); k.box(2.4, 0.08, 0.06, 0x9a8a7a, 2.2, 2.6, -2.84, 0.02);
  // cuna con su cartel
  const crib = k.group(1.25, 0, -1.4);
  [[-0.7, -0.4], [0.7, -0.4], [-0.7, 0.4], [0.7, 0.4]].forEach(([x, z]) => k.cyl(0.04, 0.04, 0.9, 0xb8bcc4, x, 0.45, z, crib));
  k.box(1.5, 0.35, 0.9, 0xeaf6ff, 0, 0.95, 0, 0.04, crib); k.box(1.4, 0.12, 0.8, 0xbfe0ff, 0, 0.84, 0, 0.04, crib);
  for (let x = -0.65; x <= 0.65; x += 0.13) k.box(0.03, 0.4, 0.03, 0xffffff, x, 1.25, 0.44, 0.01, crib);
  k.box(1.5, 0.05, 0.05, 0xffffff, 0, 1.45, 0.44, 0.02, crib);
  label(k, ["BABY: EARL"], 0.8, 0.22, "#ffffff", "#d6262e", 1.25, 1.2, -0.94);
  // monitor de latidos con su pantalla viva
  const mon = k.group(-2.6, 0, -1.6); k.cyl(0.05, 0.05, 1.5, 0x9aa0a8, 0, 0.75, 0, mon); k.cyl(0.35, 0.35, 0.05, 0x9aa0a8, 0, 0.03, 0, mon); k.box(0.8, 0.6, 0.3, 0x2a2e36, 0, 1.75, 0, 0.06, mon);
  const cv = document.createElement("canvas"); cv.width = 256; cv.height = 160; fine(cv); const g2 = cv.getContext("2d")!; const tex = new THREE.CanvasTexture(cv);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.44), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); scr.position.set(-2.6, 1.75, -1.44); k.s.add(scr);
  k.ups.push((t) => { g2.fillStyle = "#0b1a12"; g2.fillRect(0, 0, 256, 160); g2.strokeStyle = "#3aff7a"; g2.lineWidth = 6; g2.beginPath();
    for (let x = 0; x <= 256; x += 4) { const p = ((x / 256) * 3 + t * 1.6) % 1; const y = 90 - (p > 0.45 && p < 0.5 ? 60 : p > 0.5 && p < 0.55 ? -30 : 0); x ? g2.lineTo(x, y) : g2.moveTo(x, y); }
    g2.stroke(); g2.fillStyle = "#3aff7a"; g2.font = "900 34px Montserrat, Arial"; g2.fillText(String(118 + Math.round(6 * Math.sin(t))), 170, 40); tex.needsUpdate = true; });
  // fluorescente pegado a la pared del fondo, arriba
  k.box(3.2, 0.16, 0.3, 0xffffff, -0.6, 4.6, -2.9, 0.05);
  return camera(k, "toon_nursery");
}

/** Maizal: hileras de maíz que se mecen, granero rojo, silo, molino que gira y tractor lejos. */
function corn(follow = false): Built {
  const k = new Kit(); k.light(0xfff0c8, 0xcfe6ff, 0x8a6a3a, -5, 10, 6, 2.1);
  k.ground(0xb08c4e);
  const plants: [number, number][] = [], stalk = (x: number, z: number, i: number) => { if (has("cel_look")) { plants.push([x, z]); return; }
    const g = k.group(x, 0, z); const top = k.group(0, 0, 0, g);
    k.cyl(0.04, 0.06, 2.2, 0x6a8a2a, 0, 1.1, 0, top);
    [0.45, 1.05, 1.7].forEach((y, j) => { const l = k.box(0.7, 0.04, 0.12, j % 2 ? 0x5a8a2a : 0x8ab04a, 0, y, 0, 0.02, top); l.rotation.set(0, j * 2.1 + i, j % 2 ? 0.45 : -0.45); });
    const tas = k.mesh(new THREE.ConeGeometry(0.1, 0.35, 5), 0xd8b84a, 0, 2.35, 0, 0.02, top); tas.rotation.z = 0.1;
    [0.8, 1.3].forEach((y, j) => { const l = k.box(0.6, 0.05, 0.14, 0x7aa03a, (j ? -0.25 : 0.25), y, 0, 0.02, top); l.rotation.z = j ? 0.5 : -0.5; });
    k.mesh(new THREE.CapsuleGeometry(0.07, 0.3, 4, 8), 0xf2c84a, 0.09, 1.5, 0.05, 0.02, top);
    k.ups.push((t) => { top.rotation.z = 0.06 * Math.sin(t * 2 - x * 0.4 + i); });
  };
  let i = 0;
  for (let z = -2.3; z > -9.5; z -= 1.1) for (let x = -7; x <= 7; x += 1.0) { if ((CULT && z > -6.8 && Math.abs(x) < 6.2) || (Math.abs(x - 3.4) < 1.5 && z < -4.5) || (x > 4.4 && z > -3.6) || (Math.abs(x + 4.6) < 0.8 && Math.abs(z + 3.2) < 0.8)) continue; stalk(x + 0.3 * rnd(i), z, i++); }
  if (plants.length) cornField(k, plants);   // cañas con hojas que se arquean, mazorca y penacho (25-12-2026: eran palos cruzados)
  // espantapájaros, balas de paja y valla de madera
  const sc = k.solid(k.group(-4.6, 0, -3.2), "prop"); sc.visible = !CULT; if (CULT) sc.position.set(-9, 0, -12); k.cyl(0.05, 0.05, 2.2, 0x7a5634, 0, 1.1, 0, sc); k.box(1.4, 0.06, 0.06, 0x7a5634, 0, 1.6, 0, 0.02, sc);
  k.mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.7, 8), 0x3a6ad6, 0, 1.35, 0, 0.03, sc); k.ball(0.2, 0xe8d8a8, 0, 1.95, 0, sc); k.mesh(new THREE.ConeGeometry(0.34, 0.3, 10), 0x8a6a3a, 0, 2.18, 0, 0.03, sc);
  k.ups.push((t) => { sc.rotation.z = 0.03 * Math.sin(t * 1.7); });
  [[5.4, 0.5], [6.6, 0.5], [6.0, 1.5]].forEach(([x, y]) => { const hb = k.solid(k.cyl(0.5, 0.5, 1.1, 0xe0c068, x, y, -2.5, undefined, 16), "prop"); hb.rotation.z = Math.PI / 2; });
  for (let x = -7.5; x < 7.6; x += 1.5) { const f = k.solid(k.group(x, 0, -1.7), "fence"); k.box(0.1, 0.8, 0.1, 0x8a6a3a, 0, 0.4, 0, 0.02, f); k.box(1.5, 0.07, 0.05, 0x8a6a3a, 0.75, 0.62, 0, 0.01, f); k.box(1.5, 0.07, 0.05, 0x8a6a3a, 0.75, 0.32, 0, 0.01, f); }
  // granero y silo a la derecha
  k.zone(2.2, () => {   // granero, silo, molino y tractor a tamaño real
  const barn = k.group(3.6, 0, -7);
  k.box(3, 2.4, 2.6, 0xb8322a, 0, 1.2, 0, 0.08, barn);
  const sh = new THREE.Shape(); sh.moveTo(-1.7, 0); sh.lineTo(0, 1.3); sh.lineTo(1.7, 0); sh.lineTo(-1.7, 0);
  const rg = new THREE.ExtrudeGeometry(sh, { depth: 2.8, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 }); rg.translate(0, 0, -1.4); k.mesh(rg, 0x8a2a22, 0, 2.4, 0, 0.03, barn);
  k.box(1.1, 1.4, 0.08, 0xffffff, 0, 0.7, 1.32, 0.03, barn);
  k.cyl(0.8, 0.8, 4.2, 0xc8ccd2, 2.4, 2.1, -0.2, barn); k.mesh(new THREE.SphereGeometry(0.82, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), 0x9aa0a8, 2.4, 4.2, -0.2, 0.03, barn);
  // molino
  const mill = k.group(-4.5, 0, -6);
  k.cyl(0.1, 0.22, 4.4, 0x8a8e96, 0, 2.2, 0, mill);
  const rot = k.group(0, 4.4, 0.25, mill);
  for (let b = 0; b < 8; b++) { const bl = k.box(0.9, 0.18, 0.04, 0xd8dce2, 0.5, 0, 0, 0.02, k.group(0, 0, 0, rot)); bl.parent!.rotation.z = (b / 8) * Math.PI * 2; }
  k.ball(0.14, 0x2a2a2e, 0, 0, 0.05, rot);
  k.ups.push((t) => { rot.rotation.z = t * 2; });
  // tractor lejos
  const tr = k.group(0, 0, -11); k.box(1.4, 0.7, 1.0, 0x3a8a3a, 0, 0.9, 0, 0.12, tr); k.box(0.7, 0.7, 0.9, 0x3a8a3a, -0.4, 1.6, 0, 0.1, tr);
  [[-0.5, 0.55, 0.55], [0.6, 0.35, 0.35]].forEach(([x, r]) => { [-0.55, 0.55].forEach((z) => { const w = k.cyl(r, r, 0.25, 0x2a2a2e, x, r, z, tr, 14); w.rotation.x = Math.PI / 2; }); });
  k.ups.push((t) => { tr.position.x = ((t * 1.2) % 24) - 12; });
  });
  if (follow) {   // el coche eléctrico de Earl le sigue despacio por el camino del maizal
    flat(k, 0x9a7a4a, 400, 2.4, 0, 0.015, -0.4);
    const ev = k.car(0xf4f4f4, -8, -0.4, 0); k.box(2.0, 0.05, 1.5, 0x1d1d22, -0.2, 1.47, 0, 0.02, ev.body);
    k.ups.push((t) => { ev.g.position.x = -4.6 + Math.min(t, 6) * 0.9; ev.wheels.forEach((w) => (w.rotation.y = Math.min(t, 6) * 3)); });
  }
  // secta del «Bless you» en el maizal (11-12-2026): multitud, templo de maíz o solo las túnicas que dejaron al irse
  if (CULT) {
    const rows = CULT === "temple" ? [-2.6, -3.7] : [-2.6, -3.7, -4.8, -5.9];
    rows.forEach((z, r) => { for (let x = -4.6 + (r % 2) * 0.6; x <= 4.4; x += 1.2) {
      if (CULT === "left") { const robe = k.mesh(new THREE.ConeGeometry(0.42, 0.22, 12), 0x4a2a6a, x + 0.2 * rnd(r * 9 + x), 0.11, z, 0.02); robe.scale.set(1, 1, 0.7); robe.userData.decor = true; }
      else k.cultist(x + 0.15 * rnd(r * 7 + x * 3), z, r * 10 + Math.round(x * 3));
    } });
    if (CULT === "temple") {   // templo escalonado de mazorcas con la cara de Earl
      const tp = k.solid(k.group(0, 0, -6.2), "building");
      [[4.4, 3.2, 0.5], [3.2, 2.4, 1.5], [2.0, 1.6, 2.5]].forEach(([w, d, y], j) => { k.box(w, 1.0, d, j % 2 ? 0xe8b830 : 0xf2c84a, 0, y, 0, 0.06, tp);
        for (let x = -w / 2 + 0.25; x < w / 2; x += 0.35) k.box(0.18, 0.8, 0.05, 0x6a9a2a, x, y, d / 2 + 0.02, 0.02, tp); });
      k.cyl(0.32, 0.38, 1.6, 0xf2c84a, 0, 3.8, 0, tp, 14); k.mesh(new THREE.ConeGeometry(0.3, 0.5, 14), 0xf2c84a, 0, 4.85, 0, 0.03, tp);
      [-1, 1].forEach((sx) => { const lf = k.box(0.5, 1.3, 0.05, 0x5a9a2a, sx * 0.32, 3.6, 0.15, 0.02, tp); lf.rotation.z = sx * 0.35; });
      const ban = label(k, ["EARL"], 1.6, 0.6, "#4a2a6a", "#f2c84a", 0, 0, 0); ban.removeFromParent(); ban.position.set(0, 2.5, 0.83); tp.add(ban); k.focus = ban;
    }
  }
  return camera(k, follow ? "toon_cornroad" : "toon_corn");
}

/** Aeropuerto: pista, terminal acristalada, torre con radar que gira y un avión que despega. */
function airport(): Built {
  const k = new Kit(); k.light();
  k.ground(0x8fbf6a);
  flat(k, 0x55585f, 80, 5, 0, 0.01, -3.5);
  for (let x = -20; x < 20; x += 3) flat(k, 0xffffff, 1.6, 0.18, x, 0.02, -3.5);
  flat(k, 0x6a6e76, 80, 2.4, 0, 0.012, -0.4);
  // terminal
  k.zone(3, () => {   // terminal y torre a tamaño real
  k.box(16, 2.6, 2.6, 0xdde2e8, 0, 1.3, -9, 0.08);
  k.box(16.4, 0.3, 3.0, 0xc8ccd2, 0, 2.75, -9, 0.06);
  for (let x = -7; x <= 7; x += 1.4) k.box(1.1, 1.2, 0.06, 0x8fcff8, x, 1.4, -7.68, 0.03);
  label(k, ["CLEVELAND · DEPARTURES"], 5, 0.44, "#dde2e8", "#1d1d22", 0, 2.12, -7.68);
  // torre de control
  const tw = k.group(6.5, 0, -10); k.cyl(0.5, 0.6, 6, 0xc8ccd2, 0, 3, 0, tw); k.cyl(1.3, 1.0, 1.0, 0x8fcff8, 0, 6.5, 0, tw); k.cyl(1.4, 1.4, 0.2, 0x5a5e66, 0, 7.1, 0, tw);
  const rad = k.group(0, 7.3, 0, tw); k.box(1.4, 0.3, 0.1, 0xe8e8e8, 0, 0.2, 0, 0.05, rad); k.cyl(0.05, 0.05, 0.3, 0x5a5e66, 0, 0, 0, rad);
  k.ups.push((t) => { rad.rotation.y = t * 2.5; });
  });
  // avión que despega (vuela de verdad: air)
  k.zone(7, () => {   // avión de pasajeros a tamaño real (~35 m)
  const pl = k.group(0, 0, -5); pl.userData.air = true;
  k.mesh(new THREE.CapsuleGeometry(0.5, 4.5, 6, 14), 0xffffff, 0, 0, 0, 0.035, pl).rotation.z = Math.PI / 2;
  k.box(1.4, 0.08, 6, 0x2a6ad6, -0.2, -0.1, 0, 0.04, pl); k.box(0.8, 1.2, 0.08, 0x2a6ad6, -2.4, 0.7, 0, 0.04, pl); k.box(0.6, 0.06, 2, 0x2a6ad6, -2.4, 0.1, 0, 0.03, pl);
  for (let x = -1.6; x <= 1.8; x += 0.45) k.ball(0.09, 0x9ad6ff, x, 0.15, 0.48, pl);
  k.ups.push((t) => { const p = (t * 0.16) % 1; pl.position.set(-14 + 30 * p, 0.6 + Math.max(0, p - 0.35) * 14, -5 - 4 * p); pl.rotation.z = p > 0.35 ? 0.18 : 0; });
  });
  // manga de viento
  const ws = k.group(-6.5, 0, -1.9); k.cyl(0.04, 0.05, 3.2, 0xb8bcc4, 0, 1.6, 0, ws);
  const sock = k.mesh(new THREE.CylinderGeometry(0.18, 0.08, 1.0, 10, 1, true), 0xff7a1a, 0, 0, 0, 0.02); sock.removeFromParent(); sock.rotation.z = Math.PI / 2; sock.position.set(0.55, 3.1, 0); ws.add(sock);
  k.ups.push((t) => { sock.rotation.y = 0.25 * Math.sin(t * 1.3); sock.rotation.x = 0.1 * Math.sin(t * 2.7); });
  // tractor de equipajes
  const bt = k.car(0xf1c40f, 0, -2.6, 0, true); bt.g.scale.setScalar(0.8);
  k.ups.push((t) => { bt.g.position.x = ((t * 2.2) % 26) - 13; bt.wheels.forEach((w) => (w.rotation.y = t * 7)); });
  // luces de pista
  const lights = [...Array(14)].map((_, i) => k.cyl(0.08, 0.1, 0.15, 0x2a6a3a, -13 + i * 2, 0.075, -1.8));
  k.ups.push((t) => lights.forEach((l, i) => { l.material = T(Math.sin(t * 6 - i) > 0.3 ? 0x3aff7a : 0x2a6a3a, Math.sin(t * 6 - i) > 0.3 ? 0.8 : 0); }));
  return camera(k, "toon_airport");
}

/** Casa Blanca: edificio con columnas y frontón, fuente con agua, césped y valla negra (detrás del personaje). */
function whitehouse(): Built {
  const k = new Kit(); k.light();
  k.ground(0x74c456);
  // Casa Blanca a tamaño real (~50 m de fachada) y LEJOS, al final de la pradera (24-12-2026: a 36 m en vertical solo se veían las columnas):
  // pórtico con frontón, dos plantas de ventanas, balaustrada en el tejado, bandera y arboleda a los lados
  k.zone(3.3, () => {
  const wh = k.group(0, 0, -29), WH = 0xfbfbf6, SH2 = 0xe6e6de;
  k.box(12.4, 4.2, 3.4, WH, 0, 2.1, 0, 0.05, wh); k.box(12.8, 0.28, 3.8, SH2, 0, 4.25, 0, 0.04, wh); k.box(12.6, 0.16, 3.6, WH, 0, 2.2, 0.02, 0.03, wh);
  for (let x = -6.1; x <= 6.11; x += 0.32) k.box(0.1, 0.34, 0.1, WH, x, 4.56, 1.75, 0.02, wh); k.box(12.5, 0.08, 0.16, SH2, 0, 4.76, 1.75, 0.02, wh);   // balaustrada
  k.box(5.0, 0.36, 2.2, SH2, 0, 0.18, 2.4, 0.04, wh); k.box(4.4, 0.18, 0.6, WH, 0, 0.09, 3.7, 0.03, wh);   // zócalo y escalones
  for (let i = 0; i < 6; i++) { const cx = -2 + i * 0.8; k.cyl(0.17, 0.2, 3.5, 0xffffff, cx, 2.1, 3.1, wh, 18); k.box(0.52, 0.14, 0.52, SH2, cx, 3.9, 3.1, 0.03, wh); k.box(0.5, 0.12, 0.5, SH2, cx, 0.42, 3.1, 0.03, wh); }
  k.box(5.1, 0.42, 2.3, WH, 0, 4.18, 2.4, 0.04, wh); k.box(5.3, 0.12, 2.5, SH2, 0, 4.44, 2.4, 0.03, wh);
  const sh = new THREE.Shape(); sh.moveTo(-2.7, 0); sh.lineTo(0, 1.15); sh.lineTo(2.7, 0); sh.lineTo(-2.7, 0);
  k.mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.6, bevelEnabled: false }), WH, 0, 4.5, 2.95, 0.03, wh); k.cyl(0.26, 0.26, 0.06, 0xf2c84a, 0, 4.92, 3.58, wh, 20).rotation.x = Math.PI / 2;
  [-5.4, -4.4, -3.4, 3.4, 4.4, 5.4].forEach((x) => [1.15, 3.1].forEach((y) => { k.box(0.6, 1.02, 0.08, WH, x, y, 1.72, 0.03, wh); k.box(0.46, 0.86, 0.06, 0x6fa8d0, x, y, 1.76, 0.02, wh); k.box(0.05, 0.86, 0.08, WH, x, y, 1.77, 0.01, wh); }));
  [-1.6, -0.8, 0.8, 1.6].forEach((x) => [1.3, 3.1].forEach((y) => k.box(0.4, 0.9, 0.06, 0x6fa8d0, x, y, 1.74, 0.02, wh))); k.box(0.62, 1.5, 0.08, 0x7a4a2a, 0, 1.12, 1.74, 0.03, wh);
  k.box(1.6, 0.9, 1.4, WH, 0, 4.8, 0, 0.04, wh); k.cyl(0.03, 0.03, 2.3, 0x9a9ea6, 0, 6.3, 0, wh, 8);
  const fl = k.group(0, 7.0, 0, wh); fl.userData.air = true; const cloth = k.box(1.35, 0.8, 0.03, 0xd6262e, 0.7, 0, 0, 0.01, fl); void cloth; [-0.28, -0.14, 0, 0.14, 0.28].forEach((y, i) => { if (i % 2) k.box(1.36, 0.07, 0.04, 0xffffff, 0.7, y, 0, 0.004, fl); }); k.box(0.58, 0.42, 0.05, 0x2a3f8a, 0.32, 0.19, 0, 0.005, fl);
  k.ups.push((t) => { fl.rotation.y = 0.22 * Math.sin(t * 1.7); });
  [-9.6, -8.2, 8.3, 9.8].forEach((x, i) => k.tree(x, -28 + (i % 2) * 1.4, 1.15, 0x3f8a3a, i));
  });
  // césped a franjas, seto y paseo que llevan la vista hasta la puerta
  for (let i = 0; i < 9; i++) if (i % 2) flat(k, 0x68b84c, 70, 7, 0, 0.006, -12 - i * 8);
  flat(k, 0xd8cdb4, 4.4, 66, 0, 0.012, -48); [-1, 1].forEach((s) => { for (let q = 0; q < 6; q++) k.bush(s * 4.6, -18 - q * 10, 1.4, 0x3f8a3a, q); });
  // fuente
  const f = k.group(-3.2, 0, -3); k.cyl(1.4, 1.5, 0.4, 0xe8e8e8, 0, 0.2, 0, f); k.cyl(1.2, 1.2, 0.05, 0x7ac8f0, 0, 0.41, 0, f); k.cyl(0.12, 0.16, 1.1, 0xe8e8e8, 0, 0.75, 0, f);
  const drops = [...Array(6)].map(() => { const d = k.ball(0.07, 0xbfe6ff, 0, 0, 0); d.userData.air = true; return d; });
  k.ups.push((t) => drops.forEach((d, i) => { const p = (t * 1.2 + i / 6) % 1, a = (i / 6) * Math.PI * 2; d.position.set(-3.2 + Math.cos(a) * 0.9 * p, 1.3 + 1.2 * p - 2.2 * p * p, -3 + Math.sin(a) * 0.9 * p); }));
  [-7.5, -4.5, 4.5, 7.5].forEach((x, j) => { flat(k, 0x6a4a2a, 2.4, 0.8, x, 0.012, -2.0); [-0.8, -0.3, 0.2, 0.7].forEach((fx, q) => k.ball(0.14, [0xd6262e, 0xffffff, 0x2a6ad6][(j + q) % 3], x + fx, 0.14, -2.0)); });
  [-10, -6, 6, 10].forEach((x, j) => k.bush(x, -2.6, 1.2, 0x3f8a3a, j));
  if (CULT === "lawn") [-2.4, -4.0].forEach((z, r) => [-1.0, 0.2, 1.4, 2.6, 3.8, 7.9].forEach((x, j) => { if (r === 1 && j === 5) return; k.cultist(x + r * 0.6, z, r * 20 + j, 0.25); }));
  if (BOT === "army" || BOT === "ask" || BOT === "study") vacuumArmy(k, [-4.3, -3.85, -3.4, -2.95, -2.5, -2.05, -1.6, -1.15, -0.7, -0.25, 0.2, 0.65, 2.6, 3.05, 3.5, 3.95, 4.4], [-0.7]);   // junto a Earl, detrás de él (lejos no se verían: 34 cm)
  if (BOT === "ask" || BOT === "study") lectern(k, CAMS.toon_whitehouse);
  if (BOT === "army") { const eye = k.group(-0.25, 0.22, -0.7); eye.rotation.y = 1.15; eye.userData.air = true; k.focus = eye; }   // plano bajo del ejército
  // valla negra entre la fuente y el personaje
  for (let x = -12; x <= 12; x += 0.35) { k.box(0.06, 1.4, 0.06, 0x1d1d22, x, 0.7, -1.2, 0.01); k.mesh(new THREE.ConeGeometry(0.06, 0.15, 6), 0xc8a24a, x, 1.47, -1.2, 0); }
  k.box(24.5, 0.08, 0.06, 0x1d1d22, 0, 1.25, -1.2, 0.01); k.box(24.5, 0.08, 0.06, 0x1d1d22, 0, 0.25, -1.2, 0.01);
  return camera(k, "toon_whitehouse");
}

/** Plataforma de lanzamiento junto al mar: torre roja de servicio, foco, vapor y luz que parpadea. */
function launch(liftoff = false): Built {
  const k = new Kit(); k.light(0xffe2c0, 0xbfd8ff, 0x9a8a6a, -6, 8, 6, 2.0);
  k.ground(0xd0c0a0);
  k.zone(4, () => {   // torre de lanzamiento y cohete a tamaño real
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(80, 20, 40, 8), T(0x3fa9e6)); sea.rotation.x = -Math.PI / 2; sea.position.set(0, 0.03, -24); sea.userData.plane = true; k.s.add(sea);
  const sb = sea.geometry.attributes.position.array.slice() as Float32Array;
  k.ups.push((t) => { const p = sea.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.08 * Math.sin(t * 1.8 + sb[i * 3] * 0.6 + sb[i * 3 + 1])); p.needsUpdate = true; });
  k.box(9, 0.6, 7, 0x8a8e96, 0.6, 0.3, -7, 0.06);
  const tw = k.group(1.6, 0.6, -8);
  for (let y = 0; y < 10; y += 1.0) { k.box(1.2, 1.0, 1.2, 0xd6262e, 0, y + 0.5, 0, 0.03, tw); }
  [3, 6, 8.5].forEach((y) => k.box(2.2, 0.15, 0.5, 0x5a5e66, -1.6, y, 0, 0.03, tw));
  const beacon = k.ball(0.2, 0x7a1a1a, 0, 10.2, 0, tw);
  k.ups.push((t) => { beacon.material = T(Math.sin(t * 4) > 0 ? 0xff3a3a : 0x7a1a1a, Math.sin(t * 4) > 0 ? 0.9 : 0); });
  const lamp = k.group(-4.5, 0, -4); k.cyl(0.08, 0.1, 4.5, 0x8a8e96, 0, 2.25, 0, lamp); k.box(1.0, 0.4, 0.4, 0xe8e8e8, 0, 4.6, 0.1, 0.05, lamp);
  k.smoke(1.8, 0.8, -6, 0xffffff, 0); k.smoke(1.0, 0.8, -6.5, 0xffffff, 2);
  rocket(k, -0.8, 0.6, -6.6, liftoff);
  });
  return camera(k, liftoff ? "toon_liftoff" : "toon_launch");
}

/** Cohete de dibujos «BYE OHIO». Con `fly`, despega: sube acelerando con su llama y una nube de vapor abajo. */
function rocket(k: Kit, x: number, y: number, z: number, fly: boolean) {
  const r = k.group(x, y - 0.15, z); if (fly) r.userData.air = true;   // la base del cohete apoyada en la plataforma
  k.mesh(new THREE.CapsuleGeometry(0.55, 3.2, 8, 20), 0xf4f4f4, 0, 2.3, 0, 0.035, r);
  k.mesh(new THREE.ConeGeometry(0.56, 1.1, 20), 0xd6262e, 0, 4.6, 0, 0.035, r);
  k.cyl(0.57, 0.57, 0.3, 0x2a3f8a, 0, 1.4, 0, r);
  [0, 1, 2].forEach((i) => { const f = k.box(0.1, 0.9, 0.7, 0xd6262e, 0, 0.75, 0, 0.03, k.group(0, 0, 0, r)); f.parent!.rotation.y = (i / 3) * Math.PI * 2; f.position.x = 0.55; });
  k.ball(0.22, 0x9ad6ff, 0, 3.4, 0.5, r).scale.z = 0.3;
  label(k, TIP ? ["TIP", "30%?"] : ["BYE", "OHIO"], 0.7, 0.6, "#f4f4f4", "#d6262e", x, y + 2.5, z + 0.56).userData.air = true;
  if (!fly) return;
  const flame = k.mesh(new THREE.ConeGeometry(0.45, 1.6, 14), 0xff8a1a, 0, -0.3, 0, 0.03, r, 0.9); flame.rotation.x = Math.PI;
  const lab = k.s.children[k.s.children.length - 1];
  k.ups.push((t) => { const h = Math.max(0, t - 0.6); r.position.y = y - 0.15 + 4 * h * h; lab.position.y = y + 2.5 + 4 * h * h; flame.scale.set(1, 1 + 0.3 * Math.sin(t * 30), 1); });
  k.smoke(x, y + 0.2, z + 0.6, 0xffffff, 1); k.smoke(x - 0.8, y + 0.2, z + 0.4, 0xffffff, 3); k.smoke(x + 0.8, y + 0.2, z + 0.4, 0xffffff, 4);
}

/** Salón de Earl: papel pintado, ventana con el atardecer, sofá, tele que parpadea, lámpara y latas en la alfombra. */
function living(): Built {
  const k = new Kit(); k.light(0xffe0b0, 0xf0d8b0, 0x7a5a3a, 4, 9, 6, 1.6);
  flat(k, 0xffffff, 40, 30, 0, 0, -6).material = tiles("planks", "#9a744a", "#7a5634", 14);
  const wp = k.box(14, 10, 0.3, 0xd8c49a, 0, 5, -3.2, 0.05);
  for (let x = -6.6; x < 7; x += 0.6) k.box(0.18, 8.6, 0.02, 0xcbb689, x, 5.5, -3.04, 0.01);                 // papel pintado a rayas
  const rail = k.box(14, 0.1, 0.36, 0x8a6a3a, 0, 1.2, -3.02, 0.02); void wp;
  // estantería con trofeos de pesca, reloj de cuco, mesita con lámpara y planta
  // La trasera deja 2 cm hasta el rodapié y el lateral 7,5 cm hasta el brazo del sofá.
  const sh = has("clay_depth") ? k.group(0, 0, -2.63) : k.group(-0.3, 0, -2.85), drawn = has("cel_look"); if (drawn) bookshelf(k, sh, 1.2, 2.0, 0x875731, 5);   // la de libros de verdad (26-12-2026: eran cinco cápsulas de colores)
  if (drawn) void 0; else if (has("clay_depth")) {
    // Fondo y costados separados para que los libros se vean desde el sofá.
    k.box(1.2, 2, 0.05, 0x553826, 0, 1, -0.155, 0.02, sh);
    for (const side of [-1, 1]) k.box(0.06, 2, 0.31, 0x875731, side * 0.57, 1, 0.025, 0.02, sh);
    k.box(1.08, 0.06, 0.31, 0x79502c, 0, 0.03, 0.025, 0.02, sh);
    for (let i = 0; i < 6; i++) {
      const h = 0.27 + 0.035 * (i % 4);
      k.box(0.114, h, 0.21, [0x367787, 0xd2523a, 0xedb449][i%3], -0.45 + i * 0.126, 0.06 + h/2, 0.04, 0.009, sh);
    }
  } else k.box(1.2, 2.0, 0.36, 0x7a5634, 0, 1.0, 0, 0.04, sh);
  if (!drawn) [0.5, 1.1, 1.7].forEach((y) => k.box(has("clay_depth") ? 1.08 : 1.1, 0.05, has("clay_depth") ? 0.30 : 0.34, 0x5a3a1a, 0, y, 0.02, 0.01, sh));
  if (!drawn) [[-0.35, 0.53, 0xf2c84a], [0.05, 0.53, 0xd6262e], [0.3, 1.13, 0x2a6ad6], [-0.3, 1.13, 0x3f9a44], [0.2, 1.73, 0xf2c84a]].forEach(([x, y, c]) => k.box(0.18, 0.3, 0.2, c, x, y + (has("clay_depth") ? 0.145 : 0.15), 0.04, 0.04, sh));
  const st = k.group(3.9, 0, -2.6); k.box(0.7, 0.6, 0.5, 0x7a5634, 0, 0.3, 0, 0.04, st); k.cyl(0.12, 0.16, 0.08, 0x1d1d22, 0, 0.64, 0, st); k.cyl(0.02, 0.02, 0.4, 0x1d1d22, 0, 0.86, 0, st); k.cyl(0.14, 0.24, 0.26, 0xf2e2a8, 0, 1.12, 0, st);
  const pl = k.group(-4.7, 0, -2.5); k.cyl(0.26, 0.2, 0.46, 0x8a5a32, 0, 0.23, 0, pl); [[0, 0.95], [0.2, 1.25], [-0.2, 1.2]].forEach(([x, y]) => leafBall(k, 0.32, y > 1 ? 0x4aa84e : 0x3f9a44, x, y, y > 1 ? 0.06 : 0, pl, Math.round(x * 5)));
  const skirting = k.box(14, 0.4, 0.34, 0xa8884a, 0, 0.2, -3.0, 0.05);
  [-5.5, 5.5].forEach((x) => k.box(0.3, 10, 8, 0xcbb689, x, 5, 0.8, 0.05));
  k.box(2.4, 1.8, 0.2, 0x7a5a3a, -2.6, 2.7, -3.0, 0.06); const art = label(k, [""], 2.1, 1.5, "#ff9a5a", "#000", -2.6, 2.7, -2.88);
  if (has("clay_depth")) art.material = sunsetPrint();
  k.ball(0.35, 0xffe46b, -2.4, 2.8, -2.84).scale.z = 0.1;
  k.box(0.9, 0.7, 0.06, 0x7a5a3a, 1.2, 1.85, -3.02, 0.03); label(k, ["🦅"], 0.75, 0.55, "#8fd3ff", "#5a3a1a", 1.2, 1.85, -2.98);
  flat(k, 0xffffff, 4, 2.2, -0.8, 0.01, -0.6).material = tiles("rug", "#a83a2a", "#f2c84a", 1);
  // sofá
  const so = k.group(-2.4, 0, -2.0); k.box(3, 0.6, 1.1, 0x6a8a4a, 0, 0.3, 0, 0.18, so); k.box(3, 0.9, 0.35, 0x5a7a3a, 0, 1.0, -0.4, 0.15, so);
  [-1.55, 1.55].forEach((x) => k.box(0.35, 0.8, 1.1, 0x5a7a3a, x, 0.4, 0, 0.15, so));
  if (has("clay_depth")) {
    k.solid(rail, "moldura"); k.solid(skirting, "rodapié");
    k.solid(sh, "estantería"); k.solid(so, "sofá");
  }
  // tele con imagen que parpadea
  const tv = k.group(2.3, 0, -2.2); k.box(1.6, 0.6, 0.6, 0x3a3e46, 0, 0.3, 0, 0.05, tv); k.box(1.6, 1.2, 0.7, 0x5a5e66, 0, 1.2, 0, 0.1, tv);
  const tc = document.createElement("canvas"); tc.width = 256; tc.height = 180; const tg = tc.getContext("2d")!; const tt = new THREE.CanvasTexture(tc);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.9), new THREE.MeshBasicMaterial({ map: tt, toneMapped: false })); scr.position.set(2.3, 1.2, -1.84); k.s.add(scr);
  k.ups.push((t) => { const f = 0.7 + 0.3 * Math.sin(t * 9) * Math.sin(t * 2.3); tg.fillStyle = `rgb(${Math.round(150 * f)},${Math.round(200 * f)},${Math.round(240 * f)})`; tg.fillRect(0, 0, 256, 180);
    tg.fillStyle = "#d6262e"; tg.font = "900 30px Montserrat, Arial"; tg.textAlign = "center"; tg.fillText("MONSTER", 128, 80); tg.fillText("TRUCKS", 128, 116);
    tg.fillStyle = "rgba(255,255,255,.25)"; for (let i = 0; i < 6; i++) tg.fillRect(0, (i * 30 + t * 200) % 180, 256, 4); tt.needsUpdate = true; });
  // lámpara de pie y latas
  const lp = k.group(4.6, 0, -2.6); k.cyl(0.25, 0.3, 0.08, 0x1d1d22, 0, 0.04, 0, lp); k.cyl(0.03, 0.03, 2.6, 0x1d1d22, 0, 1.3, 0, lp); k.cyl(0.25, 0.4, 0.45, 0xf2e2a8, 0, 2.7, 0, lp);
  [[-0.3, 0], [0.1, 0.3]].forEach(([x, z]) => k.cyl(0.07, 0.07, 0.2, 0xc9d3dc, x + 1.6, 0.1, z - 1.0));
  const lying = k.cyl(0.07, 0.07, 0.2, 0xc9d3dc, 1.4, 0.07, -0.7); lying.rotation.z = Math.PI / 2;
  if (BOT) {   // vídeo del CAPTCHA: mesa con el ordenador; en «robot», tres aspiradoras dando vueltas detrás de Earl
    botDesk(k);
    if (BOT === "robot") { const vs = [0, 1, 2, 3].map((i) => k.vacuum(-1.2, 0.0, i)); k.ups.push((t) => vs.forEach((v, i) => { const a = t * 0.9 + (i * Math.PI) / 2; v.position.set(-1.2 + 0.6 * Math.cos(a), 0, -0.25 + 0.35 * Math.sin(a)); v.rotation.y = -a; })); }
  }
  return camera(k, "toon_living");
}

/** Carretera hacia el horizonte (dos carriles en el mismo sentido, 3,7 m cada uno, con arcenes), cartel «WELCOME TO OHIO» fuera
 *  de la calzada, postes con cables, granja y árboles. Los coches vienen de detrás de la cámara y se alejan (nunca de frente). */
function highway(): Built {
  const k = new Kit(); k.light();
  k.ground(0x80c25c);
  const RX = 7.0, RW = 7.4, Z0 = 20, LEN = 320, zc = Z0 - LEN / 2;
  flat(k, 0x4a4e56, RW, LEN, RX, 0.01, zc, true);
  [RX - RW / 2 - 0.6, RX + RW / 2 + 0.6].forEach((x) => flat(k, 0xa8a294, 1.2, LEN, x, 0.008, zc, true));   // arcenes de grava
  flat(k, 0xffd23a, 0.14, LEN, RX - RW / 2 + 0.25, 0.02, zc); flat(k, 0xffffff, 0.14, LEN, RX + RW / 2 - 0.25, 0.02, zc);
  for (let z = Z0; z > Z0 - LEN; z -= 9) flat(k, 0xffffff, 0.14, 3, RX, 0.02, z);                          // discontinua entre carriles
  for (let z = -4; z > -120; z -= 16) [RX - RW / 2 - 1.5, RX + RW / 2 + 1.5].forEach((x) => { const p = k.solid(k.group(x, 0, z), "post"); k.box(0.12, 1.0, 0.12, 0xffffff, 0, 0.5, 0, 0.02, p); k.box(0.13, 0.12, 0.13, 0xff8a1a, 0, 0.85, 0, 0.02, p); });
  // postes de teléfono (10 m) con cables, a la izquierda, detrás del personaje
  const poles: THREE.Vector3[] = [];
  for (let z = -8; z > -150; z -= 22) { const x = -4.5; const p = k.solid(k.group(x, 0, z), "pole"); k.cyl(0.14, 0.18, 9, 0x7a5a3a, 0, 4.5, 0, p, 10); k.box(2.4, 0.16, 0.16, 0x7a5a3a, 0, 8.4, 0, 0.03, p); [-1, 1].forEach((s) => k.cyl(0.06, 0.06, 0.2, 0x4a8a6a, s, 8.6, 0, p, 6)); poles.push(new THREE.Vector3(x, 8.7, z)); }
  for (let i = 0; i + 1 < poles.length; i++) [-1, 1].forEach((s) => { const a = poles[i].clone().setX(poles[i].x + s), b = poles[i + 1].clone().setX(poles[i + 1].x + s), m = a.clone().lerp(b, 0.5).setY(a.y - 1.1);
    const wire = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, m, b), 12, 0.025, 4), T(0x2a2a2e)); wire.userData.air = true; k.s.add(wire); });
  // cartel de bienvenida (4,4 × 2,6 m) en el césped, a la derecha del arcén
  const SX = RX + RW / 2 + 1.2 + 4.4, SZ = -42;
  const sg = k.solid(k.group(SX, 0, SZ), "sign"); sg.rotation.y = -0.35; [-2.2, 2.2].forEach((x) => k.cyl(0.12, 0.12, 6.2, 0x8a8e96, x, 3.1, 0, sg));
  k.box(6.2, 3.8, 0.14, 0xffffff, 0, 4.4, 0, 0.08, sg); k.box(6.0, 3.6, 0.16, 0x2f7a3a, 0, 4.4, 0, 0.06, sg);
  const lb = CULT === "board" ? label(k, ["BLESSED", "BE EARL"], 5.6, 3.2, "#4a2a6a", "#f2c84a", 0, 0, 0) : label(k, ["WELCOME TO", "OHIO"], 5.6, 3.2, "#2f7a3a", "#ffffff", 0, 0, 0); lb.removeFromParent(); lb.position.set(0, 4.4, 0.09); sg.add(lb); if (CULT === "board") k.focus = lb;
  [[3.9, 1.2, 0x6aae4a], [-1.0, 2.4, 0x5a9e3a]].forEach(([dx, dz, c]) => k.bush(SX + dx, SZ + dz, 1.2, c, 1));
  k.zone(2.2, () => {   // granja lejana a tamaño real
    const barn = k.solid(k.group(-12, 0, -40), "building");
    k.box(4, 2.6, 3, 0xb8322a, 0, 1.3, 0, 0.08, barn);
    const sh = new THREE.Shape(); sh.moveTo(-2.2, 0); sh.lineTo(0, 1.4); sh.lineTo(2.2, 0); sh.lineTo(-2.2, 0);
    const rg = new THREE.ExtrudeGeometry(sh, { depth: 3.2, bevelEnabled: false }); rg.translate(0, 0, -1.6); k.mesh(rg, 0x6a2a22, 0, 2.6, 0, 0.03, barn);
    k.box(1.2, 1.6, 0.06, 0xffffff, 0, 0.8, 1.52, 0.03, barn);
    k.cyl(0.9, 0.9, 4.6, 0xc8ccd2, 3.2, 2.3, -0.4, barn); k.mesh(new THREE.SphereGeometry(0.92, 18, 9, 0, Math.PI * 2, 0, Math.PI / 2), 0x9aa0a8, 3.2, 4.6, -0.4, 0.03, barn);
    for (let x = -9; x < -2; x += 1.6) { const f = k.solid(k.group(x, 0, -34), "fence"); k.box(0.12, 0.6, 0.12, 0xe8e0d0, 0, 0.3, 0, 0.02, f); k.box(1.6, 0.08, 0.06, 0xe8e0d0, 0.8, 0.45, 0, 0.01, f); }
  });
  [[-9, -16, 1.3], [-14, -24, 1.7], [-7, -55, 1.5], [24, -40, 1.6], [20, -70, 1.9], [-20, -70, 1.4], [28, -18, 1.5]].forEach(([x, z, s], i) => k.tree(x, z, s * 1.6, [0x4caf50, 0x43a047, 0x5cbf5a][i % 3], i));
  [[-3, -12], [-8, -9], [13.8, -14], [15, -36]].forEach(([x, z], i) => k.bush(x, z, 1.1, 0x3f9a44, i));
  // tráfico: dos carriles en el mismo sentido; cada carril a velocidad propia (nunca se alcanzan), salen de detrás de la cámara
  const lanes = [RX - RW / 4, RX + RW / 4], loop = 260;
  const cars = [[0, 0xd6262e, 0, 8], [1, 0x2a6ad6, 0.3, 12], [0, 0xf1c40f, 0.55, 8], [1, 0xf4f4f4, 0.8, 12]].map(([l, c, ph, v]) => ({ c: k.car(c, lanes[l], 0, Math.PI / 2, c === 0x2a6ad6), ph, v }));
  k.ups.push((t) => cars.forEach(({ c, ph, v }) => { c.g.position.z = 14 - ((t * v + ph * loop) % loop); c.body.position.y = 0.015 * Math.sin(t * 17 + ph * 9); c.wheels.forEach((w) => (w.rotation.y = -t * v / 0.36)); }));
  return camera(k, "toon_highway");
}

/** Bosque de pinos con varias filas, troncos caídos y hojas que caen. */
function forest(): Built {
  const k = new Kit(); k.light(0xfff4d8, 0xcfe8ff, 0x3f6a2a, 4, 10, 4, 2.0);
  k.ground(0x6aae4a);
  let i = 0;
  k.zone(2.2, () => {   // pinos a tamaño real
  for (let z = -4; z > -17; z -= 2.2) for (let x = -9; x <= 9; x += 2.4) { const xx = x + 1.2 * rnd(i) + (z % 2 ? 1 : 0); if (Math.abs(xx) < 1.6 && z > -6) { i++; continue; } k.pine(xx, z + rnd(i + 3), 1.4 + 0.8 * rnd(i + 5), [0x2e8b4a, 0x24963a, 0x3a7a4a][i % 3], i); i++; }
  });
  const log = k.cyl(0.3, 0.3, 2.4, 0x8a5a32, -2.6, 0.3, -1.6); log.rotation.z = Math.PI / 2;
  [-3.8, -1.4].forEach((x) => { const e = k.cyl(0.24, 0.24, 0.03, 0xc8a070, x, 0.3, -1.6, undefined, 14); e.rotation.z = Math.PI / 2; });   // vetas de los cortes
  [[-6, -3.4], [5.2, -3.0], [-4.6, -5.8], [6.8, -6.2], [1.4, -4.8]].forEach(([x, z], j) => k.bush(x, z, 1.0, [0x3f8a3a, 0x4a9a44][j % 2], j));
  [[4.4, -1.9, 0.4], [-6.4, -1.8, 0.5], [3.6, -5.6, 0.6]].forEach(([x, z, r]) => { const rk = k.mesh(rockGeo(Math.round(r * 20) % 5), 0x9a9890, x, r * 0.34, z); rk.scale.set(r * 1.1, r * 0.78, r); const moss = new THREE.Mesh(new THREE.SphereGeometry(0.7, 14, 8, 0, 6.3, 0, 1.2), T(0x5a9a3a)); moss.position.y = 0.3; rk.add(moss); });
  [[-1.9, -1.2], [-1.6, -1.05], [3.2, -1.6]].forEach(([x, z]) => { const m = k.group(x, 0, z); k.cyl(0.03, 0.04, 0.14, 0xf4ecd8, 0, 0.07, 0, m, 8); k.mesh(new THREE.SphereGeometry(0.1, 12, 8, 0, 6.3, 0, 1.6), 0xd6262e, 0, 0.13, 0, 0.015, m); });
  for (let j = 0; j < 14; j++) { const x = -8 + 16 * rnd(j + 50), z = -2.2 - 5 * rnd(j + 60); if (Math.abs(x) < 3.8 && z > -2.6) continue; const f = k.group(x, 0, z); for (let q = 0; q < 5; q++) { const l = k.box(0.08, 0.02, 0.6, 0x2e7a3a, 0, 0.18, 0.25, 0.01, k.group(0, 0, 0, f)); l.parent!.rotation.set(-0.5, q * 1.25, 0); } }
  const sq = k.group(2.8, 0, -1.4); k.ball(0.22, 0xb8743a, 0, 0.22, 0, sq); k.ball(0.14, 0xb8743a, 0.18, 0.5, 0, sq); k.mesh(new THREE.CapsuleGeometry(0.1, 0.3, 4, 8), 0xa8642a, -0.25, 0.4, -0.05, 0.02, sq).rotation.z = 0.6;
  k.ups.push((t) => { sq.position.x = 2.8 + 0.3 * Math.sin(t * 3); });
  const leaves = [...Array(10)].map((_, j) => { const l = k.box(0.12, 0.02, 0.08, j % 2 ? 0xe8a03a : 0xc8642a, 0, 0, 0, 0.01); l.userData.air = true; return l; });
  k.ups.push((t) => leaves.forEach((l, j) => { const p = (t * 0.15 + rnd(j)) % 1; l.position.set(-5 + 10 * rnd(j + 2) + 0.6 * Math.sin(t * 2 + j), 6 - 6 * p, -2 - 4 * rnd(j + 7)); l.rotation.set(t * 3 + j, t * 2, j); }));
  return camera(k, "toon_forest");
}

// ------------------------------------------------------------------ pantalla de propinas (vídeo de las propinas, 11-12-2026)
let TIP: "" | "still" | "roll" = "";
let BOT: "" | "grid" | "robot" | "bots" | "army" | "ask" | "study" | "toast" = "";   // vídeo del CAPTCHA (12-12-2026)
const withBot = (fn: () => Built, mode: typeof BOT) => () => { BOT = mode; try { return fn(); } finally { BOT = ""; } };
let CULT: "" | "bow" | "crowd" | "temple" | "board" | "lawn" | "survey" | "left" = "";
const withCult = (fn: () => Built, mode: typeof CULT) => () => { CULT = mode; try { return fn(); } finally { CULT = ""; } };
const withTip = (fn: () => Built, mode: "still" | "roll" = "still") => () => { TIP = mode; try { return fn(); } finally { TIP = ""; } };
/** Pantalla de cobro con «ADD A TIP» y botones 20/25/30 % (el 30 % parpadea) y «No Tip» pequeño. */
function tipScreen(k: Kit, w: number, h: number) {
  const CULT_SCREEN = CULT === "survey";
  const cv = document.createElement("canvas"); cv.width = 512; cv.height = Math.round(512 * h / w); fine(cv); const c = cv.getContext("2d")!; const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  const H2 = Math.round(512 * h / w);
  k.ups.push((t) => {
    c.fillStyle = "#ffffff"; c.fillRect(0, 0, 512, H2); c.fillStyle = "#1d1d22"; c.textAlign = "center"; c.textBaseline = "middle";
    if (CULT_SCREEN) {   // encuesta real (OnePoll/Flonase, 2.000 estadounidenses): 6 de 10 dicen «bless you», solo hasta 3 estornudos
      c.font = "900 50px Montserrat, Arial"; c.fillText("6 IN 10 SAY", 256, H2 * 0.2); c.fillStyle = "#6a3a8a"; c.font = "900 64px Montserrat, Arial"; c.fillText("BLESS YOU", 256, H2 * 0.46);
      c.fillStyle = Math.sin(t * 8) > 0 ? "#d6262e" : "#1d1d22"; c.font = "900 44px Montserrat, Arial"; c.fillText("MAX 3 SNEEZES", 256, H2 * 0.74); tex.needsUpdate = true; return;
    }
    c.font = "900 54px Montserrat, Arial"; c.fillText("ADD A TIP", 256, H2 * 0.16);
    ["20%", "25%", "30%"].forEach((txt, i) => { const hot = i === 2 && Math.sin(t * 8) > 0; c.fillStyle = hot ? "#d6262e" : "#2a6ad6"; const x = 20 + i * 164; c.fillRect(x, H2 * 0.3, 148, H2 * 0.38);
      c.fillStyle = "#fff"; c.font = "900 50px Montserrat, Arial"; c.fillText(txt, x + 74, H2 * 0.49); });
    c.fillStyle = "#b8bcc4"; c.font = "700 26px Montserrat, Arial"; c.fillText("no tip", 256, H2 * 0.86); tex.needsUpdate = true;
  });
  return m;
}
/** Soporte con ruedas y pantalla de propinas (1,35 m) que persigue al personaje; detrás de él y a su derecha. */
function tipStand(k: Kit, d: CamDef, name: string) {
  const base = toonBase(name), z = d.stand - (base === "toon_whitehouse" ? 0.74 : 0.95);
  const X = TIP === "roll" ? 0.4 : 1.7, g = k.solid(k.group(X, 0, z), "prop");
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2, leg = k.box(0.42, 0.05, 0.07, 0x3a3e46, 0.2 * Math.cos(a), 0.09, 0.2 * Math.sin(a), 0.02, g); leg.rotation.y = -a; k.ball(0.05, 0x1d1d22, 0.4 * Math.cos(a), 0.05, 0.4 * Math.sin(a), g); }
  k.cyl(0.035, 0.04, 1.0, 0xb8bcc4, 0, 0.6, 0, g, 10);
  const head = k.group(0, 1.15, 0, g); head.rotation.x = -0.35;
  k.box(1.14, 0.84, 0.06, 0x1d1d22, 0, 0.36, 0, 0.05, head);
  const scr = tipScreen(k, 1.04, 0.74); scr.position.set(0, 0.36, 0.035); head.add(scr); k.focus = scr;
  const mover = TIP === "roll";   // en la calle llega rodando desde la izquierda, por detrás del personaje
  k.ups.push((t) => { g.rotation.y = -0.35 + 0.12 * Math.sin(t * 2.2); head.rotation.z = 0.05 * Math.sin(t * 6); if (mover) g.position.x = X - 3.4 * Math.max(0, 1 - t / 2.5); });
}

// ------------------------------------------------------------------ vídeo del CAPTCHA (12-12-2026)
/** Pantalla «I'm not a robot»: cuadrícula 3×3 de semáforos con «WRONG» que salta, «ROBOT DETECTED» o el estudio real (UC Irvine). */
function captchaScreen(k: Kit, w: number, h: number, mode: typeof BOT) {
  const cv = document.createElement("canvas"); cv.width = 512; cv.height = Math.round(512 * h / w); fine(cv); const c = cv.getContext("2d")!; const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })), H2 = Math.round(512 * h / w);
  const light = (x: number, y: number, s: number, on: number) => {   // semáforo de dibujo
    c.fillStyle = "#555a62"; c.fillRect(x + s * 0.46, y + s * 0.55, s * 0.08, s * 0.45);
    c.fillStyle = "#1d1d22"; c.fillRect(x + s * 0.34, y + s * 0.08, s * 0.32, s * 0.5);
    ["#ff3a3a", "#ffd23a", "#3ad06a"].forEach((col, j) => { c.fillStyle = j === on ? col : "#3a3a3a"; c.beginPath(); c.arc(x + s * 0.5, y + s * (0.17 + j * 0.16), s * 0.06, 0, 6.3); c.fill(); });
  };
  k.ups.push((t) => {
    c.textAlign = "center"; c.textBaseline = "middle";
    if (mode === "robot") {
      c.fillStyle = Math.sin(t * 7) > 0 ? "#d6262e" : "#8a1a1a"; c.fillRect(0, 0, 512, H2); c.fillStyle = "#fff";
      c.font = "900 70px Montserrat, Arial"; c.fillText("ROBOT", 256, H2 * 0.38); c.fillText("DETECTED", 256, H2 * 0.62); tex.needsUpdate = true; return;
    }
    if (mode === "study") {
      c.fillStyle = "#ffffff"; c.fillRect(0, 0, 512, H2); c.fillStyle = "#1d1d22"; c.font = "900 40px Montserrat, Arial"; c.fillText("REAL STUDY", 256, H2 * 0.16);
      c.fillStyle = "#d6262e"; c.font = "900 66px Montserrat, Arial"; c.fillText("BOTS BEAT", 256, H2 * 0.42); c.fillText("HUMANS", 256, H2 * 0.64);
      c.fillStyle = "#555a62"; c.font = "700 26px Montserrat, Arial"; c.fillText("UC Irvine, 2023", 256, H2 * 0.86); tex.needsUpdate = true; return;
    }
    c.fillStyle = "#ffffff"; c.fillRect(0, 0, 512, H2);
    c.fillStyle = "#2a6ad6"; c.fillRect(0, 0, 512, H2 * 0.2); c.fillStyle = "#fff"; c.font = "700 24px Montserrat, Arial"; c.fillText("Select all images with", 256, H2 * 0.06); c.font = "900 36px Montserrat, Arial"; c.fillText("TRAFFIC LIGHTS", 256, H2 * 0.14);
    const s0 = Math.min(512 / 3, H2 * 0.78 / 3), x0 = (512 - 3 * s0) / 2, y0 = H2 * 0.21;
    for (let i = 0; i < 9; i++) { const x = x0 + (i % 3) * s0, y = y0 + Math.floor(i / 3) * s0; c.fillStyle = i % 2 ? "#a8d8f0" : "#bfe6ff"; c.fillRect(x + 3, y + 3, s0 - 6, s0 - 6); if ((i * 5) % 3 !== 1) light(x, y, s0, (i + Math.floor(t * 2)) % 3); else { c.fillStyle = "#7a8a9a"; c.fillRect(x + s0 * 0.47, y + s0 * 0.2, s0 * 0.06, s0 * 0.8); } }
    const sel = Math.floor(t * 2.5) % 9; c.strokeStyle = "#2a6ad6"; c.lineWidth = 8; c.strokeRect(x0 + (sel % 3) * s0 + 6, y0 + Math.floor(sel / 3) * s0 + 6, s0 - 12, s0 - 12);
    if (mode !== "ask" && t % 1.6 > 1.0) { c.fillStyle = "rgba(214,38,46,0.88)"; c.fillRect(0, H2 * 0.36, 512, H2 * 0.3); c.fillStyle = "#fff"; c.font = "900 80px Montserrat, Arial"; c.fillText("✗ WRONG", 256, H2 * 0.51); }
    tex.needsUpdate = true;
  });
  return m;
}
/** Mesa de ordenador del salón (1,2 × 0,6 m, 75 cm) con monitor girado hacia Earl; en «toast», la tostadora-Earl encima. */
function botDesk(k: Kit) {
  const d = k.solid(k.group(0.6, 0, -1.6), "desk");
  k.box(1.3, 0.05, 0.62, 0x9a744a, 0, 0.74, 0, 0.02, d); [[-0.6, -0.26], [0.6, -0.26], [-0.6, 0.26], [0.6, 0.26]].forEach(([x, z]) => k.box(0.05, 0.72, 0.05, 0x5a3a1a, x, 0.36, z, 0.01, d));
  const mon = k.group(-0.2, 0.765, -0.05, d); mon.rotation.y = -0.25; k.box(0.24, 0.02, 0.16, 0x2a2c32, 0, 0.01, 0, 0.01, mon); k.box(0.05, 0.3, 0.05, 0x2a2c32, 0, 0.17, 0, 0.01, mon);
  const scr = k.group(0, 0.46, 0.03, mon); k.box(0.66, 0.46, 0.04, 0x1d1d22, 0, 0, 0, 0.02, scr);
  const cs = captchaScreen(k, 0.6, 0.4, BOT === "robot" ? "robot" : BOT === "toast" ? "robot" : "grid"); cs.position.z = 0.025; scr.add(cs); if (BOT !== "toast") k.focus = cs;
  k.box(0.42, 0.02, 0.14, 0x3a3e46, -0.15, 0.775, 0.2, 0.005, d); k.box(0.07, 0.025, 0.1, 0x3a3e46, 0.18, 0.778, 0.22, 0.01, d);   // teclado y ratón
  if (BOT === "toast") toasterEarl(k, d);
}
/** Earl convertido en tostadora (final): tostadora cromada de 30 cm con su gorra USA, su mullet, su barba y su cara; suelta tostadas. */
function toasterEarl(k: Kit, parent: THREE.Object3D, x = 0.38, y = 0.765, z = 0.05) {
  const g = k.group(x, y, z, parent); g.rotation.y = -0.15;
  k.box(0.3, 0.19, 0.18, 0xc8ccd2, 0, 0.095, 0, 0.05, g); k.box(0.31, 0.02, 0.19, 0x3a3e46, 0, 0.005, 0, 0.01, g);
  [-0.05, 0.05].forEach((z) => k.box(0.2, 0.01, 0.03, 0x1d1d22, 0, 0.19, z, 0.005, g));                       // ranuras
  k.box(0.02, 0.05, 0.03, 0x1d1d22, 0.16, 0.13, 0, 0.005, g);                                                    // palanca
  const face = label(k, [""], 0.22, 0.15, "#c8ccd2", "#000", 0, 0, 0); face.removeFromParent(); face.position.set(0, 0.1, 0.092); g.add(face);
  const cv = (face.material as THREE.MeshBasicMaterial).map!.image as HTMLCanvasElement, c = cv.getContext("2d")!;
  k.ups.push((t) => { const W2 = cv.width, H3 = cv.height; c.fillStyle = "#c8ccd2"; c.fillRect(0, 0, W2, H3); c.fillStyle = "#7a4a22"; c.beginPath(); c.ellipse(W2 / 2, H3 * 0.85, W2 * 0.3, H3 * 0.25, 0, Math.PI, 0); c.fill();
    c.fillStyle = "#1d1d22"; [0.36, 0.64].forEach((ex) => { c.beginPath(); c.arc(W2 * ex, H3 * 0.38, H3 * (Math.sin(t * 1.7) > 0.95 ? 0.01 : 0.08), 0, 6.3); c.fill(); });
    c.strokeStyle = "#1d1d22"; c.lineWidth = H3 * 0.04; c.beginPath(); c.arc(W2 / 2, H3 * 0.55, W2 * 0.12, 0.2, Math.PI - 0.2); c.stroke(); (face.material as THREE.MeshBasicMaterial).map!.needsUpdate = true; });
  const cap = k.mesh(new THREE.SphereGeometry(0.1, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.45), 0xd6262e, -0.06, 0.19, 0, 0.02, g); cap.scale.set(1, 0.8, 1);
  k.box(0.12, 0.01, 0.08, 0xd6262e, -0.06, 0.2, 0.1, 0.005, g);
  k.mesh(new THREE.SphereGeometry(0.06, 12, 8, 0, Math.PI * 2, Math.PI * 0.4, Math.PI * 0.4), 0x7a4a22, -0.06, 0.15, -0.08, 0.015, g);   // mullet por detrás
  const toast = [-0.05, 0.05].map((z) => { const tt = k.box(0.14, 0.12, 0.02, 0xd8a050, 0.02, 0.16, z, 0.01, g); tt.userData.air = true; return tt; });
  k.focus = g;
  k.ups.push((t) => { const p = (t % 2.2) / 2.2, up = p < 0.18 ? Math.sin((p / 0.18) * Math.PI) * 0.14 : 0; toast.forEach((tt, i) => { tt.position.y = 0.13 + up * (1 + 0.2 * i); tt.rotation.x = up * 1.5 * (i ? 1 : -1); }); });
}
/** Atril de la Casa Blanca (1,2 m) con el sello y una pantalla encima: el CAPTCHA del Presidente o el estudio. */
function lectern(k: Kit, d: CamDef) {
  const g = k.solid(k.group(1.7, 0, d.stand - 0.74), "prop"); g.rotation.y = -0.3;
  k.box(0.7, 1.15, 0.45, 0x5a3a24, 0, 0.575, 0, 0.04, g); k.box(0.8, 0.06, 0.55, 0x4a2a1a, 0, 1.18, 0, 0.02, g);
  const seal = label(k, ["★"], 0.34, 0.34, "#2a3f8a", "#f2c84a", 0, 0, 0); seal.removeFromParent(); seal.position.set(0, 0.7, 0.23); g.add(seal);
  const head = k.group(0, 1.25, -0.05, g); head.rotation.x = -0.35; k.box(0.82, 0.58, 0.05, 0x1d1d22, 0, 0.27, 0, 0.03, head);
  const scr = captchaScreen(k, 0.76, 0.52, BOT === "study" ? "study" : "ask"); scr.position.set(0, 0.27, 0.03); head.add(scr); k.focus = scr;
}
/** Ejército de aspiradoras robot en filas sobre el césped (avanzan y retroceden a la vez: nunca se tocan). */
function vacuumArmy(k: Kit, xs: number[], zs: number[]) {
  const all: THREE.Group[] = []; zs.forEach((z, r) => xs.forEach((x, j) => all.push(k.vacuum(x + (r % 2) * 0.25, z, r * 30 + j))));
  const z0 = all.map((v) => v.position.z); k.ups.push((t) => all.forEach((v, i) => { v.position.z = z0[i] + 0.025 * Math.sin(t * 2.4); }));
}

/** Cafetería: mostrador con pantalla de cobro girada hacia el cliente, cafetera, vitrina de dulces, pizarra de precios y lámparas. */
function coffee(): Built {
  const k = new Kit(); k.light(0xffe6c0, 0xf0dcc0, 0x7a5a3a, 3, 9, 7, 1.7);
  flat(k, 0xffffff, 40, 30, 0, 0, -6).material = tiles("check", "#3a3e46", "#e8e2d6", 18);
  const cvb = document.createElement("canvas"); cvb.width = cvb.height = 128; const cb = cvb.getContext("2d")!;
  cb.fillStyle = "#e8dccb"; cb.fillRect(0, 0, 128, 128); cb.fillStyle = "#b25a3a";
  for (let r = 0; r < 8; r++) for (let q = 0; q < 4; q++) cb.fillRect(q * 32 + (r % 2 ? 16 : 0) - 16 + 2, r * 16 + 2, 28, 12);
  if (has("clay_depth")) brickFinish(cb);
  const bt = new THREE.CanvasTexture(cvb); bt.wrapS = bt.wrapT = THREE.RepeatWrapping; bt.repeat.set(7, 5); bt.colorSpace = THREE.SRGBColorSpace;
  const wall = k.box(14, 10, 0.3, 0xffffff, 0, 5, -3.2, 0.05); wall.material = new THREE.MeshToonMaterial({ map: bt, gradientMap: grad() });
  // pizarra con precios y cartel de propinas
  k.box(2.5, 1.3, 0.08, 0x3a2a1a, -3.3, 2.15, -3.02, 0.04);   // fuera de la franja del titular
  label(k, ["COFFEE  $7", "LATTE  $9", "WATER  $4"], 2.3, 1.1, "#22302a", "#f4f0e0", -3.3, 2.15, -2.97);
  label(k, ["TIPS ♥"], 0.9, 0.45, "#f2c84a", "#1d1d22", 3.4, 2.0, -3.03);
  // mostrador
  const ct = k.solid(k.group(0, 0, -1.6), "counter");
  k.box(6.2, 1.0, 0.8, 0x7a4e2c, 0, 0.5, 0, 0.04, ct); k.box(6.4, 0.08, 0.95, 0xe8e2d6, 0, 1.04, 0, 0.03, ct);
  for (let x = -2.9; x < 3.1; x += 0.4) k.box(0.05, 0.9, 0.03, 0x5a3a1a, x, 0.5, 0.41, 0.01, ct);
  // cafetera, tazas, vitrina y bote de propinas sobre el mostrador
  const em = k.group(-2.2, 1.08, -1.75); k.box(0.9, 0.7, 0.5, 0xc8ccd2, 0, 0.35, 0, 0.06, em); k.box(0.7, 0.12, 0.3, 0x3a3e46, 0, 0.62, 0.12, 0.03, em);
  [-0.2, 0.2].forEach((x) => k.cyl(0.07, 0.06, 0.12, 0xffffff, x, 0.06, 0.18, em, 12));
  const pc = k.group(has("clay_depth") ? -1.05 : -0.6, 1.08, -1.6);
  if (has("clay_depth")) {
    // Una bandeja sobre un expositor con pie. La antigua caja opaca ocultaba el producto.
    k.box(1.05, 0.20, 0.48, 0x185d62, 0, 0.10, 0, 0.03, pc);
    k.box(1.3, 0.05, 0.6, 0xffd49a, 0, 0.225, 0, 0.02, pc);
    const pastry = pastryParts();
    [0xf99936, 0xff779b, 0x772e1f].forEach((color, i) => {
      const x = (i - 1) * 0.38;
      k.mesh(pastry.dough, 0xcb7737, x, 0.25 + pastry.center, 0, 0.008, pc);
      k.mesh(pastry.icing, color, x, 0.25 + pastry.center, 0, 0.008, pc);
    });
  } else {
    k.box(1.3, 0.5, 0.6, 0x9fd8ff, 0, 0.25, 0, 0.04, pc);
    [[-0.4, 0xd88a4a], [0, 0xf6b8c8], [0.4, 0x8a5a32]].forEach(([x, c]) => { const dn = k.mesh(new THREE.TorusGeometry(0.1, 0.05, 8, 16), c, x, 0.12, 0, 0.015, pc); dn.rotation.x = Math.PI / 2; });
  }
  const jar = k.group(2.4, 1.08, -1.5); k.cyl(0.13, 0.13, 0.3, 0xcfefff, 0, 0.15, 0, jar, 14); label(k, ["TIPS"], 0.22, 0.1, "#ffffff", "#2f7a3a", 2.4, 1.24, -1.36);
  // pantalla de cobro en el mostrador, girada hacia el cliente
  const pos = k.group(1.1, 1.08, -1.45); pos.userData.pieza = "tip_tablet"; pos.userData.loose = true; k.cyl(0.04, 0.06, 0.3, 0x3a3e46, 0, 0.15, 0, pos, 10);
  const ph = k.group(0, 0.5, 0, pos); k.box(0.9, 0.66, 0.05, 0x1d1d22, 0, 0, 0, 0.04, ph); const sc = tipScreen(k, 0.82, 0.58); sc.position.z = 0.03; ph.add(sc); k.focus = sc;
  k.ups.push((t) => { const p = Math.min(1, Math.max(0, (t - 0.4) / 0.5)); ph.rotation.y = Math.PI * (1 - p) + 0.06 * Math.sin(t * 3); ph.rotation.x = -0.25; });   // se da la vuelta hacia Earl
  // lámparas colgantes (cuelgan del techo: air) y planta
  if (has("clay_depth")) {
    for (const x of [-1.62, 1.62]) {
      const lamp = k.group(x, 2.52, -2.28); lamp.userData.air = true;
      const length = ROOMS.toon_coffee.ceil - lamp.position.y;
      k.cyl(0.013, 0.013, length, 0x402c30, 0, length / 2, 0, lamp, 8);
      k.cyl(0.068, 0.105, 0.12, 0xc98b44, 0, -0.06, 0, lamp);
      k.mesh(new THREE.CylinderGeometry(0.105, 0.33, 0.21, 24, 1, true), 0x146f70, 0, -0.225, 0, 0.018, lamp);
      k.cyl(0.33, 0.33, 0.032, 0xfdbd5c, 0, -0.346, 0, lamp, 24);
      const bulb = k.mesh(new THREE.SphereGeometry(0.119, 18, 8, 0, Math.PI*2, Math.PI/2, Math.PI/2),
        0xffe59c, 0, -0.362, 0, 0, lamp, 1.15);
      bulb.castShadow = false;
    }
  } else {
  [-2.4, 0, 2.4].forEach((x) => { const l = k.group(x, 4.2, -1.8); l.userData.air = true; k.cyl(0.01, 0.01, 1.4, 0x1d1d22, 0, 0.7, 0, l, 4); k.mesh(new THREE.ConeGeometry(0.3, 0.3, 16, 1, true), 0x2f7a3a, 0, -0.05, 0, 0.02, l); k.ball(0.09, 0xfff2b0, 0, -0.16, 0, l).material = T(0xfff2b0, 0.9); });
  }
  const pl = k.group(-4.5, 0, -2.4); k.cyl(0.28, 0.2, 0.5, 0xc8643a, 0, 0.25, 0, pl); [[0, 0.95], [0.2, 1.25], [-0.2, 1.2]].forEach(([x, y]) => leafBall(k, 0.34, y > 1 ? 0x4aa84e : 0x3f9a44, x, y, y > 1 ? 0.06 : 0, pl, Math.round(x * 5)));
  return camera(k, "toon_coffee");
}


// ------------------------------------------------------------------ escenarios hechos para el vídeo del CAPTCHA (Luis, 12-12-2026: «no quiero que siempre
// metas la Casa Blanca, la misma casa…»): cada vídeo de humor lleva sitios de su historia; validate._humor_set_rules bloquea repetir.
/** Pared de fondo y laterales de un interior (14 m × 10 m), con textura opcional. */
function room(k: Kit, wall: number, side: number, tex?: THREE.Texture, holes: [number, number, number, number][] = []) {
  void side;   // las paredes laterales, la de delante y el techo los pone completeRoom (ROOMS) en camera()
  if (holes.length) { wallWithHoles(k, 14, 10, -3.2, wall, holes, tex); return; }
  const w = k.box(14, 10, 0.3, wall, 0, 5, -3.2, 0.05); if (tex) w.material = new THREE.MeshToonMaterial({ map: tex, gradientMap: grad() });
}
function canvasTex(size: number, draw: (c: CanvasRenderingContext2D) => void, rx: number, ry: number) {
  const cv = document.createElement("canvas"); cv.width = cv.height = size; draw(cv.getContext("2d")!);
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.colorSpace = THREE.SRGBColorSpace; return t;
}
/** Garaje de Earl: suelo de hormigón con mancha de aceite, panel de herramientas, puerta basculante, nevera de cervezas, neumáticos,
 *  bombilla colgando y la mesa con el ordenador viejo (CAPTCHA). En «robot», aspiradoras dando vueltas detrás de Earl. */
function garage(): Built {
  const k = new Kit(); k.light(0xfff0d0, 0xe8e0d0, 0x6a6a6a, 4, 9, 6, 1.6);
  flat(k, 0x9a9a96, 40, 30, 0, 0, -6); const oil = flat(k, 0x5a5a5a, 1.4, 0.9, -2.2, 0.005, -0.6); oil.scale.set(1, 1, 1);
  room(k, 0xd8d2c4, 0xc8c2b4, canvasTex(128, (c) => { c.fillStyle = "#d8d2c4"; c.fillRect(0, 0, 128, 128); c.fillStyle = "#c8c0b0"; for (let r = 0; r < 4; r++) c.fillRect(0, r * 32 + 30, 128, 2); for (let r = 0; r < 4; r++) c.fillRect((r % 2) * 32 + 62, r * 32, 2, 32); }, 7, 5));
  // panel de herramientas
  const pb = k.group(-2.6, 2.1, -3.02); k.box(2.6, 1.3, 0.05, 0xb08a5a, 0, 0, 0, 0.02, pb);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) k.ball(0.015, 0x5a3a1a, -1.1 + i * 0.44, -0.45 + j * 0.45, 0.03, pb);
  k.box(0.06, 0.5, 0.03, 0x8a8e96, -0.9, 0.1, 0.05, 0.01, pb); k.box(0.18, 0.08, 0.04, 0x8a8e96, -0.9, 0.36, 0.05, 0.01, pb);   // llave
  k.box(0.05, 0.45, 0.04, 0x8a5a32, -0.4, 0.0, 0.05, 0.01, pb); k.box(0.22, 0.1, 0.06, 0x5a5e66, -0.4, 0.24, 0.05, 0.02, pb);  // martillo
  k.box(0.6, 0.16, 0.02, 0xc8ccd2, 0.3, 0.2, 0.05, 0.01, pb); k.box(0.16, 0.14, 0.04, 0xd6262e, 0.02, 0.2, 0.05, 0.03, pb);    // serrucho
  k.box(0.08, 0.32, 0.04, 0xf2c84a, 0.85, -0.2, 0.05, 0.02, pb); k.box(0.03, 0.2, 0.03, 0x8a8e96, 0.85, 0.06, 0.05, 0.01, pb); // destornillador
  // puerta basculante con paneles
  const gd = k.group(3.4, 0, -3.02); k.box(3.4, 2.5, 0.06, 0xeeeeea, 0, 1.25, 0, 0.03, gd); for (let y = 0.5; y < 2.5; y += 0.5) k.box(3.4, 0.03, 0.08, 0xc8c8c4, 0, y, 0, 0.01, gd);
  k.box(3.6, 0.12, 0.1, 0x8a8e96, 0, 2.56, 0, 0.02, gd);
  // nevera de cervezas, bandera, neumáticos y bombilla
  const fr = k.solid(k.group(-4.4, 0, -2.5), "fridge"); k.box(0.62, 0.86, 0.6, 0xf4f4f4, 0, 0.43, 0, 0.06, fr); k.box(0.04, 0.3, 0.04, 0x8a8e96, 0.22, 0.6, 0.31, 0.01, fr);
  label(k, ["BEER"], 0.4, 0.16, "#d6262e", "#ffffff", -4.4, 0.7, -2.19);
  label(k, ["★ ★ ★", "U S A"], 1.0, 0.58, "#2a3f8a", "#ffffff", -4.4, 1.55, -3.02);   // por debajo de la franja del titular
  [0.14, 0.38, 0.62].forEach((y) => { const tr = k.mesh(new THREE.TorusGeometry(0.3, 0.13, 12, 24), 0x2a2a2e, 4.7, y, -2.4, 0.03); tr.rotation.x = Math.PI / 2; });
  const bulb = k.group(0.6, 3.6, -1.6); bulb.userData.air = true; k.cyl(0.008, 0.008, 1.2, 0x1d1d22, 0, 0.6, 0, bulb, 4); k.ball(0.07, 0xfff2b0, 0, -0.04, 0, bulb).material = T(0xfff2b0, 0.9);
  k.ups.push((t) => { bulb.rotation.z = 0.05 * Math.sin(t * 1.3); });
  botDesk(k);
  if (BOT === "robot") { const vs = [0, 1, 2, 3].map((i) => k.vacuum(-1.2, 0.0, i)); k.ups.push((t) => vs.forEach((v, i) => { const a = t * 0.9 + (i * Math.PI) / 2; v.position.set(-1.2 + 0.6 * Math.cos(a), 0, -0.25 + 0.35 * Math.sin(a)); v.rotation.y = -a; })); }
  return camera(k, "toon_garage");
}
/** Parque de caravanas: la caravana de Earl (14 × 4,2 m) con toldo, escalones y antena parabólica, gravilla, flamencos rosas,
 *  tendedero, barbacoa y la fila de aspiradoras que le ha seguido hasta casa. */
function trailer(): Built {
  const k = new Kit(); k.light(); k.ground(0x9cc46a);
  flat(k, 0xcbbfa8, 30, 9, 0, 0.006, -2.5);   // gravilla
  for (let i = 0; i < 40; i++) k.box(0.08, 0.04, 0.07, 0x9a9488, -12 + 24 * rnd(i + 70), 0.02, -6.5 + 8 * rnd(i + 90), 0.01);
  k.zone(1, () => {
    const tr = k.solid(k.group(-1.5, 0, -8.0), "building");
    k.box(14, 0.5, 4.0, 0x6a6a66, 0, 0.25, 0, 0.03, tr);                           // faldón
    k.box(14, 2.6, 4.2, 0xf0ead8, 0, 1.8, 0, 0.1, tr); k.box(14.05, 0.35, 4.25, 0x4a8ac8, 0, 1.4, 0, 0.03, tr);   // carrocería y franja
    k.box(14.2, 0.14, 4.4, 0xc8c2b0, 0, 3.15, 0, 0.04, tr);
    [-5, -2.2, 3.4, 5.6].forEach((x) => { k.box(1.0, 0.8, 0.06, 0x9fd8ff, x, 2.1, 2.12, 0.03, tr); k.box(1.2, 0.08, 0.5, 0x2f7a3a, x, 2.62, 2.3, 0.02, tr).rotation.x = 0.3; });
    k.box(0.9, 2.0, 0.06, 0xb87a4a, 0.6, 1.5, 2.12, 0.03, tr); k.ball(0.04, 0xf2c84a, 0.9, 1.5, 2.17, tr);
    [0, 1, 2].forEach((i) => k.box(1.2, 0.17 * (i + 1), 0.35, 0x9a744a, 0.6, 0.085 * (i + 1), 2.8 - i * 0.35, 0.02, tr));   // escalones de madera
    const dish = k.group(-4.5, 3.22, 0.6, tr); k.cyl(0.04, 0.04, 0.5, 0x8a8e96, 0, 0.25, 0, dish, 8);
    const d = k.mesh(new THREE.SphereGeometry(0.45, 18, 8, 0, Math.PI * 2, 0, 0.9), 0xe8e8e8, 0, 0.6, 0.1, 0.02, dish); d.rotation.x = 1.2;
    k.box(4.6, 0.06, 2.0, 0x2f7a3a, -3.6, 2.85, 3.0, 0.02, tr).rotation.x = -0.12;     // toldo
    [-5.8, -1.4].forEach((x) => k.cyl(0.03, 0.03, 2.8, 0x8a8e96, x, 1.4, 3.9, tr, 8));
  });
  // flamencos rosas de plástico
  [[2.6, -1.6, 0.3], [3.2, -1.9, -0.4]].forEach(([x, z, r]) => { const f = k.group(x, 0, z); f.rotation.y = r;
    [-0.04, 0.04].forEach((lx) => k.cyl(0.008, 0.008, 0.55, 0x2a2a2e, lx, 0.275, 0, f, 4));
    k.ball(0.14, 0xff7ab4, 0, 0.65, 0, f).scale.set(1.4, 0.9, 0.8); const n = k.cyl(0.025, 0.025, 0.35, 0xff7ab4, 0.16, 0.85, 0, f, 8); n.rotation.z = -0.3;
    k.ball(0.06, 0xff7ab4, 0.22, 1.03, 0, f); k.mesh(new THREE.ConeGeometry(0.025, 0.08, 8), 0x1d1d22, 0.29, 1.01, 0, 0.01, f).rotation.z = -Math.PI / 2; });
  // tendedero con ropa que ondea
  [6.6, 10.0].forEach((x) => k.solid(k.cyl(0.04, 0.05, 1.9, 0x8a8e96, x, 0.95, -2.6, undefined, 8), "pole"));
  const wire = k.cyl(0.006, 0.006, 3.4, 0xffffff, 8.3, 1.85, -2.6, undefined, 4); wire.rotation.z = Math.PI / 2; wire.userData.air = true;
  const cl = [[7.1, 0xd6262e], [7.9, 0xffffff], [8.7, 0x2a6ad6], [9.4, 0xf2c84a]].map(([x, c]) => { const g = k.group(x, 1.85, -2.6); g.userData.air = true; k.box(0.5, 0.55, 0.02, c, 0, -0.3, 0, 0.02, g); return g; });
  k.ups.push((t) => cl.forEach((g, i) => { g.rotation.x = 0.18 * Math.sin(t * 2.2 + i); }));
  // barbacoa de bola
  const gr = k.group(-4.6, 0, -2.2); [0, 2.1, 4.2].forEach((a) => { const l = k.cyl(0.015, 0.015, 0.7, 0x2a2a2e, 0.17 * Math.cos(a), 0.34, 0.17 * Math.sin(a), gr, 6); l.rotation.set(0.25 * Math.sin(a), 0, -0.25 * Math.cos(a)); });
  k.mesh(new THREE.SphereGeometry(0.3, 18, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), 0x1d1d22, 0, 0.92, 0, 0.03, gr); k.mesh(new THREE.SphereGeometry(0.3, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), 0x1d1d22, 0, 0.94, 0, 0.03, gr);
  k.smoke(-4.6, 1.3, -2.2, 0xb8b8b8, 2);
  [[-11.5, -11, 1.6], [8, -11, 1.8], [12, -6, 1.5], [-12, -3.6, 1.4]].forEach(([x, z, s], i) => k.tree(x, z, s, [0x4caf50, 0x43a047, 0x5cbf5a][i % 3], i));
  [[-9.6, -1.6], [11.2, -1.4]].forEach(([x, z], i) => k.bush(x, z, 1.0, 0x3f9a44, i));
  if (BOT === "bots") {   // fila de aspiradoras que le ha seguido hasta la caravana (detrás de él)
    const vs = [...Array(9)].map((_, i) => ({ v: k.vacuum(0.2 + i * 0.45, 0.6, i), x: 0.2 + i * 0.45 }));
    k.ups.push((t) => vs.forEach(({ v, x }, i) => { v.position.x = x + 0.12 * Math.sin(t * 3); v.rotation.y = -Math.PI / 2 + 0.15 * Math.sin(t * 5 + i); }));
    const eye = k.group(0.2, 0.2, 0.6); eye.rotation.y = -Math.PI / 2 + 0.5; eye.userData.air = true; k.focus = eye;
    k.ups.push((t) => { eye.position.x = 0.2 + 0.12 * Math.sin(t * 3); });
  }
  return camera(k, "toon_trailer");
}
/** National Mall: estanque reflectante, paseos de grava, olmos en fila, farolas, bancos y el obelisco de Washington (169 m) al fondo.
 *  En «army», dos columnas de aspiradoras marchan por el paseo hacia el obelisco. */
function mall(): Built {
  const k = new Kit(); k.light(); k.ground(0x74c456);
  const water = flat(k, 0x7cc4ea, 9, 300, 0, 0.03, -156); void water;
  [-4.7, 4.7].forEach((x) => k.box(0.4, 0.3, 300, 0xe8e2d4, x, 0.15, -156, 0.04));   // bordillo de piedra del estanque
  [-8.5, 8.5].forEach((x) => flat(k, 0xe4dcc4, 5, 300, x, 0.012, -150));
  for (let z = -8; z > -200; z -= 11) [-12.5, 12.5].forEach((x, j) => k.tree(x, z, 2.4, [0x3f8a3a, 0x4a9a44][j], Math.round(-z) + j));
  for (let z = -3; z > -120; z -= 14) [-6.3, 6.3].forEach((x) => { const l = k.solid(k.group(x, 0, z), "pole"); k.cyl(0.06, 0.08, 3.6, 0x1d1d22, 0, 1.8, 0, l, 8); k.ball(0.18, 0xfff6d8, 0, 3.75, 0, l); });
  [[-10.6, -2.5], [10.6, -2.5]].forEach(([x, z]) => { const b = k.solid(k.group(x, 0, z), "bench"); k.box(1.6, 0.08, 0.45, 0x7a5634, 0, 0.45, 0, 0.02, b); k.box(1.6, 0.4, 0.06, 0x7a5634, 0, 0.72, -0.2, 0.02, b); [-0.7, 0.7].forEach((lx) => k.box(0.06, 0.45, 0.4, 0x1d1d22, lx, 0.22, 0, 0.01, b)); });
  // obelisco a tamaño real al fondo del estanque
  const ob = k.group(0, 0, -330); k.mesh(new THREE.CylinderGeometry(7.4, 11.9, 152, 4), 0xf2eee2, 0, 76, 0, 0.08, ob).rotation.y = Math.PI / 4;
  k.mesh(new THREE.ConeGeometry(7.4, 17, 4), 0xf2eee2, 0, 160.5, 0, 0.08, ob).rotation.y = Math.PI / 4;
  // 24-12-2026: la bruma acaba a 230 m y el obelisco está a 330: no se veía (un estanque que no llevaba a ningún sitio). Ahora se ve, con un punto de aire.
  ob.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; const q = (m.material as THREE.MeshLambertMaterial).clone(); q.fog = false; if (q.color && q.color.r > 0.3) q.color.lerp(new THREE.Color(0xdfe9f2), 0.22); m.material = q; });
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; k.cyl(0.25, 0.25, 15, 0xb8bcc4, 30 * Math.cos(a), 7.5, -330 + 30 * Math.sin(a)); }
  if (BOT === "army") {   // dos columnas de aspiradoras por el paseo derecho, hacia el obelisco
    const all: THREE.Group[] = []; for (let r = 0; r < 18; r++) [7.6, 8.4, 9.2].forEach((x, j) => all.push(k.vacuum(x, -0.9 - r * 0.7, r * 3 + j)));
    const z0 = all.map((v) => v.position.z); k.ups.push((t) => all.forEach((v, i) => { v.position.z = z0[i] - 0.12 * Math.abs(Math.sin(t * 2.4)); v.rotation.y = Math.PI + 0.1 * Math.sin(t * 6 + i); }));
    const eye = k.group(8.4, 0.25, -0.75); eye.rotation.y = 0.12; eye.userData.air = true; k.focus = eye;
  }
  return camera(k, "toon_mall");
}
/** Despacho Oval: alfombra ovalada con el sello, ventanales con cortinas doradas, escritorio de madera con el monitor (CAPTCHA o
 *  estudio), sillón, banderas, chimenea con un cuadro de paisaje y busto. Sin el Presidente en pantalla. */
function oval(): Built {
  const k = new Kit(); k.light(0xfff2d8, 0xf2e8d0, 0x8a7a5a, 3, 9, 7, 1.6);
  flat(k, 0xffffff, 40, 30, 0, 0, -6).material = tiles("planks", "#8a6a44", "#7a5a38", 12);
  room(k, 0xf4ecd2, 0xece2c4, undefined, [[-0.4, 2.1, 1.1, 2.4], [1.2, 2.1, 1.1, 2.4], [2.8, 2.1, 1.1, 2.4]]);   // ventanas con jardín detrás
  for (let x = -6.6; x < 7; x += 1.1) if (![-0.4, 1.2, 2.8].some((w) => Math.abs(x - w) < 0.7)) k.box(0.12, 4.2, 0.04, 0xe6dcbc, x, 2.4, -3.04, 0.01);   // pilastras
  k.box(14, 0.2, 0.36, 0xd8ccaa, 0, 4.6, -3.0, 0.03);
  const rug = new THREE.Mesh(new THREE.CircleGeometry(1, 48), T(0x2a3f6a)); rug.rotation.x = -Math.PI / 2; rug.scale.set(4.4, 2.8, 1); rug.position.set(0.2, 0.01, -0.4); rug.userData.plane = true; rug.receiveShadow = true; k.s.add(rug);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.86, 0.9, 48), T(0xf2c84a)); ring.rotation.x = -Math.PI / 2; ring.scale.set(4.4, 2.8, 1); ring.position.set(0.2, 0.012, -0.4); ring.userData.plane = true; k.s.add(ring);
  const seal = label(k, ["★"], 1.2, 1.2, "#2a3f6a", "#f2c84a", 0.2, 0.014, -0.4); seal.rotation.x = -Math.PI / 2;
  [-0.4, 1.2, 2.8].forEach((x) => { k.box(1.2, 0.06, 0.08, 0xffffff, x, 2.1, -3.0, 0.01); k.box(0.06, 2.4, 0.08, 0xffffff, x, 2.1, -3.0, 0.01); k.box(1.25, 0.08, 0.32, 0xffffff, x, 0.9, -3.05, 0.01); });   // marco y alféizar
  [-1.15, 3.55].forEach((x) => drape(k, x, 3.66, 3.2, 0.56, -2.93, 0xd8a838, x < 0 ? -1 : 1)); { const rod = k.cyl(0.035, 0.035, 5.6, 0xc8902a, 1.2, 3.68, -2.92, undefined, 10); rod.rotation.z = Math.PI / 2; rod.userData.air = true; }   // cortinas doradas con su barra
  // chimenea con cuadro y busto
  const fp = k.solid(k.group(-3.8, 0, -2.85), "fireplace"); k.box(1.8, 1.3, 0.5, 0xf2eee2, 0, 0.65, 0, 0.04, fp); k.box(0.9, 0.7, 0.1, 0x2a1a12, 0, 0.45, 0.22, 0.03, fp); k.box(2.0, 0.08, 0.6, 0xe8e2d0, 0, 1.34, 0, 0.02, fp);
  k.box(1.4, 1.0, 0.06, 0xc8a24a, -3.8, 2.3, -3.02, 0.03); label(k, [""], 1.25, 0.85, "#8ac0e0", "#000", -3.8, 2.3, -2.98);
  k.ball(0.22, 0x3f8a3a, -3.8, 2.24, -2.96).scale.set(2.4, 0.5, 0.1);   // paisaje: colina
  const bu = k.group(-4.4, 1.38, -2.8); k.box(0.2, 0.08, 0.2, 0xe8e2d0, 0, 0.04, 0, 0.02, bu); k.ball(0.11, 0xd8d2c0, 0, 0.18, 0, bu);   // busto genérico
  // escritorio, sillón y banderas
  const dk = k.solid(k.group(1.2, 0, -1.7), "desk"); k.box(2.2, 0.78, 1.05, 0x6a3a1e, 0, 0.39, 0, 0.05, dk); k.box(2.3, 0.05, 1.12, 0x5a2e16, 0, 0.8, 0, 0.02, dk);
  k.box(0.6, 0.4, 0.04, 0x8a5a32, 0, 0.4, 0.53, 0.02, dk); label(k, ["★"], 0.3, 0.3, "#5a2e16", "#f2c84a", 1.2, 0.42, -1.14);
  const ch = k.solid(k.group(1.2, 0, -2.55), "chair"); k.box(0.7, 0.5, 0.6, 0x2a2a2e, 0, 0.25, 0, 0.08, ch); k.box(0.7, 0.9, 0.18, 0x2a2a2e, 0, 0.95, -0.22, 0.08, ch);
  const mon = k.group(1.0, 0.825, -1.85); mon.rotation.y = -0.25; k.box(0.24, 0.02, 0.16, 0x2a2c32, 0, 0.01, 0, 0.01, mon); k.box(0.05, 0.3, 0.05, 0x2a2c32, 0, 0.17, 0, 0.01, mon);
  const scr = k.group(0, 0.46, 0.03, mon); k.box(0.66, 0.46, 0.04, 0x1d1d22, 0, 0, 0, 0.02, scr);
  const cs = captchaScreen(k, 0.6, 0.4, BOT === "study" ? "study" : "ask"); cs.position.z = 0.025; scr.add(cs); k.focus = cs;
  k.flag(-0.9, -2.6, 2.3); k.flag(3.0, -2.6, 2.3);
  k.box(0.5, 0.06, 0.3, 0x1d1d22, 1.7, 0.855, -1.6, 0.02); k.cyl(0.05, 0.05, 0.12, 0xffffff, 0.6, 0.885, -1.5, undefined, 12);   // carpeta y taza
  return camera(k, "toon_oval");
}
/** Cocina: azulejos blancos, armarios arriba y abajo, encimera con fregadero, fogón con olla, cafetera, frutero, nevera alta,
 *  ventana con cortinas y, en la encimera, la tostadora-Earl (final). */
function kitchen(): Built {
  const k = new Kit(); k.light(0xfff2dc, 0xf0e8d8, 0x8a7a6a, 4, 9, 6, 1.7);
  flat(k, 0xffffff, 40, 30, 0, 0, -6).material = tiles("check", "#e8e2d6", "#c84a3a", 16);
  const kitchenHole: [number, number, number, number][] = [[-1.8, 1.65, 1.1, 0.8]];
  room(k, 0xffffff, 0xf2e2b8, canvasTex(64, (c) => { c.fillStyle = "#f6f6f2"; c.fillRect(0, 0, 64, 64); c.strokeStyle = "#c8ccd2"; c.lineWidth = 2; for (let r = 0; r < 4; r++) { c.strokeRect(((r % 2) * 16) - 16, r * 16, 32, 16); c.strokeRect(((r % 2) * 16) + 16, r * 16, 32, 16); } }, 28, 20), kitchenHole);
  const ct = k.solid(k.group(0, 0, -2.7), "counter"); k.box(7.4, 0.88, 0.65, 0x5a8ab8, -0.3, 0.44, 0, 0.04, ct); k.box(7.5, 0.05, 0.7, 0xece6d8, -0.3, 0.905, 0.02, 0.02, ct);
  for (let x = -3.6; x < 3.4; x += 0.6) { k.box(0.56, 0.7, 0.02, 0x6a9ac8, x + 0.3, 0.45, 0.33, 0.02, ct); k.box(0.12, 0.03, 0.03, 0xd8dce2, x + 0.3, 0.68, 0.35, 0.01, ct); }
  for (let x = -3.6; x < 3.4; x += 0.9) { const u = k.box(0.86, 0.8, 0.36, 0x5a8ab8, x + 0.45, 2.3, -2.98, 0.03); void u; k.box(0.12, 0.03, 0.03, 0xd8dce2, x + 0.45, 2.0, -2.79, 0.01); }
  const sk = k.group(-1.8, 0.93, -2.7); k.box(0.8, 0.04, 0.45, 0xb8bcc4, 0, 0, 0, 0.02, sk); const tap = k.cyl(0.02, 0.02, 0.3, 0xc8ccd2, 0, 0.15, -0.2, sk, 8); void tap; k.box(0.02, 0.02, 0.18, 0xc8ccd2, 0, 0.29, -0.12, 0.005, sk);
  k.box(1.2, 0.06, 0.08, 0xffffff, -1.8, 1.65, -3.0, 0.01); k.box(0.06, 0.8, 0.08, 0xffffff, -1.8, 1.65, -3.0, 0.01); [-2.45, -1.15].forEach((x) => drape(k, x, 2.1, 0.9, 0.3, -2.95, 0xf2c84a, x < -1.8 ? -1 : 1));   // marco y cortinas
  const st = k.group(1.9, 0.93, -2.7); k.box(0.7, 0.03, 0.55, 0x1d1d22, 0, 0, 0, 0.01, st); [[-0.17, -0.12], [0.17, 0.12]].forEach(([x, z]) => k.cyl(0.1, 0.1, 0.01, 0x5a5e66, x, 0.02, z, st, 16));
  k.cyl(0.14, 0.13, 0.2, 0xd6262e, -0.17, 0.13, -0.12, st, 18); k.smoke(1.73, 1.2, -2.82, 0xeeeeee, 1);
  const cm = k.group(-0.6, 0.93, -2.75); k.box(0.24, 0.34, 0.24, 0x2a2a2e, 0, 0.17, 0, 0.04, cm); k.cyl(0.07, 0.07, 0.12, 0xcfefff, 0, 0.07, 0.07, cm, 12);
  const fb = k.group(-2.9, 0.93, -2.65); k.cyl(0.2, 0.12, 0.1, 0xf2e2b8, 0, 0.05, 0, fb, 18); [[0, 0xd6262e], [0.09, 0xf2c84a], [-0.09, 0x6ac83a]].forEach(([x, c]) => k.ball(0.06, c, x, 0.14, 0, fb));
  label(k, ["ROBO", "O'S"], 0.2, 0.28, "#f2c84a", "#d6262e", 2.9, 1.07, -2.75);
  const fr = k.solid(k.group(-4.6, 0, -2.6), "fridge"); k.box(0.9, 1.9, 0.75, 0xeef2f4, 0, 0.95, 0, 0.08, fr); k.box(0.92, 0.03, 0.77, 0xc8ccd2, 0, 1.3, 0, 0.01, fr); k.box(0.04, 0.4, 0.04, 0x8a8e96, 0.36, 1.0, 0.39, 0.01, fr);
  if (BOT === "toast") toasterEarl(k, ct, 0.6, 0.93, 0.15); else k.box(0.3, 0.19, 0.18, 0xc8ccd2, 0.6, 1.025, -2.55, 0.05);
  return camera(k, "toon_kitchen");
}


// ------------------------------------------------------------------ vídeo del móvil al 1 % (12-12-2026): escenarios de su historia
let PHONE: "" | "sold" | "strike" | "dryers" | "battery" | "count" | "found" = "";
const withPhone = (fn: () => Built, mode: typeof PHONE) => () => { PHONE = mode; try { return fn(); } finally { PHONE = ""; } };
/** Pantalla/cartel animado del vídeo del móvil: «CHARGERS SOLD OUT», marcador de bolera, «40 DRYERS · 0 OUTLETS», videomarcador del rodeo. */
function phoneScreen(k: Kit, w: number, h: number, mode: typeof PHONE) {
  const cv = document.createElement("canvas"); cv.width = 512; cv.height = Math.round(512 * h / w); fine(cv); const c = cv.getContext("2d")!, H2 = Math.round(512 * h / w);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  const battery = (x: number, y: number, bw: number, pct: number, on: boolean) => {
    c.strokeStyle = "#fff"; c.lineWidth = bw * 0.06; c.strokeRect(x, y, bw, bw * 0.5); c.fillStyle = "#fff"; c.fillRect(x + bw, y + bw * 0.15, bw * 0.08, bw * 0.2);
    if (on) { c.fillStyle = pct < 0.05 ? "#ff3a3a" : "#3ad06a"; c.fillRect(x + bw * 0.06, y + bw * 0.06, Math.max(bw * 0.04, (bw * 0.88) * pct), bw * 0.38); }
  };
  k.ups.push((t) => {
    c.textAlign = "center"; c.textBaseline = "middle";
    if (mode === "sold") {
      c.fillStyle = "#fff6d8"; c.fillRect(0, 0, 512, H2); c.fillStyle = "#1d1d22"; c.font = "900 64px Montserrat, Arial"; c.fillText("PHONE", 256, H2 * 0.22); c.fillText("CHARGERS", 256, H2 * 0.45);
      c.save(); c.translate(256, H2 * 0.72); c.rotate(-0.12); c.fillStyle = "#d6262e"; c.fillRect(-230, -50, 460, 100); c.fillStyle = "#fff"; c.font = "900 66px Montserrat, Arial"; c.fillText("SOLD OUT", 0, 4); c.restore();
    } else if (mode === "strike") {
      c.fillStyle = "#101830"; c.fillRect(0, 0, 512, H2); const on = Math.floor(t * 4) % 2 === 0;
      c.fillStyle = on ? "#ffd23a" : "#ff4ab4"; c.font = "900 110px Montserrat, Arial"; c.fillText("STRIKE!", 256, H2 * 0.4);
      c.fillStyle = "#7ad8ff"; c.font = "800 38px Montserrat, Arial"; c.fillText("OUTLET → BEHIND PINS", 256, H2 * 0.78);
    } else if (mode === "dryers") {
      c.fillStyle = "#fff"; c.fillRect(0, 0, 512, H2); c.fillStyle = "#2a6ad6"; c.font = "900 80px Montserrat, Arial"; c.fillText("40 DRYERS", 256, H2 * 0.3);
      c.fillStyle = "#d6262e"; c.fillText("0 OUTLETS", 256, H2 * 0.68); c.strokeStyle = "#1d1d22"; c.lineWidth = 8; c.strokeRect(10, 10, 492, H2 - 20);
    } else {   // videomarcador del rodeo: batería de Earl; en «count», cuenta atrás 3-2-1 %
      c.fillStyle = "#0a0a12"; c.fillRect(0, 0, 512, H2);
      const pct = mode === "count" ? Math.max(1, 3 - Math.floor((t % 3.3) / 1.1)) : mode === "found" ? 100 : 1;
      c.fillStyle = "#fff"; c.font = "800 40px Montserrat, Arial"; c.fillText(mode === "found" ? "EARL IS CHARGING" : "EARL'S BATTERY", 256, H2 * 0.16);
      battery(116, H2 * 0.3, 280, pct / 100, mode === "found" || Math.floor(t * 3) % 2 === 0);
      c.fillStyle = pct <= 3 ? "#ff3a3a" : "#3ad06a"; c.font = "900 120px Montserrat, Arial"; c.fillText(`${pct}%`, 256, H2 * 0.82);
    }
    tex.needsUpdate = true;
  });
  return m;
}
/** Gasolinera: marquesina sobre pilares, dos surtidores con mangueras, tienda «FUEL MART» con cartel de cargadores agotados, poste de
 *  precios, nevera de hielo, papelera, coche repostando. El aparcamiento no es calzada (se anda por él). */
function gas(): Built {
  const k = new Kit(); k.light(); k.ground(0x8cba5a);
  flat(k, 0x8a8a8e, 34, 22, 0, 0.008, -3);   // explanada de hormigón
  for (let x = -16; x < 17; x += 4) k.box(0.05, 0.003, 22, 0x7a7a7e, x, 0.012, -3, 0);
  // tienda
  k.zone(1, () => {
    const st = k.solid(k.group(0, 0, -12), "building"); k.box(16, 4.2, 6, 0xf2ead8, 0, 2.1, 0, 0.1, st); k.box(16.4, 0.5, 6.4, 0xd6262e, 0, 4.35, 0, 0.05, st);
    [-5.5, -2.5, 2.5, 5.5].forEach((x) => k.box(2.4, 2.0, 0.06, 0x9fd8ff, x, 1.6, 3.02, 0.03, st)); k.box(1.6, 2.4, 0.06, 0x6a8aa8, 0, 1.2, 3.02, 0.03, st);
    const ice = k.group(5.5, 0, 3.7, st); k.box(1.6, 1.0, 0.8, 0x3a8ad6, 0, 0.5, 0, 0.06, ice); label(k, ["ICE"], 0.8, 0.35, "#3a8ad6", "#ffffff", 5.5, 0.62, -7.88);
  });
  // marquesina y surtidores
  const can = k.group(0, 0, -4.6); [[-5.5, -1.6], [5.5, -1.6], [-5.5, 1.6], [5.5, 1.6]].forEach(([x, z]) => k.solid(k.box(0.4, 4.6, 0.4, 0xd8d8d4, x, 2.3, z, 0.04, can), "pole"));
  const roof = k.box(13, 0.6, 5, 0xffffff, 0, 4.9, 0, 0.06, can); roof.userData.air = false; k.box(13.1, 0.25, 5.1, 0xd6262e, 0, 4.7, 0, 0.03, can);
  [-2.6, 2.6].forEach((x, i) => {
    const isl = k.group(x, 0, -4.6); k.box(1.0, 0.18, 3.0, 0xc8c8c4, 0, 0.09, 0, 0.04, isl);
    const pu = k.solid(k.group(0, 0.18, 0, isl), "pump"); k.box(0.8, 1.7, 0.55, 0xf4f4f2, 0, 0.85, 0, 0.06, pu); k.box(0.82, 0.3, 0.57, 0xd6262e, 0, 1.55, 0, 0.03, pu);
    k.box(0.5, 0.3, 0.02, 0x101830, 0, 1.15, 0.29, 0.01, pu); label(k, [`$${(3.49 + i * 0.4).toFixed(2)}`], 0.42, 0.18, "#101830", "#3ad06a", x, 1.33, -4.29);
    [-0.3, 0.3].forEach((hx) => { k.box(0.06, 0.25, 0.08, 0x1d1d22, hx, 0.9, 0.3, 0.01, pu); const ho = k.cyl(0.015, 0.015, 0.9, 0x1d1d22, hx, 0.45, 0.34, pu, 6); void ho; });
  });
  k.car(0x2a6ad6, 0, -4.6, Math.PI / 2);   // repostando entre los dos surtidores
  // poste de precios, papelera
  const ps2 = k.solid(k.group(10.5, 0, -6), "pole"); k.box(0.4, 3.6, 0.4, 0x8a8e96, 0, 1.8, 0, 0.03, ps2); k.box(2.6, 2.2, 0.3, 0xffffff, 0, 4.7, 0, 0.05, ps2);
  const ps = phoneScreen(k, 2.4, 2.0, "sold"); ps.position.set(0, 4.7, 0.16); ps2.add(ps); k.focus = ps;   // cartel junto a la carretera: «PHONE CHARGERS — SOLD OUT»
  const bin = k.solid(k.group(-4.0, 0, -2.4), "prop"); k.cyl(0.25, 0.22, 0.85, 0x2f6a3a, 0, 0.425, 0, bin, 14);
  [[-13, -16, 1.8], [13, -15, 1.7], [-15, -6, 1.5]].forEach(([x, z, sc], i) => k.tree(x, z, sc, [0x4caf50, 0x43a047, 0x5cbf5a][i % 3], i));
  return camera(k, "toon_gas");
}
/** Bolera: pistas de madera de 18 m con canales, bolos al fondo que salen volando con cada pleno, retorno de bolas, marcadores
 *  colgados (el central dice «STRIKE!»), neón rosa y azul y moqueta galáctica. */
function bowling(): Built {
  const k = new Kit(); k.light(0xffe8f2, 0x8a7aa8, 0x2a2440, 3, 9, 6, 1.4);
  flat(k, 0xffffff, 40, 40, 0, 0, -6).material = new THREE.MeshToonMaterial({ gradientMap: grad(), map: canvasTex(128, (c) => { c.fillStyle = "#1a1440"; c.fillRect(0, 0, 128, 128); ["#ff4ab4", "#3ad0ff", "#ffd23a", "#7aff6a"].forEach((col, i) => { c.fillStyle = col; for (let j = 0; j < 5; j++) { c.beginPath(); c.arc(rnd(i * 9 + j) * 128, rnd(i * 7 + j + 40) * 128, 3 + (j % 3) * 2, 0, 6.3); c.fill(); } }); }, 10, 10) });
  k.box(14, 10, 0.3, 0x241a4a, 0, 5, -20.5, 0.05); /* sala honda (las pistas miden 18 m): laterales, techo y pared de delante en ROOMS.toon_bowling */
  const LX = [-3.4, 0, 3.4];
  LX.forEach((lx, li) => {
    const ln = flat(k, 0xffffff, 1.07, 18.3, lx, 0.01, -9.5); ln.material = tiles("planks", "#e8c890", "#d8b478", 18); ln.userData.plane = true;
    [-0.7, 0.7].forEach((g) => flat(k, 0x3a3a46, 0.24, 18.3, lx + g, 0.008, -9.5));
    for (let a = 0; a < 7; a++) k.mesh(new THREE.ConeGeometry(0.03, 0.08, 3), 0x5a3a1a, lx - 0.3 + a * 0.1, 0.012, -4.6, 0.005).rotation.x = -Math.PI / 2;   // flechas
    // bolos (38 cm) en triángulo; en «strike» salen volando cada 2,4 s
    const pins: { m: THREE.Group; x: number; z: number; i: number }[] = [];
    let n = 0; for (let r = 0; r < 4; r++) for (let j = 0; j <= r; j++) { const x = lx + (j - r / 2) * 0.3, z = -18.4 - r * 0.26; const pin = k.group(x, 0, z); pin.userData.air = true;
      k.cyl(0.03, 0.06, 0.22, 0xffffff, 0, 0.11, 0, pin, 10); k.ball(0.045, 0xffffff, 0, 0.27, 0, pin); k.cyl(0.032, 0.032, 0.03, 0xd6262e, 0, 0.2, 0, pin, 10); pins.push({ m: pin, x, z, i: n++ }); }
    const ball = k.ball(0.11, [0xd6262e, 0x2a6ad6, 0x7a3ad6][li], lx, 0.11, -2); ball.userData.air = true;
    k.ups.push((t) => { const cyc = (t + li * 0.8) % 2.4, roll = Math.min(1, cyc / 1.1);
      ball.position.set(lx + 0.15 * Math.sin(roll * 3), 0.11, -1.0 - roll * 17.3); ball.visible = cyc < 1.15;
      const hit = PHONE === "strike" || li !== 1 ? Math.max(0, cyc - 1.1) : 0;
      pins.forEach((p) => { const a = rnd(p.i + li * 20) * 6.28, v = hit * (2.5 + rnd(p.i + 3) * 2); p.m.position.set(p.x + Math.cos(a) * v * 0.6, Math.max(0, v * 1.8 - 4.9 * hit * hit), p.z + Math.sin(a) * v * 0.3 - v * 0.4); p.m.rotation.set(hit * 9 * rnd(p.i), 0, hit * 7 * (rnd(p.i + 9) - 0.5)); });
    });
    // retorno de bolas
    const rt = k.solid(k.group(lx + 1.25, 0, -1.6), "prop"); k.box(0.5, 0.75, 1.2, 0x3a3a46, 0, 0.375, 0, 0.06, rt); [0x2a6ad6, 0xffd23a, 0x3ad06a].forEach((c, i) => k.ball(0.11, c, 0, 0.86, -0.4 + i * 0.25, rt));
    // marcador colgado
    const sb = k.group(lx, 2.6, -9); sb.userData.air = true; k.box(2.0, 1.1, 0.12, 0x1d1d22, 0, 0, 0, 0.03, sb);
    const sc = phoneScreen(k, 1.86, 0.98, li === 1 ? "strike" : ""); sc.position.z = 0.07; sb.add(sc); if (li === 1) k.focus = sc;
    if (li !== 1) { (sc.material as THREE.MeshBasicMaterial).map = null; (sc.material as THREE.MeshBasicMaterial).color.set([0x2a6ad6, 0x7a3ad6][li ? 1 : 0]); }
  });
  // fondo de pistas: máquinas y neón
  k.box(12.6, 2.2, 0.6, 0x14102a, 0, 1.1, -20.05, 0.03); k.box(10, 0.08, 0.08, 0xff4ab4, 0, 2.6, -20.31, 0.01).material = T(0xff4ab4, 0.95); k.box(10, 0.08, 0.08, 0x3ad0ff, 0, 2.8, -20.31, 0.01).material = T(0x3ad0ff, 0.95);
  const ne = label(k, ["BOWL-O-RAMA"], 4.4, 0.9, "#241a4a", "#ff4ab4", 0, 3.8, -20.34); void ne;
  return camera(k, "toon_bowling");
}
/** Lavandería: dos filas de secadoras (abajo lavadoras) con el tambor girando y ropa de colores dando vueltas, mesa de doblar con
 *  cesta, sillas de plástico, máquina de cambio, cartel «40 DRYERS · 0 OUTLETS» y enchufe con cinta de «OUT OF ORDER». */
function laundro(): Built {
  const k = new Kit(); k.light(0xf2fbff, 0xe8f2f8, 0x8a98a8, 4, 9, 6, 1.7);
  flat(k, 0xffffff, 40, 30, 0, 0, -6).material = tiles("check", "#f2f2ee", "#7ac8d8", 16);
  room(k, 0xcfeff2, 0xbfe2e8);
  const drums: THREE.Object3D[] = [];
  for (let i = 0; i < 9; i++) for (let r = 0; r < 2; r++) {
    const x = -4.4 + i * 0.86, y = 0.45 + r * 0.86, mc = k.group(x, y - 0.43, -2.7); if (r === 0) k.solid(mc, "machine");
    k.box(0.82, 0.84, 0.7, r ? 0xf4f4f2 : 0xe8e8e4, 0, 0.42, 0, 0.05, mc);
    k.cyl(0.29, 0.29, 0.04, 0xb8bcc4, 0, 0.42, 0.36, mc, 24).rotation.x = Math.PI / 2;
    const win = k.cyl(0.24, 0.24, 0.02, 0x9fd8ff, 0, 0.42, 0.38, mc, 24); win.rotation.x = Math.PI / 2;
    const dr = k.group(0, 0.42, 0.37, mc); dr.userData.air = true; [0xd6262e, 0xffd23a, 0x2a6ad6, 0x3ad06a, 0xff7ab4].forEach((c, j) => { const a = (j / 5) * 6.28; k.box(0.12, 0.08, 0.02, c, 0.13 * Math.cos(a), 0.13 * Math.sin(a), 0, 0.01, dr); });
    drums.push(dr); k.box(0.3, 0.06, 0.02, 0x1d1d22, 0.18, 0.76, 0.36, 0.01, mc); k.ball(0.02, i % 3 ? 0x3ad06a : 0xff3a3a, -0.28, 0.76, 0.36, mc).material = T(i % 3 ? 0x3ad06a : 0xff3a3a, 0.9);
  }
  k.ups.push((t) => drums.forEach((d, i) => { d.rotation.z = t * (5 + (i % 4)) * (i % 2 ? 1 : -1); }));
  const sg = phoneScreen(k, 1.6, 0.74, "dryers"); sg.position.set(0.6, 2.2, -3.03); k.s.add(sg); k.focus = sg;
  const tb = k.solid(k.group(3.4, 0, -1.4), "table"); k.box(1.6, 0.06, 0.8, 0xf2e2b8, 0, 0.9, 0, 0.02, tb); [[-0.7, -0.32], [0.7, -0.32], [-0.7, 0.32], [0.7, 0.32]].forEach(([x, z]) => k.box(0.05, 0.88, 0.05, 0x8a8e96, x, 0.44, z, 0.01, tb));
  const bk = k.group(-0.3, 0.93, 0, tb); k.cyl(0.25, 0.2, 0.28, 0x2a6ad6, 0, 0.14, 0, bk, 16); [0xd6262e, 0xffd23a, 0xffffff].forEach((c, i) => k.box(0.32, 0.05, 0.24, c, 0.4, 0.03 + i * 0.05, 0, 0.02, bk));
  [-4.6, -3.9].forEach((x) => { const ch = k.solid(k.group(x, 0, -1.2), "chair"); k.box(0.45, 0.05, 0.45, 0xff7ab4, 0, 0.45, 0, 0.02, ch); k.box(0.45, 0.45, 0.05, 0xff7ab4, 0, 0.7, -0.2, 0.02, ch); [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]].forEach(([lx, lz]) => k.box(0.03, 0.44, 0.03, 0x8a8e96, lx, 0.22, lz, 0.01, ch)); });
  const cm = k.solid(k.group(4.9, 0, -2.6), "machine"); k.box(0.6, 1.6, 0.5, 0x3a8ad6, 0, 0.8, 0, 0.05, cm); label(k, ["CHANGE"], 0.45, 0.16, "#3a8ad6", "#ffffff", 4.9, 1.35, -2.34);
  const out = k.group(2.0, 0.6, -3.03); k.box(0.12, 0.18, 0.02, 0xf4f4f2, 0, 0, 0, 0.005, out); [-0.04, 0.04].forEach((y) => k.box(0.06, 0.03, 0.01, 0xd8a838, 0, y, 0.012, 0.005, out));
  const tape = label(k, ["OUT OF ORDER"], 0.36, 0.07, "#ffd23a", "#1d1d22", 2.0, 0.6, -2.99); tape.rotation.z = 0.35;
  return camera(k, "toon_laundro");
}
/** Rodeo: arena de tierra con valla de madera, gradas con público con sombrero que agita los brazos, focos, videomarcador con la
 *  batería de Earl (1 % parpadeando; en «count», 3-2-1 %), toro mecánico que corcovea sobre su colchoneta, banderas y fuegos artificiales. */
function rodeo(): Built {
  const k = new Kit(); k.light(0xffe2b8, 0x9a7a6a, 0x5a3a2a, -6, 12, 4, 1.5); k.ground(0xc89a62);
  flat(k, 0xb8854a, 60, 40, 0, 0.006, -6);
  // valla de la arena (curva por tramos)
  for (let i = 0; i < 26; i++) { const a = Math.PI * (0.08 + 0.84 * (i / 25)), x = 13 * Math.cos(a), z = -9 - 9 * Math.sin(a);
    const po = k.solid(k.group(x, 0, z), "fence"); k.box(0.16, 1.5, 0.16, 0x7a5634, 0, 0.75, 0, 0.02, po);
    if (i < 25) { const a2 = Math.PI * (0.08 + 0.84 * ((i + 1) / 25)), x2 = 13 * Math.cos(a2), z2 = -9 - 9 * Math.sin(a2), L = Math.hypot(x2 - x, z2 - z);
      [0.5, 1.0, 1.4].forEach((y) => { const r = k.box(L, 0.12, 0.06, 0x9a7444, (x + x2) / 2, y, (z + z2) / 2, 0.01); r.rotation.y = -Math.atan2(z2 - z, x2 - x); }); } }
  // gradas con público
  const fans: THREE.Group[] = [];
  for (let r = 0; r < 4; r++) { const z = -21 - r * 1.1, y = 0.5 + r * 0.6; k.box(30, 0.5 + r * 0.6, 1.1, 0x8a8e96, 0, y / 2, z, 0.02);
    for (let i = 0; i < 26; i++) { const f = k.group(-13.5 + i * 1.08 + (r % 2) * 0.5, y, z); f.userData.air = false; const col = [0xd6262e, 0x2a6ad6, 0xf2c84a, 0x3ad06a, 0xffffff][(i + r) % 5];
      k.cyl(0.2, 0.24, 0.6, col, 0, 0.3, 0, f, 8); k.ball(0.14, 0xe8b88a, 0, 0.74, 0, f); k.cyl(0.26, 0.26, 0.03, 0x7a4a22, 0, 0.84, 0, f, 12); k.cyl(0.12, 0.13, 0.14, 0x7a4a22, 0, 0.92, 0, f, 10);
      const arm = k.group(0.2, 0.5, 0, f); k.cyl(0.04, 0.04, 0.4, 0xe8b88a, 0, 0.2, 0, arm, 6); fans.push(arm); } }
  k.ups.push((t) => fans.forEach((a, i) => { a.rotation.z = -0.4 - 0.9 * Math.abs(Math.sin(t * (PHONE === "count" ? 7 : 3) + i * 0.7)); }));
  // focos
  [-14, 14].forEach((x) => { const tw = k.solid(k.group(x, 0, -17), "pole"); k.box(0.5, 14, 0.5, 0x8a8e96, 0, 7, 0, 0.03, tw); k.box(3.2, 1.6, 0.4, 0x3a3e46, 0, 14.2, 0, 0.03, tw);
    for (let i = 0; i < 6; i++) k.box(0.4, 0.4, 0.1, 0xfff6d8, -1.2 + (i % 3) * 1.2, 13.8 + Math.floor(i / 3) * 0.7, 0.22, 0.02, tw).material = T(0xfff6d8, 0.95); });
  // videomarcador
  const jt = k.solid(k.group(9, 0, -27), "pole"); jt.rotation.y = -0.3; [-3, 3].forEach((x) => k.box(0.5, 3, 0.5, 0x3a3e46, x, 1.5, 0, 0.03, jt)); k.box(8.6, 5, 0.5, 0x1d1d22, 0, 5.5, 0, 0.06, jt);
  const js = phoneScreen(k, 8, 4.4, PHONE === "count" ? "count" : PHONE === "found" ? "found" : "battery"); js.position.set(0, 5.5, 0.27); jt.add(js); k.focus = js;
  // toro mecánico sobre colchoneta
  flat(k, 0x2a6ad6, 4.2, 4.2, 3.4, 0.02, -4.2).userData.plane = true;
  const base = k.solid(k.group(3.4, 0, -4.2), "machine"); k.cyl(0.35, 0.45, 0.5, 0x3a3e46, 0, 0.25, 0, base, 16);
  const bull = k.group(0, 0.9, 0, base); bull.userData.air = true; k.box(1.5, 0.6, 0.6, 0x5a3a24, 0, 0, 0, 0.2, bull); k.box(0.5, 0.45, 0.45, 0x5a3a24, 0.85, 0.1, 0, 0.12, bull);
  [-0.18, 0.18].forEach((z) => { const h = k.mesh(new THREE.ConeGeometry(0.05, 0.3, 8), 0xf2eee2, 1.0, 0.42, z, 0.01, bull); h.rotation.z = -0.6; });
  k.cyl(0.08, 0.08, 0.4, 0x3a3e46, 0, -0.45, 0, bull, 8); k.box(0.5, 0.06, 0.62, 0x8a5a32, -0.1, 0.32, 0, 0.02, bull);
  k.ups.push((t) => { bull.rotation.z = 0.32 * Math.sin(t * 5.2); bull.rotation.y = 0.6 * Math.sin(t * 2.1); bull.position.y = 0.9 + 0.08 * Math.abs(Math.sin(t * 5.2)); });
  // banderas y fuegos artificiales
  [-9, -4.5, 4.5, 9].forEach((x) => k.flag(x, -18.2, 2.6));
  const fw: THREE.Mesh[] = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 14; j++) { const sp = k.ball(0.25, [0xff4ab4, 0xffd23a, 0x3ad0ff][i], 0, 0, 0); sp.material = T([0xff4ab4, 0xffd23a, 0x3ad0ff][i], 0.95); sp.userData.air = true; fw.push(sp); }
  k.ups.push((t) => fw.forEach((sp, n) => { const i = Math.floor(n / 14), j = n % 14, cyc = (t + i * 0.9) % 2.7, a = (j / 14) * 6.28, r = cyc * 5;
    sp.position.set(-8 + i * 8 + Math.cos(a) * r, 22 + Math.sin(a) * r - cyc * cyc * 0.8, -34); sp.visible = cyc > 0.15 && cyc < 2.0; sp.scale.setScalar(Math.max(0.2, 1.4 - cyc * 0.6)); }));
  return camera(k, "toon_rodeo");
}


// ------------------------------------------------------------------ vídeo de las luces de Navidad (12-12-2026): escenarios de su historia
let XMAS: "" | "wrap" | "on" | "blackout" | "prize" = "";
const withXmas = (fn: () => Built, mode: typeof XMAS) => () => { XMAS = mode; try { return fn(); } finally { XMAS = ""; } };
const SNOW_C = 0xeef3fa;
const BULB_C = [0xff3a3a, 0x3ad06a, 0xffd23a, 0x3aa0ff];
/** Tiras de luces de verdad: bombillas cada `gap` m sobre polilíneas (en metros, mundo). Encendidas: 4 colores que parpadean por turnos;
 *  apagadas: bombillas grises. Una malla instanciada por color (un solo dibujo cada una). */
function stringLights(k: Kit, lines: [number, number, number][][], on: boolean, gap = 0.28, r = 0.065, seed = 0) {
  const pts: THREE.Vector3[] = [];
  lines.forEach((ln) => { for (let i = 0; i + 1 < ln.length; i++) { const a = new THREE.Vector3(...ln[i]), b = new THREE.Vector3(...ln[i + 1]), n = Math.max(1, Math.round(a.distanceTo(b) / gap));
    for (let j = 0; j < n; j++) pts.push(a.clone().lerp(b, j / n)); } const e = ln[ln.length - 1]; pts.push(new THREE.Vector3(...e)); });
  const geo = new THREE.SphereGeometry(r, 8, 6), M = new THREE.Matrix4();
  const cols = on ? BULB_C : [0x6a6a72];
  const meshes = cols.map((c, ci) => { const mine = pts.filter((_, i) => (i + seed) % cols.length === ci);
    const im = new THREE.InstancedMesh(geo, on ? T(c, 0.95) : T(c), Math.max(1, mine.length)); mine.forEach((p, i) => im.setMatrixAt(i, M.makeTranslation(p.x, p.y, p.z))); im.count = mine.length;
    im.userData.air = true; im.userData.decor = true; k.s.add(im); return im; });
  if (on) k.ups.push((t) => meshes.forEach((m, i) => { m.visible = ((t * 1.6 + i * 0.25) % 1) > 0.18; }));
  return pts.length;
}
/** Rectángulo (marco) en el plano z, para contornear ventanas y puertas con luces. */
const rect = (x: number, y: number, w: number, h: number, z: number): [number, number, number][] => [[x - w / 2, y - h / 2, z], [x + w / 2, y - h / 2, z], [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z], [x - w / 2, y - h / 2, z]];
/** Contorno con luces de una casa de Kit.house en (X, Z), escala S, sin girar: aleros, hastial, cumbrera, esquinas, ventanas y puerta. */
function houseLights(X: number, Z: number, S: number): [number, number, number][][] {
  const w = (x: number, y: number, z: number): [number, number, number] => [X + x * S, y * S, Z + z * S];
  const L: [number, number, number][][] = [[w(-1.66, 1.76, 1.44), w(0, 3.1, 1.44), w(1.66, 1.76, 1.44)], [w(-1.66, 1.76, 1.44), w(-1.66, 1.76, -1.4)], [w(1.66, 1.76, 1.44), w(1.66, 1.76, -1.4)],
    [w(0, 3.12, 1.44), w(0, 3.12, -1.4)], [w(-1.33, 0.14, 1.14), w(-1.33, 1.74, 1.14)], [w(1.33, 0.14, 1.14), w(1.33, 1.74, 1.14)]];
  [-0.82, 0.82].forEach((wx) => L.push(rect(wx, 1.12, 0.72, 0.66, 1.2).map(([x, y, z]) => w(x, y, z))));
  L.push(rect(0, 0.62, 0.68, 1.08, 1.2).map(([x, y, z]) => w(x, y, z)));
  return L;
}
/** Espiral de luces alrededor de un pino de Kit.pine (escala s). */
const pineSpiral = (px: number, pz: number, s: number): [number, number, number][][] => [[...Array(60)].map((_, i) => { const u = i / 59, a = u * 6.28 * 5, rr = (0.95 - 0.85 * u) * s; return [px + rr * Math.cos(a), (0.75 + 2.0 * u) * s, pz + rr * Math.sin(a)] as [number, number, number]; })];
/** Pantalla de canvas del vídeo de Navidad: contador de la luz que se dispara, tique de la caja, carga de la subestación, premio. */
function xmasScreen(k: Kit, w: number, h: number, mode: "meter" | "receipt" | "load" | "prize") {
  const cv = document.createElement("canvas"); cv.width = 512; cv.height = Math.round(512 * h / w); fine(cv); const c = cv.getContext("2d")!, H2 = Math.round(512 * h / w);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  k.ups.push((t) => {
    c.textAlign = "center"; c.textBaseline = "middle";
    if (mode === "meter") {   // contador de la luz: disco que gira como un ventilador y cifra de kWh que no para de subir
      c.fillStyle = "#e8ece8"; c.fillRect(0, 0, 512, H2); c.fillStyle = "#1d1d22"; c.font = "800 40px Montserrat, Arial"; c.fillText("POWER METER", 256, H2 * 0.1);
      const kwh = Math.floor(48213 + t * t * 900); c.fillStyle = "#101418"; c.fillRect(66, H2 * 0.17, 380, H2 * 0.16); c.fillStyle = "#ff4a3a"; c.font = "900 76px Montserrat, Arial"; c.fillText(String(kwh).padStart(7, "0"), 256, H2 * 0.255);
      c.save(); c.translate(256, H2 * 0.62); c.rotate(t * 24); c.fillStyle = "#b8bcc4"; c.beginPath(); c.arc(0, 0, 150, 0, 6.3); c.fill(); c.fillStyle = "#d6262e"; c.fillRect(-12, -150, 24, 70); c.strokeStyle = "#5a5e66"; c.lineWidth = 6; c.stroke(); c.restore();
      c.fillStyle = "#d6262e"; c.font = "900 46px Montserrat, Arial"; c.fillText(Math.floor(t * 3) % 2 ? "!!! WARNING !!!" : "", 256, H2 * 0.93);
    } else if (mode === "receipt") {   // tique interminable de la caja
      c.fillStyle = "#0a1a10"; c.fillRect(0, 0, 512, H2); c.fillStyle = "#3ad06a"; c.font = "800 34px Montserrat, Arial"; c.fillText("XMAS LIGHTS x 2,000", 256, H2 * 0.2);
      c.fillText("EXTENSION CORDS x 300", 256, H2 * 0.36); c.font = "900 64px Montserrat, Arial"; c.fillStyle = "#ffd23a"; c.fillText(`TOTAL $${(4812 + Math.floor(t * 40)).toLocaleString("en-US")}`, 256, H2 * 0.66);
      c.font = "800 30px Montserrat, Arial"; c.fillStyle = "#ff6a5a"; c.fillText("STORE IS NOW EMPTY", 256, H2 * 0.88);
    } else if (mode === "load") {   // carga de la subestación disparada
      c.fillStyle = "#14080a"; c.fillRect(0, 0, 512, H2); c.fillStyle = "#fff"; c.font = "800 38px Montserrat, Arial"; c.fillText("GRID LOAD", 256, H2 * 0.14);
      const pct = Math.min(999, Math.floor(100 + t * t * 60)); c.fillStyle = "#3a3a3a"; c.fillRect(56, H2 * 0.28, 400, H2 * 0.18); c.fillStyle = Math.floor(t * 5) % 2 ? "#ff2a2a" : "#ffb02a"; c.fillRect(56, H2 * 0.28, 400 * Math.min(1, pct / 300), H2 * 0.18);
      c.font = "900 110px Montserrat, Arial"; c.fillText(`${pct}%`, 256, H2 * 0.68); c.fillStyle = "#ff4a3a"; c.font = "900 40px Montserrat, Arial"; c.fillText("OVERLOAD", 256, H2 * 0.9);
    } else {   // premio del concurso
      c.fillStyle = "#1a2a5a"; c.fillRect(0, 0, 512, H2); c.strokeStyle = "#ffd23a"; c.lineWidth = 12; c.strokeRect(14, 14, 484, H2 - 28);
      c.fillStyle = "#ffd23a"; c.font = "900 72px Montserrat, Arial"; c.fillText("1ST PLACE", 256, H2 * 0.24); c.fillStyle = "#fff"; c.font = "800 40px Montserrat, Arial"; c.fillText("BRIGHTEST HOUSE", 256, H2 * 0.44);
      c.fillStyle = "#ff6a5a"; c.font = "900 60px Montserrat, Arial"; c.fillText("PRIZE:", 256, H2 * 0.63); c.fillText("FLASHLIGHT", 256, H2 * 0.8);
    }
    tex.needsUpdate = true;
  });
  return m;
}
/** Farola de calle (4 m) con bombilla que se apaga con el apagón. */
function streetLamp(k: Kit, x: number, z: number, on: boolean) {
  const g = k.solid(k.group(x, 0, z), "pole"); k.cyl(0.08, 0.11, 4.0, 0x2a2e36, 0, 2.0, 0, g, 10); k.box(0.9, 0.08, 0.08, 0x2a2e36, 0.4, 3.95, 0, 0.02, g);
  const b = k.box(0.42, 0.2, 0.3, on ? 0xfff2b0 : 0x5a5e66, 0.8, 3.85, 0, 0.04, g); if (on) b.material = T(0xfff2b0, 0.95);
  if (on) { const pool = new THREE.Mesh(new THREE.CircleGeometry(2.2, 24), new THREE.MeshBasicMaterial({ color: 0xfff2b0, transparent: true, opacity: 0.22, depthWrite: false }));
    pool.rotation.x = -Math.PI / 2; pool.position.set(x + 0.8, 0.02, z); pool.userData.plane = true; pool.userData.decor = true; k.s.add(pool); }
  return g;
}
/** Muñeco de nieve (1,7 m) con bufanda roja, nariz de zanahoria y sombrero. */
function snowman(k: Kit, x: number, z: number) {
  const g = k.solid(k.group(x, 0, z), "prop"); k.ball(0.5, 0xf8faff, 0, 0.45, 0, g); k.ball(0.36, 0xf8faff, 0, 1.08, 0, g); k.ball(0.25, 0xf8faff, 0, 1.52, 0, g);
  k.mesh(new THREE.ConeGeometry(0.05, 0.25, 8), 0xff8a1a, 0, 1.53, 0.32, 0.01, g).rotation.x = Math.PI / 2;
  [-0.08, 0.08].forEach((ex) => k.ball(0.03, 0x1d1d22, ex, 1.6, 0.22, g)); k.cyl(0.29, 0.31, 0.1, 0xd6262e, 0, 1.3, 0, g, 16);
  k.cyl(0.26, 0.26, 0.03, 0x1d1d22, 0, 1.75, 0, g, 16); k.cyl(0.17, 0.17, 0.24, 0x1d1d22, 0, 1.88, 0, g, 16);
  return g;
}
/** Jardín de Earl en Navidad, de noche y con nieve: su casa de dos alturas con camino, porche y buzón, su coche en la entrada, pinos,
 *  muñeco de nieve, farolas y las casas de los vecinos con sus luces. «»: cajas de luces y escalera en el césped; «wrap»: todo cubierto
 *  de luces apagadas (casa, pinos y coche); «on»: todo encendido y el contador de la luz girando; «blackout»: solo brilla la casa de Earl
 *  (columna de luz al cielo), vecinos y farolas a oscuras; «prize»: apagón + mesa con el premio. */
function xmasyard(): Built {
  const mode = XMAS, lit = mode === "on" || mode === "blackout" || mode === "prize", dark = mode === "blackout" || mode === "prize";
  const k = new Kit(); if (dark) k.light(0x8a9ad8, 0x3a4a88, 0x1a2040, 5, 10, 7, 0.9); else k.light(0xb8c8ff, 0x6a7ab8, 0x3a4060, 5, 10, 7, 1.5); k.ground(SNOW_C);
  flat(k, 0xc8ccd4, 1.6, 8.5, 0, 0.012, -0.6);   // camino de entrada despejado
  flat(k, 0xb8bcc4, 3.2, 9, -5.0, 0.01, -0.6);   // entrada del coche
  const HX = 0, HZ = -7, S = 2.2;
  k.house(HX, HZ, 0xf2e2c4, 0x8a2a2a, 0, S, true);
  // casas de los vecinos (con luces de concurso; en el apagón, a oscuras)
  [[-12, -9, 0.3, 0xcfe3f5, 0x3f5a85], [12, -9, -0.3, 0xf6d0d6, 0x5a3a2a]].forEach(([x, z, ry, wall, roof]) => {
    k.house(x as number, z as number, wall as number, roof as number, ry as number, 2.0);
    if (!dark) { const g = k.group(x as number, 0, z as number); g.rotation.y = ry as number; g.userData.air = true; g.userData.decor = true;
      [-0.82, 0.82].forEach((wx) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.5 * 2, 0.44 * 2), new THREE.MeshBasicMaterial({ color: 0xffd98a })); p.position.set(wx * 2, 1.12 * 2, 1.15 * 2); g.add(p); });
      const sub = new Kit(); sub.s = g as unknown as THREE.Scene; stringLights(sub, houseLights(0, 0, 2.0), true, 0.4, 0.06, 1); sub.ups.forEach((u) => k.ups.push(u)); }
  });
  // la casa de Earl: luces de verdad sobre su contorno (o nada todavía)
  if (mode) stringLights(k, houseLights(HX, HZ, S), lit, 0.22, 0.07);
  if (dark) {   // columna de luz que sube al cielo desde su casa (se ve desde todo el pueblo)
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 4.5, 120, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff2b0, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    beam.position.set(HX, 64, HZ); beam.userData.air = true; beam.userData.decor = true; k.s.add(beam);
    k.ups.push((t) => { (beam.material as THREE.MeshBasicMaterial).opacity = 0.13 + 0.05 * Math.sin(t * 7); });
  }
  if (lit) {   // ventanas de Earl encendidas
    [-0.82, 0.82].forEach((wx) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.97), new THREE.MeshBasicMaterial({ color: 0xffe9a8 })); p.position.set(HX + wx * S, 1.12 * S, HZ + 1.16 * S); p.userData.plane = true; k.s.add(p); });
  }
  // contador de la luz en la fachada (plano de detalle en «on»)
  const mb = k.group(HX + 2.1, 1.3, HZ + 1.13 * S + 0.06); mb.userData.air = true; k.box(0.82, 1.1, 0.12, 0x8a8e96, 0, 0, 0, 0.03, mb);
  const ms = xmasScreen(k, 0.72, 0.98, "meter"); ms.position.z = 0.07; mb.add(ms); if (mode === "on") k.focus = ms;
  // pinos
  const PINES: [number, number, number][] = [...(mode === "wrap" || mode === "on" || mode === "blackout" ? [[2.3, -1.75, 1.25] as [number, number, number]] : []), [6.6, -3.2, 1.6], [-6.5, -4.6, 1.4], [6.0, -6.8, 1.6], [-6.2, -12, 1.9]];   // el primero, junto a él: «wraps the trees» se ve en el plano cerrado (23-12-2026)
  PINES.forEach(([x, z, s], i) => k.pine(x, z, s, 0x2e7a4a, i));
  if (mode) stringLights(k, PINES.slice(0, PINES.length - 1).flatMap(([x, z, s]) => pineSpiral(x, z, s)), lit, 0.22, 0.06, 2);
  // coche de Earl en la entrada (en «wrap» y después, cubierto de luces)
  const car = k.car(0xd6262e, -5.0, -0.9, Math.PI / 2);
  if (mode) { const cw = (lx: number, ly: number, lz: number): [number, number, number] => [-5.0 + lz, ly, -0.9 - lx];
    stringLights(k, [[cw(2.15, 0.98, 0.92), cw(-2.15, 0.98, 0.92), cw(-2.15, 0.98, -0.92), cw(2.15, 0.98, -0.92), cw(2.15, 0.98, 0.92)],
      [cw(0.9, 1.47, 0.82), cw(-1.3, 1.47, 0.82), cw(-1.3, 1.47, -0.82), cw(0.9, 1.47, -0.82), cw(0.9, 1.47, 0.82)]], lit, 0.22, 0.06, 3); }
  void car;
  snowman(k, 4.6, -1.0);
  const post = k.solid(k.group(-1.5, 0, -1.2), "mailbox"); k.cyl(0.05, 0.05, 1.0, 0x5a3a24, 0, 0.5, 0, post); k.box(0.5, 0.36, 0.3, 0x1d1d22, 0, 1.1, 0, 0.14, post);
  if (mode) stringLights(k, [Array.from({ length: 9 }, (_, i) => [-1.5 + 0.09 * Math.cos(i * 2.1), 0.1 + i * 0.11, -1.2 + 0.09 * Math.sin(i * 2.1)] as [number, number, number]),
    [[-1.76, 0.92, -1.03], [-1.24, 0.92, -1.03], [-1.24, 1.29, -1.03], [-1.76, 1.29, -1.03], [-1.76, 0.92, -1.03]]], lit, 0.22, 0.06, 4);   // el buzón, envuelto en luces
  streetLamp(k, -7.4, 1.2, !dark); streetLamp(k, 8.8, 0.4, !dark);
  if (!mode) {   // antes de colgarlas: cajas de luces apiladas y escalera apoyada en la casa
    const bx = k.solid(k.group(3.0, 0, -2.4), "prop"); [[0, 0], [0.62, 0], [0.3, 1]].forEach(([x, r], i) => { k.box(0.6, 0.36, 0.42, 0x2a8a4a, x, 0.18 + r * 0.36, 0, 0.03, bx); label(k, ["LIGHTS"], 0.5, 0.16, "#2a8a4a", "#ffffff", 3.0 + x, 0.2 + r * 0.36, -2.18); void i; });
    const ld = k.solid(k.group(-2.6, 0, -2.0), "ladder");   // escalera de tijera, de pie (1,8 m)
    [-1, 1].forEach((sd) => { const leg = k.group(0, 0, 0, ld); leg.rotation.x = sd * 0.22; [-0.25, 0.25].forEach((x) => k.box(0.05, 1.86, 0.05, 0xb8bcc4, x, 0.9, 0, 0.01, leg)); if (sd > 0) for (let y = 0.35; y < 1.7; y += 0.33) k.box(0.5, 0.04, 0.05, 0xb8bcc4, 0, y, 0, 0.005, leg); });
  }
  if (mode === "prize") {   // mesa del jurado con el premio: una linterna
    const tb = k.solid(k.group(-2.6, 0, -2.0), "table"); k.box(1.6, 0.06, 0.8, 0xf2f2ee, 0, 0.82, 0, 0.02, tb); k.box(1.62, 0.6, 0.02, 0xd6262e, 0, 0.5, 0.4, 0.01, tb);
    [[-0.7, -0.32], [0.7, -0.32], [-0.7, 0.32], [0.7, 0.32]].forEach(([x, z]) => k.box(0.05, 0.8, 0.05, 0x8a8e96, x, 0.4, z, 0.01, tb));
    const fl = k.group(-0.2, 0.9, 0, tb); k.cyl(0.06, 0.06, 0.3, 0x1d1d22, 0, 0, 0, fl, 12).rotation.z = Math.PI / 2; k.cyl(0.09, 0.06, 0.1, 0xd8a838, 0.2, 0, 0, fl, 12).rotation.z = Math.PI / 2;
    const sg = k.group(-2.6, 1.55, -2.35); sg.userData.air = true; const ps = xmasScreen(k, 0.9, 0.8, "prize"); sg.add(ps); k.focus = ps;
    [-0.5, 0.5].forEach((x) => k.box(0.04, 0.75, 0.04, 0x8a8e96, x, -0.5, -0.02, 0.005, sg));
  }
  return camera(k, "toon_xmasyard");
}
/** Ferretería: pasillo largo de estanterías metálicas llenas de cajas de luces (vacías: se las ha llevado Earl), carro hasta arriba de
 *  cajas, caja registradora con el tique y la cajera llorando, carteles colgados de pasillo, palés y suelo de baldosa. */
function hardware(): Built {
  const k = new Kit(); k.light(0xfffaf0, 0xe8eef2, 0x8a8a8a, 3, 9, 6, 1.7);
  flat(k, 0xffffff, 40, 40, 0, 0, -6).material = tiles("check", "#e8e4dc", "#d8d2c6", 18);
  k.box(13, 10, 0.3, 0xe8d8b8, 0, 5, -16.2, 0.05);   // pared del fondo (sala honda: laterales, techo y pared de delante en ROOMS)
  label(k, ["HOLIDAY SUPER HARDWARE"], 7, 0.9, "#d6262e", "#ffffff", 0, 3.6, -16.03);
  // dos pasillos de estanterías a cada lado del centro
  [-3.6, 3.6].forEach((sx, si) => {
    const sh = k.solid(k.group(sx, 0, -9), "shelf"); k.box(1.0, 2.4, 12, 0x8a96a4, 0, 1.2, 0, 0.03, sh);
    for (let y = 0.3; y < 2.4; y += 0.55) { k.box(1.2, 0.05, 12, 0xc8ccd4, 0, y, 0, 0.01, sh);
      for (let z = -5.6; z < 5.8; z += 0.55) if (rnd(z * 7 + y * 13 + si) > 0.86) k.box(0.4, 0.28, 0.45, [0x2a8a4a, 0xd6262e, 0x2a6ad6][Math.floor(rnd(z + y) * 3)], (si ? -1 : 1) * 0.42, y + 0.17, z, 0.03, sh); }   // casi vacías: quedan 3 cajas
    const hs = k.group(sx * 0.55, 3.4, -6 - si * 3); hs.userData.air = true; k.box(2.0, 0.6, 0.06, 0x1d4a8a, 0, 0, 0, 0.02, hs);
    const lb = label(k, [si ? "AISLE 9: EXTENSION CORDS" : "AISLE 7: XMAS LIGHTS"], 1.9, 0.5, "#1d4a8a", "#ffffff", 0, 0, 0); lb.removeFromParent(); lb.position.z = 0.04; hs.add(lb);
    [-0.7, 0.7].forEach((x) => k.box(0.02, 0.9, 0.02, 0x8a8e96, x, 0.75, 0, 0.005, hs));
  });
  // carro de la compra hasta arriba de cajas de luces
  const cart = k.solid(k.group(1.8, 0, -0.9), "cart"); cart.rotation.y = -0.4;
  k.box(0.6, 0.5, 0.9, 0xb8bcc4, 0, 0.75, 0, 0.02, cart); [[-0.25, -0.38], [0.25, -0.38], [-0.25, 0.38], [0.25, 0.38]].forEach(([x, z]) => { k.box(0.03, 0.5, 0.03, 0x8a8e96, x, 0.25, z, 0.005, cart); k.cyl(0.06, 0.06, 0.04, 0x1d1d22, x, 0.06, z, cart, 10).rotation.z = Math.PI / 2; });
  k.box(0.6, 0.04, 0.04, 0xd6262e, 0, 1.1, 0.48, 0.01, cart);
  for (let i = 0; i < 14; i++) k.box(0.34, 0.2, 0.26, [0x2a8a4a, 0xd6262e, 0x2a6ad6, 0xffd23a][i % 4], -0.15 + (i % 2) * 0.3, 1.1 + Math.floor(i / 4) * 0.2, -0.3 + ((i >> 1) % 2) * 0.3, 0.02, cart);
  // caja registradora con tique (plano de detalle) y la cajera
  const ck = k.solid(k.group(-3.3, 0, -1.4), "counter"); ck.rotation.y = 0.5; k.box(1.8, 1.0, 0.8, 0xd6262e, 0, 0.5, 0, 0.04, ck); k.box(1.9, 0.06, 0.9, 0x3a3e46, 0, 1.03, 0, 0.01, ck);
  const reg = k.group(0.4, 1.06, 0, ck); k.box(0.5, 0.18, 0.45, 0x3a3e46, 0, 0.09, 0, 0.03, reg); const scr = xmasScreen(k, 0.5, 0.34, "receipt"); scr.position.set(0, 0.42, 0.06); reg.add(scr); k.focus = scr;
  k.box(0.04, 0.24, 0.04, 0x3a3e46, 0, 0.3, -0.02, 0.005, reg);
  const tape = k.box(0.12, 0.6, 0.005, 0xffffff, -0.2, 1.4, 0.2, 0.002, ck); tape.userData.air = true;   // tique larguísimo colgando
  const cs = k.solid(k.group(-3.9, 0, -2.4), "person"); k.cyl(0.18, 0.22, 0.85, 0x2a4a8a, 0, 0.42, 0, cs, 10); k.cyl(0.24, 0.24, 0.6, 0xd6262e, 0, 1.15, 0, cs, 12);
  k.ball(0.16, 0xe8b88a, 0, 1.62, 0, cs); k.ball(0.17, 0x5a3a24, 0, 1.68, -0.04, cs);
  const tears = [-0.06, 0.06].map((x) => { const d = k.ball(0.025, 0x7ac8ff, x, 1.6, 0.15, cs); d.userData.air = true; return d; });
  k.ups.push((t) => tears.forEach((d, i) => { d.position.y = 1.6 - ((t * 0.8 + i * 0.5) % 1) * 0.4; }));
  // palés con cajas al fondo
  [[-1.2, -14], [1.4, -14.5]].forEach(([x, z]) => { const p = k.solid(k.group(x, 0, z), "pallet"); k.box(1.2, 0.14, 1.0, 0xb08a5a, 0, 0.07, 0, 0.02, p); k.box(1.0, 0.8, 0.8, 0xc8a87a, 0, 0.55, 0, 0.04, p); });
  return camera(k, "toon_hardware");
}
/** Subestación eléctrica de noche: valla metálica con cartel de peligro, transformadores con aletas y aisladores, pórticos de celosía
 *  con cables, panel de carga disparado (plano de detalle), chispas y humo saliendo del transformador. */
function substation(): Built {
  const k = new Kit(); k.light(0xb8c8ff, 0x5a6aa8, 0x2a3048, -5, 10, 6, 1.5); k.ground(SNOW_C);
  flat(k, 0x8a8e96, 30, 16, 0, 0.008, -9);   // grava dentro del recinto
  // valla del recinto
  const fz = -1.2; for (let x = -14; x <= 14; x += 2) { const p = k.solid(k.group(x, 0, fz), "fence"); k.cyl(0.05, 0.05, 2.4, 0x8a8e96, 0, 1.2, 0, p, 8); }
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(28, 2.2), new THREE.MeshBasicMaterial({ map: canvasTex(64, (c) => { c.clearRect(0, 0, 64, 64); c.strokeStyle = "#b8bcc4"; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 0); c.lineTo(64, 64); c.moveTo(64, 0); c.lineTo(0, 64); c.stroke(); }, 40, 3), transparent: true, side: THREE.DoubleSide }));
  mesh.position.set(0, 1.2, fz); mesh.userData.plane = true; mesh.userData.decor = true; k.s.add(mesh);
  const sgn = k.group(-2.6, 1.3, fz + 0.06); sgn.userData.air = true; k.box(1.1, 0.7, 0.03, 0xffd23a, 0, 0, 0, 0.01, sgn);
  const ds = label(k, ["DANGER", "HIGH VOLTAGE"], 1.0, 0.6, "#ffd23a", "#1d1d22", 0, 0, 0); ds.removeFromParent(); ds.position.z = 0.02; sgn.add(ds);
  // transformadores
  [[-5, -6], [0, -7], [5, -6]].forEach(([x, z], i) => {
    const tr = k.solid(k.group(x, 0, z), "transformer"); k.box(2.4, 0.3, 1.8, 0x5a5e66, 0, 0.15, 0, 0.02, tr); k.box(2.0, 2.2, 1.4, 0x7a8a7a, 0, 1.4, 0, 0.06, tr);
    for (let f = -0.9; f <= 0.9; f += 0.2) k.box(0.05, 1.8, 0.3, 0x6a7a6a, f, 1.4, 0.82, 0.01, tr);
    [-0.6, 0, 0.6].forEach((ix) => { for (let d = 0; d < 5; d++) k.cyl(0.13, 0.13, 0.08, 0xc8a87a, ix, 2.6 + d * 0.12, 0, tr, 12); k.cyl(0.03, 0.03, 0.7, 0x8a8e96, ix, 2.85, 0, tr, 6); });
    if (i === 1) k.smoke(x, 3.6, z, 0x4a4a52, 2);
  });
  // pórticos de celosía con cables
  [-9, 9].forEach((x) => { const tw = k.solid(k.group(x, 0, -9), "tower"); [-0.8, 0.8].forEach((lx) => k.box(0.16, 9, 0.16, 0x9aa0a8, lx, 4.5, 0, 0.01, tw)); for (let y = 0.8; y < 9; y += 0.9) { const b = k.box(1.8, 0.06, 0.06, 0x9aa0a8, 0, y, 0, 0.005, tw); b.rotation.z = (Math.round(y) % 2 ? 1 : -1) * 0.45; } k.box(4, 0.2, 0.2, 0x9aa0a8, 0, 9, 0, 0.01, tw); });
  [-1.4, 0, 1.4].forEach((dx) => { const w = k.box(18, 0.03, 0.03, 0x2a2e36, dx * 0.2, 8.7, -9 + dx, 0.002); w.userData.air = true; });
  // panel de carga (plano de detalle)
  const pn = k.solid(k.group(4.6, 0, 0.0), "panel"); pn.rotation.y = -0.35; k.box(1.4, 2.0, 0.6, 0xb8bcc4, 0, 1.0, 0, 0.04, pn); const ls = xmasScreen(k, 1.1, 0.9, "load"); ls.position.set(0, 1.4, 0.31); pn.add(ls); k.focus = ls;
  // chispas que saltan del transformador del centro
  const sparks = [...Array(24)].map((_, i) => { const s = k.ball(0.06, i % 2 ? 0xffd23a : 0xffffff, 0, 0, 0); s.material = T(i % 2 ? 0xffd23a : 0xffffff, 0.95); s.userData.air = true; return s; });
  k.ups.push((t) => sparks.forEach((s, i) => { const cyc = (t * 1.3 + rnd(i) * 3) % 1.1, a = rnd(i + 7) * 6.28, v = 2 + rnd(i + 3) * 3;
    s.position.set(Math.cos(a) * v * cyc, 3.0 + v * cyc * 1.2 - 4.9 * cyc * cyc, -7 + Math.sin(a) * v * cyc * 0.5); s.visible = cyc < 0.8 && s.position.y > 0.1; }));
  [[-12, -14, 2.0], [12, -15, 2.1], [-14, -4, 1.8]].forEach(([x, z, s], i) => k.pine(x, z, s, 0x2e6a44, i + 7));
  streetLamp(k, -8, 1.4, true);
  return camera(k, "toon_substation");
}

// ------------------------------------------------------------------ vídeo de la caja de autopago (12-12-2026, 21:30): escenarios de su historia
let SHOP: "" | "unexpected" | "alarm" | "swat" = "";
const withShop = (fn: () => Built, mode: typeof SHOP) => () => { SHOP = mode; try { return fn(); } finally { SHOP = ""; } };
/** Pantalla de canvas del vídeo del autopago: caja (bienvenida / «UNEXPECTED ITEM» / llamando a los SWAT) y letrero LED de la tienda. */
function shopScreen(k: Kit, w: number, h: number, mode: "welcome" | "unexpected" | "alarm" | "marquee") {
  const cv = document.createElement("canvas"); cv.width = 512; cv.height = Math.round(512 * h / w); fine(cv); const c = cv.getContext("2d")!, H2 = Math.round(512 * h / w);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  k.ups.push((t) => {
    c.textAlign = "center"; c.textBaseline = "middle"; const blink = Math.floor(t * 4) % 2 === 0;
    if (mode === "welcome") {
      c.fillStyle = "#eaf6ff"; c.fillRect(0, 0, 512, H2); c.fillStyle = "#2a6ad6"; c.fillRect(0, 0, 512, H2 * 0.2); c.fillStyle = "#fff"; c.font = "900 44px Montserrat, Arial"; c.fillText("FRESH MART", 256, H2 * 0.1);
      c.fillStyle = "#1d1d22"; c.font = "800 40px Montserrat, Arial"; c.fillText("BANANA x1", 256, H2 * 0.38); c.fillStyle = "#2a8a4a"; c.font = "900 80px Montserrat, Arial"; c.fillText("$0.25", 256, H2 * 0.58);
      c.fillStyle = "#3ad06a"; c.fillRect(96, H2 * 0.74, 320, H2 * 0.17); c.fillStyle = "#fff"; c.font = "900 40px Montserrat, Arial"; c.fillText("PAY", 256, H2 * 0.825);
    } else if (mode === "unexpected") {
      c.fillStyle = blink ? "#ffd23a" : "#ff3a3a"; c.fillRect(0, 0, 512, H2); c.fillStyle = "#1d1d22"; c.font = "900 62px Montserrat, Arial";
      ["UNEXPECTED", "ITEM IN", "BAGGING", "AREA"].forEach((s, i) => c.fillText(s, 256, H2 * (0.18 + i * 0.2)));
    } else if (mode === "alarm") {
      c.fillStyle = "#14080a"; c.fillRect(0, 0, 512, H2); c.fillStyle = blink ? "#ff2a2a" : "#3a8aff"; c.font = "900 70px Montserrat, Arial"; c.fillText("CALLING", 256, H2 * 0.25); c.fillText("SWAT", 256, H2 * 0.48);
      c.fillStyle = "#fff"; c.font = "800 34px Montserrat, Arial"; c.fillText("PLEASE STAY", 256, H2 * 0.7); c.fillText("WITH YOUR BANANA", 256, H2 * 0.84);
    } else {   // letrero LED de la fachada
      c.fillStyle = "#0a0a12"; c.fillRect(0, 0, 512, H2); c.fillStyle = blink ? "#ff3a3a" : "#ffd23a"; c.font = "900 64px Montserrat, Arial"; c.fillText("WANTED:", 256, H2 * 0.3);
      c.fillText("BANANA MAN", 256, H2 * 0.68);
    }
    tex.needsUpdate = true;
  });
  return m;
}
/** Plátanos de verdad (racimo de 5 de ~19 cm), amarillos con la punta marrón. */
function bananas(k: Kit, p: THREE.Object3D, x: number, y: number, z: number, n = 5, ry = 0) {
  const g = k.group(x, y, z, p); g.rotation.y = ry;
  for (let i = 0; i < n; i++) { const b = k.mesh(new THREE.TorusGeometry(0.09, 0.022, 8, 12, 2.0), 0xffd23a, (i - (n - 1) / 2) * 0.035, 0.02, 0, 0.01, g); b.rotation.set(Math.PI / 2, 0, 2.2 + (i - n / 2) * 0.12); }
  return g;
}
/** Persona sencilla de 1,8 m (o 1,7): pantalones, camiseta o uniforme, cabeza y gorra o casco. Para la empleada adolescente y los SWAT. */
function extra(k: Kit, x: number, z: number, body: number, legs: number, i = 0, helmet = false, ry = 0) {
  const g = k.solid(k.group(x, 0, z), "person"); g.rotation.y = ry; const b = k.group(0, 0, 0, g);
  if (has("clay_depth")) {   // la misma gente que en los sitios del kit (24-12-2026: eran cajas con una bola por cabeza)
    const R = (q: number) => rnd(i * 13 + Math.round(x * 7 + z * 3) + q), SK = [0xf2c8a8, 0xe0a878, 0xc8946a, 0x8a5a3a, 0xf6d2b8], HR = [0x3a2214, 0x6a4a22, 0xc8a060, 0x1d1414, 0x8a3a1a, 0xb8b8b8];
    clayFigure(b, { hair: !helmet, style: ["short", "spiky", "crop", "bald", "puff"][Math.floor(R(1) * 5)], glasses: !helmet && R(2) < 0.25, beard: !helmet && R(3) < 0.3, mood: helmet ? 1 : Math.floor(R(4) * 4), wear: helmet ? 0 : [0, 1, 4, 5][Math.floor(R(5) * 4)], wearC: [0xd6262e, 0x2a6ad6, 0xf2a32a, 0x3a3a40][Math.floor(R(6) * 4)] },
      (c) => T(c), body, legs, SK[Math.floor(R(7) * SK.length)], HR[Math.floor(R(8) * HR.length)]);
    { b.updateMatrixWorld(true); const hh = new THREE.Box3().setFromObject(b).max.y; if (hh > 1.84) b.scale.y = 1.84 / hh; }   // con el tupé puesto, nadie pasa de 1,84 m (algunos llevan algo encima de la cabeza)
    if (helmet) { const h = k.mesh(new THREE.SphereGeometry(0.232, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), 0x1b1d24, 0, 1.635, -0.005, 0.02, b); h.scale.set(1, 0.92, 1);
      k.mesh(new THREE.TorusGeometry(0.232, 0.014, 8, 28), 0x2c313c, 0, 1.632, -0.005, 0, b).rotation.x = Math.PI / 2; const lens = k.mesh(new THREE.SphereGeometry(1, 18, 10), 0x6fb7d8, 0, 1.75, 0.185, 0, b); lens.scale.set(0.12, 0.04, 0.05); lens.rotation.x = -0.4;
      const sh = label(k, ["SWAT"], 0.3, 0.1, "#2a3040", "#ffffff", 0, 0, 0); sh.removeFromParent(); sh.position.set(0, 1.2, 0.165); b.add(sh); }
    const sway = (t: number) => { b.rotation.z = 0.025 * Math.sin(t * 1.6 + i); b.rotation.y = 0.16 * Math.sin(t * 0.5 + i * 2.1); }; k.ups.push(sway);
    if (has("cel_look")) { g.userData.figUps = [sway]; g.userData.fig = { seed: i * 17 + Math.round(Math.abs(x) * 7 + Math.abs(z) * 3) + 5, ry, top: body, pants: legs, skin: SK[Math.floor(R(7) * SK.length)], hairC: HR[Math.floor(R(8) * HR.length)], style: ["short", "spiky", "crop", "bald", "puff"][Math.floor(R(1) * 5)], glasses: !helmet && R(2) < 0.25, beard: !helmet && R(3) < 0.3, mood: helmet ? 1 : Math.floor(R(4) * 4), wear: helmet ? 0 : [0, 1, 4, 5][Math.floor(R(5) * 4)], wearC: [0xd6262e, 0x2a6ad6, 0xf2a32a, 0x3a3a40][Math.floor(R(6) * 4)], swat: helmet }; }
    return g;
  }
  [-0.1, 0.1].forEach((lx) => k.cyl(0.08, 0.08, 0.86, legs, lx, 0.43, 0, b, 10));
  k.box(0.46, 0.62, 0.28, body, 0, 1.17, 0, 0.1, b); k.ball(0.15, 0xe8b88a, 0, 1.63, 0, b);
  if (helmet) { k.mesh(new THREE.SphereGeometry(0.17, 14, 10, 0, Math.PI * 2, 0, 1.6), 0x1d2230, 0, 1.66, 0, 0.02, b); k.box(0.5, 0.36, 0.3, 0x2a3040, 0, 1.22, 0.02, 0.06, b);
    const sh = label(k, ["SWAT"], 0.3, 0.1, "#2a3040", "#ffffff", 0, 0, 0); sh.removeFromParent(); sh.position.set(0, 1.25, 0.18); b.add(sh); }
  else { k.ball(0.16, 0x5a3a24, 0, 1.7, -0.04, b); }
  [-1, 1].forEach((s) => k.cyl(0.05, 0.05, 0.55, s > 0 && helmet ? 0x2a3040 : body, s * 0.29, 1.15, 0, b, 8));
  k.ups.push((t) => { b.rotation.z = 0.04 * Math.sin(t * 2 + i); });
  return g;
}
/** Caja de autopago: mueble con escáner de cristal, pantalla en su poste, zona de embolsado con báscula y bolsas, y luz numerada encima
 *  (verde; roja parpadeando en la alarma). */
function kiosk(k: Kit, x: number, z: number, n: number, mine: boolean) {
  const g = k.solid(k.group(x, 0, z), "kiosk");
  k.box(0.7, 0.9, 0.6, 0xe8ecf0, 0, 0.45, 0, 0.04, g); k.box(0.72, 0.04, 0.62, 0x3a3e46, 0, 0.92, 0, 0.01, g);
  const gl = k.box(0.4, 0.02, 0.36, 0x9fd8ff, 0, 0.95, 0.02, 0.005, g); gl.material = T(0x9fd8ff, mine && SHOP ? 0.6 : 0.2);
  const post = k.group(0, 0.94, -0.24, g); k.box(0.06, 0.55, 0.06, 0x8a8e96, 0, 0.27, 0, 0.01, post);
  const sc = k.group(0, 0.62, 0.02, post); sc.rotation.x = -0.25; k.box(0.5, 0.4, 0.05, 0x1d1d22, 0, 0, 0, 0.02, sc);
  const bag = k.group(0.68, 0, 0, g); k.box(0.62, 0.82, 0.56, 0xc8ccd4, 0, 0.41, 0, 0.03, bag); k.box(0.6, 0.04, 0.54, 0x8a8e96, 0, 0.84, 0, 0.01, bag);   // báscula
  [-0.2, 0.2].forEach((bx) => k.box(0.02, 0.5, 0.02, 0x8a8e96, bx, 1.1, -0.2, 0.005, bag)); k.box(0.42, 0.02, 0.02, 0x8a8e96, 0, 1.34, -0.2, 0.005, bag);
  k.box(0.36, 0.42, 0.24, 0xf8f8f4, 0, 1.1, -0.12, 0.08, bag);   // bolsa abierta (vacía)
  const pole = k.group(-0.3, 0.92, -0.26, g); k.cyl(0.02, 0.02, 1.1, 0x8a8e96, 0, 0.55, 0, pole, 6);
  const lamp = k.cyl(0.11, 0.11, 0.2, 0x3ad06a, 0, 1.2, 0, pole, 14); const red = SHOP === "alarm" || (mine && SHOP === "unexpected");
  lamp.material = T(red ? 0xff2a2a : 0x3ad06a, 0.9); const num = label(k, [String(n)], 0.16, 0.12, "#1d1d22", "#ffffff", 0, 0, 0); num.removeFromParent(); num.position.set(0, 1.42, 0.01); pole.add(num);
  if (red) { const off = T(0x5a1a1a); const on = lamp.material; k.ups.push((t) => { lamp.material = Math.floor(t * 5 + n) % 2 ? on : off; }); }
  return { g, sc };
}
/** Zona de autopago del súper «FRESH MART»: 4 cajas en fila (la de Earl con un plátano en el escáner y la pantalla en primer plano),
 *  atril de la empleada adolescente con el móvil, frutería al fondo (montañas de plátanos, manzanas y naranjas), pasillos con
 *  estanterías llenas, columna de carros, cartel colgado «SELF CHECKOUT» y, en la alarma, rotativos rojos en el techo. */
function checkout(): Built {
  const alarm = SHOP === "alarm";
  const k = new Kit(); if (alarm) k.light(0xffd0d0, 0xd8a0a8, 0x6a4a4a, 3, 9, 6, 1.6); else k.light(0xfffaf0, 0xe8eef2, 0x8a8a8a, 3, 9, 6, 1.7);
  flat(k, 0xffffff, 40, 40, 0, 0, -4).material = tiles("check", "#f2f0ea", "#cfd8d2", 18);
  k.box(14, 10, 0.3, 0xdfeee4, 0, 5, -14.2, 0.05);   // pared del fondo (laterales, techo y pared de delante en ROOMS)
  label(k, ["FRESH MART"], 4.2, 0.7, "#2a8a4a", "#ffffff", 0, 2.75, -14.03);
  // cuatro cajas de autopago
  const XS = [-4.2, -1.4, 1.4, 4.2]; let my: THREE.Object3D | null = null;
  XS.forEach((x, i) => { const { sc } = kiosk(k, x, -2.6, i + 1, i === 1); if (i === 1) my = sc; else { const d = label(k, [""], 0.44, 0.34, "#2a6ad6", "#fff", 0, 0, 0); d.removeFromParent(); d.position.z = 0.03; sc.add(d); } });
  const ms = shopScreen(k, 0.44, 0.34, SHOP === "unexpected" ? "unexpected" : alarm ? "alarm" : "welcome"); ms.position.z = 0.03; (my as unknown as THREE.Object3D).add(ms); k.focus = ms;
  const bn = k.group(-1.4, 0.97, -2.58); bn.userData.air = true; bananas(k, bn, 0, 0, 0, 1);   // EL plátano, en el escáner
  const sign = k.group(0, 2.85, -3.4); sign.userData.air = true; sign.userData.wallSign = true;   // el cartel colgado también se quita si cae detrás del titular (24-12-2026)
  k.box(3.2, 0.6, 0.08, 0x2a6ad6, 0, 0, 0, 0.02, sign);
  const sl = label(k, ["SELF CHECKOUT"], 3.0, 0.5, "#2a6ad6", "#ffffff", 0, 0, 0); sl.removeFromParent(); sl.position.z = 0.05; sign.add(sl);
  [-1.4, 1.4].forEach((x) => k.box(0.02, 1.4, 0.02, 0x8a8e96, x, 1.0, 0, 0.005, sign));
  // atril de la empleada (16 años, mirando el móvil; en la alarma, encogida de hombros)
  const pd = k.solid(k.group(5.3, 0, -0.6), "podium"); k.box(0.7, 1.1, 0.5, 0x2a8a4a, 0, 0.55, 0, 0.04, pd); k.box(0.8, 0.05, 0.6, 0xd8d2c6, 0, 1.12, 0, 0.01, pd);
  const tn = extra(k, 5.3, -1.4, 0x2a8a4a, 0x2a3a5a, 3, false, -0.3);
  const ph = k.box(0.08, 0.15, 0.02, 0x1d1d22, 0, 1.35, 0.25, 0.005, tn); ph.userData.air = true; ph.rotation.x = -0.6;
  // columna de carros
  for (let i = 0; i < 4; i++) { const cg = k.solid(k.group(-5.4, 0, -0.6 - i * 0.35), "cart"); if (i) cg.userData.kind = ""; k.box(0.6, 0.5, 0.8, 0xb8bcc4, 0, 0.75, 0, 0.02, cg);
    [[-0.25, -0.34], [0.25, -0.34], [-0.25, 0.34], [0.25, 0.34]].forEach(([wx, wz]) => { k.box(0.03, 0.5, 0.03, 0x8a8e96, wx, 0.25, wz, 0.005, cg); k.cyl(0.06, 0.06, 0.04, 0x1d1d22, wx, 0.06, wz, cg, 10).rotation.z = Math.PI / 2; });
    k.box(0.6, 0.04, 0.04, 0xd6262e, 0, 1.08, 0.42, 0.01, cg); }
  // frutería al fondo
  [[-2.6, -7.5, "banana"], [0, -7.5, "apple"], [2.6, -7.5, "orange"]].forEach(([x, z, f], i) => {
    const tb = k.solid(k.group(x as number, 0, z as number), "stand"); k.box(2.0, 0.8, 1.2, 0x8a5a32, 0, 0.4, 0, 0.04, tb); k.box(2.1, 0.06, 1.3, 0x6a4422, 0, 0.82, 0, 0.01, tb);
    if (f === "banana") for (let j = 0; j < 12; j++) bananas(k, tb, -0.75 + (j % 6) * 0.3, 0.88 + Math.floor(j / 6) * 0.08, -0.25 + Math.floor(j / 6) * 0.4, 5, j);
    else for (let j = 0; j < 40; j++) k.ball(0.07, f === "apple" ? (j % 3 ? 0xd6262e : 0x7ac84a) : 0xff9a1a, -0.8 + (j % 10) * 0.18, 0.92 + 0.05 * Math.floor(j / 20), -0.4 + Math.floor(j / 10) % 4 * 0.26, tb);
    const tag = label(k, [["BANANAS 25¢", "APPLES", "ORANGES"][i]], 1.0, 0.26, "#ffd23a", "#1d1d22", x as number, 1.25, (z as number) + 0.62); tag.userData.air = true;
  });
  // pasillos con estanterías llenas
  [-5.0, 5.0].forEach((sx, si) => {
    const sh = k.solid(k.group(sx, 0, -9.5), "shelf"); k.box(1.0, 2.2, 7, 0x8a96a4, 0, 1.1, 0, 0.03, sh);
    for (let y = 0.3; y < 2.2; y += 0.5) { k.box(1.2, 0.05, 7, 0xc8ccd4, 0, y, 0, 0.01, sh);
      for (let z = -3.2; z < 3.3; z += 0.4) k.box(0.3, 0.32, 0.3, [0xd6262e, 0xffd23a, 0x2a6ad6, 0x3ad06a, 0xff8ad6][Math.floor(rnd(z * 5 + y * 11 + si) * 5)], (si ? -1 : 1) * 0.42, y + 0.19, z, 0.03, sh); }
  });
  if (alarm) {   // rotativos rojos en el techo y cinta de «POLICE LINE» alrededor de la caja de Earl
    [-3, 0, 3].forEach((x, i) => { const rg = k.group(x, 4.25, -1); rg.userData.air = true; k.cyl(0.18, 0.2, 0.2, 0x5a1a1a, 0, 0, 0, rg, 12);
      const bm = new THREE.Mesh(new THREE.ConeGeometry(0.9, 3.2, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xff2a2a, transparent: true, opacity: 0.13, depthWrite: false, side: THREE.DoubleSide }));
      bm.position.set(0, -0.2, 1.5); bm.rotation.x = -Math.PI / 2 + 0.5; bm.userData.decor = true; const piv = k.group(0, 0, 0, rg); piv.add(bm);
      k.ups.push((t) => { piv.rotation.y = t * 6 + i * 2; }); });
    const tp = k.box(3.6, 0.08, 0.01, 0xffd23a, -1.4, 1.0, -1.7, 0.002); tp.userData.air = true;
    const tl = label(k, ["POLICE LINE · DO NOT CROSS"], 3.4, 0.08, "#ffd23a", "#1d1d22", -1.4, 1.0, -1.69); tl.userData.air = true;
    [-3.2, 0.4].forEach((x) => k.solid(k.cyl(0.03, 0.03, 1.0, 0xff8a1a, x, 0.5, -1.7, undefined, 8), "pole"));
  }
  return camera(k, "toon_checkout");
}
/** Coche de policía (turismo a escala real) con barra de luces roja y azul que parpadea y «POLICE» en las puertas. */
function policeCar(k: Kit, x: number, z: number, ry: number, i: number) {
  const c = k.car(0x2a2d38, x, z, ry, false, "sedan", { two: 0xf4f4f2 });   // negro con techo y puertas blancas
  const R = k.box(0.5, 0.14, 0.3, 0xff2a2a, -0.2, 1.52, 0.35, 0.04, c.body), B = k.box(0.5, 0.14, 0.3, 0x2a6aff, -0.2, 1.52, -0.35, 0.04, c.body);
  const rOn = T(0xff2a2a, 0.95), bOn = T(0x2a6aff, 0.95), off = T(0x3a3e46); k.box(0.3, 0.06, 1.1, 0x3a3e46, -0.2, 1.46, 0, 0.01, c.body);
  k.ups.push((t) => { const a = Math.floor(t * 6 + i) % 2 === 0; R.material = a ? rOn : off; B.material = a ? off : bOn; });
  [0.92, -0.92].forEach((s) => { const l = label(k, ["POLICE"], 1.2, 0.22, "#f4f4f2", "#1d1d22", 0, 0, 0); l.removeFromParent(); l.position.set(-0.1, 0.7, s); if (s < 0) l.rotation.y = Math.PI; c.body.add(l); });
  return c;
}
/** Aparcamiento del FRESH MART de día: fachada del súper con cristaleras, puertas y letrero LED, plazas pintadas, coches aparcados,
 *  corral de carros, farolas, carritos sueltos y árboles. «swat»: coches de policía con luces en semicírculo, furgón SWAT, agentes,
 *  helicóptero con el rotor girando y foco sobre Earl, y el letrero dice «WANTED: BANANA MAN» (plano de detalle). */
function lot(): Built {
  const swat = SHOP === "swat";
  const k = new Kit(); k.light(); k.ground(0x7cc95a);
  flat(k, 0x5a5e66, 44, 30, 0, 0.008, -4);   // asfalto del aparcamiento (se anda por él: no es calzada)
  for (let x = -19; x <= 19; x += 2.8) [-9.5, 3.5].forEach((z) => flat(k, 0xf4f4f0, 0.1, 5, x, 0.012, z));   // plazas
  // fachada del súper
  k.zone(1, () => {
    const st = k.solid(k.group(0, 0, -17), "building"); k.box(28, 6.5, 6, 0xf2ead8, 0, 3.25, 0, 0.1, st); k.box(28.4, 0.6, 6.4, 0x2a8a4a, 0, 6.6, 0, 0.05, st);
    [-10, -6, 6, 10].forEach((x) => k.box(3.2, 2.6, 0.06, 0x9fd8ff, x, 1.6, 3.02, 0.03, st)); [-1.2, 1.2].forEach((x) => k.box(2.2, 2.6, 0.06, 0x6a8aa8, x, 1.3, 3.02, 0.03, st));
    label(k, ["FRESH MART"], 6, 1.0, "#2a8a4a", "#ffffff", 0, 3.3, -13.9);
  });
  const led = k.solid(k.group(9.5, 0, -11.5), "pole"); k.box(0.4, 3.2, 0.4, 0x8a8e96, 0, 1.6, 0, 0.03, led); k.box(3.6, 1.8, 0.3, 0x1d1d22, 0, 4.0, 0, 0.05, led);
  const ls = shopScreen(k, 3.4, 1.6, "marquee"); ls.position.set(0, 4.0, 0.16); led.add(ls); if (swat) k.focus = ls; else ls.visible = false;
  if (!swat) { const sale = label(k, ["BANANAS 25¢"], 3.4, 1.6, "#ffd23a", "#1d1d22", 9.5, 4.0, -11.33); sale.userData.air = true; k.focus = sale; }
  // corral de carros y farolas
  const cr = k.solid(k.group(-11, 0, -6.5), "corral"); [[-1.2, 0], [1.2, 0]].forEach(([x]) => k.box(0.06, 1.0, 2.4, 0x8a8e96, x, 0.5, 0, 0.01, cr)); k.box(2.5, 0.06, 0.06, 0x8a8e96, 0, 1.0, -1.2, 0.01, cr);
  label(k, ["CART RETURN"], 1.6, 0.35, "#2a6ad6", "#ffffff", -11, 1.3, -7.68).userData.air = true;
  [[-12, -2], [12, -2], [-12, -13], [12, -13]].forEach(([x, z]) => streetLamp(k, x, z, false));
  // coches aparcados
  [[-16.8, -9.5, 0xd6262e], [-14, -9.5, 0x2a6ad6], [14, -9.5, 0xffd23a], [16.8, -9.5, 0x3ad06a], [-16.8, 3.5, 0x8a8e96], [16.8, 3.5, 0x7a3ad6]].forEach(([x, z, c]) => k.car(c, x, z, Math.PI / 2, false, anyCar(x + z)));
  if (swat) {
    policeCar(k, -5.2, -5.5, 0.5, 0); policeCar(k, 5.4, -5.8, -0.5, 1); policeCar(k, 0, -9.2, Math.PI / 2 + 0.1, 2);
    const van = k.car(0x2a3040, -8.0, -1.2, 0.2, true, "van"); const vl = label(k, ["SWAT"], 1.4, 0.4, "#2a3040", "#ffffff", 0, 0, 0); vl.removeFromParent(); vl.position.set(-1.0, 0.85, 0.96); van.body.add(vl);
    [[-4.2, -3.05, 0.3], [4.4, -3.2, -0.3], [-1.9, -7.0, 0.1], [2.1, -7.2, -0.1], [7.6, -3.2, -0.5]].forEach(([x, z, r], i) => extra(k, x, z, 0x2a3040, 0x1d2230, i, true, r));
    // helicóptero: cabina, cola, patines y rotor girando; foco sobre Earl
    const hc = k.group(4.6, 4.6, -10.5); hc.userData.air = true; hc.rotation.y = 0.4;
    k.ball(1.2, 0x2a3040, 0, 0, 0, hc).scale.set(1.5, 1, 1); k.ball(0.7, 0x9fd8ff, 1.0, 0.1, 0, hc).scale.set(1, 0.9, 1.1); k.box(4, 0.35, 0.35, 0x2a3040, -3.0, 0.3, 0, 0.1, hc);
    [-0.7, 0.7].forEach((z) => k.box(3, 0.08, 0.08, 0x1d1d22, 0, -1.3, z, 0.02, hc));
    const rot = k.group(0, 1.15, 0, hc); [0, Math.PI / 2].forEach((a) => k.box(7, 0.05, 0.25, 0x1d1d22, 0, 0, 0, 0.02, rot).rotation.y = a);
    const tr = k.group(-4.9, 0.45, 0.2, hc); k.box(0.05, 1.2, 0.15, 0x1d1d22, 0, 0, 0, 0.01, tr);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(1.8, 6.5, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff6c8, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide }));
    cone.position.set(2.4, 2.4, -6.2); cone.rotation.set(-0.5, 0, 0.5); cone.userData.decor = true; k.s.add(cone);
    k.ups.push((t) => { rot.rotation.y = t * 22; tr.rotation.z = t * 30; hc.position.y = 4.6 + 0.3 * Math.sin(t * 1.5); });
  } else {   // carritos sueltos y un cliente con su carro
    const cg = k.solid(k.group(5.2, 0, -4.5), "cart"); cg.rotation.y = 0.6; k.box(0.6, 0.5, 0.8, 0xb8bcc4, 0, 0.75, 0, 0.02, cg); [[-0.25, -0.34], [0.25, -0.34], [-0.25, 0.34], [0.25, 0.34]].forEach(([wx, wz]) => k.box(0.03, 0.5, 0.03, 0x8a8e96, wx, 0.25, wz, 0.005, cg));
    extra(k, -4.8, -7.5, 0x3a8ad6, 0x2a3a5a, 1, false, 0.4);
  }
  [[-20, -22, 1.8], [20, -21, 1.9], [-22, -4, 1.6], [22, -6, 1.7]].forEach(([x, z, s], i) => k.tree(x, z, s, [0x4caf50, 0x43a047, 0x5cbf5a][i % 3], i + 20));
  return camera(k, "toon_lot");
}

// ------------------------------------------------------------------ vídeo de la DMV (12-12-2026, 00:00): Earl muere esperando y el cielo también es una DMV
let DMV: "" | "wait" = "";
const withDmv = (fn: () => Built, mode: typeof DMV) => () => { DMV = mode; try { return fn(); } finally { DMV = ""; } };
/** Pantalla «NOW SERVING» (canvas): número que se atiende y el de Earl debajo; en el cielo, con letras doradas. */
function servingScreen(k: Kit, w: number, h: number, now: string, heaven: boolean) {
  const cv = document.createElement("canvas"); cv.width = 512; cv.height = Math.round(512 * h / w); fine(cv); const c = cv.getContext("2d")!, H2 = Math.round(512 * h / w);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  k.ups.push((t) => {
    c.textAlign = "center"; c.textBaseline = "middle"; const blink = Math.floor(t * 2) % 2 === 0;
    c.fillStyle = heaven ? "#fff8e6" : "#0a0a12"; c.fillRect(0, 0, 512, H2);
    c.fillStyle = heaven ? "#c89a1a" : "#ff3a3a"; c.font = "900 58px Montserrat, Arial"; c.fillText("NOW SERVING", 256, H2 * 0.2);
    c.fillStyle = heaven ? "#8a6a10" : (blink ? "#3aff7a" : "#1a8a3a"); c.font = "900 150px Montserrat, Arial"; c.fillText(now, 256, H2 * 0.55);
    c.fillStyle = heaven ? "#5a4a2a" : "#ffd23a"; c.font = "800 44px Montserrat, Arial"; c.fillText("YOU: A-847", 256, H2 * 0.86);
    tex.needsUpdate = true;
  });
  return m;
}
/** Fila de 4 sillas de plástico atornilladas a una barra (escala real: asiento a 45 cm, respaldo hasta 85 cm). */
function chairRow(k: Kit, x: number, z: number, c: number, web = false) {
  const g = k.solid(k.group(x, 0, z), "chairs");
  k.box(2.4, 0.06, 0.08, 0x8a8e96, 0, 0.32, 0, 0.01, g); [-1.0, 1.0].forEach((lx) => k.box(0.06, 0.32, 0.4, 0x8a8e96, lx, 0.16, 0, 0.01, g));
  for (let i = 0; i < 4; i++) { const sx = -0.9 + i * 0.6; k.box(0.5, 0.06, 0.45, c, sx, 0.45, 0, 0.03, g); k.box(0.5, 0.42, 0.06, c, sx, 0.68, -0.22, 0.03, g); k.box(0.04, 0.12, 0.04, 0x8a8e96, sx, 0.38, 0, 0.005, g);
    if (web) { const w = k.box(0.48, 0.38, 0.005, 0xffffff, sx, 0.68, -0.18, 0.001, g); w.material = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45 }); } }
  return g;
}
/** Persona de 1,8 m con barba blanca larga (los que llevan años esperando) o, en el cielo, ángel: túnica blanca, alas y aureola. */
function waiter(k: Kit, x: number, z: number, body: number, i: number, old: boolean, angel = false, ry = 0) {
  const g = extra(k, x, z, body, angel ? 0xf4f4f2 : 0x2a3a5a, i, false, ry);
  if (old) { const b = k.mesh(new THREE.ConeGeometry(0.13, 0.42, 10), 0xf4f4f2, 0, 1.36, 0.12, 0.01, g); b.rotation.x = Math.PI; }
  if (angel) {
    const h = k.mesh(new THREE.TorusGeometry(0.13, 0.025, 8, 24), 0xffd84a, 0, 1.93, 0, 0.01, g); h.rotation.x = Math.PI / 2; h.material = T(0xffd84a, 0.85);
    [-1, 1].forEach((s) => { const w = k.ball(0.22, 0xffffff, s * 0.24, 1.3, -0.2, g); w.scale.set(0.7, 1.4, 0.25); w.rotation.z = s * 0.4; });
  }
  return g;
}
/** Oficina de la DMV: mostrador con 4 ventanillas (solo una abierta, con Brenda), pantalla «NOW SERVING A-12» colgada (plano de detalle),
 *  máquina de números, filas de sillas de plástico, Boat Guy con su remo y el cartel «WAITING SINCE 2019», bandera, reloj y carteles.
 *  «wait»: años después — telarañas, barbas blancas, calendario de 2047 y la pantalla avanza… a A-13. */
function dmv(): Built {
  const wait = DMV === "wait";
  const k = new Kit(); k.light(0xfff6e0, 0xe8ecd8, 0x8a8a7a, 3, 9, 6, 1.6);
  flat(k, 0xffffff, 40, 40, 0, 0, -4).material = tiles("check", "#e6e2d2", "#c8c6b2", 18);
  k.box(14, 10, 0.3, 0xd6d8c0, 0, 5, -12.2, 0.05);
  label(k, ["DEPARTMENT OF MOTOR VEHICLES"], 5.8, 0.55, "#1d4a8a", "#ffffff", -1.15, 3.78, -12.03);
  label(k, [wait ? "DEC 2047" : "DEC 2026"], 1.0, 0.7, "#ffffff", "#d6262e", 4.6, 2.6, -12.03);
  const ck = k.group(-4.6, 2.7, -12.03); k.cyl(0.32, 0.32, 0.05, 0xffffff, 0, 0, 0, ck, 20).rotation.x = Math.PI / 2; const hand = k.box(0.03, 0.26, 0.01, 0x1d1d22, 0, 0.1, 0.04, 0.005, ck);
  k.ups.push((t) => { hand.rotation.z = -t * (wait ? 9 : 0.4); });   // en «wait» el reloj vuela (pasan años)
  // mostrador con 4 ventanillas
  const ct = k.solid(k.group(0, 0, -9.6), "counter"); k.box(11, 1.1, 0.8, 0x8a7a5a, 0, 0.55, 0, 0.04, ct); k.box(11.2, 0.06, 0.9, 0xd8d2c0, 0, 1.13, 0, 0.01, ct);
  [-4.1, -1.4, 1.4, 4.1].forEach((x, i) => {
    const gl = k.box(2.2, 1.1, 0.04, 0xcfe9ff, x, 1.75, 0.1, 0.01, ct); gl.material = new THREE.MeshBasicMaterial({ color: 0xcfe9ff, transparent: true, opacity: has("clean_frame") ? 0.06 : 0.35 });
    k.box(0.08, 1.2, 0.1, 0x6a6e76, x - 1.3, 1.75, 0.1, 0.01, ct);
    const n = label(k, [String(i + 1)], 0.4, 0.4, "#1d4a8a", "#ffffff", 0, 0, 0); n.removeFromParent(); n.position.set(x, 2.55, 0.1); ct.add(n);
    if (i) { const cl = label(k, ["CLOSED"], 0.9, 0.28, "#d6262e", "#ffffff", 0, 0, 0); cl.removeFromParent(); cl.position.set(x, 1.6, 0.14); ct.add(cl); }
  });
  k.box(0.08, 1.2, 0.1, 0x6a6e76, 5.4, 1.75, 0.1, 0.01, ct);
  for (let i = 0; i < 8; i++) k.box(0.3, 0.02, 0.22, 0xffffff, 2.6 + (i % 4) * 0.4, 1.17 + Math.floor(i / 4) * 0.02, 0.1, 0.002, ct);   // formularios
  waiter(k, -4.1, -10.7, 0x7a3ad6, 2, wait);   // Brenda, la única ventanilla abierta
  // pantalla NOW SERVING colgada del techo
  const sg = k.group(3.45, 2.95, -6.5); sg.rotation.y = -0.25; sg.userData.air = true; k.box(2.6, 1.5, 0.14, 0x1d1d22, 0, 0, 0, 0.03, sg);
  [-1.0, 1.0].forEach((x) => k.box(0.03, 0.5, 0.03, 0x8a8e96, x, 0.95, 0, 0.005, sg));
  const sc = servingScreen(k, 2.4, 1.3, wait ? "A-13" : "A-12", false); sc.position.z = 0.08; sg.add(sc); k.focus = sc;
  // máquina de números con su cartel
  const tm = k.solid(k.group(4.9, 0, -1.8), "kiosk"); tm.rotation.y = -0.5; k.cyl(0.08, 0.12, 1.0, 0x8a8e96, 0, 0.5, 0, tm, 12); k.box(0.4, 0.45, 0.3, 0xd6262e, 0, 1.2, 0, 0.06, tm);
  k.box(0.12, 0.08, 0.02, 0xffffff, 0, 1.05, 0.16, 0.003, tm);
  const tk = label(k, ["TAKE A NUMBER"], 0.9, 0.24, "#ffd23a", "#1d1d22", 0, 0, 0); tk.removeFromParent(); tk.position.set(0, 1.6, 0); tm.add(tk); k.box(0.02, 0.18, 0.02, 0x8a8e96, 0, 1.45, 0, 0.003, tm);
  // filas de sillas
  [-3.2, -5.2, -7.2].forEach((z, j) => [-3.4, 3.4].forEach((x) => chairRow(k, x, z, [0x2a6ad6, 0xff8a1a, 0x2a6ad6][j], wait)));
  // gente esperando de pie entre las filas; Boat Guy con remo, gorro de pesca y cartel
  const bg = waiter(k, 2.0, -1.9, 0x3a8a5a, 1, wait, false, -0.3);
  const oar = k.group(0.36, 0, 0.05, bg); k.cyl(0.025, 0.025, 1.6, 0xb08a5a, 0, 0.9, 0, oar, 8); k.box(0.16, 0.42, 0.03, 0xb08a5a, 0, 0.12, 0, 0.01, oar);
  k.cyl(0.2, 0.17, 0.12, 0xc8b47a, 0, 1.8, -0.02, bg, 14);
  const bs = label(k, ["WAITING", "SINCE 2019"], 0.6, 0.36, "#ffffff", "#1d1d22", 0, 0, 0); bs.removeFromParent(); bs.position.set(-0.05, 1.12, 0.2); bg.add(bs);
  waiter(k, -4.8, -4.2, 0xd6262e, 3, wait, false, 0.4); waiter(k, 3.6, -6.2, 0xffd23a, 4, wait, false, -0.2); waiter(k, -1.6, -8.2, 0x2a6ad6, 5, wait);
  // bandera y planta (seca con los años)
  const fp = k.solid(k.group(-5.8, 0, -8.6), "pole"); k.cyl(0.03, 0.03, 2.6, 0xd8a838, 0, 1.3, 0, fp, 8); k.box(0.9, 0.55, 0.02, 0xd6262e, 0.46, 2.25, 0, 0.005, fp); k.box(0.36, 0.3, 0.025, 0x1d4a8a, 0.2, 2.37, 0, 0.005, fp);
  const pl = k.solid(k.group(5.6, 0, -8.6), "plant"); k.cyl(0.25, 0.2, 0.45, 0xb05a3a, 0, 0.22, 0, pl, 12); k.mesh(leafShape(4, 9), wait ? 0x9a7a4a : 0x3f9a44, 0, 0.88, 0, 0.02, pl).scale.setScalar(0.99);
  return camera(k, "toon_dmv");
}
/** El cielo, que también es una DMV: suelo de nubes, puerta dorada con arco y cartel, cabina «HEAVEN DMV» con ángel funcionario,
 *  pantalla «NOW SERVING A-12» (plano de detalle), filas de ángeles con aureola entre cintas, máquina de números y nubes en 360°. */
function heaven(): Built {
  const k = new Kit(); k.light(0xfff2e0, 0xffe4f2, 0xf0e8ff, 5, 10, 7, 2.0); k.ground(0xf2f0fa);
  // puerta del cielo
  k.zone(1, () => {
    const gt = k.solid(k.group(0, 0, -15), "gate");
    [-3.2, 3.2].forEach((x) => { k.box(0.8, 5.2, 0.8, 0xfff8e6, x, 2.6, 0, 0.08, gt); k.ball(0.45, 0xffd84a, x, 5.5, 0, gt); });
    for (let x = -2.6; x <= 2.7; x += 0.4) k.cyl(0.04, 0.04, 4.2, 0xffd84a, x, 2.1, 0, gt, 8);
    const arc = k.mesh(new THREE.TorusGeometry(3.2, 0.12, 10, 40, Math.PI), 0xffd84a, 0, 4.6, 0, 0.02, gt); arc.material = T(0xffd84a, 0.4);
    const hl = label(k, ["HEAVEN"], 2.4, 0.6, "#fff8e6", "#c89a1a", 0, 0, 0); hl.removeFromParent(); hl.position.set(0, 6.4, 0.1); gt.add(hl);
  });
  // cabina HEAVEN DMV
  const bo = k.solid(k.group(0, 0, -9.5), "booth"); k.box(3.6, 1.1, 1.0, 0xfff8e6, 0, 0.55, 0, 0.05, bo); k.box(3.8, 0.06, 1.1, 0xffd84a, 0, 1.13, 0, 0.01, bo);
  [-1.7, 1.7].forEach((x) => k.cyl(0.06, 0.06, 1.6, 0xffd84a, x, 1.9, 0, bo, 10)); k.box(4.0, 0.2, 1.4, 0xfff8e6, 0, 2.8, 0, 0.05, bo);
  const bl = label(k, ["HEAVEN DMV"], 2.6, 0.45, "#1d4a8a", "#ffd84a", 0, 0, 0); bl.removeFromParent(); bl.position.set(0, 2.8, 0.72); bo.add(bl);
  for (let i = 0; i < 6; i++) k.box(0.3, 0.02, 0.22, 0xffffff, -1.2 + i * 0.12, 1.17 + i * 0.02, 0.1, 0.002, bo);
  waiter(k, 0, -10.6, 0xf4f4f2, 6, false, true);   // ángel funcionario
  const sp = k.solid(k.group(2.6, 0, -8.0), "pole"); k.cyl(0.05, 0.05, 3.2, 0xffd84a, 0, 1.6, 0, sp, 8); k.box(2.2, 1.3, 0.14, 0xffd84a, 0, 3.6, 0, 0.03, sp);
  const sc = servingScreen(k, 2.0, 1.1, "A-12", true); sc.position.set(0, 3.6, 0.08); sp.add(sc); k.focus = sc;
  // dos filas de ángeles entre cintas
  [-2.6, -5.6].forEach((lx, L) => {
    [-0.62, 0.62].forEach((dx) => { const st = k.solid(k.group(lx + dx, 0, -5), "stanchion");
      for (let z = -3.6; z <= 3.61; z += 1.8) { k.cyl(0.04, 0.04, 0.95, 0xffd84a, 0, 0.48, z, st, 8); k.cyl(0.13, 0.13, 0.04, 0xffd84a, 0, 0.02, z, st, 12); }
      k.box(0.03, 0.06, 7.2, 0xd6262e, 0, 0.9, 0, 0.005, st); });
    for (let i = 0; i < 4; i++) waiter(k, lx, -8.0 + i * 1.6, [0xf4f4f2, 0xeae6ff, 0xfff2e0][i % 3], 7 + i + L * 4, i % 2 === 1, true);
  });
  waiter(k, 4.8, -3.5, 0xf4f4f2, 20, true, true, -0.4);
  const tm = k.solid(k.group(4.6, 0, -1.2), "kiosk"); tm.rotation.y = -0.5; k.cyl(0.08, 0.12, 1.0, 0xffd84a, 0, 0.5, 0, tm, 12); k.box(0.4, 0.45, 0.3, 0xfff8e6, 0, 1.2, 0, 0.06, tm);
  const tk = label(k, ["TAKE A NUMBER"], 0.9, 0.24, "#ffd84a", "#1d1d22", 0, 0, 0); tk.removeFromParent(); tk.position.set(0, 1.6, 0); tm.add(tk); k.box(0.02, 0.18, 0.02, 0xffd84a, 0, 1.45, 0, 0.003, tm);
  const ws = k.solid(k.group(-5.0, 0, -11), "sign"); k.cyl(0.04, 0.04, 2.0, 0xffd84a, 0, 1.0, 0, ws, 8);
  const wl = label(k, ["WAIT TIME:", "ETERNITY"], 1.5, 0.7, "#fff8e6", "#d6262e", 0, 0, 0); wl.removeFromParent(); wl.position.set(0, 2.2, 0.05); ws.add(wl);
  // nubes en 360°
  for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2, R = 13 + 10 * rnd(i + 3); const x = Math.sin(a) * R, z = -Math.cos(a) * R - 3; if (Math.abs(x) < 9 && z > -24) continue;
    const cg = k.group(x, 0, z); cg.userData.kind = "plant"; const s = 1 + rnd(i) * 1.4; [[0, 0.3, 0, 1], [0.8, 0.2, 0.2, 0.7], [-0.8, 0.2, -0.1, 0.75], [0.2, 0.9, 0, 0.6]].forEach(([cx, cy, cz, r]) => k.ball(r * s, 0xffffff, cx * s, cy * s, cz * s, cg)); }
  return camera(k, "toon_heaven");
}

// ------------------------------------------------------------------ vídeo del reposabrazos (13-12-2026, 19:00): Earl gana la guerra del reposabrazos y su fila acaba en la cinta de equipajes
let ARM: "" | "war" | "row" = "";
const withArm = (fn: () => Built, mode: typeof ARM) => () => { ARM = mode; try { return fn(); } finally { ARM = ""; } };
/** Pasajero sentado (1,8 m de pie): torso, cabeza con pelo, muslos sobre el asiento, piernas hasta el suelo y brazos en los reposabrazos.
 *  big: «linebacker» (hombros anchos y brazos gordos que invaden el reposabrazos). Mira hacia +z (morro del avión). */
function seated(k: Kit, p: THREE.Object3D, x: number, body: number, i: number, big = false) {
  const g = k.group(x, 0, 0, p); const w = big ? 0.56 : 0.4;
  [-0.09, 0.09].forEach((lx) => { k.box(0.15, 0.14, 0.42, 0x3a4a6a, lx, 0.56, 0.08, 0.04, g); k.box(0.13, 0.5, 0.14, 0x3a4a6a, lx, 0.25, 0.3, 0.04, g); k.box(0.14, 0.08, 0.24, 0x2a2a2e, lx, 0.04, 0.36, 0.02, g); });
  k.box(w, 0.6, 0.26, body, 0, 0.84, -0.1, 0.08, g); k.ball(big ? 0.17 : 0.15, 0xe8b88a, 0, 1.3, -0.08, g); k.ball(big ? 0.15 : 0.16, [0x5a3a24, 0x1d1d22, 0xc89a4a][i % 3], 0, 1.37, -0.13, g);
  [-1, 1].forEach((s) => { const a = k.cyl(big ? 0.08 : 0.05, big ? 0.08 : 0.05, 0.42, body, s * (w / 2 + 0.04), 0.82, 0.02, g, 8); a.rotation.x = 0.9; });
  return g;
}
/** Fila de 3 asientos de avión (ventanilla, medio, pasillo): bastidor, cojín, respaldo alto con reposacabezas, 4 reposabrazos.
 *  tape: cinta roja en los dos reposabrazos del asiento del medio (la «frontera» de la azafata). Devuelve el grupo y el asiento del medio. */
function seatRow(k: Kit, x: number, z: number, c: number, solid = true) {
  const g = solid ? k.solid(k.group(x, 0, z), "seats") : k.group(x, 0, z);
  k.box(1.42, 0.06, 0.06, 0x8a8e96, 0, 0.3, 0, 0.01, g); [-0.6, 0.6].forEach((lx) => k.box(0.05, 0.3, 0.44, 0x8a8e96, lx, 0.15, 0, 0.01, g));
  const mids: THREE.Object3D[] = [];
  for (let i = 0; i < 3; i++) { const sx = -0.47 + i * 0.47; const s = k.group(sx, 0, 0, g); mids.push(s);
    k.box(0.44, 0.12, 0.48, c, 0, 0.42, 0.02, 0.05, s); k.box(0.44, 0.72, 0.12, c, 0, 0.82, -0.22, 0.05, s); k.box(0.36, 0.12, 0.13, 0xeef0f2, 0, 1.12, -0.21, 0.03, s); }
  const arms = [-0.705, -0.235, 0.235, 0.705].map((ax) => { const a = k.group(ax, 0, 0, g); k.box(0.05, 0.04, 0.42, 0x6a6e76, 0, 0.64, 0.0, 0.01, a); k.box(0.04, 0.22, 0.04, 0x6a6e76, 0, 0.52, 0.16, 0.005, a); return a; });
  return { g, mid: mids[1], arms };
}
/** Cabina de avión de pasillo único (3-3), vista desde la cocina delantera: filas de asientos hacia atrás, pasajeros, ventanillas,
 *  portaequipajes, alfombra con franja de pasillo, cortina de la cocina y carrito. Fila 1 a la izquierda = la de Earl, con dos «linebackers»
 *  y el asiento del medio vacío. «war»: cinta roja en los reposabrazos, muro de almohadas, banderita en el posavasos y la azafata. */
function cabin(): Built {
  const war = ARM === "war";
  const k = new Kit(); k.light(0xfff6ea, 0xe6eef8, 0x8a8a8a, 2, 9, 8, 1.5);
  flat(k, 0x4a5a7a, 4, 24, 0, 0.004, -2.4); flat(k, 0x8a2a3a, 0.5, 24, 0, 0.008, -2.4);
  k.box(3.8, 2.6, 0.3, 0xeef0f2, 0, 1.3, -14.2, 0.04);   // mamparo trasero
  label(k, ["LAVATORY", "OCCUPIED"], 0.9, 0.36, "#d6262e", "#ffffff", 0, 1.9, -14.03);
  let hero: ReturnType<typeof seatRow> | null = null;
  for (let r = 0; r < 15; r++) { const z = -0.55 - r * 0.86; [-1.1, 1.1].forEach((sx) => {
    const row = seatRow(k, sx, z, r < 3 ? 0x2a4a8a : 0x3a5a9a);
    if (r === 0 && sx < 0) { hero = row; seated(k, row.g, -0.47, 0xd6262e, 1, true); seated(k, row.g, 0.47, 0x2a8a4a, 2, true); return; }
    [0, 1, 2].forEach((j) => { if (rnd(r * 7 + j + (sx > 0 ? 3 : 0)) < 0.62) seated(k, row.g, -0.47 + j * 0.47, [0xffd23a, 0x7a3ad6, 0x2aa8d6, 0xff8a1a, 0xe8e8e8][(r + j) % 5], r + j); });
  }); }
  const h = hero!;
  if (war) {
    [1, 2].forEach((ai) => { const t = k.box(0.07, 0.02, 0.44, 0xff2a2a, 0, 0.67, 0, 0.002, h.arms[ai]); t.material = T(0xff2a2a, 0.5);
      [-0.12, 0.0, 0.12].forEach((tz) => { const c = k.box(0.075, 0.022, 0.03, 0xffffff, 0, 0.672, tz + 0.06, 0.002, h.arms[ai]); c.material = T(0xffffff, 0.4); }); });   // cinta roja con rayas de «frontera»
    [-0.235, 0.235].forEach((px) => k.box(0.1, 0.4, 0.2, 0xffffff, px, 0.88, -0.12, 0.06, h.g));   // muro de almohadas detrás de la cinta
    const fl = k.group(0.0, 0.48, 0.14, h.mid); k.cyl(0.008, 0.008, 0.32, 0x1d1d22, 0, 0.16, 0, fl, 6); k.box(0.26, 0.16, 0.006, 0xd6262e, 0.13, 0.24, 0, 0.002, fl); k.box(0.11, 0.08, 0.008, 0x1d4a8a, 0.055, 0.28, 0, 0.002, fl);
    for (let i = 0; i < 3; i++) k.box(0.15, 0.012, 0.007, 0xffffff, 0.185, 0.2 + i * 0.03, 0, 0.001, fl);
    const fa = extra(k, 0.0, -3.2, 0x1d3a6a, 0x1d3a6a, 4, false, 0.2); k.box(0.3, 0.12, 0.02, 0xd6262e, 0.0, 1.38, 0.15, 0.01, fa);   // azafata con pañuelo rojo
    const rl = k.group(0.22, 1.1, 0.12, fa); k.cyl(0.03, 0.03, 0.12, 0xff2a2a, 0, 0, 0, rl, 10).rotation.x = Math.PI / 2;   // rollo de cinta en la mano
  }
  k.focus = k.group(0, war ? 0.78 : 0.7, 0.05, h.mid);   // plano de detalle a la altura del asiento (cinta, almohadas y bandera)
  label(k, ["EXIT"], 0.45, 0.18, "#d6262e", "#ffffff", -1.2, 2.15, -14.03);
  return camera(k, "toon_cabin");
}
/** Recogida de equipajes: cinta 3 ovalada que gira (maletas que dan vueltas), boca con cortinas de goma, cartel BAGGAGE CLAIM, pantalla
 *  de llegadas, gente esperando y carritos. «row»: la fila de asientos de Earl (corona y banderita) da vueltas en la cinta con las maletas. */
function baggage(): Built {
  const row = ARM === "row";
  const k = new Kit(); k.light(0xfff6ea, 0xe6eef8, 0x8a8a8a, 3, 9, 6, 1.6);
  flat(k, 0xffffff, 40, 40, 0, 0, -4).material = tiles("check", "#d8dce2", "#c4c8d0", 20);
  k.box(14, 10, 0.3, 0xdfe4ea, 0, 5, -12.2, 0.05);
  label(k, ["BAGGAGE CLAIM"], 5.0, 0.7, "#1d1d22", "#ffd23a", 0, 3.85, -12.03);
  // pantalla de llegadas
  const ab = k.group(-4.2, 2.6, -12.03); k.box(2.6, 1.3, 0.1, 0x1d1d22, 0, 0, 0, 0.02, ab);
  const at = label(k, ["ARRIVALS", "FLT 9  LANDED", "CAROUSEL 3"], 2.4, 1.1, "#0a0a12", "#3aff7a", 0, 0, 0); at.removeFromParent(); at.position.set(0, 0, 0.06); ab.add(at);
  // cinta ovalada: isla central + cinta alrededor (8 m de recta, radio exterior 2,4 m)
  const CZ = -6.2, L = 6, R = 1.95;
  const cb = k.solid(k.group(0, 0, CZ), "carousel");
  k.box(L, 0.42, 4.8, 0x8a8e96, 0, 0.21, 0, 0.04, cb); [-L / 2, L / 2].forEach((x) => k.cyl(2.4, 2.4, 0.42, 0x8a8e96, x, 0.21, 0, cb, 36));
  k.box(L, 0.03, 4.6, 0x3a3e46, 0, 0.43, 0, 0.005, cb); [-L / 2, L / 2].forEach((x) => k.cyl(2.3, 2.3, 0.03, 0x3a3e46, x, 0.43, 0, cb, 36));
  k.box(L, 0.5, 3.0, 0xb8bcc4, 0, 0.5, 0, 0.04, cb); [-L / 2, L / 2].forEach((x) => k.cyl(1.5, 1.5, 0.5, 0xb8bcc4, x, 0.5, 0, cb, 30));
  const ch = k.group(0, 0.75, -0.6, cb); k.box(1.8, 1.6, 1.2, 0x8a8e96, 0, 0.8, 0, 0.04, ch);   // boca de salida con cortinas de goma
  for (let i = 0; i < 6; i++) k.box(0.26, 0.9, 0.02, 0x1d1d22, -0.65 + i * 0.26, 0.55, 0.61, 0.004, ch);
  const n3 = label(k, ["3"], 0.6, 0.6, "#ffd23a", "#1d1d22", 0, 0, 0); n3.removeFromParent(); n3.position.set(0, 1.9, 0.61); ch.add(n3);
  // recorrido de la cinta (óvalo a mitad de la cinta): posición y giro para s en metros
  const per = 2 * L + 2 * Math.PI * R;
  const path = (s: number): [number, number, number] => { s = ((s % per) + per) % per;
    if (s < L) return [-L / 2 + s, CZ + R, 0]; s -= L;
    if (s < Math.PI * R) { const a = s / R; return [L / 2 + R * Math.sin(a), CZ + R * Math.cos(a), -a]; } s -= Math.PI * R;
    if (s < L) return [L / 2 - s, CZ - R, -Math.PI]; s -= L; const a = s / R; return [-L / 2 - R * Math.sin(a), CZ - R * Math.cos(a), -Math.PI - a]; };
  const ride = (o: THREE.Object3D, s0: number, v = 0.55) => { o.userData.air = true; const set = (t: number) => { const [x, z, ry] = path(s0 + v * t); o.position.set(x, 0.45, z); o.rotation.y = ry; }; set(0); k.ups.push(set); };
  const bagC = [0xd6262e, 0x1d1d22, 0x2a6ad6, 0x3a8a5a, 0xffd23a, 0x7a3ad6, 0xff8a1a];
  const nb = row ? 7 : 12;
  for (let i = 0; i < nb; i++) { const s0 = (row ? 3.2 : 0) + i * (row ? (per - 3.2) / nb : per / nb); const b = k.group(0, 0, 0);
    const w = 0.5 + 0.2 * rnd(i), hh = 0.32 + 0.12 * rnd(i + 2); k.box(w, hh, 0.3, bagC[i % bagC.length], 0, hh / 2, 0, 0.06, b); k.box(0.2, 0.04, 0.04, 0x1d1d22, 0, hh + 0.03, 0, 0.01, b); ride(b, s0); }
  if (row) {   // la fila de Earl dando vueltas: tres asientos, corona en el del medio y banderita
    const sr = seatRow(k, 0, 0, 0x2a4a8a, false); ride(sr.g, 0.2);
    const cr = k.group(0, 0.5, 0.02, sr.mid); k.mesh(new THREE.CylinderGeometry(0.13, 0.12, 0.08, 20, 1, true), 0xf2c84a, 0, 0.04, 0, 0.015, cr).material = T(0xf2c84a, 0.4);
    const fl = k.group(0.3, 0.48, 0.1, sr.mid); k.cyl(0.006, 0.006, 0.34, 0x1d1d22, 0, 0.17, 0, fl, 6); k.box(0.16, 0.1, 0.005, 0xd6262e, 0.08, 0.29, 0, 0.002, fl); k.box(0.07, 0.05, 0.006, 0x1d4a8a, 0.035, 0.315, 0, 0.002, fl);
    k.focus = k.group(0, 0.62, 0.05, sr.mid);
  } else k.focus = ch;
  // gente esperando alrededor (lejos de la parte delantera, donde está Earl) y carritos de equipaje
  extra(k, -5.6, -2.4, 0x2a6ad6, 0x3a4a6a, 1, false, 0.5); extra(k, 5.4, -2.6, 0xff8a1a, 0x3a4a6a, 2, false, -0.5);
  extra(k, -3.0, -9.8, 0x7a3ad6, 0x2a2a2e, 3); extra(k, 3.2, -9.8, 0x3a8a5a, 0x2a2a2e, 5);
  [[-5.9, -6.2], [5.9, -6.6]].forEach(([x, z]) => { const c = k.solid(k.group(x, 0, z), "cart"); k.box(0.6, 0.05, 1.0, 0x8a8e96, 0, 0.25, 0, 0.01, c); k.box(0.6, 0.8, 0.05, 0x8a8e96, 0, 0.65, -0.48, 0.01, c);
    [-0.25, 0.25].forEach((wx) => [-0.4, 0.4].forEach((wz) => k.cyl(0.07, 0.07, 0.04, 0x1d1d22, wx, 0.07, wz, c, 10).rotation.z = Math.PI / 2)); k.box(0.5, 0.35, 0.7, bagC[(x > 0 ? 2 : 4)], 0, 0.45, 0.02, 0.06, c); });
  return camera(k, "toon_baggage");
}

// ------------------------------------------------------------------ vídeo de la HOA (13-12-2026, 21:30): la HOA multa el césped de Earl hasta asfaltarlo y cobrarle por aparcar en él
let HOA: "" | "spy" | "paved" | "fines" = "";
const withHoa = (fn: () => Built, mode: typeof HOA) => () => { HOA = mode; try { return fn(); } finally { HOA = ""; } };
/** Gnomo de jardín (40 cm): botas, cuerpo azul, barba blanca, nariz y gorro rojo. cam: lleva una cámara de vigilancia con piloto rojo que parpadea. */
function gnome(k: Kit, x: number, z: number, ry: number, cam: boolean) {
  const g = k.solid(k.group(x, 0, z), "gnome"); g.rotation.y = ry;
  k.box(0.2, 0.05, 0.14, 0x5a3a24, 0, 0.025, 0.01, 0.02, g); k.cyl(0.09, 0.11, 0.18, 0x2a6ad6, 0, 0.14, 0, g, 14);
  k.ball(0.075, 0xf0c8a0, 0, 0.28, 0, g); k.ball(0.07, 0xffffff, 0, 0.23, 0.04, g).scale.set(1, 1.3, 0.8); k.ball(0.025, 0xe08a7a, 0, 0.28, 0.075, g);
  k.mesh(new THREE.ConeGeometry(0.08, 0.2, 14), 0xd6262e, 0, 0.42, 0, 0.02, g);
  if (cam) {
    const c = k.group(0.0, 0.2, 0.11, g); k.box(0.12, 0.08, 0.1, 0x1d1d22, 0, 0, 0, 0.01, c); k.cyl(0.03, 0.03, 0.05, 0x3a3e46, 0, 0, 0.07, c, 12).rotation.x = Math.PI / 2;
    const led = k.ball(0.015, 0xff2a2a, 0.04, 0.035, 0.05, c); k.ups.push((t) => { led.visible = Math.sin(t * 6) > 0; });
    const tag = label(k, ["HOA"], 0.1, 0.04, "#ffd23a", "#1d1d22", 0, 0, 0); tag.removeFromParent(); tag.position.set(0, 0.14, 0.105); g.add(tag);
    k.focus = c;
  }
  return g;
}
/** Buzón: poste y caja. loud: rojo con llamas y aleta de tiburón («demasiada personalidad»); si no, beige reglamentario. */
function mailbox(k: Kit, x: number, z: number, loud: boolean) {
  const post = k.solid(k.group(x, 0, z), "mailbox"); k.cyl(0.05, 0.05, 1.0, loud ? 0x1d1d22 : 0xd8ccb0, 0, 0.5, 0, post);
  k.box(0.32, 0.34, 0.55, loud ? 0xd6262e : 0xd8ccb0, 0, 1.12, 0, 0.14, post);
  if (loud) { [-1, 1].forEach((s) => { const f = label(k, ["▲▲▲▲"], 0.5, 0.18, "#d6262e", "#ffb02a", 0, 0, 0); f.removeFromParent(); f.position.set(s * 0.165, 1.08, 0); f.rotation.y = s * Math.PI / 2; post.add(f); });
    k.mesh(new THREE.ConeGeometry(0.1, 0.22, 4), 0x2a6ad6, 0, 1.38, -0.05, 0.01, post); k.box(0.03, 0.18, 0.06, 0xffd23a, 0.18, 1.2, 0.15, 0.01, post); }
  return post;
}
/** Soplador de hojas en manos de un vecino de la cuadrilla del amanecer (chaleco naranja, casco), con chorro de hojas que vuelan. */
function blowerGuy(k: Kit, x: number, z: number, ry: number, i: number) {
  const p = extra(k, x, z, 0xff8a1a, 0x3a4a6a, i, false, ry);
  const bl = k.group(0.32, 0.95, 0.15, p); k.box(0.16, 0.22, 0.3, 0xffd23a, 0, 0, 0, 0.04, bl); k.cyl(0.04, 0.05, 0.7, 0xff8a1a, 0, -0.18, 0.4, bl, 10).rotation.x = 1.1;
  const leaves = k.group(0, 0, 0, p); leaves.userData.air = true;
  for (let j = 0; j < 6; j++) { const lf = k.box(0.08, 0.01, 0.06, [0xd88a2a, 0xc8562a, 0xe8b83a][j % 3], 0, 0.3, 0, 0.004, leaves);
    k.ups.push((t) => { const u = ((t * 0.9 + j / 6) % 1); lf.position.set(0.5 + 0.2 * Math.sin(j), 0.15 + 0.6 * u, 0.9 + 1.4 * u); lf.rotation.set(t * 4 + j, t * 3, 0); }); }
  return p;
}
/** El jardín de Earl en un cul-de-sac de una urbanización con HOA: su casa, césped, buzón con llamas, gnomo, cartel de la HOA con la regla 47,
 *  vecino grabando con el móvil, casas de los vecinos y aspersores. «spy»: amanecer, gnomo con cámara de la HOA y cuadrilla de sopladores.
 *  «paved»: el césped es un aparcamiento de hormigón con plazas pintadas, parquímetro, coches de los vecinos aparcados, buzón beige y un
 *  cuadrado de césped de alquiler («GRASS $5/HR»). */
function hoa(): Built {
  const spy = HOA === "spy", paved = HOA === "paved";
  const k = new Kit(); if (spy) k.light(0xffb88a, 0xc8b0d8, 0x6a6a5a, -6, 4, 6, 1.7); else k.light(); k.ground(0x7cc95a);
  const HZ = -7, S = 2.2;
  k.house(0, HZ, 0xf2e8d0, 0x3a5a7a, 0, S, true);
  flat(k, 0xc8c4bc, 1.2, 3.6, 0, 0.012, -2.4);   // camino de la entrada
  flat(k, 0xb8b4ac, 3.4, 10, -5.2, 0.011, -2.0);  // entrada del coche
  // casas de los vecinos alrededor de la rotonda
  [[-12, -10, 0.45, 0xe8d8f0, 0x5a3a6a], [12, -10, -0.45, 0xd8ecd8, 0x6a3a2a], [-15, 1.5, 1.2, 0xf6e0c8, 0x3a4a6a], [15, 1.5, -1.2, 0xd0e2f4, 0x8a3a2a]].forEach(([x, z, ry, w, r]) => k.house(x, z, w, r, ry, 2.0));
  // cartel de la HOA en el césped (regla 47)
  const sg = k.solid(k.group(-3.6, 0, -1.6), "sign"); sg.rotation.y = 0.35; [-0.5, 0.5].forEach((px) => k.box(0.06, 1.1, 0.06, 0xffffff, px, 0.55, 0, 0.01, sg));
  k.box(1.3, 0.7, 0.05, 0x2a5a3a, 0, 1.25, 0, 0.02, sg);
  const st = label(k, ["PINE MEADOWS HOA", "RULE 47: GRASS", "MAX 3 INCHES"], 1.2, 0.6, "#2a5a3a", "#ffffff", 0, 0, 0); st.removeFromParent(); st.position.set(0, 1.25, 0.03); sg.add(st);
  if (paved) {
    flat(k, 0xb8b8b4, 16, 7.4, 0, 0.009, -0.6);   // hormigón donde estaba el césped (se anda por él: no es calzada)
    for (let x = -6.6; x <= 6.6; x += 2.6) flat(k, 0xf4f4f0, 0.1, 4.6, x, 0.013, -1.2);
    // un cuadrado de césped de alquiler con su cartelito
    flat(k, 0x5cbf5a, 1.4, 1.4, 3.9, 0.016, -2.0);
    const gp = k.solid(k.group(4.5, 0, -2.75), "sign"); k.box(0.05, 0.7, 0.05, 0x8a8e96, 0, 0.35, 0, 0.01, gp); k.box(0.7, 0.36, 0.04, 0xffffff, 0, 0.82, 0, 0.01, gp);
    const gl = label(k, ["GRASS", "$5 / HOUR"], 0.64, 0.32, "#ffffff", "#2a8a4a", 0, 0, 0); gl.removeFromParent(); gl.position.set(0, 0.82, 0.025); gp.add(gl);
    // parquímetro (plano de detalle)
    const pm = k.solid(k.group(2.3, 0, -0.9), "meter"); k.cyl(0.05, 0.06, 1.15, 0x5a5e66, 0, 0.575, 0, pm, 10); k.box(0.3, 0.42, 0.2, 0x2a6ad6, 0, 1.36, 0, 0.06, pm);
    const ms = label(k, ["PAY TO PARK", "ON YOUR", "OWN LAWN", "$5/HR"], 0.24, 0.3, "#0a0a12", "#3aff7a", 0, 0, 0, 0, true); ms.removeFromParent(); ms.position.set(0, 1.4, 0.105); pm.add(ms); k.focus = ms;
    k.car(0xffd23a, -6.6, -0.9, Math.PI / 2); k.car(0x8a8e96, 6.6, -1.2, Math.PI / 2, true);
    mailbox(k, 3.4, 0.1, false);
    const bz = k.solid(k.group(-2.6, 0, -2.6), "barrier"); [0, 1].forEach((i) => { k.box(0.5, 0.75, 0.25, [0xff8a1a, 0xffffff][i], i * 0.55, 0.375, 0, 0.04, bz); });   // barreras de obra
  } else {
    mailbox(k, 3.0, -0.4, true);
    gnome(k, 1.6, -1.6, -0.5, spy);
    // aspersor girando y matas
    const sp = k.group(-1.6, 0, -3.0); k.cyl(0.04, 0.05, 0.12, 0x2a8a4a, 0, 0.06, 0, sp, 10);
    const jet = k.group(0, 0.12, 0, sp); jet.userData.air = true; for (let j = 0; j < 5; j++) k.ball(0.03, 0x9fd8ff, 0.2 + j * 0.15, 0.06 + 0.12 * Math.sin((j / 5) * Math.PI), 0, jet);
    k.ups.push((t) => { jet.rotation.y = t * 2.5; });
    [[-8.2, -4.6], [6.4, -4.2]].forEach(([x, z], i) => k.bush(x, z, 1.1, 0x3f9a44, i));
    k.pine(8.0, -3.6, 1.5, 0x2e7a4a, 1);
    if (spy) { blowerGuy(k, -8.2, -2.0, 0.6, 1); blowerGuy(k, 5.4, -2.6, -0.6, 2); blowerGuy(k, 9.2, -1.6, -0.4, 3); }
    else { const n = extra(k, 6.2, -1.4, 0x2a6ad6, 0x3a4a6a, 2, false, -0.8); const ph = k.group(-0.25, 1.35, 0.25, n); k.box(0.08, 0.15, 0.02, 0x1d1d22, 0, 0, 0, 0.004, ph); }   // vecino grabando
  }
  // coche de Earl en la entrada (en «paved» se lo ha llevado la grúa)
  if (!paved) k.car(0xd6262e, -5.2, -4.6, Math.PI / 2, true);
  [[-8, 3.5], [8, 3.5]].forEach(([x, z]) => streetLamp(k, x, z, spy));
  return camera(k, "toon_hoa");
}
/** Casa club de la HOA: mostrador de multas con ventanilla «FINES», empleada, pilas de cartas de infracción, mesa de la junta con tres
 *  miembros, tablón con el reglamento (900 páginas) y pantalla de multas. «fines»: cartas apiladas hasta el techo y la pantalla con la multa 4. */
function clubhouse(): Built {
  const fines = HOA === "fines";
  const k = new Kit(); k.light(0xfff6e0, 0xeae4d8, 0x8a8070, 3, 9, 6, 1.6);
  flat(k, 0xffffff, 40, 40, 0, 0, -4).material = tiles("planks", "#c89a6a", "#b48858", 14);
  k.box(14, 10, 0.3, 0xe6dcc4, 0, 5, -12.2, 0.05);
  label(k, ["PINE MEADOWS HOA · CLUBHOUSE"], fines ? 5.4 : 6.0, 0.55, "#2a5a3a", "#ffffff", fines ? 1.5 : 0, 3.75, -12.03);
  const bd = k.group(-4.4, 2.2, -12.03); k.box(2.2, 1.5, 0.06, 0xb08a5a, 0, 0, 0, 0.02, bd);
  const rb = label(k, ["RULEBOOK", "PAGE 1 OF 900", "RULE 47: GRASS", "RULE 48: JOY"], 2.0, 1.3, "#fff8e8", "#1d1d22", 0, 0, 0); rb.removeFromParent(); rb.position.set(0, 0, 0.04); bd.add(rb);
  // mostrador de multas
  const ct = k.solid(k.group(0, 0, -8.6), "counter"); k.box(7, 1.1, 0.8, 0x5a7a5a, 0, 0.55, 0, 0.04, ct); k.box(7.2, 0.06, 0.9, 0xe8e2d0, 0, 1.13, 0, 0.01, ct);
  const gl = k.box(3.0, 1.1, 0.04, 0xcfe9ff, 0, 1.75, 0.1, 0.01, ct); gl.material = new THREE.MeshBasicMaterial({ color: 0xcfe9ff, transparent: true, opacity: has("clean_frame") ? 0.06 : 0.35 });
  [-1.55, 1.55].forEach((x) => k.box(0.08, 1.2, 0.1, 0x6a6e76, x, 1.75, 0.1, 0.01, ct));
  const fl = label(k, ["FINES"], 1.4, 0.4, "#d6262e", "#ffffff", 0, 0, 0); fl.removeFromParent(); fl.position.set(0, 2.55, 0.1); ct.add(fl);
  const notice = label(k, ["VIOLATION", fines ? "FINE #4" : "FINE #1", fines ? "MAILBOX HAS" : "GRASS 1/8 IN", fines ? "TOO MUCH PERSONALITY" : "TOO TALL"], 0.62, 0.8, "#ffffff", "#d6262e", 0, 0, 0);
  notice.removeFromParent(); notice.position.set(1.0, 1.58, 0.3); ct.add(notice); k.focus = notice;   // carta de multa de pie en su atril, de cara a la sala
  k.box(0.66, 0.84, 0.03, 0x8a5a32, 1.0, 1.58, 0.28, 0.01, ct); k.box(0.3, 0.04, 0.12, 0x8a5a32, 1.0, 1.16, 0.28, 0.01, ct);
  for (let i = 0; i < 10; i++) k.box(0.3, 0.02, 0.22, 0xffffff, -2.6 + (i % 5) * 0.4, 1.17 + Math.floor(i / 5) * 0.02, 0.1, 0.002, ct);
  waiter(k, 0, -9.6, 0x7a3ad6, 2, false);   // Karen, presidenta de la HOA, en la ventanilla
  // mesa de la junta con tres miembros de pie detrás
  const tb = k.solid(k.group(4.2, 0, -5.4), "table"); tb.rotation.y = -0.4; k.box(2.6, 0.06, 1.0, 0x8a5a32, 0, 0.78, 0, 0.02, tb);
  [[-1.2, -0.42], [1.2, -0.42], [-1.2, 0.42], [1.2, 0.42]].forEach(([x, z]) => k.box(0.06, 0.78, 0.06, 0x5a3a24, x, 0.39, z, 0.01, tb));
  const gv = k.group(0.6, 0.81, 0.1, tb); k.cyl(0.04, 0.04, 0.2, 0x5a3a24, 0, 0.04, 0, gv, 10).rotation.z = Math.PI / 2; k.cyl(0.01, 0.01, 0.22, 0x5a3a24, 0.0, 0.05, 0.12, gv, 6).rotation.x = Math.PI / 2;   // mazo
  [[3.0, -7.3], [4.3, -7.6], [5.6, -7.0]].forEach(([x, z], i) => waiter(k, x, z, [0x2a5a3a, 0x3a4a6a, 0x8a3a2a][i], 3 + i, false, false, -0.4));
  // pilas de cartas de infracción
  const stacks: [number, number, number][] = fines ? [[-5.6, -10.6, 2.6], [-4.6, -10.4, 1.8], [5.4, -10.6, 2.9], [4.3, -10.2, 2.2], [-5.4, -6.2, 2.0], [-5.8, -3.2, 1.4], [5.6, -2.8, 1.6], [-2.8, -10.6, 1.2]] : [[-5.6, -10.6, 0.8], [5.4, -10.6, 0.6]];
  stacks.forEach(([x, z, h], i) => { const p = k.solid(k.group(x, 0, z), "papers"); p.rotation.y = 0.2 * rnd(i);
    for (let y = 0; y < h; y += 0.3) k.box(0.42, 0.3, 0.32, y % 0.6 < 0.3 ? 0xffffff : 0xf2ecd8, 0.03 * Math.sin(i + y * 7), y + 0.15, 0.02 * Math.cos(i + y * 5), 0.03, p);
    if (h > 1.0) { const v = label(k, ["VIOLATION"], 0.38, 0.1, "#ffffff", "#d6262e", 0, 0, 0); v.removeFromParent(); v.position.set(0, 0.8, 0.17); p.add(v); } });
  if (fines) {   // pantalla de multas colgada
    const sc = k.group(-3.1, 3.0, -6.2); sc.rotation.y = 0.25; sc.userData.air = true; k.box(2.6, 1.4, 0.14, 0x1d1d22, 0, 0, 0, 0.03, sc);
    [-1.0, 1.0].forEach((x) => k.box(0.03, 0.4, 0.03, 0x8a8e96, x, 0.9, 0, 0.005, sc));
    const s = label(k, ["EARL'S FINES", "#1 GRASS  $50", "#2 GRASS  $100", "#3 GRASS  $200", "#4 MAILBOX $400"], 2.4, 1.24, "#0a0a12", "#ff4a4a", 0, 0, 0, 0, true); s.removeFromParent(); s.position.z = 0.08; sc.add(s);
  }
  const pl = k.solid(k.group(-5.6, 0, -8.4), "plant"); k.cyl(0.25, 0.2, 0.45, 0xb05a3a, 0, 0.22, 0, pl, 12); k.mesh(leafShape(5, 9), 0x3f9a44, 0, 0.88, 0, 0.02, pl).scale.setScalar(0.99);
  return camera(k, "toon_clubhouse");
}

// ------------------------------------------------------------------ ORYNAX, vídeo de prueba de Rocco (13-12-2026): el cubo de basura con Face ID
let BIN: "" | "denied" | "welcome" | "cops" | "plate" = "";
const withBin = (fn: () => Built, mode: typeof BIN) => () => { BIN = mode; try { return fn(); } finally { BIN = ""; } };
/** Cubo de basura «inteligente» con ruedas (1,15 m): verde oscuro, tapa, asa, ruedas, cámara con piloto y pantalla en la tapa.
 *  «»: SCAN FACE en azul · «denied»: ACCESS DENIED / RACCOON DETECTED en rojo con baliza girando · «welcome»: tapa abierta, WELCOME HOME, GARY
 *  y cajas de pizza dentro · «cops»: OWNER: ROCCO / INTRUDER: GARY con la baliza. La pantalla es el plano de detalle (k.focus). */
function smartBin(k: Kit, x: number, z: number, ry: number) {
  const g = k.solid(k.group(x, 0, z), "bin"); g.rotation.y = ry;
  k.box(0.66, 1.0, 0.74, 0x1f5a3a, 0, 0.56, 0, 0.06, g); k.box(0.7, 0.06, 0.08, 0x174a2e, 0, 1.0, -0.37, 0.02, g);   // cuerpo y asa
  [-0.3, 0.3].forEach((wx) => { const w = k.cyl(0.11, 0.11, 0.07, 0x1d1d22, wx, 0.11, -0.36, g, 14); w.rotation.z = Math.PI / 2; });
  const open = BIN === "welcome";
  const lid = k.group(0, 1.06, -0.38, g); lid.rotation.x = open ? -1.9 : 0; k.box(0.72, 0.07, 0.8, 0x2a6a46, 0, 0.0, 0.4, 0.03, lid);
  if (open) [0, 1, 2].forEach((i) => { k.box(0.5, 0.05, 0.5, i % 2 ? 0xf2e2c4 : 0xe8d0a8, 0.02 * i, 0.98 + i * 0.05, -0.02 * i, 0.01, g); });   // cajas de pizza dentro
  const cam = k.group(0, 0.92, 0.375, g); k.box(0.16, 0.08, 0.04, 0x1d1d22, 0, 0, 0, 0.01, cam); k.ball(0.025, 0x3a8aff, 0, 0, 0.025, cam);
  const red = BIN === "denied" || BIN === "cops", green = open;
  const txt = BIN === "denied" ? ["ACCESS DENIED", "RACCOON", "DETECTED"] : open ? ["WELCOME HOME,", "GARY :)"] : BIN === "cops" ? ["OWNER: ROCCO", "INTRUDER:", "GARY"] : ["FACE ID", "SCAN FACE", "TO OPEN"];
  const sc = label(k, txt, 0.52, 0.34, "#0a0a12", red ? "#ff4a4a" : green ? "#3aff7a" : "#5ac8ff", 0, 0, 0, 0, true); sc.removeFromParent(); sc.position.set(0, 0.68, 0.375); g.add(sc); k.focus = sc;
  if (red) { const bc = k.group(0.24, 1.12, -0.2, g); k.cyl(0.05, 0.06, 0.04, 0x3a3e46, 0, 0, 0, bc, 10); const b = k.ball(0.06, 0xff2a2a, 0, 0.06, 0, bc); const on = T(0xff2a2a, 0.95), off = T(0x5a1a1a);
    k.ups.push((t) => { b.material = Math.floor(t * 5) % 2 ? on : off; }); }
  const lbl = label(k, ["SMART BIN"], 0.4, 0.09, "#1f5a3a", "#ffffff", 0, 0, 0); lbl.removeFromParent(); lbl.position.set(0, 0.38, 0.375); g.add(lbl);
  return g;
}
/** La acera de Gary de noche, en una calle de casas de EE. UU.: su casa con luz en el porche y garaje, camino y entrada de hormigón, el cubo
 *  inteligente junto al buzón, el cubo azul de reciclaje, setos, farolas, árboles y las casas de los vecinos (exterior completo en 360°).
 *  «cops»: dos coches de policía con las luces en la entrada, un agente y Gary en pijama señalando el cubo. */
function curb(): Built {
  const cops = BIN === "cops";
  const k = new Kit(); k.light(0xb8c8ff, 0x6a7ab8, 0x3a4060, 5, 10, 7, 1.5); k.ground(0x4f8a4a);
  const HZ = -7, S = 2.2;
  k.house(0, HZ, 0xe8dcc8, 0x4a4e5a, 0, S, true);
  [-0.82, 0.82].forEach((wx) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.97), new THREE.MeshBasicMaterial({ color: 0xffe2a0 })); p.position.set(wx * S, 1.12 * S, HZ + 1.16 * S); p.userData.plane = true; k.s.add(p); });
  const pl = k.group(0, 2.3, HZ + 1.16 * S + 0.08); pl.userData.air = true; k.ball(0.09, 0xfff2b0, 0, 0, 0, pl).material = T(0xfff2b0, 0.95);   // luz del porche
  flat(k, 0xc8c4bc, 1.2, 4.2, 0, 0.012, -2.6);    // camino
  flat(k, 0xb4b0a8, 3.4, 9.5, -6.2, 0.011, -1.8);  // entrada del coche (no es calzada)
  // garaje adosado con puerta basculante
  const gg = k.solid(k.group(-6.2, 0, HZ + 0.6), "garage"); k.box(3.6, 2.8, 3.6, 0xe8dcc8, 0, 1.4, 0, 0.04, gg); k.box(3.7, 0.16, 3.7, 0x4a4e5a, 0, 2.88, 0, 0.02, gg);   // tejado plano
  const gd = k.box(2.9, 2.2, 0.05, 0xf2f2ee, 0, 1.1, 1.82, 0.02, gg); void gd; for (let y = 0.5; y < 2.2; y += 0.5) k.box(2.9, 0.03, 0.07, 0xc8c8c4, 0, y, 1.83, 0.005, gg);
  // vecinos alrededor (calle completa) con ventanas encendidas
  [[-13, -9, 0.3, 0xcfe3f5, 0x3f5a85], [13, -9, -0.3, 0xf6d0d6, 0x5a3a2a], [-16, 2.5, 1.25, 0xf2e8c8, 0x5a4a3a], [16, 2.5, -1.25, 0xd8ecd8, 0x6a3a2a], [-9, 16, Math.PI, 0xe8d8f0, 0x3a3a5a], [9, 16, Math.PI, 0xf2dcc0, 0x5a2a2a]].forEach(([x, z, ry, w, r]) => k.house(x, z, w, r, ry, 2.0));
  // el cubo inteligente y el de reciclaje, junto al buzón al borde del césped
  smartBin(k, 2.4, -0.6, -0.15);
  const rc = k.solid(k.group(3.4, 0, -0.9), "bin"); rc.rotation.y = -0.1; k.box(0.6, 0.95, 0.68, 0x2a5ad6, 0, 0.5, 0, 0.06, rc); k.box(0.64, 0.06, 0.72, 0x2a4ab0, 0, 1.0, 0, 0.02, rc);
  const rl = label(k, ["♻"], 0.24, 0.24, "#2a5ad6", "#ffffff", 0, 0, 0); rl.removeFromParent(); rl.position.set(0, 0.6, 0.345); rc.add(rl);
  const post = k.solid(k.group(4.6, 0, -0.2), "mailbox"); k.cyl(0.05, 0.05, 1.0, 0x5a3a24, 0, 0.5, 0, post); k.box(0.32, 0.34, 0.55, 0x1d1d22, 0, 1.12, 0, 0.14, post);
  const nm = label(k, ["GARY"], 0.4, 0.12, "#ffffff", "#1d1d22", 0, 0, 0); nm.removeFromParent(); nm.position.set(0.17, 1.12, 0); nm.rotation.y = Math.PI / 2; post.add(nm);
  [[-5.6, -3.4], [5.6, -2.6], [7.4, -4.6]].forEach(([x, z], i) => k.bush(x, z, 1.0, 0x2f7a3a, i));
  [[8.5, -3.0, 1.7], [-9.5, -2.6, 1.5], [9.6, 7.0, 1.6], [-5.5, 9.5, 1.8]].forEach(([x, z, s], i) => k.pine(x, z, s, 0x24603a, i));
  streetLamp(k, -8.0, 2.2, true); streetLamp(k, 8.0, 2.2, true);
  if (cops) {
    policeCar(k, -2.4, -1.7, 0, 0); policeCar(k, -6.4, 4.2, 0.25, 1);   // el primero, en el césped y en plano
    const cop = extra(k, -5.4, -0.6, 0x1d2a4a, 0x1d2a4a, 2, false, 0.5); void cop;
    const gary = extra(k, 3.9, -2.4, 0x9fc8ff, 0xf2f2f2, 3, false, -0.6);   // Gary en pijama
    const arm = k.group(-0.3, 1.4, 0.1, gary); k.cyl(0.05, 0.05, 0.6, 0x9fc8ff, 0, 0, 0.3, arm, 8).rotation.x = Math.PI / 2;   // señala el cubo
  }
  return camera(k, "toon_curb");
}
/** Guarida de Rocco en el desván de Gary: vigas, aislante rosa, ventana redonda con la calle de noche, montones de cosas brillantes, cajas de
 *  Navidad, colchón viejo, linterna colgando y una mesa de cajas con platos de papel y ceras. «plate»: en la mesa, el plato con la cara humana
 *  dibujada (plano de detalle) y bocetos tirados por el suelo. */
function attic(): Built {
  const plate = BIN === "plate";
  const k = new Kit(); k.light(0xffe2b0, 0xd8c0a0, 0x5a4a3a, 3, 9, 6, 1.4);
  flat(k, 0xffffff, 40, 30, 0, 0, -6).material = tiles("planks", "#a07a4e", "#8e6a42", 12);
  room(k, 0xb08a5a, 0x9a7448, canvasTex(128, (c) => { c.fillStyle = "#b08a5a"; c.fillRect(0, 0, 128, 128); c.fillStyle = "#9a7448"; for (let x = 0; x < 128; x += 16) c.fillRect(x, 0, 3, 128); }, 8, 5), [[0, 2.0, 1.0, 1.0]]);
  for (let x = -4.5; x <= 4.5; x += 1.5) { const b = k.box(0.18, 0.22, 12.4, 0x7a5a36, x, 3.2, 3.1, 0.02); b.userData.air = true; }   // vigas del techo
  [[-4.2, -3.0], [4.2, -3.0]].forEach(([x, z]) => k.box(1.6, 1.2, 0.2, 0xf2a8b8, x, 0.9, z, 0.08));   // aislante rosa
  // montones de cosas brillantes (tapas, latas, llaves, un trofeo)
  const hoard = k.solid(k.group(-3.4, 0, -1.8), "hoard");
  for (let i = 0; i < 14; i++) { const c = [0xd8d8dc, 0xd8a838, 0xc0c4cc, 0xd6262e][i % 4]; k.cyl(0.08 + 0.03 * (i % 3), 0.08 + 0.03 * (i % 3), 0.05, c, -0.5 + (i % 5) * 0.25, 0.03 + Math.floor(i / 5) * 0.06, -0.2 + 0.12 * (i % 3), hoard, 12); }
  const tr = k.group(0.6, 0, -0.2, hoard); k.cyl(0.08, 0.12, 0.05, 0xd8a838, 0, 0.03, 0, tr, 12); k.cyl(0.03, 0.03, 0.2, 0xd8a838, 0, 0.15, 0, tr, 8); k.ball(0.11, 0xd8a838, 0, 0.32, 0, tr).scale.set(1, 0.8, 1);
  // cajas de Navidad apiladas y colchón viejo
  const bx = k.solid(k.group(3.6, 0, -2.2), "boxes"); [[0, 0], [0.7, 0], [0.35, 1]].forEach(([x, r]) => { k.box(0.66, 0.5, 0.5, 0xc89a5a, x, 0.25 + r * 0.5, 0, 0.03, bx); });
  const xl = label(k, ["XMAS"], 0.4, 0.14, "#c89a5a", "#d6262e", 0, 0, 0); xl.removeFromParent(); xl.position.set(0.35, 0.75, 0.26); bx.add(xl);
  const ms = k.solid(k.group(-1.6, 0, -2.4), "mattress"); k.box(1.9, 0.22, 0.9, 0xe8dcc8, 0, 0.11, 0, 0.08, ms); k.box(0.5, 0.12, 0.35, 0xffffff, -0.6, 0.28, 0, 0.05, ms);
  // mesa de cajas de cartón con platos de papel y ceras (taller de disfraces)
  const tb = k.solid(k.group(1.6, 0, -1.4), "table"); k.box(1.4, 0.7, 0.7, 0xb88a52, 0, 0.35, 0, 0.03, tb); k.box(1.5, 0.04, 0.8, 0xc89a62, 0, 0.72, 0, 0.01, tb);
  for (let i = 0; i < 4; i++) k.cyl(0.13, 0.11, 0.015, 0xffffff, -0.45 + i * 0.03, 0.75 + i * 0.015, 0.1, tb, 18);   // pila de platos
  [0xd6262e, 0x2a6ad6, 0x1d1d22, 0xf2c84a].forEach((c, i) => { const cr = k.cyl(0.012, 0.012, 0.11, c, 0.15 + i * 0.06, 0.755, 0.22, tb, 6); cr.rotation.z = Math.PI / 2; });
  if (plate) {
    const fp = k.group(0.25, 0.9, 0.0, tb); fp.rotation.x = -0.35; k.cyl(0.17, 0.15, 0.015, 0xffffff, 0, 0, 0, fp, 24).rotation.x = Math.PI / 2;
    const face = label(k, ["◉  ◉", "▲", "‿‿‿"], 0.24, 0.24, "#ffffff", "#1d1d22", 0, 0, 0); face.removeFromParent(); face.position.z = 0.01; fp.add(face); k.focus = face;
    const hl = label(k, ["HUMAN", "FACE v7"], 0.22, 0.08, "#ffffff", "#d6262e", 0, 0, 0); hl.removeFromParent(); hl.position.set(0, -0.2, 0.01); fp.add(hl);
    [[-0.6, -0.4], [2.8, 0.1], [0.9, -0.7]].forEach(([x, z], i) => { const sk = k.cyl(0.13, 0.11, 0.015, 0xffffff, x, 0.01, z, undefined, 18); sk.rotation.z = 0.2 * i; });   // bocetos fallidos por el suelo
  }
  const fl = k.group(-0.4, 3.0, -1.2); fl.userData.air = true; k.cyl(0.008, 0.008, 0.5, 0x1d1d22, 0, 0.25, 0, fl, 4); k.cyl(0.05, 0.04, 0.22, 0x2a2e36, 0, -0.1, 0, fl, 10); k.ball(0.05, 0xfff2b0, 0, -0.22, 0, fl).material = T(0xfff2b0, 0.95);
  k.ups.push((t) => { fl.rotation.z = 0.06 * Math.sin(t * 1.4); });
  const sg = label(k, ["ROCCO'S", "NO HUMANS"], 1.0, 0.5, "#8a6a44", "#ffd23a", -2.8, 2.3, -3.02); void sg;
  return camera(k, "toon_attic");
}

// ------------------------------------------------------------------ vídeo del autolavado (13-12-2026, 00:00): el sensor confunde la gorra de Earl con un capó y le lavan a él en vez de a su camioneta
let WASH: "" | "wax" | "scan" | "bill" | "mud" = "";
const withWash = (fn: () => Built, mode: typeof WASH) => () => { WASH = mode; try { return fn(); } finally { WASH = ""; } };
/** Rodillo de cepillo vertical (tiras de colores que giran) sobre su columna; se apoya en el suelo. */
function washBrush(k: Kit, x: number, z: number, colors: number[], dir: number) {
  const b = k.solid(k.group(x, 0, z), "brush"); k.box(0.3, 0.12, 0.3, 0x5a5e66, 0, 0.06, 0, 0.02, b); k.cyl(0.05, 0.05, 2.9, 0x8a8e96, 0, 1.55, 0, b, 10);
  const rot = k.group(0, 0, 0, b);
  for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; const s = k.box(0.05, 2.3, 0.22, colors[i % colors.length], 0.42 * Math.cos(a), 1.4, 0.42 * Math.sin(a), 0.02, rot); s.rotation.y = -a; }
  k.box(0.5, 0.12, 0.5, 0x5a5e66, 0, 3.0, 0, 0.03, b);
  k.ups.push((t) => { rot.rotation.y = dir * t * 5; rot.scale.set(1 + 0.08 * Math.sin(t * 9), 1, 1 + 0.08 * Math.sin(t * 9)); });
  return b;
}
/** Pompas de espuma que caen y se deshacen (detrás del personaje). */
function foamFall(k: Kit, x0: number, x1: number, z: number, top: number, colors: number[]) {
  const g = k.group(0, 0, 0); g.userData.air = true;
  for (let i = 0; i < 18; i++) { const f = k.ball(0.09 + 0.07 * rnd(i), colors[i % colors.length], 0, 0, 0, g); const x = x0 + (x1 - x0) * rnd(i + 7), sp = 0.5 + 0.4 * rnd(i + 3);
    k.ups.push((t) => { const u = (t * sp + rnd(i + 11)) % 1; f.position.set(x + 0.1 * Math.sin(t * 3 + i), top - (top - 0.2) * u, z + 0.3 * rnd(i + 5)); f.scale.setScalar(u > 0.85 ? (1 - u) * 6.6 : 1); }); }
  return g;
}
/** Camioneta de Earl, roja y llena de barro (manchas en los costados y el capó). */
function muddyTruck(k: Kit, x: number, z: number, ry: number, clean: boolean) {
  const tr = k.car(0xd6262e, x, z, ry, true);
  if (!clean) for (let i = 0; i < 14; i++) { const side = i % 2 ? 0.97 : -0.97; const m = k.box(0.25 + 0.35 * rnd(i), 0.12 + 0.2 * rnd(i + 3), 0.02, [0x6a4a2a, 0x5a3a1e][i % 2], -2.4 + 4.6 * rnd(i + 9), 0.5 + 0.7 * rnd(i + 4), side, 0.01, tr.body); m.rotation.z = rnd(i + 1) - 0.5; }
  if (!clean) [0.2, 0.9, 1.6].forEach((px, i) => k.box(0.35, 0.02, 0.3 + 0.2 * rnd(i), 0x6a4a2a, px + 0.2, 1.73, -0.5 + 0.5 * i, 0.01, tr.body));
  return tr;
}
/** Túnel de lavado: cinta transportadora con guía de ruedas, cuatro rodillos de colores que giran, arco de espuma tricolor, cortina de
 *  tiras colgantes, arco de soplado, carteles de neón y la salida con luz de día. «wax»: arco de cera caliente arcoíris, cartel «HOT WAX»,
 *  pantalla «HUMAN DETECTED · SHINE 100 %» y la camioneta de Earl, sucia, mirando desde la salida con los faros encendidos. */
function carwash(): Built {
  const wax = WASH === "wax";
  const k = new Kit(); k.light(0xeaf6ff, 0xd8ecff, 0x6a7a8a, 3, 9, 6, 1.6);
  flat(k, 0xffffff, 40, 40, 0, 0, -4).material = tiles("check", "#9aa4b0", "#8a94a0", 22);
  flat(k, 0x3a3e46, 0.6, 22, -1.0, 0.006, -3);                          // cinta transportadora (carril de la rueda izquierda)
  for (let z = -13; z < 8; z += 0.6) flat(k, 0x5a5e66, 0.6, 0.08, -1.0, 0.009, z);
  [-1.34, -0.66].forEach((x) => k.box(0.06, 0.16, 12.6, 0xffd23a, x, 0.08, -6.6, 0.01));   // guías amarillas
  // pared del fondo: puerta de salida abierta con luz de día
  [-3.6, 3.6].forEach((x) => k.box(2.8, 5, 0.3, 0x2a6ad6, x, 2.5, -12.2, 0.05)); k.box(4.4, 1.6, 0.3, 0x2a6ad6, 0, 4.2, -12.2, 0.05);
  label(k, ["EXIT ▸"], 1.6, 0.5, "#1d1d22", "#3aff7a", -3.6, 2.2, -12.03, 0, true);
  flat(k, 0xb8bcc4, 8, 10, 0, 0.004, -17.5);   // explanada de salida (al otro lado de la puerta abierta)
  // cuatro rodillos a los lados, detrás de Earl
  [[-2.6, -1.4, 1], [2.6, -1.4, -1], [-2.6, -5.2, -1], [2.6, -5.2, 1]].forEach(([x, z, d], i) => washBrush(k, x, z, i % 2 ? [0x2a6ad6, 0x3ad0ff, 0xffffff] : [0xff4ab4, 0xffd23a, 0xffffff], d));
  // arco de espuma (o de cera): pórtico con boquillas y cascada de pompas
  const arch = (z: number, cols: number[], txt: string[], bg: string) => {
    const a = k.solid(k.group(0, 0, z), "arch"); [-3.3, 3.3].forEach((x) => k.box(0.25, 3.6, 0.25, 0x8a8e96, x, 1.8, 0, 0.03, a)); k.box(6.85, 0.3, 0.3, 0x8a8e96, 0, 3.6, 0, 0.04, a);
    for (let x = -2.8; x <= 2.81; x += 0.4) k.cyl(0.04, 0.06, 0.16, 0x3a3e46, x, 3.38, 0, a, 8);
    const s = label(k, txt, 1.5, 0.45, bg, "#ffffff", 0, 0, 0, 0, true); s.removeFromParent(); s.position.set(-3.3, 2.1, 0.14); a.add(s);   // cartel en el poste (fuera de la franja del titular)
    foamFall(k, -2.8, 2.8, z - 0.2, 3.3, cols);
  };
  arch(-3.3, [0xff8ad6, 0x8ad6ff, 0xfff27a], ["TRIPLE FOAM"], "#d63a9a");
  arch(-8.0, wax ? [0xff4a4a, 0xffb02a, 0xffe24a, 0x4ad66a, 0x4a8aff, 0xa04aff] : [0xffffff, 0xd8f0ff], wax ? ["HOT WAX"] : ["SPOT-FREE RINSE"], wax ? "#d6262e" : "#2a6ad6");
  // cortina de tiras que cuelgan y se balancean
  const cur = k.group(0, 3.4, -10.4); cur.userData.air = true;
  for (let i = 0; i < 16; i++) { const s = k.box(0.22, 1.8, 0.02, [0x3ad0ff, 0xff4ab4][i % 2], -3 + i * 0.4, -0.9, 0, 0.004, cur); k.ups.push((t) => { s.rotation.x = 0.25 * Math.sin(t * 4 + i * 0.7); }); }
  // pantalla colgada (plano de detalle)
  const sc = k.group(3.6, 2.3, -6.6); sc.rotation.y = -0.3; sc.userData.air = true; k.box(1.9, 1.0, 0.12, 0x1d1d22, 0, 0, 0, 0.03, sc);
  [-0.7, 0.7].forEach((x) => k.box(0.03, 0.5, 0.03, 0x8a8e96, x, 0.75, 0, 0.005, sc));
  const st = label(k, wax ? ["HUMAN DETECTED", "WAXING...", "SHINE 100%"] : ["SCANNING VEHICLE", "HOOD: TRUCKER HAT", "WASH: STARTED"], 1.8, 0.9, "#0a0a12", wax ? "#ffd23a" : "#3aff7a", 0, 0, 0, 0, true);
  st.removeFromParent(); st.position.z = 0.07; sc.add(st); k.focus = st;
  // semáforo de entrada «STOP / GO»
  const tl = k.solid(k.group(-4.6, 0, -6.6), "pole"); k.cyl(0.06, 0.06, 2.4, 0x5a5e66, 0, 1.2, 0, tl, 8); k.box(0.4, 0.8, 0.3, 0x1d1d22, 0, 2.7, 0, 0.05, tl);
  const red = k.ball(0.12, 0xff2a2a, 0, 2.9, 0.16, tl), grn = k.ball(0.12, 0x2aff5a, 0, 2.5, 0.16, tl);
  k.ups.push((t) => { const on = Math.sin(t * 2) > 0; red.material = T(0xff2a2a, on ? 0.95 : 0.1); grn.material = T(0x2aff5a, on ? 0.1 : 0.95); });
  if (wax) {   // la camioneta, sucia, al otro lado de la salida abierta, mirando a Earl con los faros encendidos (plano de detalle)
    const tr = muddyTruck(k, 0, -16.5, Math.PI / 2, false);
    [0.6, -0.6].forEach((z) => { const h = k.box(0.06, 0.16, 0.36, 0xfff6c8, 2.36, 0.72, z, 0.04, tr.body); h.material = T(0xfff6c8, 1); });
  }
  return camera(k, "toon_carwash");
}
/** Fuera del autolavado: edificio del túnel con la boca de entrada, cartel gigante «SUDZ EXPRESS · UNLIMITED», quiosco de pago con
 *  pantalla, aspiradoras de monedas con mangueras, caseta del encargado (con él dentro) y la camioneta de Earl llena de barro.
 *  «scan»: la pantalla del quiosco dice «HOOD DETECTED: TRUCKER HAT». «bill»: Earl ya brilla, la pantalla cobra «HUMAN WASH +$40»
 *  y la camioneta pita (ondas) celosa. */
function washlot(): Built {
  const scan = WASH === "scan", bill = WASH === "bill";
  const k = new Kit(); k.light(); k.ground(0x7cc95a);
  flat(k, 0x9a9ea6, 34, 20, 0, 0.008, -5);   // asfalto del recinto (se anda por él: aparcamiento, no calzada)
  for (let x = -12; x <= 12; x += 3) if (Math.abs(x) > 4) flat(k, 0xf4f4f0, 0.1, 4, x, 0.012, -3);
  // edificio del túnel (12 × 5 m) con boca de entrada y franja de colores
  const bd = k.solid(k.group(0, 0, -11.5), "building");
  [-4.1, 4.1].forEach((x) => k.box(3.8, 4.6, 6, 0xf4f4f0, x, 2.3, 0, 0.05, bd)); k.box(12, 1.2, 6, 0xf4f4f0, 0, 4.0, 0, 0.05, bd);
  k.box(4.4, 3.4, 0.1, 0x1d2a3a, 0, 1.7, -1.0, 0.01, bd);
  [0xff4ab4, 0xffd23a, 0x3ad0ff].forEach((c, i) => k.box(12.1, 0.25, 6.05, c, 0, 3.55 + i * 0.25, 0, 0.01, bd));
  const tl = label(k, ["SUDZ", "EXPRESS"], 2.6, 1.1, "#2a6ad6", "#ffffff", 0, 0, 0, 0, true); tl.removeFromParent(); tl.position.set(4.1, 2.2, 3.06); bd.add(tl);   // carteles en las fachadas, a la altura de los ojos
  const ul = label(k, ["UNLIMITED", "WASH CLUB"], 2.4, 1.0, "#ffd23a", "#d6262e", 0, 0, 0); ul.removeFromParent(); ul.position.set(-4.1, 2.2, 3.06); bd.add(ul);
  foamFall(k, -2, 2, -8.3, 3.2, [0xff8ad6, 0x8ad6ff, 0xffffff]);   // espuma asomando por la boca
  // quiosco de pago (plano de detalle) con pantalla
  const ks = k.solid(k.group(3.0, 0, -4.4), "kiosk"); ks.rotation.y = -0.35; k.box(0.7, 1.2, 0.5, 0x2a6ad6, 0, 0.6, 0, 0.06, ks); k.box(0.8, 0.7, 0.55, 0x2a6ad6, 0, 1.55, 0, 0.08, ks);
  k.box(0.9, 0.12, 0.65, 0xffd23a, 0, 1.96, 0, 0.03, ks);
  const scr = label(k, scan ? ["SCANNING...", "HOOD DETECTED:", "TRUCKER HAT", "WASH THE HAT"] : bill ? ["HUMAN WASH", "NOT IN PLAN", "+$40", "THANK YOU!"] : ["UNLIMITED", "WASH CLUB", "MEMBER: EARL", "WELCOME!"], 0.6, 0.5, "#0a0a12", bill ? "#ff4a4a" : "#3aff7a", 0, 0, 0, 0, true);
  scr.removeFromParent(); scr.position.set(0, 1.58, 0.28); ks.add(scr); k.focus = scr;
  const eye = k.ball(0.06, 0xff2a2a, 0, 1.88, 0.3, ks); k.ups.push((t) => { eye.material = T(0xff2a2a, Math.sin(t * 7) > 0 ? 0.95 : 0.2); });   // ojo del escáner
  // aspiradoras de monedas con manguera
  [[-7.5, -4.2], [-10.5, -4.2], [7.5, -4.2], [10.5, -4.2]].forEach(([x, z], i) => { const v = k.solid(k.group(x, 0, z), "vacuum"); k.cyl(0.3, 0.35, 1.1, [0xffd23a, 0x2a6ad6][i % 2], 0, 0.55, 0, v, 14);
    k.cyl(0.04, 0.04, 2.6, 0x8a8e96, 0, 1.3, 0, v, 8); k.box(0.7, 0.4, 0.1, 0xffffff, 0, 2.5, 0, 0.02, v);
    const vl = label(k, ["VACUUM"], 0.64, 0.3, "#ffffff", "#2a6ad6", 0, 0, 0); vl.removeFromParent(); vl.position.set(0, 2.5, 0.06); v.add(vl);
    const hose = k.mesh(new THREE.TorusGeometry(0.45, 0.04, 6, 16, Math.PI * 1.3), 0x1d1d22, 0.2, 1.4, 0.32, 0.01, v); hose.rotation.z = -0.8; });
  // caseta del encargado (Dustin) con ventanilla
  const bo = k.solid(k.group(-5.2, 0, -6.6), "booth"); k.box(1.8, 2.5, 1.6, 0xf4f4f0, 0, 1.25, 0, 0.05, bo); k.box(2.0, 0.15, 1.8, 0xd6262e, 0, 2.58, 0, 0.03, bo);
  k.box(1.2, 0.8, 0.04, 0xcfe9ff, 0, 1.5, 0.81, 0.01, bo);
  const att = extra(k, -5.2, -5.4, 0xd6262e, 0x3a4a6a, 7, false, 0.3);
  const cap = k.group(0, 1.78, 0, att); k.cyl(0.16, 0.16, 0.08, 0xd6262e, 0, 0, 0, cap, 12); k.box(0.2, 0.02, 0.14, 0xd6262e, 0, -0.03, 0.14, 0.005, cap);
  if (bill) { const rc = k.group(0.4, 1.1, 0.25, att); k.box(0.2, 0.5, 0.01, 0xffffff, 0, 0, 0, 0.002, rc); }   // le enseña el tique
  // camioneta de Earl, sucia, a la derecha; en «bill» pita celosa (ondas)
  const tr = muddyTruck(k, 7.6, -0.9, Math.PI, false);
  if (WASH === "mud") k.focus = tr.g;   // «mud»: plano de detalle de la camioneta llena de barro
  if (bill) { const w = k.group(5.0, 1.1, -0.9); w.userData.air = true; [0, 1, 2].forEach((i) => { const r = k.mesh(new THREE.TorusGeometry(0.3, 0.03, 6, 20, Math.PI * 0.6), 0xffd23a, 0, 0, 0, 0.005, w); r.rotation.set(0, Math.PI / 2, -Math.PI * 0.3);
      k.ups.push((t) => { const u = (t * 1.5 + i / 3) % 1; r.scale.setScalar(0.5 + 2.2 * u); r.visible = u < 0.9; }); });
    const hl = [0.6, -0.6].map((z) => k.box(0.06, 0.16, 0.36, 0xfff6c8, 2.36, 0.72, z, 0.04, tr.body)); k.ups.push((t) => hl.forEach((h) => { h.material = T(0xfff6c8, Math.sin(t * 8) > 0 ? 1 : 0.1); })); }
  [[-14, -2], [14, -2.5]].forEach(([x, z], i) => k.tree(x, z, 1.4, [0x4caf50, 0x43a047][i], 60 + i));
  [[-9, 2.5], [9, 2.5]].forEach(([x, z]) => streetLamp(k, x, z, false));
  return camera(k, "toon_washlot");
}

// ------------------------------------------------------------------ vídeo del platillo robado (ORYNAX, 14-12-2026): descampado con un OVNI aparcado y trastero alquilado
let UFO: "" | "film" | "owner" | "tax" | "raid" = "";
const withUfo = (fn: () => Built, mode: typeof UFO) => () => { UFO = mode; try { return fn(); } finally { UFO = ""; } };
/** Platillo sobre tres patas (apoyadas en el suelo): disco, cúpula de cristal, luces que giran. r = radio en metros. */
function saucer(k: Kit, x: number, z: number, r: number) {
  const g = k.solid(k.group(x, 0, z), "ufo");
  const legH = 0.45 * r;
  [0, 2.1, 4.2].forEach((a) => { k.cyl(0.05 * r, 0.05 * r, legH + 0.1, 0x8a8e96, 0.6 * r * Math.sin(a), (legH + 0.1) / 2, 0.6 * r * Math.cos(a), g, 8); k.cyl(0.14 * r, 0.16 * r, 0.05, 0x5a5e66, 0.6 * r * Math.sin(a), 0.025, 0.6 * r * Math.cos(a), g, 12); });
  const d = k.ball(r, 0xc8ccd8, 0, legH + 0.26 * r, 0, g); d.scale.set(1, 0.24, 1);
  k.cyl(r * 0.99, r * 0.99, 0.07 * r, 0x6a6e7a, 0, legH + 0.26 * r, 0, g, 36);
  const dome = k.ball(0.46 * r, 0x7ae0ff, 0, legH + 0.46 * r, 0, g); dome.scale.set(1, 0.85, 1); dome.material = T(0x7ae0ff, 0.45);
  const lights = [...Array(12)].map((_, i) => { const a = i / 12 * 6.283, l = k.ball(0.07 * r, 0xffd23a, 0.97 * r * Math.sin(a), legH + 0.26 * r, 0.97 * r * Math.cos(a), g); l.material = T([0xffd23a, 0x6aff8a, 0xff5aa8][i % 3], 0.95); return l; });
  k.ups.push((t) => lights.forEach((l, i) => l.scale.setScalar(1 + 0.45 * Math.max(0, Math.sin(t * 7 - i * 1.05)))));
  return g;
}
/** Vecino grabando con el móvil en alto (brazo hacia delante). */
function filmer(k: Kit, x: number, z: number, body: number, i: number) {
  const g = extra(k, x, z, body, 0x2a3040, i, false, x < 0 ? 0.4 : -0.4);
  k.box(0.07, 0.07, 0.34, body, 0.2, 1.42, 0.24, 0.02, g); k.box(0.2, 0.34, 0.04, 0x1d1d22, 0.2, 1.52, 0.44, 0.02, g);
  const sc = k.box(0.16, 0.28, 0.02, 0x9fd8ff, 0.2, 1.52, 0.465, 0.01, g); sc.material = T(0x9fd8ff, 0.8);
  const rec = k.ball(0.025, 0xff2a2a, 0.26, 1.62, 0.485, g); rec.material = T(0xff2a2a, 0.95); k.ups.push((t) => { rec.visible = Math.sin(t * 5 + i) > -0.2; });
  return g;
}
function saucerlot(): Built {
  const mode = UFO;
  const k = new Kit(); k.light(0xc8d4ff, 0x7a8ac8, 0x3a4060, 5, 10, 7, 1.6); k.ground(0x55904e);
  flat(k, 0x8a7a5a, 7.5, 6.0, 0.6, 0.011, -4.6);   // tierra aplastada bajo la nave
  saucer(k, 0.9, -5.0, 1.9);
  const sg = k.solid(k.group(-2.3, 0, -3.4), "sign"); k.cyl(0.04, 0.04, 1.4, 0x8a8e96, 0, 0.7, 0, sg, 8); k.box(1.04, 0.66, 0.05, 0x1d1d22, 0, 1.6, 0, 0.02, sg);
  const st = label(k, ["NO PARKING", "UFOs TOWED"], 0.96, 0.58, "#ffffff", "#d6262e", 0, 0, 0); st.removeFromParent(); st.position.set(0, 1.6, 0.04); sg.add(st); if (mode !== "owner") k.focus = st;
  [[-8, -12, 0.3, 0xcfe3f5, 0x3f5a85], [8, -13, -0.3, 0xf6d0d6, 0x5a3a2a], [0, -19, 0, 0xf2e8c8, 0x5a4a3a], [-14, 1, 1.35, 0xd8ecd8, 0x6a3a2a], [14, 1, -1.35, 0xe8d8f0, 0x3a3a5a], [-8, 16, Math.PI, 0xf2dcc0, 0x5a2a2a], [8, 16, Math.PI, 0xcfe3f5, 0x4a4e5a]].forEach(([x, z, ry, w, r]) => k.house(x, z, w, r, ry, 2.0));
  [[-6.5, -6.5], [6.8, -5.5], [-5.6, -1.4]].forEach(([x, z], i) => k.bush(x, z, 1.1, 0x2f7a3a, i));
  [[-11, -6, 1.7], [11, -7, 1.6], [-10, 8, 1.5], [10, 9, 1.8]].forEach(([x, z, s], i) => k.pine(x, z, s, 0x24603a, i));
  streetLamp(k, -6.0, 2.0, true); streetLamp(k, 6.0, 2.0, true);
  if (mode === "film") {
    filmer(k, -2.4, -1.6, 0xd6262e, 1); filmer(k, 2.5, -1.4, 0x2a6ad6, 2); filmer(k, -3.4, -4.6, 0xf2c84a, 3); filmer(k, 4.2, -4.0, 0x6a3a8a, 4);
  }
  if (mode === "owner") {
    // el dueño: alienígena de 2 m, cabeza grande, brazos cruzados
    const al = k.solid(k.group(-1.9, 0, -2.2), "person"); al.rotation.y = 0.25; const b = k.group(0, 0, 0, al);
    [-0.11, 0.11].forEach((x) => k.cyl(0.06, 0.06, 0.9, 0x5ac86a, x, 0.45, 0, b, 10)); k.box(0.42, 0.62, 0.24, 0x6a3a8a, 0, 1.2, 0, 0.1, b);
    k.box(0.6, 0.11, 0.12, 0x5ac86a, 0, 1.24, 0.17, 0.04, b); const hd = k.ball(0.26, 0x6ada7a, 0, 1.7, 0, b); hd.scale.set(1.1, 1.05, 0.95);
    [-0.12, 0.12].forEach((x) => { const e = k.ball(0.08, 0x14141c, x, 1.72, 0.23, b); e.scale.set(1, 1.35, 0.5); e.rotation.z = x < 0 ? 0.5 : -0.5; });
    k.ups.push((t) => { b.rotation.z = 0.04 * Math.sin(t * 3); });
    // nave nodriza sobre el descampado
    const m = k.group(0.5, 9.2, -22); m.userData.air = true; const disc = k.ball(5.4, 0x9a8ac8, 0, 0, 0, m); disc.scale.set(1, 0.22, 1);
    const top = k.ball(2.2, 0x7ae0ff, 0, 0.9, 0, m); top.material = T(0x7ae0ff, 0.4);
    const ls = [...Array(14)].map((_, i) => { const a = i / 14 * 6.283, l = k.ball(0.32, 0xff5aa8, 5.2 * Math.sin(a), -0.15, 5.2 * Math.cos(a), m); l.material = T([0xff5aa8, 0x6aff8a, 0xffd23a][i % 3], 0.95); return l; });
    k.ups.push((t) => { m.position.y = 9.2 + 0.25 * Math.sin(t * 2); ls.forEach((l, i) => l.scale.setScalar(1 + 0.4 * Math.max(0, Math.sin(t * 8 - i)))); });
  }
  return camera(k, "toon_saucerlot");
}
/** Trastero alquilado de Rocco: chapa ondulada, cajas, cierre enrollable y el platillo metido a presión. «tax»: caballete con el impreso
 *  del IRS; «raid»: agentes con traje y la factura colgada. */
function stash(): Built {
  const mode = UFO;
  const k = new Kit(); k.light(0xfff0d8, 0xc8ccd8, 0x5a5a60, 3, 9, 6, 1.5);
  flat(k, 0xffffff, 40, 30, 0, 0, -6).material = tiles("check", "#a8a8ac", "#9c9ca2", 16);
  room(k, 0x9aa8b8, 0x8a98a8, canvasTex(128, (c) => { c.fillStyle = "#9aa8b8"; c.fillRect(0, 0, 128, 128); c.fillStyle = "#86949f"; for (let x = 0; x < 128; x += 12) c.fillRect(x, 0, 4, 128); }, 7, 1));
  // cierre enrollable pintado en la pared del fondo
  const door = k.box(2.6, 2.5, 0.08, 0xe8782a, -1.9, 1.25, -3.0, 0.02); void door; for (let y = 0.3; y < 2.4; y += 0.24) k.box(2.6, 0.035, 0.1, 0xb85a1a, -1.9, y, -2.98, 0.005);
  saucer(k, 1.25, -1.8, 1.0);
  const bx = k.solid(k.group(-3.9, 0, -2.2), "boxes"); [[0, 0], [0.72, 0], [0.36, 1], [0.36, 2]].forEach(([x, r]) => k.box(0.68, 0.5, 0.56, 0xc89a5a, x, 0.25 + r * 0.5, 0, 0.03, bx));
  const bx2 = k.solid(k.group(3.8, 0, -2.3), "boxes"); [[0, 0], [0, 1], [-0.7, 0]].forEach(([x, r]) => k.box(0.66, 0.55, 0.56, 0xb88a4a, x, 0.275 + r * 0.55, 0, 0.03, bx2));
  if (mode === "tax") {
    const es = k.solid(k.group(-1.7, 0, -1.2), "easel"); [-0.38, 0.38].forEach((x) => k.cyl(0.03, 0.03, 1.3, 0x7a5a36, x, 0.65, -0.05, es, 8)); k.box(1.12, 1.0, 0.05, 0x1d1d22, 0, 1.55, 0, 0.02, es);
    const f = label(k, ["", "IRS FORM 1040", "STOLEN UFO:", "TAXABLE"], 1.04, 0.92, "#ffffff", "#1d1d22", 0, 0, 0); f.removeFromParent(); f.position.set(0, 1.55, 0.04); es.add(f); k.focus = f;
    for (let i = 0; i < 9; i++) { const p = k.box(0.24, 0.012, 0.32, 0xffffff, -0.9 + i * 0.27, 0.006 + i * 0.0004, -0.55 + 0.18 * (i % 3), 0.001); p.userData.decor = true; }
  }
  if (mode === "raid") {
    [[-2.2, -1.5, 0.35], [-1.45, -2.45, 0.2], [-0.65, -2.65, 0], [2.75, -0.35, -0.6]].forEach(([x, z, ry], i) => { const a = extra(k, x, z, 0x232a44, 0x232a44, i, false, ry);
      const t = label(k, ["IRS"], 0.32, 0.14, "#232a44", "#ffd23a", 0, 0, 0); t.removeFromParent(); t.position.set(0, 1.22, 0.155); a.add(t);
      k.box(0.24, 0.06, 0.03, 0x14141c, 0, 1.66, 0.14, 0.01, a); });
    const bill = k.group(1.05, 2.05, -2.9); bill.userData.air = true; k.box(1.64, 0.84, 0.05, 0x1d1d22, 0, 0, 0, 0.02, bill);
    const f = label(k, ["YOU OWE", "$8,000,000,000"], 1.56, 0.76, "#ffffff", "#d6262e", 0, 0, 0); f.removeFromParent(); f.position.z = 0.04; bill.add(f); k.focus = f;
    const si = k.ball(0.12, 0xff2a2a, -3.0, 3.2, -2.8); si.userData.air = true; si.material = T(0xff2a2a, 0.95); const si2 = k.ball(0.12, 0x2a6aff, 3.0, 3.2, -2.8); si2.userData.air = true; si2.material = T(0x2a6aff, 0.95);
    k.ups.push((t) => { si.scale.setScalar(Math.sin(t * 9) > 0 ? 1.5 : 0.7); si2.scale.setScalar(Math.sin(t * 9) > 0 ? 0.7 : 1.5); });
  }
  return camera(k, "toon_stash");
}

const SETS: Record<string, () => Built> = { toon_suburb: () => suburb(), toon_driveway: () => suburb("driveway"), toon_locked: () => suburb("locked"), toon_cornroad: () => corn(true), toon_river: river, toon_nursery: nursery, toon_corn: () => corn(), toon_airport: airport,
  toon_whitehouse: whitehouse, toon_launch: () => launch(false), toon_liftoff: () => launch(true), toon_living: living, toon_highway: highway, toon_forest: forest, toon_coffee: coffee,
  toon_suburb_tip: withTip(() => suburb("driveway"), "roll"), toon_living_tip: withTip(living), toon_airport_tip: withTip(airport), toon_whitehouse_tip: withTip(whitehouse), toon_liftoff_tip: withTip(() => launch(true)),
  toon_suburb_bow: withCult(() => suburb("driveway"), "bow"), toon_corn_cult: withCult(() => corn(), "crowd"), toon_corn_temple: withCult(() => corn(), "temple"), toon_corn_left: withCult(() => corn(), "left"),
  toon_highway_cult: withCult(highway, "board"), toon_whitehouse_cult: withCult(whitehouse, "lawn"), toon_coffee_survey: withCult(coffee, "survey"),
  toon_living_captcha: withBot(living, "grid"), toon_living_robot: withBot(living, "robot"), toon_suburb_bots: withBot(() => suburb(), "bots"),
  toon_whitehouse_bots: withBot(whitehouse, "army"), toon_whitehouse_ask: withBot(whitehouse, "ask"), toon_whitehouse_study: withBot(whitehouse, "study"), toon_living_toast: withBot(living, "toast"),
  toon_garage: garage, toon_garage_captcha: withBot(garage, "grid"), toon_garage_robot: withBot(garage, "robot"), toon_trailer: trailer, toon_trailer_bots: withBot(trailer, "bots"),
  toon_mall: mall, toon_mall_bots: withBot(mall, "army"), toon_oval: oval, toon_oval_ask: withBot(oval, "ask"), toon_oval_study: withBot(oval, "study"), toon_kitchen: kitchen, toon_kitchen_toast: withBot(kitchen, "toast"),
  toon_gas: withPhone(gas, "sold"), toon_gas_found: withPhone(gas, "found"), toon_bowling: withPhone(bowling, "strike"), toon_laundro: withPhone(laundro, "dryers"),
  toon_rodeo: withPhone(rodeo, "battery"), toon_rodeo_count: withPhone(rodeo, "count"), toon_rodeo_found: withPhone(rodeo, "found"),
  toon_xmasyard: withXmas(xmasyard, ""), toon_xmasyard_wrap: withXmas(xmasyard, "wrap"), toon_xmasyard_on: withXmas(xmasyard, "on"), toon_xmasyard_blackout: withXmas(xmasyard, "blackout"),
  toon_xmasyard_prize: withXmas(xmasyard, "prize"), toon_hardware: hardware, toon_substation: substation,
  toon_checkout: withShop(checkout, ""), toon_checkout_unexpected: withShop(checkout, "unexpected"), toon_checkout_alarm: withShop(checkout, "alarm"),
  toon_lot: withShop(lot, ""), toon_lot_swat: withShop(lot, "swat"),
  toon_dmv: withDmv(dmv, ""), toon_dmv_wait: withDmv(dmv, "wait"), toon_heaven: heaven,
  toon_cabin: withArm(cabin, ""), toon_cabin_war: withArm(cabin, "war"), toon_baggage: withArm(baggage, ""), toon_baggage_row: withArm(baggage, "row"),
  toon_hoa: withHoa(hoa, ""), toon_hoa_spy: withHoa(hoa, "spy"), toon_hoa_paved: withHoa(hoa, "paved"), toon_clubhouse: withHoa(clubhouse, ""), toon_clubhouse_fines: withHoa(clubhouse, "fines"),
  toon_carwash: withWash(carwash, ""), toon_carwash_wax: withWash(carwash, "wax"), toon_washlot: withWash(washlot, ""), toon_washlot_scan: withWash(washlot, "scan"), toon_washlot_bill: withWash(washlot, "bill"), toon_washlot_mud: withWash(washlot, "mud"),
  toon_curb: withBin(curb, ""), toon_curb_denied: withBin(curb, "denied"), toon_curb_welcome: withBin(curb, "welcome"), toon_curb_cops: withBin(curb, "cops"),
  toon_attic: withBin(attic, ""), toon_attic_plate: withBin(attic, "plate"),
  toon_saucerlot: withUfo(saucerlot, ""), toon_saucerlot_film: withUfo(saucerlot, "film"), toon_saucerlot_owner: withUfo(saucerlot, "owner"), toon_stash: withUfo(stash, ""), toon_stash_tax: withUfo(stash, "tax"), toon_stash_raid: withUfo(stash, "raid") };
// Kit de escenarios (Luis, 14-12-2026): 80 sitios descritos como datos (kit_places.json) y construidos con piezas a escala (KitSets.ts)
/** Cámara del plano base de un sitio, con el protagonista en el centro: para colocar las piezas según lo que se ve de verdad. */
function baseCam(name: string): THREE.PerspectiveCamera { const cam = new THREE.PerspectiveCamera(30, W / H, 0.1, 900), f = fitPerson(name, 0.33), at = personWorld(name, 0.5, 0.33, 0, 0); poseCamera(cam, camDef(name), 0, f.dy, 0); frameCast(cam, [at], 1.98); cam.updateMatrixWorld(); return cam; }
/** Un personaje del reparto (con su cuerpo, su cara y sus gestos) para ponerlo dentro de un sitio: pieza `actor` del kit (24-12-2026). `t` = tiempo
 *  del plano; hace su pose en bucle. */
/** Un momento de la actuación de quien hace de pieza del sitio (`seq` de la pieza `actor`). */
type Act = { t?: number; /** la palma puesta en un punto del sitio (Belly.pawPass): [x, y, z, lado] */ paw?: number[]; pose?: string; /** sentado mientras hace ese gesto (SitFit.seatedSteps) */ seat?: boolean; fromSeat?: boolean; mood?: string; state?: string; prop?: string; take?: string; hat?: string; talk?: boolean; turn?: number; pair?: number; gap?: number; voice?: string; bt?: number; from?: string; fromBt?: number; fromMood?: string; /** de quien se cae: su clase (Spills.ts), con qué, hacia dónde le quedan los pies y lo que dura */ spill?: string; thing?: string; side?: number; bd?: number; fromSpill?: string; fromSide?: number; fromBd?: number; fromDx?: number; fromLead?: number; fromCover?: boolean; fromHand?: boolean; dist?: number; heading?: number; asleep?: boolean; belly?: BellySpec; glance?: string; /** el gorro de este paso es nuevo: le cae encima */ hatNew?: boolean; /** quieto como una estatua, a propósito */ calm?: boolean; /** la mano estirada, donde está */ pin?: boolean; /** los ojos, a mano (Attitudes.EYES_BY_HAND): smile | shut | tight | wink | wide */ eyes?: string };
/** Pelo, barba y patillas grises: el mismo, treinta años después (28-12-2026). Copia el material: el castaño es el de todos. */
function grayHair(root: THREE.Object3D) { let head: THREE.Object3D | null = null; root.traverse((o) => { if (!head && o.userData.head) head = o; }); const M = new Map<THREE.Material, THREE.Material>(); (head as THREE.Object3D | null)?.traverse((o) => { const m = o as THREE.Mesh, a = m.material as THREE.MeshToonMaterial; if (!m.isMesh || Array.isArray(m.material) || !a.color) return; const c = a.color.getHex(), r = c >> 16, g = (c >> 8) & 255, b = c & 255; if (!(r > g * 1.25 && g > b * 1.15 && r < 0xb0)) return; if (!M.has(a)) { const n = a.clone(); n.color.set(0xcfd3da); M.set(a, n); } m.material = M.get(a)!; }); }
/** Rojo como un tomate: toda la piel, menos los ojos. */
function sunburnt(root: THREE.Object3D) { const M = new Map<THREE.Material, THREE.Material>(); root.traverse((o) => { const m = o as THREE.Mesh, a = m.material as THREE.MeshToonMaterial; if (!m.isMesh || Array.isArray(m.material) || !a.color) return; const c = a.color.getHex(), r = c >> 16, g = (c >> 8) & 255, b = c & 255; if (!(r > 0x60 && r > g + 0x18 && g > b + 0x0c && g > 0x3a && g < 0xd8 && g > r * 0.52 && g < r * 0.86)) return; if (!M.has(a)) { const n = a.clone(); n.color.setRGB(Math.min(1, (r * 1.0) / 255), (g * 0.52) / 255, (b * 0.5) / 255, THREE.SRGBColorSpace); M.set(a, n); } m.material = M.get(a)!; }); }
/** GENTE CUALQUIERA, dibujada como el reparto (30-12-2026, Luis: «hay que seguir mejorando los gráficos, escenarios y personajes»): `who: "folk:12"` es siempre la misma persona, con su cara, su pelo y su ropa; en el
 *  canal de Rocco, un mapache. Los «cuarenta y siete primos» eran bolas con dos ojos y un cajón por cuerpo. `folk:12:block` = de qué clase de gente (`crowdSpec`). */
const TAN_SKIN = [0xc98f66, 0xb87d54, 0xd8a078, 0xa86c46, 0xc68a60], TAN_HAIR = [0x241c22, 0x2f221c, 0x3a2a20, 0x2a2126];
const folkOne = (k: Kit, who: string, dress?: Record<string, unknown>) => {
  const [, n, kind] = who.split(":"), i = Number(n) || 0, { tan, ...wear } = dress ?? {}; if (NARRATOR === "rocco") return buildRocco3D(k, { ...coonFolk(i), ...wear } as RaccoonVar);
  const sp = crowdSpec(i, kind ?? ""); if (tan) { sp.skin = TAN_SKIN[(i * 3) % 5]; const q = { h: 0, s: 0, l: 0 }; new THREE.Color(sp.hairC).getHSL(q, THREE.SRGBColorSpace); if (q.s > 0.12) { sp.hairC = TAN_HAIR[i % 4]; if (sp.stache !== undefined) sp.stache = sp.hairC; } }   // `tan`: una familia mexicana, con el pelo de su familia (las canas se quedan)
  return buildFamily3D(k, "crowd", { ...sp, ...wear } as FamSpec); };
type Floored = { side: number; dx: number; z: number; yaw: number; turn: number; haul?: boolean };
function setActor(k: Kit, who: string, o: { pose?: string; /** sentado, haga el gesto que haga */ seat?: boolean; mood?: string; prop?: string; hat?: string; talk?: boolean; fx?: number; pair?: number; gap?: number; wrap?: number; dz?: number; turn?: number; sync?: boolean; heading?: number; outfit?: Outfit; tail?: boolean; tee?: boolean | string[]; mourn?: boolean; dress?: Record<string, unknown>; take?: string; paw?: number[]; voice?: string; seq?: Act[]; asleep?: boolean; belly?: BellySpec; gray?: boolean; sunburn?: boolean; /** vendado (Mummy.ts) */ knight?: boolean; /** pijama de lunares (Sleepwear.ts) y un calcetín */ pj?: string; sock?: string; socks?: string; mummy?: boolean; calm?: boolean; still?: number; rate?: number; glance?: string; eyes?: string; /** fumado, borracho, de resaca o sobrio (Tipsy.ts); el protagonista, si no se dice, como cuente la historia */ state?: string }) {
  if (has("clean_frame") && !o.seq && o.sync === undefined && !o.calm && !o.asleep && spillKind({ pose: o.pose })) o = { ...o, sync: true };   // «a lady faints»: se desmaya cuando entra el plano; antes ya estaba en el suelo (28-12-2026)
  const wear = o.dress && Object.fromEntries(Object.entries(o.dress).map(([n, v]) => [n, typeof v === "string" && v[0] === "#" ? parseInt(v.slice(1), 16) : v]));   // `dress`: cambia lo que lleva puesto (colores de FamSpec o RaccoonVar): el camarero, el piloto (27-12-2026)
  const dressed = (f0: FamSpec): FamSpec => { const f = wear ? { ...f0, ...wear } as FamSpec : f0; return dress0(f); }, dress0 = (f: FamSpec): FamSpec => (o.tee ? teeOf(f, Array.isArray(o.tee) ? o.tee : undefined) : o.mourn ? mournOf(f) : f);   // con la camiseta de la reunión familiar, o de luto (26-12-2026)
  // `hero` = el protagonista del canal; en el de Rocco, la familia también es de mapaches (24-12-2026: ponía a la madre persona); Papá Noel, no
  const e = who === "hero" ? buildNarrator(k) : who === "gary" ? buildGary3D(k, wear || undefined) /* el vecino perfecto, como pieza del sitio (26-12-2026: sentado en su silla) */ : who in NARRATORS ? NARRATORS[who as keyof typeof NARRATORS](k) : who === "possum" ? buildRocco3D(k, RACCOON_FAMILY.possum) : who.startsWith("folk:") ? folkOne(k, who, wear) : NARRATOR === "rocco" && who !== "santa" && who in RACCOON_FAMILY ? (wear ? buildRocco3D(k, { ...RACCOON_FAMILY[who], ...wear } as RaccoonVar) : buildCast2(k, who, o.hat === "veil")) : FAMILY[who] || CROWD_CAST[who] ? buildFamily3D(k, who, dressed(FAMILY[who] ? (o.hat === "veil" ? brideOf(FAMILY[who]) : FAMILY[who]) : CROWD_CAST[who])) : buildCast2(k, who); if (!e) return null;
  if (who === "dog" && o.outfit?.kind === "rescue") rescueVest(k, e.root, o.outfit.text?.[0]);   // el perro de rescate, con su chaleco (2-1-2027)
  if (o.gray) grayHair(e.root); if (o.sunburn) sunburnt(e.root); if (o.mummy) mummyWrap(e.root, seamMat); if (o.knight) knightWrap(e.root); if (o.pj) pajamas(e.root, o.pj, o.sock); if (o.socks) inSocks(e.root, o.socks);   // treinta años después; quemado del sol (28-12-2026)
  // `pair` (hacia dónde tiene al otro: 1 derecha, -1 izquierda) con `gap` (m) hace los gestos a dos de verdad: empujar, abrazar, dar (25-12-2026: los dos
  // que ayudaban a empujar salían de pie mirando a la puerta). `sync` = el gesto empieza con el plano, no en bucle.
  const p = { fx: o.fx ?? 0.4, mood: o.mood ?? "neutral", pose: o.pose ?? "stand", prop: o.prop, ...(o.pair ? { pair: o.pair, gap: o.gap ?? 0.95, wrap: o.wrap ?? (o.dz !== undefined ? 0.27 : 0), ...(o.dz !== undefined ? { dz: o.dz } : {}) } : {}), ...(o.turn !== undefined ? { turn: o.turn } : {}), ...(o.heading !== undefined ? { heading: o.heading } : {}), ...(o.outfit ? { outfit: o.outfit } : {}), ...(o.glance ? { glance: o.glance } : {}), ...(o.eyes ? { eyes: o.eyes } : {}), ...calmly(aliasOf(String(o.pose ?? "stand")), [...who].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 997, Math.round(97 * (o.fx ?? 0.4))), o.seq ? 0 : 0.8), room: who === "hero" ? 0.035 : 0.05 } as unknown as Person3D;   // con su actuación escrita (`seq`), solo la suya
  (e.root as THREE.Object3D).visible = true; (e.root as THREE.Object3D).userData.celActor = true; (e.root as THREE.Object3D).userData.who = who;
  // `q` = lo que hace en este momento (26-12-2026): con `seq` cambia de gesto, de cara y de objeto a mitad del plano, como el protagonista, y con `take` tiene sus reacciones exageradas
  // QUIEN ACTÚA EN UN PLANO PUESTO A MANO ESTÁ VIVO (27-12-2026, «You clicked I agree» visto fotograma a fotograma: Earl, dos segundos y medio clavado con el dedo en el botón). Con `seq`, todos heredaban la pose
  // sostenida de quien está de pie: celebrar, reír, comer o bailar se paraban al medio segundo. Ahora cada gesto va a lo suyo: el que es movimiento se mueve; el que se sostiene, cambia de figura con la voz si es quien
  // cuenta la historia (`firm`: media figura, sin cambiar de gesto y con la mano estirada en su sitio) y, si es otro, con su propio reloj.
  const lead = who === "hero" || !!o.voice || !!o.seq?.some((a) => a.voice), solo = lead && !o.seq && !o.sync && !o.calm && o.still === undefined && o.rate === undefined /* quieto o a cámara lenta a propósito */ && has("clean_frame") && HOLD_POSES.has(aliasOf(String(o.pose ?? "stand"))) && !o.asleep && o.belly === undefined /* sin `seq` ya está puesto al empezar el plano, y cambia con la voz */, vive = (ps0?: string, still = false, md = o.mood, prop = o.prop): Partial<Person3D> => { if (!(o.seq || solo) || still || !has("clean_frame")) return {}; const ps = aliasOf(String(ps0 ?? o.pose ?? "stand")), none = { hold: undefined, aside: undefined, stir: undefined }; if (!HOLD_POSES.has(ps) || dozes(ps, md, prop)) return { ...none, swap: lead && SWAPS.has(ps) || undefined }; return lead ? { ...none, hold: 0.3, firm: true } : { stir: 0.45 }; };
  const span = (): Partial<Person3D> => { const f = k.focus as THREE.Object3D | null, r = (p as Person3D).room!; if (!f?.userData.plano) return {}; f.userData.place?.(); f.updateWorldMatrix(true, false); e.root.updateWorldMatrix(true, false); const m = (f.matrixWorld as THREE.Matrix4).elements, d = new THREE.Vector3().setFromMatrixPosition(e.root.matrixWorld).sub(new THREE.Vector3(m[12], m[13], m[14])), R = new THREE.Vector3(m[0], m[1], m[2]).normalize(), s = d.dot(R);
    const half = (((f.userData.dist as number) ?? 6) - d.dot(new THREE.Vector3(m[8], m[9], m[10]).normalize())) * Math.tan((((f.userData.fov as number) ?? 40) * Math.PI) / 360) * (W / H), out = Math.max(0, Math.min(r, half - Math.abs(s) - 0.42)), l = R.applyQuaternion(e.root.getWorldQuaternion(new THREE.Quaternion()).invert()); return { span: s < 0 ? [-out, 2 * r - out, l.x, l.z] : [out - 2 * r, out, l.x, l.z] }; };   // pegado al borde, la figura se va hacia dentro
  // CAERSE EN UN PLANO PUESTO A MANO (28-12-2026): la cámara está donde la pusieron y él, girado como haga falta: la caída va atravesada en ESA pantalla, hacia el lado donde cabe y corriéndose lo justo para que no se
  // le corte la cabeza (antes el desmayado se iba de espaldas hacia el fondo y era un bulto visto desde los pies).
  const falling = (P: Person3D): Person3D => {
    if (!has("clean_frame")) return P; if (o.sync && P.bd === undefined && BEAT.bd) P = { ...P, bd: BEAT.bd }; const from = P.from ? asSpill({ pose: P.from, spill: P.fromSpill }) : null, Q = { ...asSpill(P), ...(from ? { from: from.pose, fromSpill: from.spill } : {}) } as Person3D, lay = e.root.userData.lay as Lay | undefined, lies = !!lay && LYING.has(aliasOf(String(Q.pose))); if (Q.pose !== "fall" && Q.from !== "fall" && !lies) return Q; if (Q.pose === "fall" && lay?.fall && Q.pair === undefined) { Q.side ??= lay.fall.side; if (lay.fall.dz) Q.dz ??= lay.fall.dz; }   /* hacia donde no hay una mesa (Lying.ts) */
    const f = k.focus as THREE.Object3D | null, plano = !!f?.userData.plano; f?.updateWorldMatrix(true, false); e.root.updateWorldMatrix(true, false); const m = plano ? (f!.matrixWorld as THREE.Matrix4).elements : null, R = m ? new THREE.Vector3(m[0], m[1], m[2]).normalize() : new THREE.Vector3(1, 0, 0), r = R.clone().applyQuaternion(e.root.getWorldQuaternion(new THREE.Quaternion()).invert()), s = e.root.getWorldScale(new THREE.Vector3()).x || 1; let lo = -9, hi = 9;
    if (m) { const d = new THREE.Vector3().setFromMatrixPosition(e.root.matrixWorld).sub(new THREE.Vector3(m[12], m[13], m[14])), fore = (Q.pose === "fall" ? Q.dz ?? 0 : lay?.fall?.dz ?? 0) * s /* si se adelanta al caer, ahí cabe menos */, half = (((f!.userData.dist as number) ?? 6) - d.dot(new THREE.Vector3(m[8], m[9], m[10]).normalize()) - fore) * Math.tan((((f!.userData.fov as number) ?? 40) * Math.PI) / 360) * (W / H), x = d.dot(R); lo = (0.05 - half - x) / s; hi = (half - 0.05 - x) / s; }
    const at0 = !m && !o.seq ? e.root.userData.home as [number, number] | undefined : undefined, home = () => { const w = new THREE.Vector3().setFromMatrixPosition(e.root.matrixWorld); return at0 ? w.set(at0[0], w.y, at0[1]) : w; };   // donde lo puso el sitio: si otro pase lo aparta medio metro, el lado hacia el que cae no puede cambiar a mitad
    if (!m) { const w = home(), half = 1.7 * Math.max(0.6, (7.8 - w.z) / 7.8); if (Math.abs(w.x) < half) { lo = (-half - w.x) / s; hi = (half - w.x) / s; } }   // en un sitio normal, la cámara de siempre
    const yaw = Math.atan2(-r.z, r.x), fit = Q.pose === "fall" ? spillFit(Q, lo, hi) : null, old = lies && lay!.after ? { pose: "fall", spill: lay!.after.spill, side: lay!.after.side ?? (lay!.after.pair === undefined ? lay!.fall?.side : undefined), pair: lay!.after.pair } : { pose: "fall", spill: Q.fromSpill, side: Q.fromSide ?? (Q.pair === undefined ? lay?.fall?.side : undefined), pair: Q.pair }, was = Q.from === "fall" || lies && lay!.after ? spillFit({ ...old, bt: 9, bd: Q.fromBd, fx: Q.fx }, lo, hi) : null; let front: number | undefined;
    if (lies) { let w: Floored; if (was) { const end = spillRest({ ...old, side: was.side, dx: was.dx, bt: 9, fx: Q.fx })!; w = { side: end.feet, dx: end.feet * end.hip + 0.68, z: lay!.fall?.dz || (old.pair !== undefined ? 0.5 : 0), yaw: 0.26, turn: yaw }; }   // se queda donde ha caído
      else { const e2 = e.root.matrixWorld.elements, a = lay!.cam - Math.atan2(e2[8], e2[10]); w = { side: lay!.side, dx: lay!.dx, z: lay!.dz, yaw: lay!.yaw, turn: Math.atan2(Math.sin(a), Math.cos(a)), haul: lay!.haul }; } return { ...Q, lain: w } as Person3D; }
    if (!m && fit && Q.pair === undefined) { const w = home(), sp = spillSpan({ ...Q, side: fit.side } as never)!, a = w.x + (sp[0] + fit.dx) * s, b = w.x + (sp[1] + fit.dx) * s; if (a < 0.4 && b > -0.4 && Math.abs(w.z) < 0.8) front = Math.max(0, 0.6 - w.z) / s; }   // si cae donde está el protagonista, por delante de él y no a través de sus piernas
    return { ...Q, yaw, ...(fit ? { side: fit.side, dx: fit.dx } : {}), ...(was ? { fromSide: was.side, fromDx: was.dx } : {}), ...(front !== undefined ? { dz: front } : {}) }; };
  let took = !!o.take; const hatty = !!o.hat || !!o.seq?.some((a) => a.hat); const sat = (pose: string | undefined, seat: boolean | undefined) => { const ps = aliasOf(String(pose)); return has("clean_frame") && !!(seat ?? o.seat ?? e.root.userData.seatIt) && (SEAT_IN.has(ps) /* también coge, lee, bosteza o grita sentado (31-12-2026) */ || ps === "stand"); };   // sentado mientras hace ese gesto (SitFit.ts)
  // andando o corriendo en un plano puesto a mano mira hacia donde lo han girado: sin rumbo, el gesto añadía el suyo (75°) y salía de lado (31-12-2026). Los animales llevan el cuerpo de través: van por su cuenta
  const legs2 = (ps?: string) => ps === "walk" || ps === "run", straight = (q?: Act): Partial<Person3D> => { const ps = String(q?.pose ?? o.pose), was = q?.from; return has("clean_frame") && (k.focus as THREE.Object3D | null)?.userData.plano && who !== "cat" && who !== "dog" && ps !== "fall" && (legs2(ps) || legs2(was)) && (q as { heading?: number } | undefined)?.heading === undefined && o.heading === undefined ? { heading: 0 } : {}; };
  const zzz = (q?: Act) => q?.asleep ?? o.asleep;
  const run = (t: number, q?: Act) => { const chairs = { seat: sat(q?.pose ?? o.pose ?? "stand", q?.seat), fromSeat: q?.from !== undefined && sat(q.from, q.fromSeat) }; const still = q?.calm ?? o.calm, rest = !!(q?.asleep ?? o.asleep) || (q?.belly ?? o.belly) !== undefined /* dormido o con la barriga llena: como lo han puesto */, now = { ...vive(q?.pose, still || rest && aliasOf(String(q?.pose ?? o.pose)) === "sit", q?.mood ?? o.mood, q?.prop ?? o.prop), calm: still }, was = q?.from ? vive(q.from, false, q.fromMood ?? o.mood, q?.prop ?? o.prop) : {}, P = falling({ ...p, ...(q ?? {}), ...straight(q), ...now, ...((p as Person3D).room !== undefined && (o.seq || solo) && !still ? span() : {}), ...("hold" in was || "stir" in was ? { holdFrom: "hold" in was ? was.hold : (p as Person3D).hold, swapFrom: was.swap, wasLike: { aside: "aside" in was ? was.aside : (p as Person3D).aside, stir: was.stir, firm: was.firm } } : {}), bt: q ? q.bt ?? 0 : solo ? BEAT.bt + 0.56 : o.sync ? BEAT.bt : t + 2, state: q?.state ?? o.state ?? (who === "hero" ? BUZZ.state ?? undefined : undefined), hics: who === "hero" || undefined, speaks: !!(q?.voice ?? o.voice) && BEAT.who === (q?.voice ?? o.voice), ...chairs } as unknown as Person3D), says = q?.talk ?? o.talk, lips = q?.voice ?? o.voice /* con la voz de verdad: `main` o el nombre de quien habla (26-12-2026) */, take = q ? q.take : o.take, hat = q?.hat ?? o.hat;
    e.root.userData.act = { pose: String(q?.pose ?? o.pose ?? "stand"), from: q?.from, bt: P.bt, dist: P.dist, busy: ((v) => !!v && v !== "none")(q?.prop ?? o.prop) || !!(q?.paw ?? o.paw) || !!zzz(q), paw: !!(q?.paw ?? o.paw) };   // qué está haciendo: para llevar las manos a lo que tiene delante (Clutch.ts)
    const zz = q?.asleep ?? o.asleep; if (zz) setAsleep(q?.asleep === undefined ? 2 : true);   // dormido: los ojos cerrados, aunque hable (28-12-2026)
    const lain = (P as { lain?: Floored }).lain; if (lain) Object.assign(LIE, { across: true, side: lain.side, yaw: lain.yaw, dx: lain.dx, off: lain.dx - 0.9, z: lain.z, turn: lain.turn, asleep: !!zz || P.pose === "sleep", bed: 0, ko: take === "soul", haul: !!lain.haul });   // tumbado en el suelo de un plano puesto a mano, atravesado y de cara al público (Lying.ts)
    const v0 = VOICE.start; if (q && o.seq || solo) VOICE.start = VOICE.now - P.bt;   // las palabras fuertes, contadas desde que empezó ESTE gesto
    (e as { pose: (p: Person3D, t: number, open: number, X: number, Z: number) => void }).pose(P, t, lips && P.pose !== "scream" ? (BEAT.who === lips ? BEAT.open : 0) : says && P.pose !== "scream" /* quien grita la abre con su gesto, no con las letras del narrador */ ? Math.max(0, Math.sin(t * 9) * Math.sin(t * 3.1)) : zz ? 0.3 + 0.3 * Math.sin(t * 1.9) : 0, 0, 0); VOICE.start = v0; { const sf = e.root.userData.sit as Sit | undefined, ps = aliasOf(String(P.pose)), pf = P.from ? aliasOf(String(P.from)) : undefined, w = seatedHow(ps, P.bt ?? 0, pf, chairs.seat, chairs.fromSeat); e.root.userData.seatedNow = chairs.seat ? w : seatedHow(ps, P.bt ?? 0, chairs.fromSeat ? pf : undefined, false, chairs.fromSeat); if (sf && w > 0) { sitPass(e.root, sf, w); (e.root.userData.redrape as (() => void) | undefined)?.(); } }   /* sentado en su asiento de verdad (SitFit.ts) */ if ((k.focus as THREE.Object3D | null)?.userData.plano) e.root.userData.papel = { hero: who === "hero", who, voice: lips, glance: q?.glance ?? o.glance, pose: aliasOf(String(P.pose)), mood: String(P.mood), busy: !!zz || !!take || !!still || String(P.mood) === "dead" || String(P.mood) === "stoned" && !has("clean_frame"), seed: Math.round(97 * p.fx) + [...who].reduce((a, c) => a + c.charCodeAt(0), 0) } satisfies Role;   /* para las miradas (EyeLine.ts) */ if (zz && P.pose === "sit") bothHands(e.root); if (has("cel_look")) cartoonPass(e.root, P, t, rigFor);   /* la mano con la forma de su gesto (25-12-2026: el jefe saludaba con el puño cerrado) */ if (zz) setAsleep(false); const by = q?.belly ?? o.belly; if (by !== undefined) bellyPass(e.root, by, P.bt, t, String(P.pose)); if (zz && P.pose === "sit") restArms(e.root, t, typeof by === "number" ? by : 0);
    if (e.root.userData.noLegs) (e.root.userData.legs as { hip: THREE.Object3D }[] | undefined)?.forEach((l) => { l.hip.visible = false; });   // `"legs": false` también en el protagonista: sentado en el coche, las botas salían por debajo del asiento (28-12-2026)
    if (take || took) { took = true; takePass(e.root, take, P.bt, t); } uprightProps(e.root, t); { const paw = q?.paw ?? o.paw, L = (v: unknown) => (!v ? [] : Array.isArray((v as unknown[])[0]) ? v : [v]) as number[][], was0 = L((q as { fromPaw?: unknown } | undefined)?.fromPaw); L(paw).forEach((w) => { const h = was0.find((v) => (v[3] ?? 1) === (w[3] ?? 1)), u = Math.min(1, Math.max(0, P.bt ?? 0) / 0.22), m = u * u * (3 - 2 * u); if (h && has("clean_frame")) pawPass(e.root, [0, 1, 2].map((i) => h[i] + (w[i] - h[i]) * m).concat(w[3] ?? 1), 9); /* ya la tenía puesta: no la suelta para volver a ponerla (31-12-2026) */ else pawPass(e.root, w, q?.paw && q.t ? P.bt ?? 0 : 9); }); } if (hatty) hatPass(e.root, hat, q?.hatNew ? P.bt ?? 0 : 2, !!q?.hatNew); if (lain) Object.assign(LIE, { across: false, side: 0, yaw: 0.26, dx: 0.9, off: 0, z: 0, turn: 0, asleep: false, ko: false, haul: false }); };   /* un gorro que se pone a mitad de plano le cae encima; antes de su palabra no lo lleva (28-12-2026: «a helmet», y ya salía con el casco puesto) */
  // su pose no cambia: lo que no usa (los cincuenta objetos de mano, otros gorros) se quita, que contaba para el tamaño de la pieza y pesaba
  const off = (t: number, a?: Act) => { const keep = BEAT.bt; if (o.sync) BEAT.bt = t; run(t, a && { ...a, bt: t }); BEAT.bt = keep; const q = new Set<THREE.Object3D>(); const walk = (n: THREE.Object3D) => { if (n.userData.keep) return; if (!n.visible) { q.add(n); return; } n.children.forEach(walk); }; walk(e.root); return q; }, all = o.seq?.length ? o.seq.flatMap((a) => [off(0.05, a), off(0.7, a), off(2.6, a)]) : [off(0), off(o.sync ? 0.7 : 1.7), off(4.1)]; all[0].forEach((n) => { if (all.every((q) => q.has(n))) n.removeFromParent(); });
  return { root: e.root as THREE.Object3D, run };
}
/** De qué color son la mano, el antebrazo y la manga del protagonista del canal (el papel que lee, Papers.ts). */
const heroLook = () => (NARRATOR === "rocco" ? { hand: 0x3a3d44, arm: 0x8e939c, sleeve: 0x22a39a, coon: true } : { hand: 0xf2b88f, arm: 0xf2b88f, sleeve: 0xc8282e, coon: false });
export const isCoon = () => NARRATOR === "rocco";   // el canal de Rocco: sus contactos son mapaches (Avatar.ts)
installKitSets({ dressLights: (root: THREE.Object3D, t: number) => bodyLights(root, true, 9, t), heroLook, THREE, Kit, camera, baseCam, personWorld, setActor, label, T, shade, flat, tiles, wallWithHoles, skyDome, streetLamp, policeCar, SETS, CAMS, ROOMS, INDOOR, SUN, HORIZON, BARE });
export const TOON_SETS = Object.keys(SETS);


// ------------------------------------------------------------------ Earl en 3D de dibujos (prototipo, 11-12-2026: «el personaje no pega con el 3D»)
// El mismo diseño (gorra USA, mullet, barba, camisa de cuadros sin mangas, vaqueros, botas) hecho con las piezas y el sombreado de los
// escenarios: así le da la misma luz, el mismo contorno y proyecta sombra de verdad. Mide 1,8 m. Cara en una textura que se redibuja
// (ojos, cejas y boca que habla con la voz).
export type Outfit = { kind?: "jersey" | "tee" | "hero" | "hero_plus" | "armor" | "bowtie" | "necktie" | "pet_collar" | "zip" | "hivis" | "rescue"; text?: string[]; c1?: string; c2?: string; num?: string; scarf?: boolean; /** quinceañero: sin barba, con granos y aparato */ teen?: boolean };
const POLE_R = 1.9;   // radio de la vuelta a la farola: de los pies a la farola, con los brazos estirados
export type Person3D = { /** qué baile (Reels.DANCES) */ dance?: string; /** qué clase de caída (Spills.ts), hacia dónde le quedan los pies, cuánto se corre y se gira para caer dentro del cuadro; y de qué caída viene */ spill?: string; thing?: string; thingAt?: [number, number]; side?: number; dx?: number; yaw?: number; cover?: boolean; fromSpill?: string; fromSide?: number; fromBd?: number; fromDx?: number; fromLead?: number; fromCover?: boolean; fromHand?: boolean; /** coge el objeto de la mesa que tiene al lado (Moves.buildTable) */ tabled?: boolean; /** baja la escalera en vez de subirla */ down?: boolean; hurry?: boolean; /** lo que la frase dice que hace (engine/moves.py) */ does?: string; /** fumado, borracho o de resaca (Tipsy.ts); la voz que suena es la suya; el hipo del guion es suyo */ state?: string; speaks?: boolean; hics?: boolean; /** segundos que le faltan para llegar, si va frenando (Gait.braking); después, negativo */ left?: number; /** protagonista de un plano puesto a mano (`setActor`): actúa con la voz, sin cambiar de gesto; `stir`: cuánto cambia de figura quien no es el que cuenta */ firm?: boolean; stir?: number; pin?: boolean; calm?: boolean; /** plano puesto a mano: cuánto se le puede ir la cabeza a un lado (m) */ room?: number; /** y hacia qué lado de la pantalla (Body.inPlace) */ span?: [number, number, number, number]; /** van los dos andando: al mismo paso, cada uno a su manera (Gait.stepOf) */ evenly?: boolean; shut?: boolean; tug?: boolean; gave?: number; /** le da un manotazo a lo que tiene en la mesita de ese lado (Gestures.punch) */ swat?: number; /** chuta algo que está en el suelo (Contact.ts) */ low?: boolean;  /** lo que dura el plano (solo con `take`) */ bd?: number; /** un gesto que se mueve: a otra manera de hacerlo en la palabra fuerte (Keys.swapKeys) */ swap?: boolean; swapFrom?: boolean; /** poses que se sostienen (Keys.ts): con cuánta boca se calculan, las del gesto anterior y desde cuándo */ hold?: number; holdFrom?: number; holdAt?: number; /** gente de alrededor: cambia de postura con su propio reloj, no con la voz (Keys.asideKeys); es su número */ aside?: number; /** metros que está por encima del suelo (encima de una pila, cogido por el cuello) */ up?: number; /** cuántas veces ha salido ya este gesto en el vídeo y por dónde empieza a variar (Attitudes.ts) */ nth?: number; vs?: number; fromMood?: string; fromNth?: number; /** ahora habla el otro */ mute?: boolean; /** lo que lleva en la mano sale ahora por primera vez (o la frase lo nombra) */ newProp?: boolean; fx: number; pose: string; mood: string; prop?: string; bt: number; fromBt?: number; nib?: boolean; size?: number; scale?: number; lights?: boolean; pole?: boolean; holds?: boolean; face?: number; outfit?: Outfit;
  path?: [number, number][]; dur?: number; heading?: number; dist?: number; gaitK?: number; pair?: number; gap?: number; /** altura del hombro del otro (m) */ sh?: number; wrap?: number; dz?: number; dy?: number; knock?: number; don?: boolean; fixed?: boolean; turn?: number;
  dir?: number; from?: string; glance?: string; cues?: [number, string][]; listen?: [number, string][]; pauses?: number[]; hat?: string; think?: string; take?: string; belly?: BellySpec; ride?: string; poof?: number; sign?: string; mark?: boolean; pov?: boolean; sides?: { left: string; right: string; talk?: string }; pants?: string; gait?: string; fly?: string };   // pose del beat anterior: la nueva se alcanza desde ella con un muelle (19-12-2026, movimiento de dibujos)
const RIG: Record<string, [number, number, number, number, number, number]> = {   // brazo izq (hombro, codo), brazo der, inclinación cabeza, agacharse
  recoil: [71, 48, 85, 40, -17, 0], plead: [33, 86, 33, 86, 12, 0], look: [8, 10, 31, 75, -16, 0],
  clench: [14, 20, 14, 20, 6, 0],   // aguantarse (21-12-2026): las manos van atrás en actArms; piernas juntas en bigPose
  stand: [8, 10, 8, 10, 0, 0], talk: [20, 60, -10, 5, 0, 0], point: [10, 15, 160, 10, -6, 0], think: [25, 120, 10, 20, -10, 0], shush: [25, 120, 10, 20, 0, 0], cheek: [25, 120, 10, 20, 0, 0], hold_up: [10, 15, 120, 40, 0, 0], cough: [25, 120, 10, 20, 0, 0], shrug: [60, 110, 60, 110, 8, 0],
  jump: [165, 10, 165, 10, -8, 0], fall: [125, 40, 125, 40, 12, 0], dance: [135, 95, 40, 70, -10, 0],
  panic: [150, 30, 150, 30, 0, 6], cheer: [165, 10, 165, 10, -8, 0], facepalm: [10, 15, 120, 130, 14, 0], cross_arms: [60, 120, 60, 120, 0, 0], wave: [8, 10, 150, -40, 0, 0],
  ready: [8, 10, 8, 10, 0, 0],   // salida de velocista (24-12-2026): Gestures.WHOLE.ready
  kneel: [10, 20, 75, 25, 10, 0],   // de rodilla (pedida): el brazo derecho adelante con el anillo
  // movimientos nuevos (19-12-2026, Luis: «mira el canal, haz la lista de los que faltan y añádelos»)
  flex: [95, 120, 95, 120, -4, 0], scream: [125, 20, 125, 20, -20, 0], salute: [8, 10, 72, 165, -4, 0], throw: [8, 10, 160, 100, -10, 0], thumbs_up: [8, 10, 40, 118, -6, 0], stretch: [170, 5, 170, 5, -12, 0],
  sore: [8, 10, 8, 10, 0, 0],   // le duele la espalda (26-12-2026): Gestures.WHOLE.sore
  loaded: [14, 4, 14, 4, 2, 0],   // cargado de bolsas (27-12-2026): Gestures.HANDS.loaded
  touch: [8, 10, 60, 20, 10, 0],   // rodilla en tierra y un dedo a la hierba (27-12-2026): Gestures.WHOLE.touch
  raise_hand: [14, 18, 164, 16, 0, 0],   // la mano levantada, como en clase (27-12-2026, «and you raise your hand»)
  hands_up: [122, 52, 122, 52, -4, 0],   // manos arriba ante la policía (26-12-2026): codos doblados, antebrazos verticales y los pies en el suelo
  hang: [172, 0, 172, 0, -6, 0], hide: [150, 110, 150, 110, 12, 0], bow: [20, 30, 30, 80, 14, 0], kiss: [15, 40, 15, 40, -6, 0],
  sneak: [70, 100, 70, 100, 6, 0], spin: [100, 10, 100, 10, 0, 0], lie: [30, 10, 30, 10, 0, 0], shiver: [12, 10, 12, 10, 6, 0],
  punch: [8, 10, 8, 10, -4, 0], hug: [8, 10, 8, 10, -4, 0], phone: [8, 10, 8, 10, 10, 0], cover: [8, 10, 8, 10, 12, 0], clap: [8, 10, 8, 10, -4, 0],
  laugh: [8, 10, 8, 10, -12, 0], give: [8, 10, 8, 10, -2, 0], grab: [8, 10, 8, 10, -4, 0], write: [8, 10, 8, 10, 10, 0], pull: [8, 10, 8, 10, -6, 0], eat: [8, 10, 8, 10, 0, 0],
};
/** Poses de cuerpo entero de dibujos animados (18-12-2026): `jump` (salto con impulso, en bucle de 1 s), `fall` (resbalón: cae de lado
 *  y patalea en el suelo) y `dance` (baile de celebración). Las usan todos los humanos 3D (Earl, Rocco, Gary, la familia); los brazos
 *  salen de RIG y aquí se mueven el cuerpo y las piernas. Con cualquier otra pose deja el cuerpo derecho. */
export const BIG_POSES = ["jump", "fall", "dance", "sit", "stand_up", "sit_down", "climb", "drink", "open_door", "kneel", "touch",
  "lie", "hang", "hide", "sneak", "spin", "bow", "kiss", "pull", "shiver", "scream", "stretch", "flex", "punch", "clench"] as const;
/** Nombres que ya usan los guiones del canal (2D) y que en 3D eran «de pie»: ahora tienen su movimiento. */
/** Figurantes del escenario (`person`/`seated`) que quedan pegados detrás de un personaje principal: a menos de ~0,6 m a los lados
 *  (algo más cuanto más al fondo) y hasta 3,2 m por detrás. Son los que en pantalla parecen un segundo personaje encima del primero. */
export const STACK = { side: 0.8, grow: 0.12, back: 3.2, front: 0.5 };   // 0,62 dejaba figurantes rozando el hombro (revisión del 21-12)
export const SEAT_BACK = -0.08;   // centro del asiento 8 cm POR DELANTE de la cadera: los muslos quedan encima (antes, detrás: se sentaba en el borde y el cuerpo quedaba fuera)
export const NEAR = { max: 1.3, back: 2.0, side: 0.55 };
/** Figurantes EN LA LÍNEA DE VISIÓN (revisión del 23-12-2026 de los vídeos del 22: en el aparcamiento, el estadio y el juicio había
 *  siempre alguien justo detrás de la cabeza de Earl, a 4–8 m; `STACK.back` solo miraba 3,2 m y recto hacia el fondo). Visto desde la
 *  cámara, todo figurante que quede dentro del cono que tapa el personaje (su ancho más un margen, creciendo con la distancia) hasta
 *  SIGHT.back m por detrás se quita mientras el personaje está ahí: detrás de su cabeza solo se ve el sitio. */
/** El cartel va delante del pecho, con las dos manos, en todos los gestos menos los que no dejan sujetarlo (tumbado, colgado, escondido…): en alto y a un lado se cortaba con el borde. */
export const SIGN_NOT_HELD = new Set(["lie", "fall", "hang", "hide", "ready", "kneel", "spin", "pull", "shove", "punch", "open_door", "grab", "throw", "phone", "write", "eat", "drink"]);
/** El texto del cartel en una, dos o tres líneas parecidas («WILL WORK FOR PIZZA» se cortaba en «FOR PIZZ»). */
export function signRows(tx: string): string[] {
  const w = tx.split(" ").filter(Boolean), n = Math.min(w.length, tx.length <= 10 ? 1 : tx.length <= 21 ? 2 : 3); if (n < 2) return [tx]; let best = [tx], cost = 1e9;
  const go = (from: number, left: number, got: string[]) => { if (left === 1) { const all = [...got, w.slice(from).join(" ")], c = Math.max(...all.map((q) => q.length)) * 10 + all.reduce((q, r) => q + r.length ** 2, 0) / 100; if (c < cost) { cost = c; best = all; } return; } for (let i = from + 1; i <= w.length - left + 1; i++) go(i, left - 1, [...got, w.slice(from, i).join(" ")]); };
  go(0, n, []); return best;
}
export const SIGN_CLEAR = 0.9;   // del eje del personaje al centro del tablero: media cabeza (0,42) + medio tablero (0,46)
export const TALK_LOOK_Y = 1.47;
/** La cama más cercana donde tumbarse (pieza `bed` del kit, sin girar): dónde van los pies y a qué altura queda el colchón. */
type Tuck = { g: THREE.Object3D; bed: THREE.Object3D; sheet: THREE.Object3D; quilt: THREE.Mesh; top: number; hip: number };
type BedSpot = { x: number; z: number; y: number; across?: boolean; tuck?: Tuck; w?: number };
export function nearestBed(set: THREE.Object3D, p: { X: number; Z: number }, sofas = false): BedSpot | null {
  let best: BedSpot | null = null, bd = 1e9; const bx = new THREE.Box3(), q = new THREE.Box3();
  for (const o of set.children) {
    const sofa = o.userData.kind === "sofa"; if (!(o.userData.kind === "bed" || sofa && sofas && !o.userData.busy) || !o.visible || Math.abs(o.rotation.y) > 0.3) continue;
    bx.setFromObject(o); const w = bx.max.x - bx.min.x, d = bx.max.z - bx.min.z;
    if (bx.isEmpty() || (o.userData.along ? false : sofa ? w < 1.7 || w > 3.4 : d < 1.7 || w < 0.8 || w > 2.6)) continue;
    const cx = (bx.min.x + bx.max.x) / 2, dist = Math.hypot(cx - p.X, (bx.max.z + bx.min.z) / 2 - p.Z);
    if (sofa && set.children.some((c) => c !== o && c.visible && ["seated", "person", "mascot"].includes(c.userData.kind) && q.setFromObject(c).intersectsBox(bx))) continue;   // hay alguien sentado
    // en el sofá (24-12-2026, vídeo de Papá Noel: «a raccoon with a comfy couch» y dormía en la alfombra, delante del sofá vacío): a lo largo, con los pies en el brazo
    if (dist < 4.2 && dist < bd) { bd = dist; best = o.userData.along ? { x: o.position.x + (o.userData.along as number) - 0.8, z: o.position.z + 0.02, y: 0.45, across: true } : sofa ? { x: cx + 0.27, z: (bx.min.z + bx.max.z) / 2 + 0.12, y: 0.57, across: true } : o.userData.tuck && has("cel_look") ? { x: o.position.x, z: o.position.z + (o.userData.tuck as Tuck).hip, y: 0, tuck: o.userData.tuck as Tuck, w } : { x: cx, z: bx.max.z - 0.22 + ((o.userData.hang as number | undefined) ?? 0), y: 0.62 }; }
  }
  return best;
}
/** La frase dice que está en la cama, y es ÉL quien está: el protagonista es «you»/«I» (o no se dice quién); el otro, «she», «mom»… («IT SLEEPS IN YOUR BED» es del pavo). */
const ABED = /^(?!.*\b(?:out of|leaves?|left|make|makes|made|making|buy|bought) (?:\w+ )?bed\b).*(?:\b(?:in|into|back to|stay(?:s|ed)? in) (?:my |your |his |her |their |the |our )?bed\b|\bunder the (?:covers|blankets?)\b|\btucked in\b|\bcan'?t sleep\b)/i;
const OTHER = /\b(?:he|she|it|they|he's|she's|it's|mom|dad|grandma|grandpa|boss|wife|husband|brother|sister|(?:the|my|your|his|her|a|an) \w+(?:'s)?) (?:\w+ )?(?:in|into|to|under|sleeps?|naps?|lies|goes|gets|climbs|hides|is|stays?|can'?t)\b/i;
export const abedSays = (text: string, hero: boolean) => ABED.test(text) && OTHER.test(text) !== hero;
/** Nadie más en esa cama. */
const bedFree = (set: THREE.Object3D, q: BedSpot) => !set.children.some((c) => c.visible && ["seated", "person", "mascot", "animal"].includes(c.userData.kind) && new THREE.Box3().setFromObject(c).intersectsBox(new THREE.Box3(new THREE.Vector3(q.x - 0.6, 0.4, q.z - 0.9), new THREE.Vector3(q.x + 0.6, 1.6, q.z + 0.9))));
/** Gestos que se pueden hacer desde la cama. */
const ABED_POSES = new Set(["stand", "talk", "phone", "think", "look", "shrug", "cover", "facepalm", "scream", "shiver", "cross_arms", "plead", "laugh", "stretch", "recoil", "point", "wave", "thumbs_up", "clap"]);
/** Las colchas que tapan a quien se acuesta (Pieces8.bedTuck): escondidas menos la de la cama ocupada. */
const TUCKS = new WeakMap<THREE.Object3D, Tuck[]>();
const tucksOf = (set: THREE.Object3D) => { let l = TUCKS.get(set); if (!l) { l = []; set.traverse((o) => { if (o.userData.tuck) l!.push(o.userData.tuck as Tuck); }); TUCKS.set(set, l); } return l; };
/** Tapa a quien está en la cama: la colcha respira con él y, con miedo, sube hasta la barbilla. */
const tucked = (q: Tuck, mood: string, t: number) => { const up = mood === "scared" ? 1 : 0; q.bed.add(q.g); q.g.visible = true; q.quilt.position.set(0, 0.07 * up, -0.16 * up); q.sheet.position.set(0, 0.1 * up, -0.17 * up); q.quilt.scale.y = 1; q.quilt.position.y += 0.012 * Math.sin(t * 1.7); q.sheet.position.y += 0.012 * Math.sin(t * 1.7); };
/** Cuánto se desvía hacia un lado, por cada metro de fondo, la mirada del plano `shot` respecto a la del primero (Beat.skew). */
const SKEW_V = new THREE.Vector3(), slopeOf = (name: string, shot: number) => { poseCamera(SKY_CAM, camDef(name), 0, 0, shot, INDOOR.has(toonBase(name)) ? ROOMS[toonBase(name)] ?? ROOMS.toon_living : undefined); SKY_CAM.updateMatrixWorld(); SKY_CAM.getWorldDirection(SKEW_V); return SKEW_V.x / Math.max(0.2, -SKEW_V.z); };
export const lookSkew = (name: string, shot: number) => (shot ? slopeOf(name, shot) - slopeOf(name, 0) : 0);
const SIGHT_CAM = new THREE.PerspectiveCamera(), SKY_CAM = new THREE.PerspectiveCamera(30, W / H, 0.1, 900), PRE_CAM = new THREE.PerspectiveCamera(30, W / H, 0.1, 900);
/** El plano de base visto por la gente que reacciona (Crowd3D): para que cada uno se ponga donde se le ve. */
const CROWD_CAM = new THREE.PerspectiveCamera();
function crowdView(name: string, size: number | undefined, shot: number, t: number, cast: { X: number; Z: number }[], tall = 1.98, bare = false): CrowdView {
  poseCamera(CROWD_CAM, camDef(name), t, size ? fitPerson(name, size).dy : 0, shot, INDOOR.has(toonBase(name)) ? ROOMS[toonBase(name)] ?? ROOMS.toon_living : undefined); frameCast(CROWD_CAM, cast, tall); if (bare) punchIn(CROWD_CAM, cast, PERSON_M, NOCAP_K); CROWD_CAM.updateMatrixWorld();   // la misma cámara del plano (27-12-2026: aquí era más abierta y a los de los lados los cortaba el borde)
  const v = new THREE.Vector3(); return { id: `${shot}|${CAM_ANG}`, u: (x, y, z) => { v.set(x, y, z).project(CROWD_CAM); return v.z > -1 && v.z < 1 ? v.x : 9; } };
}
/** ¿Desde dónde se ve lo que nombra el texto? Devuelve el `shot` que tocaba si ya se ve (o si no hay mejor sitio) y, si no, el que mejor lo enseña con
 *  los personajes delante, sin que queden metidos en un mueble ni tapados. En el corte de relleno de la misma frase (`shot` impar) usa el segundo mejor. */
export const NAMED_OK = 0.72;   // con esto ya se ve y no se toca el plano
const NAMED_CAM = new THREE.PerspectiveCamera(), NB = new THREE.Box3(), NV = new THREE.Vector3(), NW = new THREE.Vector3(), NR = new THREE.Ray();
export function shotFor(set: THREE.Object3D, name: string, shot: number, text: string, fxs: number[], size: number | undefined, zoom = 1, hat = false): number { return shotPick(set, name, shot, text, fxs, size, zoom, hat).shot; }
function shotPick(set: THREE.Object3D, name: string, shot: number, text: string, fxs: number[], size: number | undefined, zoom = 1, hat = false): { shot: number; now: number; best: number } {
  const list = set.userData.piezas as Piece[] | undefined; const same = (now = 0, best = 0) => ({ shot, now, best }); if (!list?.length || !text || !fxs.length) return same(); const named = namedPieces(list, text); if (!named.length) return same();
  const d = camDef(name), indoor = INDOOR.has(toonBase(name)), room = indoor ? ROOMS[toonBase(name)] ?? ROOMS.toon_living : undefined, f = size ? fitPerson(name, size) : { Z: d.stand, dy: 0 };
  const look = (k: number): number => {
    const ws = fxs.map((x) => personWorld(name, x, size, 0, k)); if (room && ws.some((w) => Math.abs(w.X) > room.hx - 0.7)) return -1;
    poseCamera(NAMED_CAM, d, 0, f.dy, k, room); frameCast(NAMED_CAM, ws, 1.98); NAMED_CAM.updateMatrixWorld(); const eye = NAMED_CAM.position;
    if (k !== shot) for (const w of ws) { NB.min.set(w.X - 0.36, 0.12, w.Z - 0.3); NB.max.set(w.X + 0.36, 1.6, w.Z + 0.3); if (list.some((q) => q.box.intersectsBox(NB))) return -1;   // dentro de un mueble, no
      for (const y of [0.5, 1.3]) { NV.set(w.X, y, w.Z); NR.origin.copy(eye); NR.direction.copy(NV).sub(eye).normalize(); const L = eye.distanceTo(NV); if (list.some((q) => NR.intersectBox(q.box, NW) && NW.distanceTo(eye) < L - 0.3)) return -1; } }   // ni con algo delante
    const me: Body[] = ws.map((w) => { const at = (x: number, y: number) => NV.set(w.X + x, y, w.Z).project(NAMED_CAM).clone(), c = at(0, 1.3), h = at(hat ? 0.52 : 0.46, 1.3), t = at(0, hat ? 2.08 : 1.74), q = at(0, 0); return { u: c.x, half: Math.abs(h.x - c.x), top: t.y, low: q.y, z: w.Z }; });
    return Math.max(...named.map((p) => howSeen(p, NAMED_CAM, me, list, zoom))); };
  const now = look(shot); if (now >= NAMED_OK) return same(now, now);
  const all = [0, 1, 2, 3].filter((k) => k !== shot).concat(SIDE_STEPS.map((_, i) => SIDE_FROM + i)).map((k) => ({ k, v: look(k) })).sort((a, b) => b.v - a.v || a.k - b.k), best = all[0]; if (!best || best.v < Math.max(0.3, now + 0.2)) return same(now, best?.v ?? 0);
  if (shot % 2) { const x0 = shotAt(d, best.k)[0], other = all.find((q) => q.k !== best.k && q.v >= 0.75 * best.v && Math.abs(shotAt(d, q.k)[0] - x0) > 0.9); if (other) return { shot: other.k, now, best: other.v }; }
  return { shot: best.k, now, best: best.v };
}
/** PLANO CON FONDO (25-12-2026; Luis: «los escenarios… hasta el más mínimo detalle»). Cuando la frase no nombra nada del sitio, el plano de turno (0–3) podía caer en la pared
 *  pelada: en vertical solo se ven ±1,7 m, y lo que queda justo detrás de él o debajo del titular se quita. `backdrop` mide qué parte del ancho libre a sus lados tiene algo
 *  detrás (−1 si se metería en un mueble) y `fullShot`, si el de turno enseña menos de FULL_MIN, coge uno de los que más enseñan, distinto de un corte al siguiente. */
export const FULL_MIN = 0.45;
type Back = { box: THREE.Box3; sign: number; solid: boolean; small: boolean; lone: boolean };
export function backdrop(set: THREE.Object3D, name: string, k: number, fxs: number[], size: number | undefined, own = false): number {
  const list = (set.userData.fondos ??= (() => { set.updateMatrixWorld(true); const out: Back[] = [], z0 = (ROOMS[toonBase(name)] ?? ROOMS.toon_living).z0; for (const o of set.children) { const u = o.userData; if (!(u.kind || u.wallSign) || u.plane || !o.visible || ["room", "rug", "litter"].includes(u.kind)) continue; const box = new THREE.Box3().setFromObject(o); if (box.isEmpty()) continue; const w = box.max.x - box.min.x, d = box.max.z - box.min.z;
    if (box.max.y < 0.3 || box.min.y > 2.2 || w > 7 || box.max.z < z0 - 0.4) continue; out.push({ box, sign: u.wallSign || u.kind === "sign" ? (o.name === "cuadro" && !u.words ? PICTURE_BAND : SIGN_BAND[1]) : 0, solid: !!u.kind && !u.near, small: Math.max(w, d) < NEAR.max, lone: Math.max(w, d) < 1.7 && box.max.y > 0.9 && box.max.y < 2.6 }); } return out; })()) as Back[];
  const d = camDef(name), room = ROOMS[toonBase(name)] ?? ROOMS.toon_living, f = size ? fitPerson(name, size) : { Z: d.stand, dy: 0 }, ws = fxs.map((x) => personWorld(name, x, size, 0, k)); if (ws.some((w) => Math.abs(w.X) > room.hx - 0.7)) return -1;
  poseCamera(NAMED_CAM, d, 0, f.dy, k, room); frameCast(NAMED_CAM, ws, 1.98); NAMED_CAM.updateMatrixWorld(); const eye = NAMED_CAM.position;
  if (!own) for (const w of ws) { NB.min.set(w.X - 0.36, 0.12, w.Z - 0.3); NB.max.set(w.X + 0.36, 1.6, w.Z + 0.3); if (list.some((q) => !q.sign && q.box.intersectsBox(NB))) return -1;
    for (const y of [0.5, 1.3]) { NV.set(w.X, y, w.Z); NR.origin.copy(eye); NR.direction.copy(NV).sub(eye).normalize(); const L = eye.distanceTo(NV); if (list.some((q) => !q.sign && NR.intersectBox(q.box, NW) && NW.distanceTo(eye) < L - 0.3)) return -1; } }
  const N = 64, col = new Uint8Array(N), at = (x: number, y: number, z: number) => { NV.set(x, y, z).project(NAMED_CAM); NV.x *= NOCAP_K; return NV; } /* con el plano más cerrado de los que salen */, me = ws.map((w) => { const c = at(w.X, 1.3, w.Z).x; return { c, h: Math.abs(at(w.X + 0.5, 1.3, w.Z).x - c) }; });
  for (const q of list) { const B = q.box, cx = (B.min.x + B.max.x) / 2, cz = (B.min.z + B.max.z) / 2; if (cz > ws[0].Z) continue;
    if (q.small && q.solid && ws.some((w) => B.max.x > w.X - NEAR.side && B.min.x < w.X + NEAR.side && B.max.z > w.Z - NEAR.back && B.min.z < w.Z + 0.3)) continue; if (q.lone && q.solid && ws.some((w) => inSight(eye, w, { x: cx, z: cz }, 6))) continue;
    if (q.sign && (1 - at(cx, B.max.y, cz).y) / 2 * H < q.sign) continue; let u0 = 9, u1 = -9; for (const x of [B.min.x, B.max.x]) for (const z of [B.min.z, B.max.z]) { const u = at(x, 1, z).x; u0 = Math.min(u0, u); u1 = Math.max(u1, u); }
    for (let i = Math.max(0, Math.floor((u0 + 1) / 2 * N)); i < Math.min(N, Math.ceil((u1 + 1) / 2 * N)); i++) col[i] = 1; }
  let free = 0, full = 0; for (let i = 0; i < N; i++) { const u = -1 + (2 * i + 1) / N; if (me.some((m) => Math.abs(u - m.c) < m.h)) continue; free++; full += col[i]; } return free ? full / free : 1;
}
export function fullShot(set: THREE.Object3D, name: string, shot: number, fxs: number[], size: number | undefined): number {
  if (!fxs.length || !INDOOR.has(toonBase(name)) || !has("cel_look")) return shot; const now = backdrop(set, name, shot, fxs, size, true); if (now >= FULL_MIN) return shot;
  const all = [0, 1, 2, 3].filter((k) => k !== shot).concat(SIDE_STEPS.map((_, i) => SIDE_FROM + i)).map((k) => ({ k, v: backdrop(set, name, k, fxs, size) - (k === (shot + 1) % 4 || k === (shot + 3) % 4 ? 0.2 : 0) /* el del corte de al lado, solo si no hay otro */ })).sort((a, b) => b.v - a.v || a.k - b.k), top = all[0]; if (!top || top.v < now + 0.18) return shot;
  const good = all.filter((q) => q.v >= Math.max(0.86 * top.v, now + 0.18)); return good[shot % good.length].k;
}
/** A qué lado de él queda lo que nombra el titular (−1, 0, 1): los signos de la cabeza salen por el otro (24-12-2026: «THE REINDEER LOOK AT YOU» con las
 *  exclamaciones encima de la cara del reno). */
export function namedSide(set: THREE.Object3D, name: string, shot: number, text: string, fx: number, size: number | undefined): number {
  const list = set.userData.piezas as Piece[] | undefined; if (!list?.length || !text) return 0; const hit = namedPieces(list, text); if (!hit.length) return 0;
  const d = camDef(name), indoor = INDOOR.has(toonBase(name)), f = size ? fitPerson(name, size) : { Z: d.stand, dy: 0 }, w = personWorld(name, fx, size, 0, shot);
  poseCamera(NAMED_CAM, d, 0, f.dy, shot, indoor ? ROOMS[toonBase(name)] ?? ROOMS.toon_living : undefined); frameCast(NAMED_CAM, [w], 1.98); NAMED_CAM.updateMatrixWorld();
  const u = NV.set(w.X, 1.4, w.Z).project(NAMED_CAM).x, near = hit.map((p) => { p.box.getCenter(NV).project(NAMED_CAM); return { u: NV.x - u, in: NV.z < 1 && Math.abs(NV.x) < 1.15 }; }).filter((q) => q.in && Math.abs(q.u) > 0.12).sort((x, y) => Math.abs(x.u) - Math.abs(y.u))[0];
  return near ? Math.sign(near.u) : 0; }
const shotAt = (d: CamDef, k: number) => { const SH = d.shots ?? SHOTS; return k >= SIDE_FROM ? SIDE_STEPS[(k - SIDE_FROM) % SIDE_STEPS.length] : SH[((k % SH.length) + SH.length) % SH.length]; };
export const SIGHT = { half: 0.5, margin: 0.28, back: 11 };
export function inSight(cam: { x: number; z: number }, p: { X: number; Z: number }, c: { x: number; z: number }, back = SIGHT.back): boolean {
  const ux = p.X - cam.x, uz = p.Z - cam.z, D = Math.hypot(ux, uz); if (D < 0.5) return false;
  const vx = c.x - cam.x, vz = c.z - cam.z, along = (vx * ux + vz * uz) / D;
  if (along < D + 0.35 || along > D + back) return false;
  const lat = Math.abs(vx * uz - vz * ux) / D;
  return lat < (SIGHT.half + SIGHT.margin) * along / D;
}
const MUZZLE = new WeakMap<THREE.Object3D, THREE.Vector3>();
/** Dónde tiene la cara un animal (en su cabeza o su cuello, que miran hacia +x): hacia la punta de lo que cuelga de ahí, no en la base del cuello. */
function muzzle(h: THREE.Object3D): THREE.Vector3 {
  let v = MUZZLE.get(h); if (!v) { const B = new THREE.Box3(), b = new THREE.Box3(), inv = new THREE.Matrix4(); h.updateWorldMatrix(true, true); inv.copy(h.matrixWorld).invert();
    h.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || m.userData.merged) return; m.geometry.computeBoundingBox(); B.union(b.copy(m.geometry.boundingBox!).applyMatrix4(m.matrixWorld).applyMatrix4(inv)); });
    v = B.isEmpty() ? new THREE.Vector3(0.2, 0.1, 0) : new THREE.Vector3(0.8 * B.max.x + 0.2 * B.min.x, (B.min.y + B.max.y) / 2, 0); MUZZLE.set(h, v); }
  return v.clone(); }
/** EL ANIMAL, CON SU CABEZA (24-12-2026: en «YOU DID IT ALL» y «NEXT YEAR» se veía medio reno por la derecha, el trasero, con la cabeza fuera de cuadro).
 *  Al que le corta la cabeza el borde del plano se le da la vuelta —y entonces asoma y mira— si allí cabe y su cara queda libre; si no, no sale en ese plano. */
export function headsIn(set: THREE.Object3D, cam: THREE.PerspectiveCamera, mains: { X: number; Z: number }[], zoom = 1): { turn: THREE.Object3D[]; hide: THREE.Object3D[] } {
  const turn: THREE.Object3D[] = [], hide: THREE.Object3D[] = []; if (!mains.length) return { turn, hide }; const B = new THREE.Box3(), v = new THREE.Vector3(), list = (set.userData.piezas as Piece[] | undefined) ?? [];
  const at = (x: number, y: number, z: number) => { v.set(x, y, z).project(cam); return v.z > 1 ? 9 : v.x; }, us = mains.map((m) => at(m.X, 1.5, m.Z)), wide = mains.map((m, i) => Math.abs(at(m.X + 0.5, 1.5, m.Z) - us[i])), mid = us.reduce((q, u) => q + u, 0) / us.length, zu = (u: number) => zoom * u + (1 - zoom) * mid;
  for (const o of set.children) { const h = o.userData.cara as THREE.Object3D | undefined; if (!h || !o.visible || o.userData.near || o.userData.kind !== "animal") continue; B.setFromObject(o); if (B.isEmpty()) continue;
    let u0 = 9, u1 = -9; for (let i = 0; i < 8; i++) { const u = zu(at(i & 1 ? B.max.x : B.min.x, i & 2 ? B.max.y : B.min.y, i & 4 ? B.max.z : B.min.z)); u0 = Math.min(u0, u); u1 = Math.max(u1, u); } if (u1 < -1 || u0 > 1) continue;
    const f = h.localToWorld(muzzle(h)); if (Math.abs(zu(at(f.x, f.y, f.z))) < 0.97) continue;
    const cx = o.position.x, cz = o.position.z, N = new THREE.Box3(new THREE.Vector3(2 * cx - B.max.x, B.min.y + 0.1, 2 * cz - B.max.z), new THREE.Vector3(2 * cx - B.min.x, B.max.y, 2 * cz - B.min.z)).expandByScalar(-0.08), g = zu(at(2 * cx - f.x, f.y, 2 * cz - f.z));
    const free = mains.every((m, i) => Math.abs(g - zu(us[i])) > wide[i] * zoom + 0.36 && !(m.X > N.min.x - 0.5 && m.X < N.max.x + 0.5 && m.Z > N.min.z - 0.4 && m.Z < N.max.z + 0.4)) && !list.some((q) => q.obj !== o && q.box.intersectsBox(N));
    (Math.abs(g) < 0.9 && free ? turn : hide).push(o); }
  return { turn, hide }; }
/** NADIE SIN CABEZA (25-12-2026, el parque: un vecino de pie detrás del banco con la cabeza tapada por el cartel «CENTRAL PARK» se leía como un cuerpo decapitado). Al que
 *  un cartel, un camión o cualquier cosa del sitio le tapa la cara entera mientras se le ve el cuerpo, no se le ve en ese plano. */
export function faceless(set: THREE.Object3D, cam: THREE.PerspectiveCamera): THREE.Object3D[] {
  const isFolk = (o: THREE.Object3D) => o.visible && ["person", "seated"].includes(o.userData.kind), folk = set.children.filter(isFolk); if (!folk.length) return []; const eye = cam.position, R = new THREE.Raycaster(), P = new THREE.Vector3(), D = new THREE.Vector3(), W1 = new THREE.Vector3(), B = new THREE.Box3();
  const things = set.children.filter((o) => o.visible && !isFolk(o) && (o.userData.kind || o.userData.wallSign) && !o.userData.plane && !["room", "rug", "litter", "crowd"].includes(o.userData.kind)).map((o) => ({ o, b: new THREE.Box3().setFromObject(o) }));
  const seen = (x: number, y: number, z: number) => { P.set(x, y, z); D.copy(P).sub(eye); const L = D.length(); D.divideScalar(L); R.set(eye, D); R.far = L - 0.25; return !things.some((q) => { const h = R.ray.intersectBox(q.b, W1); return !!h && (q.b.containsPoint(eye) || h.distanceTo(eye) < L - 0.25) && R.intersectObject(q.o, true).some((i) => { let v: THREE.Object3D | null = i.object; while (v && v !== set) { if (!v.visible) return false; v = v.parent; } return !((i.object as THREE.Mesh).material as THREE.Material)?.transparent; }); }); };
  return folk.filter((f) => { B.setFromObject(f); if (B.isEmpty()) return false; const x = (B.min.x + B.max.x) / 2, z = (B.min.z + B.max.z) / 2, h = B.max.y - B.min.y; W1.set(x, B.max.y, z).project(cam); if (W1.z > 1 || Math.abs(W1.x) > 1.1) return false;
    return ![-0.13, 0, 0.13].some((dx) => seen(x + dx, B.max.y - 0.17 * h, z)) && [0.18, 0.36, 0.52, 0.64].some((k) => seen(x, B.min.y + k * h, z) || seen(x - 0.16, B.min.y + k * h, z) || seen(x + 0.16, B.min.y + k * h, z)); });
}
/** Postes de una pieza (farola, mástil, señal, tronco): lo vertical y fino que sube por encima de una cabeza. En cine es el fallo de encuadre más viejo
 *  que hay: la farola que «le sale» de la cabeza (24-12-2026, «YOU DID IT ALL» al amanecer, con la farola clavada en el gorro). */
const POLE = { h: 1.5, w: 0.42, top: 2.2, span: 3.4, back: 17, half: 0.46 };
export function polesOf(o: THREE.Object3D): { x: number; z: number }[] {
  if (o.userData.poles) return o.userData.poles as { x: number; z: number }[]; const out: { x: number; z: number }[] = [], B = new THREE.Box3().setFromObject(o);
  if (!B.isEmpty() && B.max.y > POLE.top && Math.max(B.max.x - B.min.x, B.max.z - B.min.z) <= POLE.span && o.userData.kind !== "person" && o.userData.kind !== "seated") o.traverse((m) => {
    const me = m as THREE.Mesh; if (!me.isMesh || me.userData.merged) return; B.setFromObject(me);
    if (B.max.y > POLE.top && B.max.y - B.min.y >= POLE.h && Math.max(B.max.x - B.min.x, B.max.z - B.min.z) <= POLE.w) out.push({ x: (B.min.x + B.max.x) / 2, z: (B.min.z + B.max.z) / 2 }); });
  return (o.userData.poles = out); }
const poleBehind = (cam: { x: number; z: number }, p: { X: number; Z: number }, q: { x: number; z: number }) => { const ux = p.X - cam.x, uz = p.Z - cam.z, D = Math.hypot(ux, uz), vx = q.x - cam.x, vz = q.z - cam.z, along = D < 0.5 ? 0 : (vx * ux + vz * uz) / D;
  return along > D + 0.35 && along < D + POLE.back && Math.abs(vx * uz - vz * ux) / D < (POLE.half * along) / D; };
export function stackedBehind(set: THREE.Object3D, mains: { X: number; Z: number }[], cam?: { x: number; z: number }): THREE.Object3D[] {
  if (!mains.length) return [];
  const out: THREE.Object3D[] = [], bx = new THREE.Box3(), c = new THREE.Vector3();
  set.updateMatrixWorld(true);
  for (const o of set.children) {
    if (!o.visible || !o.userData.kind || o.userData.near) continue;   // `near`: colocado a propósito junto a él (24-12-2026)
    bx.setFromObject(o); if (bx.isEmpty()) continue; bx.getCenter(c);
    if (o.userData.kind !== "person" && o.userData.kind !== "seated") {
      // mueble u objeto del sitio que ATRAVIESA a un personaje principal (el vecino dentro de la estantería del cubículo, 21-12-2026):
      // fuera mientras esté ahí; nunca piezas grandes (> 6 m: paredes, tarimas, suelos) ni lo que queda a ras de suelo.
      if (bx.max.x - bx.min.x > 6 || bx.max.z - bx.min.z > 6 || bx.max.y < 0.25) continue;
      // un animal o una figura suelta justo DETRÁS de su cabeza (el reno del juicio pegado a la gorra de Earl, 22-12): como los figurantes
      if (cam && bx.max.y > 0.9 && bx.max.y < 2.6 && Math.max(bx.max.x - bx.min.x, bx.max.z - bx.min.z) < 1.7
        && mains.some((p) => inSight(cam, p, c, 6))) { out.push(o); continue; }
      if (cam && polesOf(o).some((q) => mains.some((p) => poleBehind(cam, p, q)))) { out.push(o); continue; }   // y el poste que le sale de la cabeza
      // algo ENTRE la cámara y el personaje (farola delante de Earl en la acera, vídeo de la reunión del 22-12): fuera mientras esté ahí
      // (solo lo alto y estrecho: farolas, postes, árboles; un mostrador o un atril delante de él es parte del plano y se queda)
      if (cam && bx.max.y > 2.0 && Math.max(bx.max.x - bx.min.x, bx.max.z - bx.min.z) < 1.6 && mains.some((p) => { const ux = p.X - cam.x, uz = p.Z - cam.z, D = Math.hypot(ux, uz); if (D < 1.5) return false;
        const vx = c.x - cam.x, vz = c.z - cam.z, along = (vx * ux + vz * uz) / D; if (along < 0.8 || along > D - 0.45) return false;
        const half = Math.min(1.2, Math.max(bx.max.x - bx.min.x, bx.max.z - bx.min.z) / 2);
        return Math.abs(vx * uz - vz * ux) / D < 0.55 * along / D + half; })) { out.push(o); continue; }
      const hits = (B: THREE.Box3, back = 0.3, side = 0.34) => mains.some((p) => B.intersectsBox(new THREE.Box3(new THREE.Vector3(p.X - side, 0.3, p.Z - back), new THREE.Vector3(p.X + side, 1.7, p.Z + 0.3))));
      // Mueble pequeño JUSTO detrás (Luis, 22-12-2026 23:47: «mira que atraviesan las sillas los personajes»). Medido en el vídeo del
      // Super Bowl: la mesita estaba a 1,4 m de la espalda de Earl y las sillas del comedor a 1 m; no le tocaban, pero con la cámara
      // alta y el teleobjetivo sus patas salen por los lados de las piernas y en el móvil se lee «está metido en la silla». Los muebles
      // de menos de NEAR.max m (sillas, taburetes, mesitas, papeleras) se quitan mientras el personaje está delante: hasta NEAR.back m
      // por detrás y NEAR.side a los lados. Los grandes (sofá, mesa, estantería, mostrador) solo si le atraviesan de verdad.
      const small = (B: THREE.Box3) => Math.max(B.max.x - B.min.x, B.max.z - B.min.z) < NEAR.max;
      const near = (B: THREE.Box3, back: number) => (small(B) ? hits(B, NEAR.back, NEAR.side) : hits(B, back));
      if (!near(bx, 0.3) && !(o.children.length > 3 && hits(bx, NEAR.back, NEAR.side))) continue;
      // conjunto grande (mesa de reunión con sus sillas, 22-12-2026): solo se quita la pieza que le atraviesa, no la mesa entera
      if (o.children.length > 3 && Math.max(bx.max.x - bx.min.x, bx.max.z - bx.min.z) > 2) { const cb = new THREE.Box3(), slab = o.userData.kind === "counter"; o.children.forEach((ch) => { if (ch.visible && (slab ? hits(cb.setFromObject(ch), 0.1) : near(cb.setFromObject(ch), 0.1))) out.push(ch); }); }   // un mostrador es un bloque: su placa («TELLER») no es un mueble suelto, y al quitarla quedaban los dos filos dorados (26-12-2026)
      else if (near(bx, 0.3)) out.push(o);
      continue;
    }
    if (mains.some((p) => { const dz = p.Z - c.z; return dz > -STACK.front && dz < STACK.back && Math.abs(c.x - p.X) < STACK.side + STACK.grow * Math.max(0, dz); }) || (cam && mains.some((p) => inSight(cam, p, c)))) out.push(o);
  }
  return out;
}

export const POSE_ALIAS: Record<string, string> = { nod: "stand", shake_head: "stand",   // de pie, y la cabeza dice que sí o que no (Body.yesNo)
  dead: "lie", faint: "lie", sleep: "lie", struggle: "pull", shock: "recoil", call: "phone",
  surrender: "hands_up", arms_up: "hands_up", sprint_start: "ready", on_your_marks: "ready", yell: "scream", pay: "give", sign: "write", yawn: "stretch", duck: "hide", tiptoe: "sneak", twirl: "spin", hold: "give", steal: "grab", cold: "shiver", hold_it: "clench", clutch: "clench" };
export const POSES_3D = ["stand", "talk", "point", "think", "shrug", "jump", "fall", "dance", "panic", "cheer", "facepalm", "cross_arms", "wave",
  "recoil", "plead", "look", "walk", "run", "sit", "stand_up", "climb", "drink", "open_door", "kneel", "flex", "scream", "salute", "stretch", "hang", "hide",
  "bow", "kiss", "sneak", "spin", "lie", "shiver", "punch", "hug", "phone", "nod", "shake_head", "sore", "cover", "clap", "give", "grab", "write", "pull", "eat", "thumbs_up", "throw", "laugh", "clench", "ready",
  "shove", "high_five", "handshake", "whisper", "pat", "shake",   // a dos (24-12-2026): Gestures.DUO
  "inspect", "work", "hammer", "finger_pull", "zip", "sprinkle", "ears", "hands_up", "cradle", "use", "crawl", "kick", "raise_hand", "touch", "loaded", "shush", "cheek", "hold_up", "cough", "listen",
  "slip", "trip", "faceplant", "faint", "knocked", "splat", "tumble", "slide", "almost_fall"   /* caídas (28-12-2026): Spills.ts; `fall` = la que diga la frase */] as const;   // 25-12-2026: mirar por debajo, manos a la obra, martillazos, tirar con un dedo
/** Acciones de la vida diaria (19-12-2026, Luis: «que puedan estar sentados, que se levanten, abrir una puerta, beber agua…»).
 *  `sit` (sentado en una silla que aparece debajo: nunca flota), `stand_up` (se levanta de la silla en 0,7 s), `drink` (se lleva la
 *  botella o el vaso a la boca, echa la cabeza atrás y baja; en bucle de 2,2 s) y `open_door` (alarga el brazo y empuja la puerta del
 *  beat `door`). Brazos y cabeza salen de aquí; piernas y cuerpo, de bigPose. */
type ArmPair = { sh: THREE.Object3D; el: THREE.Object3D };
/** Lo que el plano frontal de RIG no puede: llevar la mano hacia delante (a la boca, al pomo, a las rodillas). */
/** Andar de pato (`"gait": "waddle"` con `pose: walk`, 21-12-2026): piernas abiertas y rígidas, el cuerpo se balancea de lado a lado
 *  en cada paso y los brazos se abren para no perder el equilibrio. Se aplica encima del paso normal (los pies siguen pisando). */
export function waddle(p: Person3D, body: THREE.Object3D, torso: THREE.Object3D, L: Leg, R: Leg, LA: ArmPair, RA: ArmPair) {
  if (p.gait !== "waddle" || p.pose !== "walk") return;
  const c = Math.sin((p.dist ?? 0) * WALK_K + 0.9);
  L.hip.rotation.z -= 0.2; R.hip.rotation.z += 0.2; L.knee.rotation.x *= 0.35; R.knee.rotation.x *= 0.35;
  body.rotation.z = 0.15 * c; torso.rotation.z = -0.06 * c; torso.rotation.x = 0.08;
  LA.sh.rotation.z = -0.55 - 0.1 * c; RA.sh.rotation.z = 0.55 - 0.1 * c; LA.el.rotation.z = 0.35; RA.el.rotation.z = -0.35;
}
/** Pantalón manchado (`"pants": "soiling" | "soiled"`, 21-12-2026, vídeo de la discoteca): mancha marrón en el culo y por detrás y
 *  por dentro de los muslos, con churretes que bajan por las piernas. Con `soiling` crece en el beat (0,9 s) y gotea; con `soiled` ya está.
 *  Se ve de frente (franja por dentro de las piernas) y de lado/espaldas (el culo y los churretes). */
export function soilPants(k: Kit, body: THREE.Object3D, L: Leg, R: Leg, hipY: number, legX: number, thighR: number, thighLen: number) {
  const C = 0x8a561c, g: THREE.Object3D[] = [], drips: THREE.Object3D[] = [];
  const seat = k.ball(0.2, C, 0, hipY - 0.03, -0.1, body); seat.scale.set(1.25, 0.72, 0.62); g.push(seat);
  const bulge = k.ball(0.11, C, 0, hipY - 0.07, -0.17, body); bulge.scale.set(1.1, 0.9, 0.8); g.push(bulge);   // el bulto
  [[-0.09, 0.02, -0.16], [0.1, -0.05, -0.15], [0.02, -0.12, -0.17], [-0.12, -0.1, -0.13]].forEach(([bx, by, bz], i) => { const sp = k.ball(0.045 + 0.012 * i, 0x4a2a0c, bx, hipY + by, bz, body); sp.scale.set(1.3, 0.8, 0.5); g.push(sp); });   // manchurrones más oscuros
  ([[L, 1], [R, -1]] as [Leg, number][]).forEach(([lg, side]) => {
    // manga marrón por detrás y por dentro del muslo (de dentro-delante a fuera-detrás): de frente se ve la franja de dentro
    const a0 = side > 0 ? Math.PI * 0.32 : Math.PI * 0.62, geo = new THREE.CylinderGeometry(thighR * 1.07, thighR * 1.03, thighLen * 0.8, 18, 1, true, a0, Math.PI * 1.06);
    geo.translate(0, -thighLen * 0.4, 0);
    const m = new THREE.Mesh(geo, T(C)); m.material.side = THREE.DoubleSide; m.castShadow = true; lg.hip.add(m); g.push(m);
    for (let i = 0; i < 2; i++) {   // churretes que bajan por la pierna
      const d = k.mesh(new THREE.CapsuleGeometry(0.022, 0.16, 4, 8), C, side * (0.035 + 0.05 * i), 0, -thighR * (0.75 - 0.3 * i), 0.01, lg.knee);
      d.userData.y0 = -0.02 - 0.05 * i; drips.push(d); g.push(d);
    }
  });
  g.forEach((o) => { o.visible = false; });
  return (p: Person3D, t: number) => {
    const on = p.pants === "soiling" || p.pants === "soiled"; g.forEach((o) => { o.visible = on; }); if (!on) return;
    if (p.pants === "soiling" && !["walk", "run"].includes(p.pose)) {   // se da la vuelta para mirarse el culo: así se ve la mancha y vuelve (0,45–1,9 s)
      const b0 = p.bt, k1 = Math.min(1, Math.max(0, (b0 - 0.45) / 0.3)), k2 = Math.min(1, Math.max(0, (b0 - 1.6) / 0.3)), kk = k1 * (1 - k2);
      body.rotation.y += (Math.PI * 0.78) * (kk * kk * (3 - 2 * kk)); }
    const u = p.pants === "soiling" ? Math.min(1, Math.max(0, (p.bt - 0.15) / 0.9)) : 1, e = u * u * (3 - 2 * u);
    seat.scale.set(1.25 * (0.3 + 0.7 * e), 0.72 * (0.3 + 0.7 * e), 0.62 * (0.5 + 0.5 * e)); bulge.scale.setScalar(Math.max(0.01, e));
    g.forEach((o) => { if ((o as THREE.Mesh).geometry instanceof THREE.CylinderGeometry) o.scale.set(1, Math.max(0.01, e), 1); });
    drips.forEach((d, i) => { const run = Math.max(0, Math.min(1, (p.bt - 0.6 - 0.25 * i) / 1.2 + (p.pants === "soiled" ? 1 : 0)));
      d.visible = run > 0.02; d.scale.set(1, Math.max(0.05, run), 1); d.position.y = (d.userData.y0 as number) - 0.09 * run + 0.004 * Math.sin(t * 2 + i); });
  };
}
export function actArms(p0: { pose: string; bt: number }, LA: ArmPair, RA: ArmPair) {
  const p = POSE_ALIAS[p0.pose] ? { ...p0, pose: POSE_ALIAS[p0.pose] } : p0;
  const e = (p0 as { came?: boolean }).came ? 1 : spring(Math.max(0, p.bt) + 0.06), bt = Math.max(0, p.bt), both = (f: (A: ArmPair, s: number) => void) => { f(LA, -1); f(RA, 1); };
  // Gesto sostenido con vida (21-12-2026, Luis: «mejorar la forma de los movimientos»): un brazo quieto 3 s delante parecía de maniquí.
  // Tras llegar, deriva suave sin ritmo fijo y, pasado ~1 s, baja un poco como si pesara (k = cuánto: menos si la mano está en la cara).
  const hold = (A: ArmPair, sd: number, k = 1) => { const settle = 0.12 * Math.min(1, Math.max(0, (bt - 0.9) / 1.6));
    A.sh.rotation.x += k * (0.07 * noise(bt * 0.7, 31 + sd) + settle); A.el.rotation.x += k * 0.08 * noise(bt * 1.05, 57 + sd); };
  // LO GRANDE SE LLEVA CON LAS DOS MANOS (23-12-2026): una bandeja con un pavo colgando de una mano junto a la cadera no se sostiene.
  // Si lleva algo de TWO_HANDS y está de pie, hablando o mirando, lo sujeta delante con los dos antebrazos, a la altura de la barriga.
  const held = (p0 as { prop?: string }).prop;
  if (held && TWO_HANDS.has(held) && CARRY_IDLE.has(p.pose)) { both((A, s) => { A.sh.rotation.set(-0.5, 0, s * 0.06); A.el.rotation.set(-1.2, 0, -s * 0.42); hold(A, s, 0.3); }); return; }   // sin «subida» al empezar el beat: lo lleva ya cogido (si no, el pavo caía al suelo en cada cambio de frase)
  if (faceShot && FACE_HAND.has(p.pose)) { RA.sh.rotation.set(-1.2, 0, 0.3); RA.el.rotation.set(-2.1, 0, -0.1 + (p.pose === "wave" ? 0.25 * Math.sin(bt * 9) : 0)); return; }
  if (p.pose === "sit" && (p0 as { nib?: boolean }).nib) {   // sentado a la mesa, picando (30 mejoras, n.º 13): el mismo vaivén de la mano que al comer
    const u = (bt % 1.6) / 1.6, up = u < 0.25 ? u / 0.25 : u < 0.55 ? 1 : u < 0.75 ? 1 - (u - 0.55) / 0.2 : 0;
    RA.sh.rotation.set(-1.0 * up - 0.5, 0, 0.2 - EAT_IN[0] * up); RA.el.rotation.set(-1.9 * up - 0.6, 0, -EAT_IN[1] * up); return; }
  switch (p.pose) {   // movimientos con los brazos hacia delante (19-12-2026)
    case "punch": { const c = (bt * 3.2) % 1, jab = c < 0.25 ? c / 0.25 : 1 - (c - 0.25) / 0.75;
      RA.sh.rotation.set(-1.5 * e, 0, 0.05); RA.el.rotation.set(-(1 - jab) * 1.7 * e, 0, 0); LA.sh.rotation.set(-0.95 * e, 0, -0.18); LA.el.rotation.set(-1.9 * e, 0, 0); return; }
    case "hug": both((A, s) => { A.sh.rotation.set(-1.2 * e, 0, s * 0.42 * e); A.el.rotation.set(-0.55 * e, 0, -s * 0.6 * e); hold(A, s, 0.5); }); return;
    case "eat": { const u = (bt % 1.6) / 1.6, up = u < 0.25 ? u / 0.25 : u < 0.55 ? 1 : u < 0.75 ? 1 - (u - 0.55) / 0.2 : 0;
      RA.sh.rotation.set(-1.0 * up - 0.2, 0, 0.2 - EAT_IN[0] * up); RA.el.rotation.set(-1.9 * up - 0.2, 0, -EAT_IN[1] * up);   // la mano llega delante de la boca, no a la mejilla
      if (held && CONTAINERS.has(held)) { LA.sh.rotation.set(-0.5 * e, 0, -0.06 * e); LA.el.rotation.set(-1.2 * e, 0, 0.42 * e); }   // el cubo o el plato, en la otra mano
      return; }
    case "give": { if (held && TWO_HANDS.has(held)) { both((A, s) => { A.sh.rotation.set(-0.42 - 0.18 * e, 0, s * 0.06); A.el.rotation.set(-1.15 + 0.5 * e, 0, -s * 0.36); hold(A, s, 0.3); }); return; }   // lo grande se ofrece con las dos manos a la altura de la barriga: con una, la caja le tapaba la cara (24-12-2026)
      RA.sh.rotation.set(-1.45 * e, 0, 0.1); RA.el.rotation.set(-0.15 * e, 0, 0); hold(RA, 1);
      const c = (((bt - 1.1) % 1.9) + 1.9) % 1.9; if (bt > 1.1 && c < 0.45) RA.sh.rotation.x -= 0.16 * Math.sin((Math.PI * c) / 0.45); return; }   // insiste: vuelve a ofrecerlo
    case "grab": { if (held) {   // recoger del suelo: la mano baja con el cuerpo doblado y sube con el objeto a media altura
        const r = pickBend(bt); RA.sh.rotation.set(-0.45 - 0.55 * r, 0, 0.1); RA.el.rotation.set(-1.0 * (1 - r), 0, 0); return; }
      const c = (bt * 1.4) % 1, r = c < 0.3 ? c / 0.3 : 1 - (c - 0.3) / 0.7;
      RA.sh.rotation.set(-1.55 * r * e - 0.1, 0, 0.12); RA.el.rotation.set(-(1 - r) * 1.3, 0, 0); return; }
    case "write": RA.sh.rotation.set(-0.95 * e, 0, 0.12); RA.el.rotation.set(-1.15 * e + 0.09 * Math.sin(bt * 18), 0, 0.06 * Math.sin(bt * 11));
      LA.sh.rotation.set(-0.8 * e, 0, -0.1); LA.el.rotation.set(-1.3 * e, 0, 0); return;
    // como «beber» (probado): la mano a la cara por delante
    case "phone": RA.sh.rotation.set(-1.0 * e - 0.1, 0, 0.42 * e); RA.el.rotation.set(-2.05 * e, 0, -0.35 * e); hold(RA, 1, 0.35); return;
    // SEGUNDA TANDA DE SILUETAS (23-12-2026, hoja de las 49 poses). Pánico = manos a la cabeza; estirarse = un brazo arriba y la otra mano
    // a la boca (bostezo); sacar músculo = brazos en jarra alta con los puños junto a la cabeza; reír = manos a la barriga; besar = manos
    // juntas al pecho; saludo militar = mano a la visera; brazos cruzados = cruzados de verdad; mirar = mano de visera sobre los ojos.
    case "panic": { const q = 0.09 * Math.sin(bt * 17); both((A, s) => { A.sh.rotation.set(-0.35 * e, 0, s * (2.05 + q * s) * e); A.el.rotation.set(0, 0, s * 2.0 * e); }); return; }
    case "stretch": { const u = Math.min(1, bt / 0.5); LA.sh.rotation.set(-0.2 * e, 0, -2.75 * u); LA.el.rotation.set(0, 0, -0.25 * u);
      RA.sh.rotation.set(-1.05 * e - 0.1, 0, 0.3 * e); RA.el.rotation.set(-2.1 * e, 0, -0.5 * e); return; }
    case "flex": { const q = 0.12 * Math.max(0, Math.sin(bt * 4.2)); both((A, s) => { A.sh.rotation.set(0, 0, s * 1.5 * e); A.el.rotation.set(0, 0, s * (1.75 + q) * e); }); return; }
    case "laugh": { const q = 0.06 * Math.sin(bt * 15); both((A, s) => { A.sh.rotation.set((-0.5 + q) * e, 0, s * 0.28 * e); A.el.rotation.set(-1.55 * e, 0, -s * 0.75 * e); }); return; }
    case "kiss": both((A, s) => { A.sh.rotation.set(-0.75 * e, 0, s * 0.2 * e); A.el.rotation.set(-1.85 * e, 0, -s * 0.62 * e); hold(A, s, 0.3); }); return;
    case "salute": RA.sh.rotation.set(-0.35 * e, 0, 1.55 * e); RA.el.rotation.set(0, 0, 2.25 * e); LA.sh.rotation.set(0, 0, -0.08); LA.el.rotation.set(0, 0, 0); return;
    case "cross_arms": both((A, s) => { A.sh.rotation.set(-0.72 * e, 0, s * 0.12 * e); A.el.rotation.set(-1.45 * e, 0, -s * 1.25 * e); hold(A, s, 0.25); }); return;
    case "look": { const sw = Math.sin(bt * 1.4); RA.sh.rotation.set(-0.5 * e, 0, 1.45 * e); RA.el.rotation.set(0, 0, 2.2 * e + 0.05 * sw); LA.sh.rotation.set(0.1, 0, -0.2 * e); LA.el.rotation.set(-0.3 * e, 0, 0); return; }
    // Siluetas distintas (23-12-2026): en los vídeos reales asustarse, gritar, encogerse de hombros, celebrar y saltar eran la misma
    // figura (brazos abiertos o en V). Ahora: susto = manos delante, palmas fuera; grito = manos en las mejillas; hombros = codos
    // pegados al cuerpo y antebrazos hacia fuera con las palmas arriba.
    case "recoil": { const q = 0.05 * Math.sin(bt * 31); both((A, s) => { A.sh.rotation.set((-1.18 + q) * e, 0, s * 0.5 * e); A.el.rotation.set((-0.95 - q) * e, 0, -s * 0.12 * e); }); return; }
    case "scream": { const q = 0.04 * Math.sin(bt * 38); both((A, s) => { A.sh.rotation.set(-0.98 * e - 0.08, 0, s * (0.46 + q) * e); A.el.rotation.set(-2.15 * e, 0, -s * 0.56 * e); }); return; }
    case "shrug": { const u = (bt % 1.7) / 1.7, e2 = u < 0.18 ? u / 0.18 : u < 0.62 ? 1 : u < 0.8 ? 1 - (u - 0.62) / 0.18 : 0;
      both((A, s) => { A.sh.rotation.set(-0.12 * e, 0, s * (0.2 + 0.16 * e2) * e); A.el.rotation.set((-1.2 - 0.2 * e2) * e, 0, s * 0.95 * e); }); return; }
    // de puntillas (23-12-2026): las manos recogidas delante del pecho, colgando, y suben y bajan con cada paso. Antes los brazos
    // iban abiertos a los lados (RIG) y se leía como un «tachán», igual que casi todas las demás poses
    case "sneak": { const c = Math.sin(bt * 3.2); both((A, s) => { A.sh.rotation.set((-0.72 + 0.14 * c * s) * e, 0, s * 0.16 * e); A.el.rotation.set((-1.75 - 0.12 * c * s) * e, 0, -s * 0.28 * e); }); return; }
    case "cover": both((A, s) => { A.sh.rotation.set(-1.05 * e - 0.1, 0, s * 0.22 * e); A.el.rotation.set(-1.95 * e, 0, -s * 0.32 * e); }); return;
    case "clap": { const k = Math.abs(Math.sin(bt * 11)); both((A, s) => { A.sh.rotation.set(-1.0 * e, 0, s * (0.12 + 0.18 * k) * e); A.el.rotation.set(-1.0 * e, 0, -s * (0.55 - 0.25 * k) * e); }); return; }
    case "shiver": both((A, s) => { A.sh.rotation.set(-0.75 * e, 0, s * 0.1); A.el.rotation.set(-1.7 * e, 0, -s * 0.75 * e); }); return;
    case "pull": both((A, s) => { A.sh.rotation.set(-1.25 * e, 0, s * 0.1); A.el.rotation.set(-0.25 * e, 0, 0); hold(A, s, 0.6); }); return;
    case "lie": both((A, s) => { A.sh.rotation.set(0.2, 0, s * 0.5); A.el.rotation.set(0, 0, 0); }); return;
    // gestos que antes no se entendían (19-12-2026): la mano llega de verdad a la cara / a la barbilla, como al beber
    // reírse de alguien (20-12-2026, personaje burlón): una mano en la barriga y la otra le señala, temblando de la risa
    case "facepalm": RA.sh.rotation.set(-1.12 * e - 0.12, 0, 0.3 * e); RA.el.rotation.set(-2.12 * e, 0, -0.32 * e);
      LA.sh.rotation.set(-0.1 * e, 0, -0.2); LA.el.rotation.set(-0.35 * e, 0, 0); return;   // la palma en la frente; el otro brazo cuelga
    case "think": RA.sh.rotation.set(-0.88 * e - 0.1, 0, 0.3 * e); RA.el.rotation.set(-2.2 * e + 0.06 * Math.sin(bt * 5), 0, -0.4 * e);   // la mano en la barbilla, dando golpecitos
      LA.sh.rotation.set(-0.5 * e, 0, -0.22 * e); LA.el.rotation.set(-1.55 * e, 0, 0.55 * e); return;   // el otro brazo cruzado debajo
    case "clench": both((A, s) => { const q = 0.05 * Math.sin(bt * 29 + s);   // aguantarse (21-12-2026): las dos manos al trasero, temblando
      A.sh.rotation.set(0.62 * e + q, 0, s * 0.22 * e); A.el.rotation.set(0.32 * e, 0, -s * 0.85 * e); }); return;
    case "plead": both((A, s) => { A.sh.rotation.set(-1.2 * e, 0, s * 0.12); A.el.rotation.set(-0.95 * e + 0.12 * Math.sin(bt * 13), 0, -s * 0.42 * e); }); return;   // manos juntas delante, temblando «please»
  }
  if (p.pose === "drink") {
    const u = (Math.max(0, p.bt) % 2.2) / 2.2, up = u < 0.22 ? u / 0.22 : u < 0.68 ? 1 : u < 0.9 ? 1 - (u - 0.68) / 0.22 : 0, e = up * up * (3 - 2 * up);
    RA.sh.rotation.set(-1.05 * e - 0.15, 0, 0.18 - EAT_IN[0] * e); RA.el.rotation.set(-1.85 * e - 0.2, 0, -EAT_IN[1] * e);
  } else if (p.pose === "open_door") {
    const e = Math.min(1, Math.max(0, p.bt / 0.45));
    RA.sh.rotation.set(-1.35 * e, 0, 0.1); RA.el.rotation.set(-0.25 * e, 0, 0);
  } else if (p.pose === "sit" || p.pose === "stand_up" || p.pose === "sit_down") {
    const e = p.pose === "sit" ? 1 : 1 - Math.min(1, Math.max(0, p.bt / 0.7));
    for (const [A, s] of [[LA, -1], [RA, 1]] as const) { A.sh.rotation.set(-0.55 * e, 0, s * 0.12); A.el.rotation.set(-0.7 * e, 0, 0); }
  }
}
/** Movimiento de dibujos animados (Luis, 19-12-2026: «que parezcan de dibujos y se vean bien; que el movimiento no te eche para atrás»).
 *  Doce principios aplicados a los gestos: el cambio de pose sale DESDE la pose anterior (nada de bajar los brazos y volver a subirlos),
 *  con anticipación corta (2 fotogramas hacia el lado contrario), arco rápido y un pequeño rebote al llegar (muelle, ~8 %) que se asienta
 *  en 0,35 s. Ver `spring`, `alive` y `settle`. */
export function spring(bt: number): number {
  const d = 0.3;   // llega en 0,3 s
  if (bt <= 0) return 0;
  if (bt < 0.06) return -0.06 * Math.sin((bt / 0.06) * Math.PI);   // anticipación
  const u = (bt - 0.06) / d;
  if (u >= 1.6) return 1;
  return 1 - Math.exp(-u * 4.2) * Math.cos(u * 5.2);   // muelle subamortiguado: pasa un poco y vuelve
}
export function rigFor(p: { pose: string; bt: number; from?: string; came?: boolean }, t: number): [number, number, number, number, number, number] {
  const to = rigBase(p, t);
  if (p.from === undefined || p.from === p.pose || p.came) return to;
  const fr = rigBase({ pose: p.from, bt: 9 }, t), e = spring(p.bt);
  return to.map((v, i) => fr[i] + (v - fr[i]) * e) as [number, number, number, number, number, number];
}
/** Vida en las poses quietas: los brazos nunca están congelados (deriva lenta de 2–4°), y al hablar el brazo del gesto marca el ritmo
 *  de la voz (sube con cada sílaba fuerte, como los presentadores de dibujos). */
/** La cara del personaje en este instante: la del gesto con significado si hay uno, si no la del beat (Natural.cueMood). */
/** COMER DE VERDAD (23-12-2026): entre bocado y bocado mastica (la boca se abre y se cierra con la mano abajo) y lo que come mengua
 *  un poco con cada bocado (ciclo de 1,6 s, el mismo de actArms «eat»), hasta EAT_MIN de su tamaño. */
export const EAT_MIN = 0.4, EAT_BITE = 0.15;
/** De lo que se come cogiendo de dentro: el recipiente se queda en la otra mano y a la boca solo va la mano. */
export const CONTAINERS = new Set(["popcorn", "fries", "cookies", "sample_tray", "turkey", "ham", "bag", ...Object.keys(DISHES)]);
export const EAT_IN: [number, number] = [0.5, 0.55];   // cuánto cruza el brazo hacia el centro al llevar algo a la boca (hombro, codo)
/** COGER UN OBJETO ES RECOGERLO (23-12-2026 noche, Luis: «cómo coge las cosas»; antes el objeto salía de la nada en la mano). Con un
 *  objeto, «grab» es agacharse a por él: el objeto está en el suelo a su lado desde el primer fotograma, él se dobla y baja la mano
 *  (0–GRAB_AT s), lo agarra, y se incorpora con él hasta dejarlo a media altura. pickBend = cuánto está agachado (0–1);
 *  pickFloor = cuánto sigue el objeto en el suelo (1) o ya en la mano (0). */
export const GRAB_AT = 0.38, PICK_UP_S = 0.34, PICK_FLOOR_Y = 0.1;
const sm01 = (u: number) => { const v = Math.min(1, Math.max(0, u)); return v * v * (3 - 2 * v); };
export function pickBend(bt: number) { const b = Math.max(0, bt); return pickLow * (b < GRAB_AT ? sm01(b / GRAB_AT) : b < GRAB_AT + 0.08 ? 1 : 1 - sm01((b - GRAB_AT - 0.08) / PICK_UP_S)); }
export function pickFloor(bt: number) { const b = Math.max(0, bt); return b < GRAB_AT ? 1 : 1 - sm01((b - GRAB_AT) / 0.12); }
let pickHid = false; const backGrab = (p: { pose?: string; prop?: string; gap?: number; tabled?: boolean }) => has("cel_look") && !p.tabled && fromBack(aliasOf(String(p.pose)), p.prop, p.gap);   // lo saca de detrás de la espalda (Hold2.pullFromBack)
let pickProp: string | undefined;   // objeto que lleva quien se está posando (lo necesita la postura de cuerpo entero)
export const TWO_HANDS = new Set(["steering_wheel", "pizza_box", "pie", "toaster", "turkey", "sample_tray", "ham", "cookies", "bomb", "trophy", "gift", "parcel", "laptop", "controller", "moving_box", "moving_box_gary", "plate_tower", "foil_plate", "salad_bowl", "salad_plain", "salad_bears", "ice_bag", "ice_baby", "mac_tray", "mac_tray_blue", "mac_tray_green", "reunion_tee", "whole_pizza", "soup_pot"]);
export const CARRY_IDLE = new Set(["cradle", "stand", "talk", "think", "look", "shrug", "walk", "run", "plead", "recoil", "sit", "sneak"]);
/** EN QUÉ MANO VA EL OBJETO (Luis, 23-12-2026: «pasa de mano a mano rapidísimo»). Se elegía en CADA fotograma el brazo que en ese
 *  instante estaba más alto; con los brazos moviéndose (hablar, bailar, celebrar) el objeto saltaba de una mano a otra varias veces por
 *  segundo. Ahora depende solo de la pose: la mano que esa pose levanta en reposo, y la derecha si las dos están igual. No cambia
 *  dentro de un mismo gesto. */
["pillow", "bowling_ball", "piggy_bank", "plant_pot", "fishbowl"].forEach((n) => TWO_HANDS.add(n));   // Props29.ts
export function propInLeft(pose: string, moving = false, prop?: string): boolean {
  const ps = POSE_ALIAS[pose] ?? pose;
  if (ps === "eat" && prop && CONTAINERS.has(prop)) return true;
  if (moving || ps === "dance" || ps === "jump" || RIGHT_HAND.has(ps)) return false;
  const r = RIG[ps] ?? RIG.stand;
  return r[0] > r[2] + 12;   // solo si la pose levanta claramente el brazo izquierdo (grados de hombro)
}
/** OBJETOS QUE NO SE VUELCAN (Luis, 23-12-2026: «parece que lleva el pavo dado la vuelta»). Los objetos van sujetos al antebrazo y giraban
 *  con él: al levantar el brazo, la bandeja del pavo, el vaso o la hamburguesa quedaban boca abajo. Los de UPRIGHT se mantienen derechos
 *  en el mundo se mueva como se mueva el brazo; los que se empuñan (bandera, micro, móvil, pala…) siguen a la mano. */
export const FOLLOW_HAND = new Set(["flag", "megaphone", "paddle", "mic", "smartphone", "phone", "phone_light", "phone_dead", "card", "license", "scanner", "ruler", "banana", "diploma",
  "pbank", "selfie", "bat", "sign", "clipboard", "duct_tape", "hammer"]);
/** CÓMO SE TUMBA CADA COSA al sujetarla derecha: el perrito va atravesado (no de pie como un palo) y el taco enseña su cara, no el canto. */
const ON_PALM: Record<string, number> = { cookies: 0.075, sample_tray: 0.062, turkey: 0.112, ham: 0.082, notepad: 0.1, cereal: 0.075, soup: 0.075, mash: 0.075, spaghetti: 0.075, salad: 0.075, kibble: 0.075, pancakes: 0.055, eggs: 0.035, hash_browns: 0.045, cake_slice: 0.055, pie_slice: 0.048, sushi: 0.04, pizza_box: 0.05 };   /* la libreta, por el borde de abajo: los dedos atravesaban la hoja */    // cuánto sube cada plato para quedar encima de la mano (con dedos se veían asomar por en medio de las galletas)
const PHONE_UP: [number, number, number] = [-0.16, 0, 0.09];
/** Andando, lo que sigue a la mano iba tumbado como una bandeja (27-12-2026, «He got in the wrong car»: el móvil, una raya negra): derecho y de cara al público, como quien va mirándolo. */
const WALK_UP: Record<string, [number, number, number]> = { smartphone: PHONE_UP, phone: PHONE_UP, phone_dead: PHONE_UP, card: PHONE_UP, license: PHONE_UP, mic: [0.5, 0, 0.1], ruler: [0.4, 0, 0.1], diploma: [0, 0, 0.2] };
/** Y al dárselo o enseñárselo a otro (1-1-2027, Earl enseñándole el móvil a la doctora: de canto y apuntándole, un mando a distancia). */
const SHOWN = new Set(["smartphone", "phone", "phone_dead", "card", "license"]);
const UP_BASE: Record<string, [number, number, number]> = { hotdog: [0, 0, Math.PI / 2], taco: [0, Math.PI / 2, 0],
  phone_chat: PHONE_UP, phone_call: PHONE_UP, phone_alarm: PHONE_UP, phone_map: PHONE_UP, phone_photo: PHONE_UP, phone_video: PHONE_UP, phone_search: PHONE_UP, phone_shop: PHONE_UP, phone_broke: PHONE_UP, phone_paid: PHONE_UP, phone_love: PHONE_UP,   // la pantalla que cuenta algo, de cara al público (PhoneArt.ts)
  cookies: [0.44, 0, 0], sample_tray: [0.36, 0, 0], turkey: [0.16, 0, 0], ham: [0.16, 0, 0], cereal: [0.42, 0, 0], soup: [0.42, 0, 0], mash: [0.3, 0, 0], spaghetti: [0.36, 0, 0], salad: [0.34, 0, 0], kibble: [0.34, 0, 0], tuna: [0.4, 0, 0], beans: [0.22, 0, 0], pudding: [0.16, 0, 0], noodles: [0.14, 0, 0], pancakes: [0.3, 0, 0], eggs: [0.56, 0, 0], hash_browns: [0.46, 0, 0], cake_slice: [0.3, 0, 0], pie_slice: [0.4, 0, 0], sushi: [0.5, 0, 0], pizza_box: [0.42, 0, 0] };   // plato y bandeja, vencidos hacia el público: con la cámara a la altura de los ojos se veían de canto, una raya negra (24-12-2026)
/** A LA BOCA DE VERDAD (23-12-2026, hoja de comer y beber: la mano subía a la mejilla y el vaso desaparecía detrás de la cabeza; el
 *  perrito se quedaba junto a la oreja). Al comer o beber, el objeto viaja hasta delante de la boca (MOUTH_AT, en medidas de la cabeza)
 *  y, si es bebida, se inclina hacia la cara (SIP_TILT). Entre bocado y bocado vuelve a la mano. */
export const MOUTH_AT: [number, number, number] = [0.02, 0.12, 0.37], MOUTH_REACH = 0.88;   // no del todo: se queda pegado a la mano que lo sujeta
export const SIP_TILT = 0.85, SIP_LOW = 0.07;   // el vaso se inclina hacia la cara y queda bajo la nariz, sin taparla
const UP_H = new THREE.Quaternion();
const UP_Q = new THREE.Quaternion(), UP_P = new THREE.Quaternion(), UP_E = new THREE.Euler(), UP_W = new THREE.Vector3(), UP_T = new THREE.Vector3();
let upT = 0;   // tiempo del plano, para el vapor
/** Dobla hombro y codo del brazo que lleva `o` hasta que el objeto llega a `to` (mundo), partiendo del gesto que ya tenía. */
export function reachWith(o: THREE.Object3D, head: THREE.Object3D, to: THREE.Vector3) {
  const chain: THREE.Object3D[] = []; for (let a = o.parent; a && a !== head.parent; a = a.parent) chain.push(a);
  if (chain.length < 2 || !head.parent || chain[chain.length - 1].parent !== head.parent) return;
  const sh = chain[chain.length - 1], el = chain[chain.length - 2], at = new THREE.Vector3(), j = new THREE.Vector3(), q = new THREE.Quaternion(), pq = new THREE.Quaternion();
  for (let i = 0; i < 8; i++) for (const J of [el, sh]) {
    sh.updateWorldMatrix(true, true); o.getWorldPosition(at); if (at.distanceTo(to) < 0.008) return;
    J.getWorldPosition(j); q.setFromUnitVectors(at.sub(j).normalize(), to.clone().sub(j).normalize());
    J.parent!.getWorldQuaternion(pq); J.quaternion.premultiply(pq.clone().invert().multiply(q).multiply(pq));   // el giro, pasado al espacio del padre
  }
  sh.updateWorldMatrix(true, true);
}
/** LA CARA DESPEJADA (24-12-2026, vídeo real «Captain Leftovers»: al ladrón le tiran una albóndiga, levanta los brazos para protegerse y el
 *  bolso que lleva le tapa media cara). Si lo que lleva es grande y su gesto se lo pone delante de la cara, ese brazo lo baja hasta debajo de
 *  la barbilla y el resto del gesto sigue igual. Lo que se lee, lo que se come y lo que se lleva con las dos manos van por su cuenta. */
const FACE_OK = new Set(["book", "black_book", "newspaper", "letter", "map", "mask", "sign", "balloon", "clipboard", "selfie"]);
const HALF = new THREE.Vector3(), CHIN = new THREE.Vector3();
/** De lo que se aparta algo a lo que se aparta en el fotograma siguiente, poco a poco (la memoria de Clear.steady, en los planos puestos a mano): con un sí o un no, la mano bajaba 80 cm de golpe cuando el llavero le pasaba por
 *  delante de la cara, y volvía a subir. `v`, en el mundo. */
function byStep(root: THREE.Object3D, key: string, v: THREE.Vector3): THREE.Vector3 {
  const m = root.userData.sense0 as { more?: { prev: Record<string, THREE.Vector3> | null; next: Record<string, THREE.Vector3> }; dt: number } | undefined; if (!m?.more) return v; const Q = root.getWorldQuaternion(new THREE.Quaternion()), l = v.clone().applyQuaternion(Q.clone().invert());
  if (m.more.prev) { const p = m.more.prev[key] ?? new THREE.Vector3(), d = l.distanceTo(p), most = 0.07 * m.dt; if (d > most) l.sub(p).multiplyScalar(most / d).add(p); } if (l.lengthSq() > 1e-8) m.more.next[key] = l.clone(); return l.applyQuaternion(Q);
}
function clearFace(o: THREE.Object3D, head: THREE.Object3D, root: THREE.Object3D) {
  const name = String(o.userData.propName ?? ""); if (!name || FACE_OK.has(name) || TWO_HANDS.has(name) || FOLLOW_HAND.has(name) || OWN_WAY.has(name) /* el andador que lleva en alto, por encima de la cabeza (31-12-2026) */) return;
  if (!o.userData.half) { o.updateWorldMatrix(true, true); const b = new THREE.Box3(); o.traverse((m) => { const q = m as THREE.Mesh; if (q.isMesh && q.visible && !q.userData.blob && q.userData.steam === undefined && q.userData.crumb === undefined && q.userData.splash === undefined && !OUTSET.has(q.material as THREE.Material)) b.union(new THREE.Box3().setFromObject(q)); }); o.userData.half = b.isEmpty() ? new THREE.Vector3() : b.getSize(new THREE.Vector3()).multiplyScalar(0.5); }
  HALF.copy(o.userData.half as THREE.Vector3); const hw = Math.max(HALF.x, HALF.z); if (Math.max(hw, HALF.y) < 0.1) return;
  head.updateWorldMatrix(true, false); CHIN.set(0, 0.03, 0.3); head.localToWorld(CHIN); const at = o.getWorldPosition(new THREE.Vector3()), sc = head.getWorldScale(new THREE.Vector3()).x || 1, hx = head.getWorldPosition(new THREE.Vector3());
  const over = at.y + HALF.y - CHIN.y, side = 0.3 * sc + 0.6 * hw - Math.abs(at.x - hx.x), under = CHIN.y + 0.62 * sc - (at.y - HALF.y); if (over <= 0 || side <= 0 || at.z < hx.z - 0.05 || under <= 0) { const v = byStep(root, name, new THREE.Vector3()); if (v.lengthSq() > 1e-6) reachWith(o, head, at.clone().add(v)); return; }
  // lo que lleva por encima de la cabeza y le baja a la frente en cada bote sube lo que falte; bajarlo a la barbilla era un salto de un metro de un fotograma a otro (31-12-2026)
  if (has("clean_frame") && under < 0.3 * (over + under)) return reachWith(o, head, at.clone().add(byStep(root, name, new THREE.Vector3(0, under * sm01(side / 0.16) * sm01((at.z - hx.z + 0.05) / 0.1), 0))));
  const w = sm01(side / 0.16) * sm01(over / 0.08) * (has("clean_frame") ? sm01((at.z - hx.z + 0.05) / 0.1) : 1); reachWith(o, head, at.clone().add(byStep(root, name, new THREE.Vector3(Math.sign(at.x - hx.x || 1) * 0.06 * w, -over * w, 0.02 * w))));
}
type ArmQ = { sh?: THREE.Object3D; el: THREE.Object3D };
/** Con qué come de cada recipiente (fuera de `userData`: así el personaje se sigue pudiendo copiar). */
const TOOL_OF = new WeakMap<THREE.Object3D, THREE.Object3D>();
const steamUp = (o: THREE.Object3D) => { for (const ch of o.children) { const si = ch.userData.steam as number | undefined; if (si !== undefined) { const u = (upT * 0.55 + si / 3) % 1; ch.visible = true; ch.position.set(0.03 * Math.sin(si * 2.1 + upT * 2.2) * u, 0.1 + 0.2 * u, 0); ch.scale.setScalar((0.7 + 1.1 * u) * (1 - u * 0.85)); } else if (ch.userData.blob || ch.userData.crumb !== undefined || ch.userData.splash !== undefined) ch.visible = false; } };
export function uprightProps(root: THREE.Object3D, t = 0) {
  upT = t; dripOff(root); if (has("grip_fit")) for (const A of (root.userData.arms as [ArmQ, ArmQ] | undefined) ?? []) A?.el.children.forEach((h) => { if (h.userData.fingers) { h.userData.fit = h.userData.tilt = undefined; if (!h.userData.pin) HANDS.get(h)?.free(); } }); /* cada fotograma, desde cero */ if (has("clean_frame")) clearArms(root);   // los brazos, por fuera del cuerpo (Clear.ts)
  const arms0 = armsPlain(root);   // se coloca con los brazos a su largo; el tirón de dibujo se les devuelve al final (TrueThings.ts)
  const list: THREE.Object3D[] = [];
  root.traverse((o) => { if ((o.userData.upright || o.userData.propName) && o.parent) list.push(o); });
  for (const o of list) {
    // la cabeza de SU cuerpo: el acompañante guarda varios cuerpos bajo la misma raíz (familia, Gary, mascotas) y la primera cabeza podía ser de otro
    if (o.userData.headRef === undefined) { let a: THREE.Object3D | null = o.parent, h: THREE.Object3D | null = null;
      while (a && !h) { a.traverse((q) => { if (!h && q.userData.head) h = q; }); if (a === root) break; a = a.parent; }
      o.userData.headRef = h; }
    const head = o.userData.headRef as THREE.Object3D | null;
    if (!o.userData.p0) { o.userData.p0 = o.position.clone(); o.userData.q0 = o.quaternion.clone(); }
    if (o.visible) fitThing(o, root); if (o.userData.fed) continue;   // lo coloca el recipiente del que sale (Eating.ts)
    o.position.copy(o.userData.p0);
    if (!o.visible) continue;
    if (o.userData.s0w && !o.userData.writing) padAtRest(o);
    const k = (o.userData.mouthK as number) || 0, fk = (o.userData.floorK as number) || 0, jolt = (o.userData.jolt as number) || 0, wob = (o.userData.wob as number) || 0;
    const b = UP_BASE[o.userData.propName as string] ?? [0, 0, 0];
    o.parent!.updateWorldMatrix(true, false);
    const ear = (o.userData.earK as number) || 0, say = (o.userData.speakK as number) || 0, bt0 = (o.userData.bt as number) ?? 0, lay = (o.userData.upright ? b : [0, 0, 0]) as [number, number, number], picks = has("cel_look") && !!o.userData.onTable && !!head && k === 0 && !root.userData.bigDuo, table = pickAt && root.userData.heldTrack ? pickAt : null;
    if (o.userData.using && head) { const A = root.userData.arms as [ArmQ, ArmQ] | undefined; if (A?.[0]?.sh && A[1]?.sh) {   // USA LO QUE LLEVA (Tools.ts, 26-12-2026)
      useTool(o, A as never, head, root, t, bt0, (root.userData.shY as number | undefined) ?? A[1].sh.getWorldPosition(new THREE.Vector3()).y - root.getWorldPosition(new THREE.Vector3()).y); for (const ch of o.children) (ch.userData.live as ((t: number, bt: number) => void) | undefined)?.(upT, bt0); continue; } }
    if (o.userData.behind && head && k === 0) { const A = root.userData.arms as [ArmQ, ArmQ] | undefined; if (A?.[0]?.sh && A[1]?.sh) {   // LO SACA DE DETRÁS DE LA ESPALDA (26-12-2026)
      pullFromBack(o, A, head, b, t, bt0); o.parent!.updateWorldMatrix(true, false); if (bt0 < BACK.out + 0.03) { o.visible = false; continue; }
      if (canHoldBoth(String(o.userData.propName))) { for (const ch of o.children) (ch.userData.live as ((t: number, bt: number) => void) | undefined)?.(upT, bt0); continue; } } }
    if (picks && canHoldBoth(String(o.userData.propName))) {   // LO GRANDE SE RECOGE CON LAS DOS MANOS (26-12-2026): espera delante de los pies, apoyado en su base
      const A = root.userData.arms as [ArmQ, ArmQ] | undefined, body = A?.[0]?.sh?.parent?.parent; if (A?.[0]?.sh && A[1]?.sh && body) {
        UP_T.set(0, 0, 1).transformDirection(body.matrixWorld).setY(0).normalize(); root.getWorldPosition(UP_W); const far = 0.3 * root.getWorldScale(new THREE.Vector3()).x + boxOf(o).h.z * o.getWorldScale(new THREE.Vector3()).z;
        const at = table ? table.clone().setY(table.y - 0.06) : new THREE.Vector3(UP_W.x + UP_T.x * far, 0, UP_W.z + UP_T.z * far);
        liftBoth(o, A, head!, b, t, sm01((bt0 - 0.04) / (GRAB_AT - 0.06)), sm01((bt0 - GRAB_AT - 0.04) / 0.38), at); for (const ch of o.children) (ch.userData.live as ((t: number, bt: number) => void) | undefined)?.(upT, bt0); continue; } }
    if (picks && bt0 < GRAB_AT + 0.6) {   // LA MANO LLEGA HASTA EL OBJETO, esté como esté de alto (26-12-2026): se agachaba siempre lo mismo y la bolsa se hundía en el suelo para que la mano la tocara
      const low = restHeight(o, lay) + (table ? table.y - 0.06 : 0.01), spot = (table ?? (root.userData.floorAt as THREE.Vector3 | undefined))?.clone().setY(low), to = o.getWorldPosition(new THREE.Vector3()); o.userData.waits = undefined;
      if (spot) to.lerp(spot, bt0 < GRAB_AT ? sm01((bt0 - 0.08) / (GRAB_AT - 0.1)) : fk); if (bt0 >= GRAB_AT) to.y = Math.max(to.y, low); reachWith(o, head!, to); o.parent!.updateWorldMatrix(true, false); if (spot && bt0 < GRAB_AT) o.userData.waits = spot;   // al levantarlo tampoco se mete en el suelo
    }
    if (head && say > 0 && fk === 0) {   // SE LE HABLA AL MICRO Y AL MEGÁFONO (24-12-2026): la bola del micro bajo la boca; el megáfono, con la boquilla en los labios y apuntando hacia delante
      head.updateWorldMatrix(true, false); const mg = o.userData.propName === "megaphone", side = head.worldToLocal(o.getWorldPosition(UP_W)).x >= 0 ? 1 : -1, ax = mg ? new THREE.Vector3(1.05 * side, 0.12, 0.7) : new THREE.Vector3(-0.35 * side, 0.85, -0.3); ax.normalize();
      UP_T.set(mg ? 0.13 * side : 0.04 * side, mg ? 0.1 : 0.03, mg ? 0.42 : 0.5); if (!mg) UP_T.addScaledVector(ax, -0.15); head.localToWorld(UP_T); o.getWorldPosition(UP_W); reachWith(o, head, UP_W.clone().lerp(UP_T, say)); o.parent!.updateWorldMatrix(true, false);
      head.getWorldQuaternion(UP_Q).multiply(UP_H.setFromUnitVectors(new THREE.Vector3(0, mg ? -1 : 1, 0), ax)); o.parent!.getWorldQuaternion(UP_P); o.quaternion.copy(o.userData.q0 as THREE.Quaternion).slerp(UP_P.invert().multiply(UP_Q), say); o.position.copy(o.parent!.worldToLocal(o.getWorldPosition(UP_W).lerp(UP_T, say))); continue;
    }
    if (head && fk === 0 && (k > 0 || ear > 0)) {   // LA MANO VA CON LA COMIDA (24-12-2026): el objeto llegaba a la boca y la mano se quedaba atrás o dentro de la cara
      head.updateWorldMatrix(true, false); o.getWorldPosition(UP_W);
      if (k > 0) UP_T.set(MOUTH_AT[0], MOUTH_AT[1] - (o.userData.sip ? SIP_LOW : 0), MOUTH_AT[2]); else UP_T.set(EAR_AT[0] * (head.worldToLocal(UP_T.copy(UP_W)).x >= 0 ? 1 : -1), EAR_AT[1], EAR_AT[2]);
      head.localToWorld(UP_T); reachWith(o, head, UP_W.clone().lerp(UP_T, k > 0 ? k * k * (3 - 2 * k) : ear)); o.parent!.updateWorldMatrix(true, false);
    }
    if (has("cel_look") && o.userData.writing && o.userData.propName === "notepad" && head) {   // ESCRIBE DE VERDAD (25-12-2026): la libreta en una mano y el boli en la otra, renglón a renglón (Hold2.writeOn)
      const A = root.userData.arms as [ArmQ, ArmQ] | undefined; if (A?.[0]?.sh && A[1]?.sh) { writeOn(o, A, t, (o.userData.bt as number) ?? 0); continue; } }
    if (has("cel_look") && o.userData.feeding && head && fk === 0) {   // COME DEL PLATO (25-12-2026): el recipiente en una mano y la otra, del plato a la boca
      const A = root.userData.arms as [ArmQ, ArmQ] | undefined; if (A?.[0]?.sh && A[1]?.sh) { eatFrom(o, TOOL_OF.get(o), A, head, b, t, (o.userData.bt as number) ?? 0, String(o.userData.propName)); steamUp(o); continue; } }
    if (has("cel_look") && o.userData.both && !root.userData.bigDuo && fk === 0 && k === 0 && head && canHoldBoth(String(o.userData.propName))) {   // con las dos manos, delante del cuerpo (Hold2.ts)
      const A = root.userData.arms as [ArmQ, ArmQ] | undefined; if (A?.[0]?.sh && A[1]?.sh) { holdBoth(o, A, head, b, t, JOLT_UP * jolt, JOLT_TILT * wob, o.userData.both === 2 ? sm01(((o.userData.bt as number) ?? 0) / 0.3) : 0);
        for (const ch of o.children) (ch.userData.live as ((t: number, bt: number) => void) | undefined)?.(upT, (o.userData.bt as number) ?? 0); continue; } }   // lo que se mueve solo también vive en lo que se lleva con las dos manos (26-12-2026)
    if (root.userData.bigDuo && fk === 0 && k === 0 && TWO_HANDS.has(String(o.userData.propName))) {   // lo grande que se ofrece a otro (Gestures.DUO.give): en medio de las dos manos, estén donde estén
      const [la, ra] = root.userData.arms as [ArmQ, ArmQ], D = (o.userData.bigD ??= carryOffset(la, ra, o.parent === la.el, o.userData.p0 as THREE.Vector3)) as THREE.Vector3, sc = root.getWorldScale(UP_T).x;
      const m = handWorld(la).add(handWorld(ra)).multiplyScalar(0.5); m.y += D.y * sc; m.z += Math.abs(D.z) * sc; o.position.copy(o.parent!.worldToLocal(m)); }
    if (head && fk === 0 && k === 0 && ear === 0 && say === 0 && !(picks && bt0 < GRAB_AT + 0.6) && !(root.userData.walks && ownPlace(o))) { clearFace(o, head, root); o.parent!.updateWorldMatrix(true, false); }
    if (has("clean_frame") && head && fk === 0 && k === 0 && ear === 0 && say === 0 && !(picks && bt0 < GRAB_AT + 0.6)) carryClear(o, root, lay, (to) => { reachWith(o, head, to); o.parent!.updateWorldMatrix(true, false); });   // lo que cuelga de la mano no se mete en el suelo (Carry.ts)
    if (o.userData.upright) {
      o.parent!.getWorldQuaternion(UP_P);
      UP_Q.setFromEuler(UP_E.set(b[0] * (1 - fk) - (o.userData.sip ? SIP_TILT * k : 0) - 2.5 * ((o.userData.flipK as number) || 0), b[1], b[2] + JOLT_TILT * wob, "YXZ"));
      o.quaternion.copy(UP_P.invert()).multiply(UP_Q);   // derecho en el mundo, se mueva como se mueva el brazo
      const lift = has("cel_look") ? ((ON_PALM[String(o.userData.propName)] ?? 0) - (root.userData.walks && o.userData.propName === "cereal" ? 0.075 : 0)) * (1 - fk) : 0; /* corriendo, la palma va tumbada y el bol ya sale por encima del puño: sumado lo de siempre, flotaba (28-12-2026) */ if (lift) o.position.add(UP_W.set(0, lift * o.scale.y, 0).applyQuaternion(UP_P));   // apoyado en la palma, no atravesado por ella
    } else if (fk > 0) { o.parent!.getWorldQuaternion(UP_P); UP_Q.identity(); o.quaternion.copy(UP_P.invert()).multiply(UP_Q).slerp(o.userData.q0 as THREE.Quaternion, 1 - fk); }   // en el suelo descansa derecho
    else if ((root.userData.walks || root.userData.doing === "give" && SHOWN.has(String(o.userData.propName))) && has("clean_frame") && WALK_UP[String(o.userData.propName)] && !((o.userData.earK as number) > 0) && k === 0) { o.parent!.getWorldQuaternion(UP_P); o.quaternion.copy(UP_P.invert()).multiply(UP_Q.setFromEuler(UP_E.set(...WALK_UP[String(o.userData.propName)], "YXZ"))); }
    else if (((o.userData.earK as number) || 0) > 0 && head) {   // MÓVIL A LA OREJA (n.º 6): antes quedaba escondido detrás de la mano y la cabeza
      const ek = o.userData.earK as number; head.updateWorldMatrix(true, false);
      o.getWorldPosition(UP_W); const side = head.worldToLocal(UP_T.copy(UP_W)).x >= 0 ? 1 : -1;
      UP_T.set(EAR_AT[0] * side, EAR_AT[1], EAR_AT[2]); head.localToWorld(UP_T); UP_W.lerp(UP_T, ek); o.position.copy(o.parent!.worldToLocal(UP_W));
      head.getWorldQuaternion(UP_Q).multiply(UP_H.setFromEuler(UP_E.set(0, side * 1.0 + Math.PI, side * 0.22, "YXZ"))); o.parent!.getWorldQuaternion(UP_P);
      o.quaternion.copy(o.userData.q0 as THREE.Quaternion).slerp(UP_P.invert().multiply(UP_Q), ek); }
    else { o.quaternion.copy(o.userData.q0 as THREE.Quaternion); const hu = o.userData.hammering as number | undefined; if (hu !== undefined && has("cel_look")) { HAM_Q.setFromAxisAngle(HAM_X, HAMMER_TILT * (1 - hu) - 0.25 * hu); o.quaternion.premultiply(HAM_Q); } }   // la muñeca tumba el martillo al caer (F-12): la cabeza va por delante, no hacia arriba
    if (k > 0 && head) {
      head.updateWorldMatrix(true, false);
      o.getWorldPosition(UP_W); UP_T.set(MOUTH_AT[0], MOUTH_AT[1] - (o.userData.sip ? SIP_LOW : 0), MOUTH_AT[2]); head.localToWorld(UP_T);
      UP_W.lerp(UP_T, MOUTH_REACH * k * k * (3 - 2 * k)); o.position.copy(o.parent!.worldToLocal(UP_W));
    }
    for (const ch of o.children) {   // vapor que sube y migas que caen al morder
      (ch.userData.live as ((t: number, bt: number) => void) | undefined)?.(upT, (o.userData.bt as number) ?? 0);   // lo que se mueve solo: chispas, burbujas, corcho, broca (Props27.ts)
      const si = ch.userData.steam as number | undefined, ci = ch.userData.crumb as number | undefined;
      if (si !== undefined) { const u = (upT * 0.55 + si / 3) % 1; ch.visible = fk === 0; ch.position.set(0.03 * Math.sin(si * 2.1 + upT * 2.2) * u, 0.1 + 0.2 * u, 0); ch.scale.setScalar((0.7 + 1.1 * u) * (1 - u * 0.85)); }
      const pi = ch.userData.splash as number | undefined;
      if (pi !== undefined) { const on = Math.abs(wob) > 0.1 || jolt > 0.08, u = (upT * 1.9 + pi / 3) % 1;   // gotas en arco hacia los lados
        ch.visible = on && fk === 0 && k === 0; if (ch.visible) { ch.position.set((pi - 1) * 0.11 * u, 0.1 + 0.2 * u - 0.34 * u * u, 0.02 * pi); ch.scale.setScalar(1.2 - 0.7 * u); } }
      const gi = ch.userData.grain as number | undefined;   // la sal cae a tandas (boca abajo, «abajo» es +y del salero)
      if (gi !== undefined) { const u = (upT * 1.7 + gi / 12) % 1; ch.visible = !!o.userData.pour; ch.position.set(0.028 * Math.sin(gi * 2.4) * (1 + u), 0.12 + 0.42 * u * u + 0.05 * u, 0.028 * Math.cos(gi * 2.4)); }
      const ti = ch.userData.toast as number | undefined;   // las tostadas saltan a los 0,45 s, dan una vuelta y vuelven a la ranura
      if (ti !== undefined) { const u = Math.min(1, Math.max(0, (((o.userData.bt as number) ?? 0) - 0.45 - 0.05 * ti) / 0.62)); ch.position.y = 0.07 + (u > 0 ? 0.05 : 0) + 2.4 * u * (1 - u); ch.rotation.set(0, 0, u * Math.PI * 2 * (ti ? -1 : 1)); }
      if (ch.userData.blob) ch.visible = fk > 0.6;
      if (ci !== undefined) { const u = k >= 0.92 ? (((o.userData.bt as number) ?? 0) % 1.6) / 1.6 : -1, v = (u - 0.25) / 0.3;   // mientras está en la boca
        const w = v - ci * 0.14;   // cada miga sale un poco después y cae por su lado, no en fila
        ch.visible = w > 0 && w < 0.7; if (ch.visible) { ch.position.set([-0.05, 0.03, 0.075, -0.015][ci] * (0.5 + 1.6 * w), -0.03 - (0.5 + 0.12 * ci) * w * w, 0.05); ch.scale.setScalar(1 - w); } }
    }
    if (fk > 0 || jolt > 0) {   // en el suelo hasta que lo agarra, o dando un bote con el susto
      o.getWorldPosition(UP_W);
      if (picks && fk > 0) { if (bt0 < GRAB_AT && o.userData.waits) UP_W.copy(o.userData.waits as THREE.Vector3); }   // hasta que lo agarra, en su sitio; después, en la mano, que llega hasta él
      else if (fk > 0 && pickAt && root.userData.heldTrack && o.userData.onTable) UP_W.lerp(pickAt, fk);   // lo coge de la mesa o el mostrador que tiene al lado (n.º 7)
      else { UP_W.y += ((has("cel_look") ? restHeight(o, lay) + 0.01 : PICK_FLOOR_Y) - UP_W.y) * fk; const at = root.userData.floorAt as THREE.Vector3 | undefined; if (at) { UP_W.x += (at.x - UP_W.x) * fk; UP_W.z += (at.z - UP_W.z) * fk; } }   // quieto donde lo va a coger, no debajo de la mano (TrueThings.ts)
      { const sp = (o.userData.spill as number) ?? -1; if (sp >= 0 && !picks && has("cel_look")) { let ar: THREE.Object3D | null = o; while (ar && !ar.userData.armSide) ar = ar.parent; const tr = ar?.parent;   // resbala, sale por los aires y LE ATERRIZA ENCIMA (F-07): en el suelo quedaba detrás de la cabeza o fuera del plano
          if (tr) { tr.updateWorldMatrix(true, false); SPILL_W.set(0, SPILL_ON[0], 0); tr.localToWorld(SPILL_W); const k0 = spillGo(sp); UP_W.x += (SPILL_W.x - UP_W.x) * k0; UP_W.z += (SPILL_W.z - UP_W.z) * k0; UP_W.y = spillY(sp, UP_W.y, Math.max(0, SPILL_W.y) + SPILL_ON[1] + (restHeight(o, lay) + 0.01)); } } }
      UP_W.y += JOLT_UP * jolt; o.userData.floorW = fk > 0 ? UP_W.clone() : undefined; o.position.copy(o.parent!.worldToLocal(UP_W));
    }
  }
  armsBack(root, arms0); thingsTrue(root);
  if (has("grip_fit")) for (const o of list) if (o.visible && o.userData.upright && !o.userData.fed && !(((o.userData.floorK as number) || 0) > 0) && !o.userData.both && !o.userData.using && !o.userData.writing && !o.userData.feeding && o.userData.headRef && !ON_PALM[String(o.userData.propName)]) {   // la mano se cierra sobre lo que lleva (Clasp.ts, 29-12-2026)
    const h = o.parent?.children.find((q) => q.userData.fingers); if (h) clasp(o, h, (o.parent!.parent?.userData.armSide as number) || 1, (m) => OUTSET.has(m), (to) => reachWith(o, o.userData.headRef as THREE.Object3D, to)); }
  for (const o of list) { const at = o.userData.hamAt as number | undefined; if (at === undefined) continue; o.userData.hamAt = undefined; let a: THREE.Object3D | null = o; while (a && !a.userData.rig) a = a.parent; if (a) hammerAt(a.userData.rig as Parameters<typeof hammerAt>[0], at); }   // con el brazo ya a su largo: el martillo, al clavo (F-12)
  const held = list.find((o) => o.visible); if (held && root.userData.heldTrack) { held.getWorldPosition(HELD_AT); heldOn = true; heldObj = held; }
}
/** Dónde está, en el mundo, el objeto que lleva el protagonista (para el plano corto del objeto). */
const asThings = (m: Record<string, THREE.Object3D>) => Object.values(m).forEach((o) => { o.userData.thing = true; });   // los objetos propios de cada protagonista, que no pasan por `uprightProps`
const ownThing = (root: THREE.Object3D): THREE.Object3D | null => { let r: THREE.Object3D | null = null; root.traverseVisible((o) => { if (!r && o.userData.thing) r = o; }); return r; };
const THING_PTS: THREE.Vector3[] = [];   // la cabeza y lo que lleva en la mano, a lo largo del plano corto
export const HELD_AT = new THREE.Vector3(); let heldOn = false, heldEats = false, heldPair = false, heldObj: THREE.Object3D | null = null;
/** Poses cuyo gesto hace SIEMPRE el brazo derecho (actArms): el objeto va en esa mano. Antes se elegía la mano por la pose de reposo y,
 *  comiendo, la hamburguesa se quedaba en la cadera en la otra mano mientras el puño vacío subía a la boca (23-12-2026). */
export const RIGHT_HAND = new Set(["eat", "drink", "phone", "give", "grab", "write", "throw", "thumbs_up", "salute", "punch", "use"]);
const aliasOf = (s: string) => POSE_ALIAS[s] ?? s; setPoseAlias(aliasOf);
/** Si en este plano el cuerpo sostiene sus poses (Keys.ts). No, si se mueve de verdad: andando, montado, empujando o diciendo que sí con la cabeza; y si está cogiendo algo, cuando ya lo tiene. */
const heldAs = (p: Person3D, mute: boolean, moving: boolean): Partial<Person3D> => { if (!has("clean_frame") || moving || p.ride) return {}; const on = (s?: string) => (s && s !== "nod" && s !== "shake_head" && HOLD_POSES.has(aliasOf(s)) && !(aliasOf(s) === "sit" && ((p as { nib?: boolean }).nib || dozes("sit", p.mood, p.prop))) ? (mute ? 0 : 0.3) : undefined); return { hold: on(String(p.pose)), holdFrom: on(p.from), swap: SWAPS.has(aliasOf(String(p.pose))) ? true : undefined, swapFrom: p.from && SWAPS.has(aliasOf(p.from)) ? true : undefined, holdAt: p.newProp && aliasOf(String(p.pose)) === "grab" ? GRAB_AT + 0.95 : undefined }; };   // solo si lo está recogiendo: con el objeto ya en la mano, el plano entero se quedaba en la pose de entrada (27-12-2026)
/** Sin trazos de movimiento en las manos: al andar y correr los brazos se balancean todo el rato, y tumbado, sentado o colgado no se mueven deprisa. */
const TRAIL_OFF = new Set(["walk", "run", "lie", "sit", "hang", "ready", "kneel", "write"]);
/** De qué lado sale el signo de la cara: lejos de la mano que levanta (24-12-2026: el «#@!» le tapaba el dedo con el que señalaba). */
export function signSide(pose: string, fx: number): number { const ps = aliasOf(pose), r = RIG[ps], base = fx > 0.5 ? -1 : 1; if (!r) return base; const R = r[2] > 95, L = r[0] > 95 && ps !== "scream";
  if (R && L) return base * 1.5;   // con los dos brazos en alto, por fuera de la mano
  return R ? (fx >= 0.42 ? -1 : 1.55) : L ? (fx <= 0.58 ? 1 : -1.55) : base; }   // pegado al borde no cabe al otro lado: entonces, más allá de la mano
const isEat = (pose?: string) => (POSE_ALIAS[pose ?? ""] ?? pose) === "eat";
function chew(p: { pose?: string; bt: number; mood?: string }, open0: number) {
  const open = mouthFor(p, open0, POSE_ALIAS[p.pose ?? ""] ?? p.pose);   // reír, gritar, bostezar… con la boca abierta aunque no hable (24-12-2026)
  setGestureMouth(open > open0 + 0.02); if (!isEat(p.pose)) return open;
  const u = (Math.max(0, p.bt) % 1.6) / 1.6; setGestureMouth(u > 0.25);
  return u > 0.55 ? Math.max(open, 0.32 * Math.abs(Math.sin(p.bt * 11))) : u > 0.25 ? Math.max(open, 0.55) : open;   // mano abajo: mastica; mano en la boca: abierta
}
/** EL TROZO QUE SE COME (23-12-2026, vista previa de las patatas en la luna: con el cucurucho en una mano, la otra subía VACÍA a la boca
 *  y «he eats them anyway» no se leía). Al comer de un recipiente, en la mano que sube aparece el trozo: una patata, una palomita,
 *  una galleta, un muslo. Se ve al cogerlo y en la boca; al bajar la mano ya se lo ha comido. */
export const HOT_PROPS = ["coffee", "mug", "soup", "noodles", "mash"], CRUMB_PROPS = ["burger", "hotdog", "taco", "cookie", "drumstick", "fry", "kernel", "pizza_slice", "donut", "sandwich", "cupcake", "steak", "nacho", "cheese"];   // con vapor / con migas al morder
/** 30 mejoras, segunda mitad (24-12-2026). DRINKS: lo que salpica al correr y con lo que se brinda. EAR_AT: dónde queda el móvil al
 *  hablar (medidas de la cabeza; x se pone del lado de la mano). PICK_TABLE_BEND: cuánto se agacha si lo que coge está en una mesa. */
export const DRINKS = new Set(["coffee", "mug", "cup", "water", "soda", "milk", "wine", "beer_mug", "smoothie", "juice", "energy", "cocktail", "baby_bottle", "milk_bottle", "champagne", "tumbler", "glass_water"]), TOAST_S = 0.9;
export const EAR_AT: [number, number, number] = [0.3, 0.2, 0.14], PICK_TABLE_BEND = 0.3, PICK_REACH: [number, number] = [0, 0];   // recoger de una mesa: APAGADO (24-12-2026). En la prueba no reconoció la mesa del comedor y no llegó a verse funcionando; con [0.2, 1.0] se enciende
export const SURF_KINDS = new Set(["table", "counter", "desk"]);
let pickAt: THREE.Vector3 | null = null, pickLow = 1;   // dónde espera el objeto que va a coger (null = en el suelo, a sus pies) y cuánto se agacha
/** Tableros de mesas, mostradores y escritorios del decorado (para recoger de ellos). */
export function surfTops(scene: THREE.Object3D): THREE.Box3[] {
  const out: THREE.Box3[] = [], sz = new THREE.Vector3();
  for (const o of scene.children) if (SURF_KINDS.has(String(o.userData.kind)) && o.visible) { const bx = new THREE.Box3().setFromObject(o); if (bx.isEmpty()) continue; bx.getSize(sz);
    if (bx.max.y > 0.55 && bx.max.y < 1.05 && Math.max(sz.x, sz.z) > 0.6) out.push(bx); }
  return out;
}
export function nearestTop(tops: THREE.Box3[], X: number, Z: number): THREE.Vector3 | null {
  let best: THREE.Vector3 | null = null, bd = Infinity;
  for (const bx of tops) { const cx = Math.max(bx.min.x + 0.12, Math.min(bx.max.x - 0.12, X)), cz = Math.max(bx.min.z + 0.12, Math.min(bx.max.z - 0.12, Z)), d = Math.hypot(cx - X, cz - Z);
    if (d > PICK_REACH[0] && d < PICK_REACH[1] && d < bd) { bd = d; best = new THREE.Vector3(cx, bx.max.y + 0.06, cz); } }
  return best;
}
/** Cuánto se agacha a por él: hasta abajo si es pequeño; menos si es alto (una bolsa de la compra se coge por arriba). */
const bendFor = (root: THREE.Object3D, name: string): number => { let o: THREE.Object3D | null = null; root.traverse((q) => { if (!o && q.userData.propName === name) o = q; }); if (!o || canHoldBoth(name)) return 1; (o as THREE.Object3D).updateWorldMatrix(true, true); return Math.max(0.5, Math.min(1, 1 - 1.1 * (restHeight(o) - 0.15))); };
/** Gestos que solo se entienden de cuerpo entero, también usar lo que llega al suelo (la escoba en un plano medio era un palo). */
const fullBody = (q: { pose?: string; prop?: string }) => { const a = aliasOf(String(q.pose)); return FULL_FIGURE.has(a) || (a === "use" && LOW_TOOLS.has(q.prop ?? "")); };
const spotKind = (p: { pose?: string; prop?: string; gap?: number }) => { const q = aliasOf(String(p.pose)); return !p.prop || (q === "grab" && p.gap !== undefined) ? null : q === "grab" ? "grab" as const : DROP_POSES.has(q) ? "drop" as const : null; };
const HAM_Q = new THREE.Quaternion(), HAM_X = new THREE.Vector3(1, 0, 0), HAMMER_TILT = 1.05;
const swings = (d: unknown) => d === "swing" || d === "close";
const SPILL_W = new THREE.Vector3(), DOOR_TURN = -1.2;
const dropTime = (p: { pose?: string; bt: number }) => (p.pose === "fall" && has("clean_frame") ? spillDrop(p) : undefined);
export const DROP_POSES = new Set(["fall", "lie", "faint"]), DROP_AT = 0.12;   // con estos gestos lo que lleva acaba en el suelo, a su lado
export const HIT_BACK = new Set(["recoil", "fall", "cover", "panic", "scream", "faint"]);   // lo que hace quien recibe el golpe de algo que le lanzan
export const JOLT_POSES = new Set(["recoil", "scream", "panic", "jump", "fall", "faint", "cover"]), JOLT_S = 0.55, JOLT_UP = 0.16, JOLT_TILT = 0.5;   // con qué gestos salta el objeto, cuánto dura, cuánto sube (m) y cuánto se ladea (rad)
export const PIECE: Record<string, string> = { fries: "fry", popcorn: "kernel", cookies: "cookie", sample_tray: "cookie", turkey: "drumstick", ham: "drumstick", bag: "fry", chips: "chip", kibble: "kib", ...Object.fromEntries(Object.entries(DISHES).filter(([, q]) => q.tool !== "hand").map(([n, q]) => [n, q.tool])) };
const IN_FINGERS = ["fry", "kernel", "chip", "kib", "spoon", "fork", "sticks"];   // solo salen al comer
function bite(p: { pose?: string; bt: number; prop?: string; gap?: number }, props: Record<string, THREE.Object3D>, other?: Record<string, THREE.Object3D>) {
  for (const n of IN_FINGERS) { if (props[n]) props[n].visible = false; if (other?.[n]) other[n].visible = false; }
  for (const set of [props, other]) if (set) for (const n of ["fry", "kernel", "cookie", "drumstick", "chip", "kib", "spoon", "fork", "sticks"]) if (set[n]) set[n].userData.fed = false;
  { const g0 = p.prop ? props[p.prop] : undefined, ps0 = POSE_ALIAS[p.pose ?? ""] ?? p.pose;   // al coger, el objeto espera en el suelo y sube con la mano
    for (const q of Object.values(props)) if (q?.userData) { q.userData.floorK = 0; q.userData.jolt = 0; q.userData.earK = 0; q.userData.speakK = 0; q.userData.flipK = 0; q.userData.onTable = false; q.userData.behind = false; q.userData.using = false; q.userData.hammering = q.userData.hamAt = undefined; /* al soltar el martillo, el brazo seguía dando el martillazo en el gesto siguiente (31-12-2026) */ }
    if (g0) { g0.userData.pop = 1; g0.userData.behind = backGrab(p); g0.userData.using = ps0 === "use" && has("cel_look") && !!TOOLS[p.prop!]; g0.userData.raise = ps0 === "cheer" || ps0 === "hands_up" || ps0 === "jump"; g0.userData.hammering = ps0 === "hammer" ? hammerUp(p.bt) : undefined; g0.userData.hamAt = ps0 === "hammer" && has("cel_look") ? p.bt : undefined; const dropAt = ps0 === "fall" && has("clean_frame") ? spillDrop(p) : DROP_AT; g0.userData.spill = DROP_POSES.has(ps0 ?? "") && ps0 !== "lie" ? Math.max(0, p.bt) - dropAt : -1; g0.userData.floorK = ps0 === "grab" ? (p.gap !== undefined || g0.userData.behind ? 0 : pickFloor(p.bt)) : DROP_POSES.has(ps0 ?? "") ? sm01((Math.max(0, p.bt) - dropAt) / 0.22) : 0;   // al caerse o desmayarse, se le cae
      // LO QUE LLEVA REACCIONA (mejora 10 de las 20): con un susto, un grito, un salto o una caída, el objeto da un bote y se ladea; corriendo, se bambolea
      g0.userData.flipK = ps0 === "inspect" ? 0.66 * sm01((Math.max(0, p.bt) - 0.22) / 0.4) : ps0 === "sprinkle" ? 1.06 * sm01(Math.max(0, p.bt) / 0.22) : 0; g0.userData.pour = ps0 === "sprinkle" && p.bt > 0.2;   // mirar por debajo: le da la vuelta
      g0.userData.writing = ps0 === "write"; g0.userData.both = TWO_HANDS.has(p.prop!) && (CARRY_IDLE.has(ps0 ?? "") || ps0 === "give") ? (ps0 === "give" ? 2 : 1) : 0; g0.userData.onTable = ps0 === "grab" && p.gap === undefined && !g0.userData.behind;   // con alguien al lado no lo coge del suelo: se lo quita (Gestures.DUO.grab)
      g0.userData.earK = ps0 === "phone" ? sm01(Math.max(0, p.bt) / 0.3) : 0; g0.userData.speakK = p.prop && SPEAK_PROPS.has(p.prop) && SPEAK_POSES.has(ps0 ?? "") ? sm01(Math.max(0, p.bt) / 0.25) : 0;
      const b = Math.max(0, p.bt); g0.userData.jolt = JOLT_POSES.has(ps0 ?? "") ? (b < JOLT_S ? Math.sin(b / JOLT_S * Math.PI) * (1 - b / JOLT_S) : 0) : 0;
      g0.userData.wob = JOLT_POSES.has(ps0 ?? "") && b < JOLT_S * 1.6 ? Math.sin(b * 26) * (1 - b / (JOLT_S * 1.6)) : ps0 === "run" ? 0.35 * Math.sin(b * 14) : ps0 === "shiver" ? 0.25 * Math.sin(b * 38) : 0; } }
  const fed = has("cel_look") && !!p.prop && isEat(p.pose) && !!eatWay(p.prop) && !!props[p.prop], pc = p.prop && isEat(p.pose) ? (other ?? (fed ? props : undefined))?.[PIECE[p.prop]] : undefined;
  if (p.prop && props[p.prop]) { props[p.prop].userData.feeding = fed; if (fed && pc) TOOL_OF.set(props[p.prop], pc); else TOOL_OF.delete(props[p.prop]); for (const c of props[p.prop].children) for (const r of [c, ...c.children]) if (r.userData.rest) r.visible = !fed; }
  if (fed && pc) { pc.visible = true; pc.userData.fed = true; }   // el viaje del plato a la boca lo hace Eating.eatFrom
  else if (pc) { const u = (Math.max(0, p.bt) % 1.6) / 1.6;
    pc.visible = u < 0.6; pc.userData.sip = false; pc.userData.bt = p.bt; pc.userData.mouthK = u < 0.25 ? u / 0.25 : u < 0.6 ? 1 : 0; }
  const o = p.prop ? props[p.prop] : undefined; if (!o) return;
  if (o.userData.s0 === undefined) o.userData.s0 = o.scale.x;
  const bites = isEat(p.pose) && !fed ? Math.floor(Math.max(0, p.bt) / 1.6 + 0.45) : 0;   // el cuenco no encoge: lo que se come es lo de dentro
  o.scale.setScalar(o.userData.s0 * Math.max(EAT_MIN, 1 - EAT_BITE * bites) * ((o.userData.pop as number) ?? 1));
  const ps = POSE_ALIAS[p.pose ?? ""] ?? p.pose, bt = Math.max(0, p.bt);   // cuánto está el objeto en la boca (mismos tiempos que el brazo)
  const ue = (bt % 1.6) / 1.6, ud = (bt % 2.2) / 2.2;
  o.userData.sip = ps === "drink"; o.userData.bt = bt;
  o.userData.mouthK = p.prop && CONTAINERS.has(p.prop) ? 0 : ps === "eat" ? (ue < 0.25 ? ue / 0.25 : ue < 0.55 ? 1 : ue < 0.75 ? 1 - (ue - 0.55) / 0.2 : 0)
    : ps === "drink" ? (ud < 0.22 ? ud / 0.22 : ud < 0.68 ? 1 : ud < 0.9 ? 1 - (ud - 0.68) / 0.22 : 0) : 0;
  for (const q of Object.values(props)) if (q !== o && q.userData) q.userData.mouthK = 0;
}
/** LA CARA ACOMPAÑA A LA ACCIÓN (23-12-2026, hoja de las 49 poses: con ánimo neutro todas salían con la misma cara, también reír,
 *  gritar o besar). Si el guion no pone ánimo (o pone «neutral»), la pose trae el suyo. Un ánimo escrito en el guion manda siempre. */
export const POSE_MOOD: Record<string, string> = { cheer: "happy", dance: "happy", laugh: "happy", clap: "happy", thumbs_up: "happy", wave: "happy", flex: "smug",
  jump: "happy", hug: "love", kiss: "love", panic: "scared", scream: "scared", recoil: "shock", hide: "scared", shiver: "scared", sneak: "smug", cover: "sad",
  plead: "sad", facepalm: "sad", cross_arms: "angry", punch: "angry", clench: "angry", pull: "angry", think: "confused", shrug: "confused", look: "confused",
  stretch: "bored", lie: "bored", fall: "shock", eat: "happy", drink: "happy", salute: "smug" };
const faceOf = <P extends { mood: string; bt: number; cues?: [number, string][]; pose?: string }>(p: P): P => {
  const base = (!p.mood || p.mood === "neutral") && p.pose ? POSE_MOOD[POSE_ALIAS[p.pose] ?? p.pose] ?? p.mood : p.mood;
  const m = cueMood(p.bt, p.cues, base); return m === p.mood ? p : { ...p, mood: m, mood0: p.mood }; };   // `mood0`: el del guion, que es el que decide la versión del gesto (Attitudes.ts)
export function alive(r: [number, number, number, number, number, number], p: { pose: string; bt: number; fx?: number; cues?: [number, string][] }, t: number, open: number) {
  if (BIG_POSES.includes(p.pose as never) || p.pose === "run" || p.pose === "walk") return r;
  // 20-12-2026 (Luis: «que no repitan el mismo gesto»): gestos al hablar a intervalos irregulares y distintos cada vez (Natural.ts)
  const seed = seedOf(p.fx, t - p.bt), talky = ["talk", "point", "shrug", "plead", "stand", "think", "wave", "cross_arms"].includes(p.pose);
  const beat = talky ? Math.min(1, open * 1.8) : 0, id = idle(t, seed);
  const g = talky && p.pose !== "cross_arms" ? talkGesture(p.bt, seed, 0.35 + 0.65 * Math.min(1, open * 3), p.cues) : [0, 0, 0, 0, 0, 0];
  const out = [r[0] + id[0] + g[0], r[1] + id[1] + 8 * beat + g[1], r[2] + id[2] + 22 * beat + g[2],
    r[3] + id[3] + 30 * beat + g[3], r[4] + 4 * beat * noise(t * 9, seed) + g[4], r[5]] as [number, number, number, number, number, number];
  const c = talky ? cueArms(p.bt, p.cues) : null;   // gesto que entiende la frase (gestures.py): manda sobre el resto mientras dura
  if (c) for (let i = 0; i < 5; i++) out[i] += (c.to[i] + id[i] - out[i]) * Math.max(0, c.e);
  return out;
}
/** Cuerpo vivo: balanceo del peso de un pie a otro, cabeza que asiente al hablar y, al llegar andando, las piernas se asientan en vez de
 *  quedarse rectas de golpe. */
export function settle(p: { pose: string; bt: number; fx?: number; from?: string; listen?: [number, string][] }, t: number, open: number, body: THREE.Object3D, head: THREE.Object3D, L?: Leg, R?: Leg) {
  head.userData.quick = 0; if (BIG_POSES.includes(p.pose as never) || p.pose === "run" || p.pose === "walk") return;
  const seed = seedOf(p.fx, t - p.bt);
  body.rotation.z += 0.02 * noise(t * 0.6, seed + 40);   // el peso pasa de un pie a otro sin ritmo fijo
  // asiente en los golpes de la frase, no en bucle; y si escucha, en los golpes de la frase del otro. `quick`: lo que es cabezada y no postura, que Gestures.chinUp no recorta (las dejaba en la mitad, 26-12-2026)
  const nod = headNod(p.bt, seed, Math.min(1, open * 1.6)) + (open < 0.05 ? listenNod(p.bt, p.listen) : 0); head.rotation.x += nod; head.userData.quick = nod;
  head.rotation.z += headTilt(p.bt, seed);
  const pd = p as { dist?: number; heading?: number };
  if (L && R && (p.from === "walk" || p.from === "run") && p.bt < 0.4 && pd.dist !== undefined && !(p as { came?: boolean }).came) {   // con la pantalla de serie lo lleva Body.blended, el cuerpo entero
    // 21-12-2026: al llegar ya no salta de la zancada a «de pie» en un fotograma; parte de la zancada en que iba (misma distancia) y se
    // junta en 0,4 s con el cuerpo girando de su rumbo a la postura de quieto
    const run = p.from === "run", w = (() => { const u = p.bt / 0.4; return u * u * (3 - 2 * u); })();
    const rest = [L.hip.rotation.x, R.hip.rotation.x, L.knee.rotation.x, R.knee.rotation.x, body.position.y, body.rotation.y];
    const st = stepOf({ ...p, pose: p.from }), gy = gaitLegs(L, R, cycleOf(pd, t, run, st), run, body.parent?.scale.x ?? 1, (p as { gaitK?: number }).gaitK ?? true, st);
    const g = [L.hip.rotation.x, R.hip.rotation.x, L.knee.rotation.x, R.knee.rotation.x];
    const mix = (x: number, y: number) => x + (y - x) * w;
    L.hip.rotation.x = mix(g[0], rest[0]); R.hip.rotation.x = mix(g[1], rest[1]); L.knee.rotation.x = mix(g[2], rest[2]); R.knee.rotation.x = mix(g[3], rest[3]);
    for (const lg of [L, R]) { lg.hip.rotation.y = 0; flatFoot(lg.knee, -(lg.hip.rotation.x + lg.knee.rotation.x), lg.hip.position.y + lg.knee.position.y); }
    body.position.y = mix(gy, rest[4]);
    if (pd.heading !== undefined) body.rotation.y = mix(cheat3q(pd.heading), rest[5]);
    body.rotation.x += (run ? 0.28 : 0.06) * (1 - w);   // la inclinación de la carrera se endereza, no de golpe
  }
}
/** Al andar o correr, el cuerpo se gira 3/4 hacia la cámara (como en los dibujos: se le ve la cara aunque cruce de lado). De espaldas no se toca. */
/** Giro para mirar al otro personaje sin dar la espalda a la cámara (19-12-2026): si el otro estaba un poco más atrás o más delante,
 *  el atan2 daba hasta ±1,5 rad y el acompañante (Gary, la familia, el reparto) salía de espaldas. Como mucho 3/4 (±0,65 rad). */
/** LA CARA, HACIA EL PÚBLICO (Luis, 23-12-2026 00:31: «se le ve como una doble cara… pasa en vídeos y en más personajes»). La cara es
 *  una calcomanía plana sobre la cabeza: con la cabeza muy girada (cuerpo 3/4 hacia el otro + gesto + estar a un lado del plano, ~55°
 *  de la cámara) el ojo y la boca del lado lejano llegan al borde y sus trazos negros corren pegados al contorno: se lee una segunda
 *  cara dentro de la primera. Como en los dibujos animados, el cuerpo se gira y la cabeza «hace trampa» hacia la cámara: la cara nunca
 *  queda a más de FACE_CAM.max rad de la cámara (el cuello corrige como mucho FACE_CAM.neck). De espaldas a propósito no se toca.
 *  Es idempotente: fija el giro de la cabeza, no lo acumula. */
export const FACE_CAM = { max: 0.42, neck: 0.75, away: 1.7 };
/** Dónde tiene la boca en este fotograma (en el mundo). */
export function mouthOf(root: THREE.Object3D): { x: number; y: number; z: number } | null {
  let h: THREE.Object3D | null = null; root.traverse((o) => { if (!h && o.userData.head) h = o; }); if (!h) return null;
  root.updateMatrixWorld(true); const v = (h as THREE.Object3D).localToWorld(new THREE.Vector3(0, 0.17, 0.3)); return { x: v.x, y: v.y, z: v.z };
}
export function cheatToCamera(root: THREE.Object3D, cam: THREE.Camera) {
  let head: THREE.Object3D | null = null;
  root.traverse((o) => { if (!head && o.userData.head) head = o; });
  const h = head as THREE.Object3D | null;
  if (!h || !h.parent || !root.visible) return;
  root.updateWorldMatrix(true, true);
  const hp = h.getWorldPosition(new THREE.Vector3());
  const yawOf = (v: THREE.Vector3) => Math.atan2(v.x, v.z);
  const toCam = yawOf(new THREE.Vector3(cam.position.x - hp.x, 0, cam.position.z - hp.z));
  const par = yawOf(new THREE.Vector3(0, 0, 1).transformDirection(h.parent.matrixWorld));
  let rel = par - toCam; rel = Math.atan2(Math.sin(rel), Math.cos(rel));   // giro del cuerpo respecto a la cámara
  if (Math.abs(rel) > FACE_CAM.away) return;
  const sway = h.userData.sway as [number, number] | undefined;   // negar con la cabeza (Body.yesNo): el vaivén entero cabe dentro de lo que se puede girar, con el centro más hacia el público (al acompañante, girado hacia el otro, el tope se lo comía)
  if (sway) { const lim = Math.max(0, FACE_CAM.max - sway[1]), mid = Math.max(-lim, Math.min(lim, rel + h.rotation.y - sway[0])); h.rotation.y = Math.max(-FACE_CAM.neck, Math.min(FACE_CAM.neck, mid + sway[0] - rel)); (root.userData.regrip as (() => void) | undefined)?.(); return; }
  const face = rel + h.rotation.y;
  if (Math.abs(face) <= FACE_CAM.max) return;
  const want = Math.sign(face) * FACE_CAM.max - rel;
  h.rotation.y = Math.max(-FACE_CAM.neck, Math.min(FACE_CAM.neck, want));
  (root.userData.regrip as (() => void) | undefined)?.();   // las manos que van en la cara, detrás de ella (Body.ts)
}
export function faceTurn(dx: number, dz: number) { const a = Math.atan2(dx, Math.max(0.6, Math.abs(dz))); return Math.max(-0.65, Math.min(0.65, 0.75 * a)); }
/** Brazos relajados (21-12-2026, Luis: «mejorar la forma de los movimientos y cómo se ven los personajes»): el rig es de plano frontal y,
 *  con el brazo abajo, colgaba recto como un palo. Un brazo de verdad en reposo dobla el codo hacia delante (~17°) y adelanta un poco la
 *  mano; cuanto más levantado de lado está el brazo, menos (a 90° ya nada). Solo con los ángulos de RIG; los gestos hacia delante
 *  (actArms) ponen los suyos después. */
export function relaxArms(LA: { sh: THREE.Object3D; el: THREE.Object3D }, RA: { sh: THREE.Object3D; el: THREE.Object3D }, r: number[], kk = 1) {
  const f = (a: number) => Math.max(0, 1 - Math.abs(a * kk) / 90);
  const l = f(r[0]), rr = f(r[2]);
  LA.sh.rotation.x = -0.07 * l; LA.el.rotation.x = -0.3 * l * Math.max(0.4, f(r[1]));
  RA.sh.rotation.x = -0.07 * rr; RA.el.rotation.x = -0.3 * rr * Math.max(0.4, f(r[3]));
}
/** Cuerpo de los protagonistas (`hero_body`, propuesta 21-12-2026): zapato redondo con suela y manos un 22 % más grandes, como `body_v2`. */
function roundShoe(k: Kit, knee: THREE.Group, color: number, bottom: number, z: number, r = 0.072, len = 0.17) {   // `bottom` = suela a la misma altura que el zapato de antes
  const sole = bottom + 0.0125, y = sole - 0.004 + 0.74 * r;
  const sh = k.mesh(new THREE.CapsuleGeometry(r, len, 6, 12), color, 0, y, z, 0.03, knee); sh.rotation.x = Math.PI / 2; sh.scale.set(1.12, 1, 0.74);
  k.box(0.16, 0.025, len + 2 * r - 0.01, A_shade(color), 0, sole, z, 0.01, knee);
}
const hipPiece = (m: THREE.Mesh) => { m.castShadow = true; m.userData.pelvis = true; return m; };
/** ¿Queda su cabeza entera fuera del cuadro? Entonces no sale nada de él: un brazo sin dueño no se entiende. */
export function outOfShot(c: THREE.Camera, w: { X: number; Z: number }): boolean { const a = new THREE.Vector3(w.X, 1.5, w.Z).project(c).x, r = Math.abs(new THREE.Vector3(w.X + 0.36, 1.5, w.Z).project(c).x - a); return Math.abs(a) - r > 1; }
/** Pierna de dibujo (Limbs.ts, 24-12-2026): un tubo de la cadera al tobillo que se curva por la rodilla, con su dobladillo si es pantalón. */
function hoseLeg(k: Kit, hip: THREE.Group, L1: number, L2: number, color: number, r: [number, number, number], hem: boolean, shoe: (knee: THREE.Group) => void): { hip: THREE.Group; knee: THREE.Group } {
  const knee = k.group(0, -L1, 0, hip), W = L1 + L2;
  limb(k, hip, knee, null, L1, L2, color, rings([...ballTop(r[0], 0.6), [0, r[0]], [L1 * 0.55, (r[0] + r[1]) / 2 + 0.003], [L1, r[1]], [L1 + L2 * 0.5, (r[1] + r[2]) / 2], ...(hem ? [[W - 0.045, r[2]], [W - 0.042, r[2] + 0.007], [W - 0.004, r[2] + 0.008], [W, r[2] * 0.6]] : [[W - 0.02, r[2]], [W, r[2] * 0.7]]) as [number, number][]]), { sides: has("clean_frame") ? 26 : 16, soft: 0.5, cloth: hem ? "leg" : undefined });
  shoe(knee); return { hip, knee };
}
/** Manos un 22 % más grandes y brazos con más volumen (manga y antebrazo más gruesos, mismo largo). `n` = piezas de manga del hombro. */
function bigHands(arms: { sh?: THREE.Object3D; el?: THREE.Object3D; hand?: THREE.Object3D }[], f = 1.22, thick = 1.2, n = 1) {
  arms.forEach((A) => { const h = A.hand; if (h) { h.scale.multiplyScalar(f); const r = HAND_RIG.get(h); if (r) { r.sx *= f; r.sy *= f; r.sz *= f; } }
    const tubes = A.sh?.children.filter((c) => c.userData.limb) ?? []; if (tubes.length) { tubes.forEach((m) => { m.userData.thick = 1.12; }); return; }   // brazo de una pieza (Limbs.ts): engorda el tubo, no se estira
    A.sh?.children.slice(0, n).forEach((m) => { if ((m as THREE.Mesh).isMesh) { m.scale.x *= thick; m.scale.z *= thick; } });
    const fa = A.el?.children[0]; if (fa && (fa as THREE.Mesh).isMesh) { fa.scale.x *= thick; fa.scale.z *= thick; } });
}
/** Torso con forma (body_v2, 21-12-2026): pecho más ancho que la cintura y hombros redondeados, en vez de una píldora recta. Perfil de
 *  revolución de y = 0 (cinturón) a 0,76; `fem` estrecha la cintura. Con `k` se alarga (capas de ropa más largas). */
const TORSO = new Map<string, THREE.BufferGeometry>();
const torsoProfile = (fem: boolean): [number, number][] => { const w = fem ? 0.9 : 1; return [[0.001, 0], [0.175, 0.005], [0.185, 0.06], [0.18 * w, 0.2], [0.19 * (fem ? 0.95 : 1), 0.34], [0.208, 0.48], [0.21, 0.56], [0.19, 0.64], [0.14, 0.71], [0.07, 0.75], [0.001, 0.76]]; };
export function torsoShape(fem: boolean, k = 1) {
  const key = `${fem}|${k.toFixed(3)}`; const hit = TORSO.get(key); if (hit) return hit;
  const prof = torsoProfile(fem);
  const g = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y * k + (1 - k) * 0.38)), 24); g.computeVertexNormals();
  TORSO.set(key, g); return g;
}
/** Cinturón que abraza la cintura (21-12-2026, Luis: «los cinturones se ven rarísimos, sobresalen del cuerpo»): antes era una caja plana más
 *  ancha y más honda que el tronco, como una bandeja alrededor de la cintura. Ahora es un aro elíptico 4–6 mm más grande que el cuerpo a esa
 *  altura (rx, rz = radios del tronco en la cintura), con la hebilla pegada delante. */
export function waistBelt(k: { mesh: (g: THREE.BufferGeometry, c: number, x: number, y: number, z: number, line?: number, parent?: THREE.Object3D) => THREE.Mesh; box: (w: number, h: number, d: number, c: number, x: number, y: number, z: number, r?: number, p?: THREE.Object3D) => THREE.Mesh },
  torso: THREE.Object3D, rx: number, rz: number, y: number, color: number, h = 0.06, buckle = 0xd8b23a) {
  const ring = k.mesh(new THREE.CylinderGeometry(1, 1, h, 32), color, 0, y, 0, 0.02, torso); const out = has("cel_look") ? 0.014 : 0.005; ring.scale.set(rx + out, 1, rz + out);   /* con el acabado de serie, un poco más salido: a ras de la tela la línea salía a mordiscos */
  if (buckle >= 0) k.box(0.075, h + 0.012, 0.02, buckle, 0, y, rz + out + 0.005, 0.008, torso);
  return ring;
}
export { flatFoot } from "./Feet";
/** Piernas que PISAN (21-12-2026, Luis: «se mueve el suelo debajo… falso movimiento»; ciclo rehecho el 24-12-2026): ver Gait.ts.
 *  Devuelve body.position.y. Mide con tools/foot_skate.mjs. */
export { WALK_K } from "./Gait";
export const gaitLegs = (L: Leg, R: Leg, cyc: number, run: boolean, scale: number, travel: boolean | number, st?: Step) => gait(L, R, cyc, run, scale, travel, flatFoot, st);
/** Piernas en la dirección en que anda (21-12-2026, Luis: «falso movimiento»): el cuerpo va girado 3/4 hacia la cámara (`cheat3q`) pero
 *  avanza hacia `heading`; si las piernas balanceaban en la dirección del cuerpo, cada pisada resbalaba de lado (hasta 29° de desvío).
 *  Las caderas giran lo que falta (orden YXZ: primero el giro, luego el balanceo) y los pies pisan en la línea del recorrido. */
export function legsToTravel(lh: THREE.Object3D, rh: THREE.Object3D, p: { heading?: number; dist?: number; tread?: number }) {
  const tw = p.tread !== undefined /* en los planos puestos a mano lo dice el camino (KitSets.play) */ ? p.tread : p.heading !== undefined && p.dist !== undefined ? Math.atan2(Math.sin(p.heading), Math.cos(p.heading)) - cheat3q(p.heading) : 0;
  lh.rotation.order = rh.rotation.order = "YXZ"; lh.rotation.y = rh.rotation.y = tw;
}
export function cheat3q(h: number) { const a = Math.atan2(Math.sin(h), Math.cos(h)); return Math.abs(a) < 1.75 ? a * 0.68 : a; }
/** Brazos del baile (19-12-2026): tres coreografías que se turnan cada 2 s (brazos alternos, «disco» y manos arriba), fundidas 0,3 s. */
export const DANCE_SPIN_S = 3.2;   // s entre vuelta y vuelta del baile
function danceArms(t: number, sd = 0): [number, number, number, number, number, number] {
  const b = t * 7.5, rou = (k: number): number[] => k === 0 ? [95 + 55 * Math.sin(b), 70, 95 - 55 * Math.sin(b), 70, 9 * Math.sin(b)]
    : k === 1 ? [100 + 62 * Math.sin(b * 0.5), 12, 100 - 62 * Math.sin(b * 0.5), 12, -10 * Math.sin(b * 0.5)]
    : [150, 45 + 35 * Math.sin(b), 150, 45 - 35 * Math.sin(b), 7 * Math.sin(b)];
  // la coreografía siguiente se elige al azar (nunca la misma dos veces seguidas), no en el orden fijo 0-1-2
  const pick = (s: number): number => { const a = Math.floor(hash(sd, s) * 3); return s > 0 && a === pick0(s - 1) ? (a + 1) % 3 : a; }, pick0 = (s: number) => Math.floor(hash(sd, s) * 3);
  const seg = Math.floor(t / 2), u = t / 2 - seg, A = rou(pick(seg)), B = rou(pick(seg + 1)), w = u > 0.85 ? (u - 0.85) / 0.15 : 0, ws = w * w * (3 - 2 * w);
  const r = A.map((v, i) => v + (B[i] - v) * ws); return [r[0], r[1], r[2], r[3], r[4], 0];
}
/** Brazos del salto: atrás al coger impulso, arriba en el aire y abiertos al caer (mismo ciclo de 1 s que las piernas). */
function jumpArms(bt: number): [number, number, number, number, number, number] {
  const u = (Math.max(0, bt) % 1.0);
  if (u < 0.18) { const c = Math.sin((u / 0.18) * Math.PI * 0.5); return [20 - 12 * c, 10, 20 - 12 * c, 10, 8 * c, 0]; }
  if (u < 0.78) { const a = (u - 0.18) / 0.6, up = Math.min(1, a / 0.25); return [8 + 160 * up, 10, 8 + 160 * up, 10, -12 * up, 0]; }
  const c = (u - 0.78) / 0.22, d = c * c * (3 - 2 * c), k = Math.sin(c * Math.PI); return [168 - 148 * d, 10 + 34 * k, 168 - 148 * d, 10 + 34 * k, -12 + 12 * d + 9 * k, 0];   // y acaba donde empieza el salto siguiente (27-12-2026): entre bote y bote los brazos daban un tirón de 60 cm
}
function rigBase(p0: { pose: string; bt: number; fx?: number }, t0: number): [number, number, number, number, number, number] {
  const p = POSE_ALIAS[p0.pose] ? { ...p0, pose: POSE_ALIAS[p0.pose] } : p0;
  // bucles con vida (20-12-2026): cada repetición a un ritmo y con una fuerza algo distintos, y distintos entre personajes
  const sd = seedOf(p0.fx, t0 - p0.bt), t = warp(t0, sd), k = swell(t0, sd);
  if (p.pose === "dance") return danceArms(t, sd);
  if (p0.bt < 8) {   // gestos que antes eran una foto fija (19-12-2026, Luis: «sigue mejorando cómo se mueven»); bt 9 = pose de la que viene
    const w = Math.min(1, Math.max(0, p.bt) / 0.3);   // entra suave desde la pose anterior
    if (p.pose === "panic") { const f = t * 13; return [140 + 28 * k * Math.sin(f), 30 + 30 * Math.sin(f + 1.1 + noise(t0, sd)), 140 + 28 * k * Math.sin(f + Math.PI + 0.6 * noise(t0 * 0.7, sd + 3)), 30 + 30 * Math.sin(f + 2.3), 9 * Math.sin(t * 8), 6]; }   // brazos agitándose sin control
    if (p.pose === "wave") return [8 + 6 * noise(t0 * 0.5, sd), 10, 140 + 10 * noise(t0 * 0.4, sd + 1), -42 + 40 * k * Math.sin(t * 9) * w, 4 * Math.sin(t * 4.5), 0];   // la mano va y viene de verdad
    if (p.pose === "cheer") { const s2 = Math.abs(Math.sin(t * 6.2)), s3 = Math.abs(Math.sin(t * 6.2 + 0.5 + 0.8 * noise(t0 * 0.5, sd + 5)));   // los dos puños no van siempre a la vez
      return [142 + 24 * k * s2, 8 + 34 * (1 - s2), 142 + 24 * k * s3, 8 + 34 * (1 - s3), -8 - 4 * s2, 0]; }   // puños que bombean
    if (p.pose === "shrug") { const u = (Math.max(0, warp(p.bt, sd)) % 1.7) / 1.7, e = u < 0.18 ? u / 0.18 : u < 0.62 ? 1 : u < 0.8 ? 1 - (u - 0.62) / 0.18 : 0, ee = e * e * (3 - 2 * e);
      const lop = 0.75 + 0.25 * Math.max(0, noise(p.bt * 0.6, sd + 7));   // a veces un hombro más que el otro
      return [42 + 26 * ee * k, 100 + 18 * ee, 42 + 26 * ee * lop, 100 + 18 * ee, 4 + 10 * ee, 0]; }   // sube hombros y palmas, cabeza ladeada, y vuelve
  }
  if (p.pose === "jump" && p0.bt < 8) return jumpArms(p.bt);
  if (p.pose === "sit") return [18, 62, 18, 62, 0, 0];
  if (p.pose === "stand_up") { const e = Math.min(1, Math.max(0, p.bt / 0.7)); return [18 - 10 * e, 62 - 52 * e, 18 - 10 * e, 62 - 52 * e, 0, 0]; }
  if (p.pose === "drink") {
    const u = (Math.max(0, p.bt) % 2.2) / 2.2, up = u < 0.22 ? u / 0.22 : u < 0.68 ? 1 : u < 0.9 ? 1 - (u - 0.68) / 0.22 : 0, e = up * up * (3 - 2 * up);
    return [10, 14, 12, 16, -18 * e, 0];   // el brazo lo lleva a la boca actArms; aquí la cabeza atrás
  }
  if (p.pose === "open_door") { const e = Math.min(1, Math.max(0, p.bt / 0.45)); return [8, 12, 12, 14, -4 * e, 0]; }
  return RIG[p.pose] ?? RIG.stand;
}
type Leg = { hip: THREE.Object3D; knee: THREE.Object3D };
export const SIT_DROP = 0.3;   // cuánto baja la cadera al sentarse (medidas de los personajes antes de escalarlos a 1,8 m)
/** El giro extra de los gestos hacia delante (dar, coger, abrazar, tirar…: el cuerpo se pone 3/4 para que se lean) va hacia donde ya
 *  mira el personaje y nunca pasa de 0,95 rad (21-12-2026): el acompañante girado hacia Earl (faceTurn −0,65) sumaba −0,75 y enseñaba
 *  la nuca a la cámara en toda la frase. Solo se pone un tope (el giro sigue siendo el mismo); antes forzarlo hacia donde miraba ponía de
 *  espaldas al que miraba al otro lado (Earl con «flex» en el botón rojo). */
let LIE_ACROSS = false;
export const setLieAcross = (v: boolean) => { LIE_ACROSS = v; };
function bigPose(pose0: string, bt: number, t: number, body: THREE.Object3D, torso: THREE.Object3D, L: Leg, R: Leg, X = 0) {
  const y0 = body.rotation.y; bigPoseInner(pose0, bt, t, body, torso, L, R, X);
  const d = body.rotation.y - y0, pose = POSE_ALIAS[pose0] ?? pose0;
  if (d !== 0 && pose !== "spin") body.rotation.y = Math.max(-0.95, Math.min(0.95, y0 + d));   // tope: nunca de espaldas
}
function bigPoseInner(pose0: string, bt: number, t: number, body: THREE.Object3D, torso: THREE.Object3D, L: Leg, R: Leg, X = 0) {
  body.rotation.x = 0; body.rotation.z = 0; torso.rotation.y = 0; torso.rotation.z = 0; body.position.x = 0;   // el paso lateral del baile no se queda puesto al cambiar de pose
  for (const lg of [L, R]) if (lg.knee.userData.foot) flatFoot(lg.knee, 0, 0);   // el pie vuelve a su sitio al dejar de andar
  const pose = POSE_ALIAS[pose0] ?? pose0, e = spring(Math.max(0, bt) + 0.06), ez = Math.min(1, Math.max(0, bt / 0.35));
  switch (pose) {   // cuerpo y piernas de los movimientos nuevos (19-12-2026)
    case "lie": {   // tumbado boca arriba (desmayarse, dormir, «muerto»): cae hacia atrás y respira
      const k = ez * ez * (3 - 2 * ez);
      // TUMBADO DE LADO A LA CÁMARA (23-12-2026, vista previa del vídeo de la suegra: «I sleep on the porch» era un bulto visto desde los
      // pies, con la cabeza al fondo). En el suelo cae de costado y queda atravesado en la pantalla, con la cara hacia el público. En la
      // cama y en volandas sigue boca arriba (LIE_ACROSS lo decide Toon3D).
      if (LIE_ACROSS) { body.rotation.z = 1.48 * k; body.position.y = 0.3 * k + 0.004 * Math.sin(t * 2); body.position.x = 0.8 * k; L.hip.rotation.x = -0.25 * k; R.hip.rotation.x = 0.15 * k; L.knee.rotation.x = 0.5 * k; return; }
      body.rotation.x = -1.5 * k; body.position.y = 0.17 * k + 0.004 * Math.sin(t * 2); L.hip.rotation.x = R.hip.rotation.x = -0.05 * k; return; }
    case "hang": body.position.y = 0.22 * e + 0.02 * Math.sin(t * 1.9); body.rotation.z = 0.07 * Math.sin(t * 1.9);
      L.hip.rotation.x = 0.18 * Math.sin(t * 1.9 + 0.5); R.hip.rotation.x = 0.18 * Math.sin(t * 1.9 + 1.5); L.knee.rotation.x = R.knee.rotation.x = 0.25; return;
    case "clench": {   // aguantarse (21-12-2026): rodillas juntas, un poco agachado, de puntillas a ratos y temblando de arriba abajo
      const sq = Math.max(0, Math.sin(bt * 5.3)) ** 3, k2 = e * (1 - 0.6 * sq);
      L.hip.rotation.set(-0.16 * k2, 0, 0.13 * e); R.hip.rotation.set(-0.16 * k2, 0, -0.13 * e); L.knee.rotation.x = R.knee.rotation.x = 0.3 * k2;
      body.position.y = -0.03 * k2 + 0.035 * sq + 0.006 * Math.sin(bt * 41); torso.rotation.x = 0.1 * e; torso.rotation.z = 0.02 * Math.sin(bt * 33); return; }
    case "hide": body.position.y = -0.4 * e; L.hip.rotation.x = R.hip.rotation.x = -1.25 * e; L.knee.rotation.x = R.knee.rotation.x = 2.0 * e;
      torso.rotation.x = 0.35 * e; torso.rotation.z = 0.012 * Math.sin(t * 50); return;
    // de puntillas (23-12-2026): de medio perfil, agachado, con la rodilla arriba en cada paso largo y el cuerpo que se hunde al pisar
    case "sneak": { const c = Math.sin(Math.max(0, bt) * SNEAK_W), up = Math.abs(c); body.rotation.y += -0.62 * e; body.position.y = (-0.068 + 0.05 * up) * e; /* con −0,13 las suelas iban de 5 a 9 cm bajo el suelo (31-12-2026) */ torso.rotation.x = 0.26 * e;
      L.hip.rotation.x = -0.3 - 1.0 * Math.max(0, c); R.hip.rotation.x = -0.3 - 1.0 * Math.max(0, -c); L.knee.rotation.x = 0.5 + 1.25 * Math.max(0, c); R.knee.rotation.x = 0.5 + 1.25 * Math.max(0, -c); return; }
    case "spin": {   // 24-12-2026: giraba sin parar y el cambio de gesto lo pillaba de espaldas. Dos vueltas con impulso, acaba de frente y se tambalea
      const { yaw, dip, dizzy } = spinAt(bt); body.rotation.y += yaw; body.position.y = -0.07 * dip + 0.03 * Math.abs(Math.sin(yaw)); L.knee.rotation.x = R.knee.rotation.x = 0.75 * dip; L.hip.rotation.x = R.hip.rotation.x = -0.375 * dip;
      torso.rotation.z = 0.16 * dizzy; torso.rotation.x = 0.06 * Math.abs(dizzy); return; }
    case "bow": { const c = bt % 2.6, sm = (u: number) => { const v = Math.min(1, Math.max(0, u)); return v * v * (3 - 2 * v); };
      // 21-12-2026: se inclina y vuelve a subir (antes se quedaba doblado todo el beat y no se le veía la cara); repite cada 2,6 s
      const k = c < 0.35 ? sm(c / 0.35) : c < 0.9 ? 1 : sm(1 - (c - 0.9) / 0.4);
      torso.rotation.x = 0.75 * (bt < 0.35 ? e : k); return; }
    case "use": { const [rx, ry, rz, r] = toolBody(pickProp, bt); torso.rotation.set(rx * e, ry * e, rz * e); body.position.y = -0.2 * r * e; for (const lg of [L, R]) { lg.hip.rotation.x = -0.75 * r * e; lg.knee.rotation.x = 1.3 * r * e; } return; }
    case "grab": { if (pickHid) { const [hid, w] = backTimes(Math.max(0, bt)); torso.rotation.y = 0.42 * hid - 0.14 * w; torso.rotation.x = 0.06 * hid - 0.05 * w; torso.rotation.z = -0.07 * hid; body.position.y = -0.03 * hid + 0.03 * Math.max(0, w - 0.9); return; }
      if (!pickProp) return; const r = pickBend(bt);   // se agacha a por el objeto: tronco hacia delante y rodillas flexionadas
      torso.rotation.x = 0.85 * r; body.position.y = -0.2 * r; for (const lg of [L, R]) { lg.hip.rotation.x = -0.75 * r; lg.knee.rotation.x = 1.3 * r; } return; }
    case "kiss": torso.rotation.x = 0.1 * e; body.position.y = 0.04 * e; return;   // 0,28 escondía la cara bajo la gorra (23-12-2026)
    case "pull": body.rotation.y += -0.75 * e; body.rotation.x = -0.28 * e; torso.rotation.z = 0.02 * Math.sin(t * 30); L.hip.rotation.x = -0.55 * e; L.knee.rotation.x = 0.3 * e; R.hip.rotation.x = 0.35 * e; return;
    // 21-12-2026 (Luis: «se mueven sin estar haciendo nada»): los temblores van en el tronco (torso), no en el cuerpo entero: los pies no resbalan
    case "shiver": body.rotation.y += -0.35 * e; torso.rotation.z = 0.016 * Math.sin(t * 55); torso.rotation.x = 0.1; L.knee.rotation.x = R.knee.rotation.x = 0.12; return;
    case "scream": torso.rotation.x = -0.16 * e; body.position.y = bt < 0.25 ? 0.08 * Math.sin((bt / 0.25) * Math.PI) : 0; torso.rotation.z = 0.009 * Math.sin(t * 40); return;
    case "stretch": torso.rotation.x = -0.14 * e; body.position.y = 0.03 * e; return;
    case "flex": body.position.y = 0.02 * Math.abs(Math.sin(t * 4)); torso.rotation.y = 0.12 * Math.sin(t * 2); return;
    case "punch": { const c = (Math.max(0, bt) * 3.2) % 1, jab = c < 0.25 ? c / 0.25 : 1 - (c - 0.25) / 0.75; body.rotation.y += -0.8 * e; torso.rotation.y = -0.35 * jab; L.hip.rotation.x = -0.25; R.hip.rotation.x = 0.2; return; }
    // brazos hacia delante: de frente no se leen (apuntan a la cámara) → el cuerpo se gira 3/4 y el gesto se ve de perfil
    case "eat": body.rotation.y += (has("cel_look") && pickProp && CONTAINERS.has(pickProp) ? -0.16 : -0.75) * e; return;   // del plato, casi de frente: de lado, el brazo que lleva la cuchara lo tapaba todo (25-12-2026)
    case "give": case "grab": case "write": body.rotation.y += -0.75 * e; return;   // con alguien al lado, Gestures.DUO lo gira hacia él
    case "panic": { const f = t * 13; body.position.y = 0.035 * Math.abs(Math.sin(f)); torso.rotation.z = 0.02 * Math.sin(t * 37); body.rotation.z = 0.05 * Math.sin(t * 6.5);
      L.hip.rotation.x = -0.45 * Math.max(0, Math.sin(f)); R.hip.rotation.x = -0.45 * Math.max(0, -Math.sin(f)); L.knee.rotation.x = 0.8 * Math.max(0, Math.sin(f)); R.knee.rotation.x = 0.8 * Math.max(0, -Math.sin(f)); return; }   // patalea en el sitio
    case "cheer": { const s2 = Math.abs(Math.sin(Math.max(0, bt) * HOP_W)), dn = (1 - s2) * (1 - s2);   // salta de verdad (24-12-2026): despega, y al caer flexiona; antes subía 4 cm con las piernas tiesas
      body.position.y = 0.13 * s2 - 0.055 * dn; L.knee.rotation.x = R.knee.rotation.x = 0.8 * dn + 0.25 * s2; L.hip.rotation.x = R.hip.rotation.x = -0.4 * dn - 0.06 * s2; torso.rotation.x = 0.1 * dn - 0.08 * s2; return; }
    case "shrug": { const u = (Math.max(0, bt) % 1.7) / 1.7, e2 = u < 0.18 ? u / 0.18 : u < 0.62 ? 1 : u < 0.8 ? 1 - (u - 0.62) / 0.18 : 0; body.position.y = 0.025 * e2; torso.rotation.x = -0.04 * e2; return; }
    case "work": case "hammer": body.rotation.y += (pose === "work" ? 0.95 : 0.62) * e; torso.rotation.x = 0.13 * e; return;   // hacia la mesa de su derecha (25-12-2026)
    case "sprinkle": body.rotation.y += -0.3 * e; return;
    case "inspect": body.rotation.y += 0.12 * e; torso.rotation.x = -0.08 * e; return;
    case "zip": torso.rotation.x = 0.13 * e; torso.rotation.z = 0.055 * Math.sin(bt * 16.7) * e; body.rotation.y += 0.05 * Math.sin(bt * 11) * e; return;   // a tirones con la cremallera
    case "finger_pull": body.rotation.y += 0.45 * e; torso.rotation.x = -0.05 * e * Math.min(1, Math.max(0, (bt - 0.35) / 0.4)); return;
    case "phone": case "clap": case "cover": body.rotation.y += -0.4 * e; return;
    case "laugh": { const k = Math.abs(Math.sin(t * 15)); torso.rotation.x = (-0.16 - 0.07 * k) * e;   // se echa atrás a carcajadas
      body.position.y = 0.018 * k; L.knee.rotation.x = R.knee.rotation.x = 0.08 * (1 - k); return; }
    case "facepalm": body.rotation.y += -0.3 * e; torso.rotation.x = 0.14 * e; torso.rotation.y = 0.06 * Math.sin(t * 2.4) * e; return;   // se dobla un poco y niega
    case "think": body.rotation.y += -0.35 * e; torso.rotation.x = -0.04 * e; body.position.y = 0.006 * Math.sin(t * 1.6); return;
    case "plead": body.rotation.y += -0.3 * e; torso.rotation.x = 0.12 * e + 0.025 * Math.sin(bt * 13); body.position.y = -0.03 * e; L.knee.rotation.x = R.knee.rotation.x = 0.2 * e; return;   // encorvado, rodillas flojas
    case "recoil": { const k = Math.min(1, Math.max(0, bt) / 0.18); torso.rotation.x = -0.2 * k; body.position.y = 0.02 * Math.sin(Math.min(1, bt / 0.25) * Math.PI); L.hip.rotation.x = 0.25 * k; L.knee.rotation.x = 0.15 * k; return; }   // da un respingo hacia atrás
  }
  if (pose === "jump") {
    const u = (bt % 1.0) / 1.0;
    if (u < 0.18) { const c = Math.sin((u / 0.18) * Math.PI); body.position.y = -0.12 * c; torso.rotation.x = 0.25 * c; L.hip.rotation.x = R.hip.rotation.x = -0.45 * c; L.knee.rotation.x = R.knee.rotation.x = 0.9 * c; }
    else if (u < 0.78) { const a = (u - 0.18) / 0.6, h = 4 * a * (1 - a), tuck = Math.sin(a * Math.PI); body.position.y = JUMP_H * h; L.hip.rotation.x = -0.95 * tuck; R.hip.rotation.x = -0.7 * tuck; L.knee.rotation.x = 1.55 * tuck; R.knee.rotation.x = 1.3 * tuck; torso.rotation.x = -0.12 * tuck; }   // parábola de verdad (sube rápido, flota arriba, cae rápido)
    else { const c = Math.sin(((u - 0.78) / 0.22) * Math.PI); body.position.y = -0.05 * c; L.hip.rotation.x = R.hip.rotation.x = -0.35 * c; L.knee.rotation.x = R.knee.rotation.x = 0.7 * c; }
  } else if (pose === "fall") {
    const e = Math.min(1, bt / 0.32), land = e * e;   // cae en 0,32 s (acelera como de verdad) y se queda pataleando
    const bounce = bt > 0.32 && bt < 0.6 ? 0.06 * Math.sin(((bt - 0.32) / 0.28) * Math.PI) : 0;
    // de espaldas (lejos de la cámara, sin salirse del plano ni caer encima de nadie), con las piernas al aire
    body.rotation.x = -1.32 * land; body.rotation.z = (X > 0.05 ? -1 : 1) * 0.22 * land; body.position.y = 0.15 * land + bounce;
    const kick = bt > 0.4 ? Math.sin(t * 16) : 0;
    L.hip.rotation.x = -1.0 * land + 0.3 * kick; R.hip.rotation.x = -1.35 * land - 0.3 * kick;
    L.knee.rotation.x = 0.6 * land; R.knee.rotation.x = 0.25 * land;
  } else if (pose === "sit" || pose === "stand_up") {
    // sentado: muslos al frente y piernas abajo, cadera a la altura del asiento (la silla la pone Toon3D debajo)
    const e = pose === "sit" ? 1 : 1 - Math.min(1, Math.max(0, bt / 0.7)), k = e * e * (3 - 2 * e);
    L.hip.rotation.x = R.hip.rotation.x = -1.5 * k; L.knee.rotation.x = R.knee.rotation.x = 1.5 * k;
    L.hip.userData.sitHip = true;   // para ajustar la silla a su cadera (Actions3D.fitSeat)
    body.position.y = -SIT_DROP * k; torso.rotation.x = pose === "stand_up" ? 0.25 * Math.sin(Math.PI * Math.min(1, bt / 0.7)) : 0.04;   // al levantarse se inclina hacia delante
  } else if (pose === "kneel") {
    // una rodilla en el suelo (pedida de mano): la izquierda adelante en ángulo recto, la derecha apoyada; la cadera baja
    L.hip.rotation.x = -1.45; L.knee.rotation.x = 1.5; R.hip.rotation.x = 0.05; R.knee.rotation.x = 1.55;
    body.position.y = -SIT_DROP * 1.15; torso.rotation.x = -0.05;
  } else if (pose === "dance") {
    const b = Math.abs(Math.sin(t * 7.5)), dip = 1 - b;   // bote en cada golpe de música: baja doblando rodillas y sube
    // 23-12-2026: el baile no se leía (en los vídeos reales parecía estar de pie con los brazos abiertos). Más cadera, paso lateral
    // largo, la pierna de fuera sale a un lado en cada compás y una vuelta entera cada DANCE_SPIN_S
    const sw = Math.sin(t * 3.75), u = (Math.max(0, t) % DANCE_SPIN_S) / DANCE_SPIN_S, sp = u > 0.8 ? (u - 0.8) / 0.2 : 0;
    body.position.y = 0.13 * b - 0.07 * dip; body.rotation.z = 0.24 * sw; torso.rotation.y = 0.55 * sw; torso.rotation.x = 0.08 * dip;
    body.position.x = 0.14 * sw;   // paso a un lado y al otro
    body.rotation.y += Math.PI * 2 * sp * sp * (3 - 2 * sp);
    L.hip.rotation.x = 0.4 * Math.sin(t * 7.5) - 0.25 * dip; R.hip.rotation.x = -0.4 * Math.sin(t * 7.5) - 0.25 * dip; L.knee.rotation.x = 0.25 + 0.7 * dip; R.knee.rotation.x = 0.25 + 0.7 * dip;
    L.hip.rotation.z = -0.5 * Math.max(0, -sw); R.hip.rotation.z = 0.5 * Math.max(0, sw);
  }
}
// En un corte ya vemos la intención del gesto. Frenada suave sin depender del fotograma anterior.
/** Objetos de mano comunes (18-12-2026) para Earl, Rocco y Gary: `prop` del gráfico mascota. Comida y cosas de la sátira de EE. UU.,
 *  a escala real (la mano mide ~15 cm) y hechos de piezas, como el resto. Cada personaje conserva además los suyos. */
/** Un billete dibujado: marco, óvalo y un «$» que se lee (24-12-2026: el $ eran tres tablitas y parecía una cruz). */
let BILL: THREE.MeshToonMaterial | null = null;
function billMat() {
  if (BILL) return BILL; const cv = document.createElement("canvas"); cv.width = 256; cv.height = 492; fine(cv); const c = cv.getContext("2d")!;
  c.fillStyle = "#a6e09e"; c.fillRect(0, 0, 256, 492); c.strokeStyle = "#2a7d3e"; c.lineWidth = 12; c.strokeRect(14, 14, 228, 464); c.lineWidth = 4; c.strokeRect(30, 30, 196, 432);
  c.fillStyle = "#e9f9e2"; c.beginPath(); c.ellipse(128, 246, 80, 96, 0, 0, Math.PI * 2); c.fill(); c.lineWidth = 8; c.stroke();
  c.fillStyle = "#1f6b33"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = "900 150px Montserrat, Arial"; c.fillText("$", 128, 252); c.font = "900 44px Montserrat, Arial"; c.fillText("100", 128, 92); c.save?.(); c.translate?.(128, 400); c.rotate?.(Math.PI); c.fillText("100", 0, 0); c.restore?.();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return (BILL = new THREE.MeshToonMaterial({ map: t, gradientMap: grad() }));
}
setHatKit(() => new Kit());
export const COMMON_PROPS = ["mop", "slipper", "shoes_brown", "match", "hammer", "salt", "screw", "steering_wheel", "pie", "toaster", "burger", "hotdog", "coffee", "taco", "bag", "megaphone", "trophy", "cash", "popcorn", "foam_finger", "water", "cup", "ring", "diploma", "mic", "wallet", "ball", "football", "smartphone", "mushroom", "paddle", "duct_tape", "fries", "turkey", "cookies", "ham", "trash_bag", "card", "scanner", "string_lights", "mug", "sample_tray", "bomb", "book", "watering_can", "fishing_rod", "gift", "phone_light", "phone_dead", "phone_chat", "phone_call", "phone_alarm", "phone_map", "phone_photo", "phone_video", "phone_search", "phone_shop", "phone_broke", "phone_paid", "phone_love", "drumstick", "cookie", "notepad", "smoke_alarm", "tv_remote", "toothbrush", "fruitcake", "tiny_shirt", "lint", "catch_net", "meatball", "pizza_box", "candle", "three_sweater", "sweater", "purse", "six_socks", "vacuum", "pizza_slice", "donut", "ice_cream", "sandwich", "cupcake", "apple", "steak", "candy_cane", "soda", "milk", "wine", "beer_mug", "snowball", "nacho",
  "cereal", "soup", "mash", "spaghetti", "salad", "kibble", "tuna", "beans", "pudding", "noodles", "chips", "pancakes", "eggs", "hash_browns", "cake_slice", "pie_slice", "sushi", "corn", "watermelon", "pretzel", "cheese", "chocolate", "lobster", "smoothie", "juice", "energy", "cocktail", "baby_bottle",
  "jacket", "stopwatch", "coupon", "pillow", "newspaper", "balloon", "baseball_bat", "golf_club", "bowling_ball", "bucket", "sponge", "thermometer", "pill_bottle", "alarm_clock", "piggy_bank", "gas_nozzle", "fire_extinguisher", "popsicle", "plant_pot", "lightbulb", "tape_measure", "fishbowl", "scratch_ticket",
  "calendar", "cotton_candy", "candy_stick", "lid_box", "lid_box_red", "gravy_tie", "lollipop", "wet_paper", "store_key", "magnifier", "dog_treat", "milk_bottle", "photo", "suitcase", "tennis_ball", "calendar_bite",
  "note", "receipt", "letter", "ticket", "list", "champagne", "champagne_bottle", "sparkler", "party_horn", "parcel", "car_keys", "controller", "laptop", "flashlight", "plunger", "toilet_paper", "frying_pan", "spatula", "tongs", "bouquet", "teddy", "dumbbell", "wrench", "drill", "broom", "snow_shovel", "leaf_blower", "umbrella", "briefcase", "tumbler", "scissors", "tissues",
  "moving_box", "moving_box_gary", "foil_plate", "plate_tower", "salad_bowl", "salad_plain", "salad_bears", "ice_bag", "ice_baby", "mac_tray", "mac_tray_blue", "mac_tray_green", "hand_fan", "garden_hose", "reunion_tee",
  "spade", "quarter",   // la moneda (26-12-2026, Props30.ts)
  "trumpet", "cup_broccoli", "lunch_broccoli", "bbq_fork", "safety_card", "glass_water", "black_book",
  "grape", "celery", "lettuce_head", "cruise_fork", "good_shampoo", "hotel_shampoo", "job_duck", "duck_trophy", "key_ring", "shoes", "shoes_pink", "plug_end", "sand_shovel", "tiny_knife", "lunch_kevin", "phone_cookies", "phone_terms", "wife_page", "last_page", "bath_brush", "whole_pizza", "soup_pot", "napkin_idea", "napkin_snot", "walker_frame", "clippers", "push_bar",
  "ex_hoodie", "big_fork", "sugar_cup", "burger_tray", "ladder_hand", "beige_dish", "bingo_card", "lunch_roco", "lunch_rocco", "lunch_linda", "lunch_boss", "lunch_bitten", "lunch_lock", "pickle", "photo_camera", "fold_chair_hand", "cane", "sunday_plate", "marsh_stick", "ice_water", "license", "lighter", "sock_evidence", "wine_bottle", "date_roses", "ranger_hat"] as const;   // los del 27 y el 28-12-2026 (Props31.ts, Props32.ts)
/** Pala de pickleball (22-12-2026): mango y cara redonda con borde; cuelga de la mano y sigue al brazo. */
function paddleMesh(k: Kit, parent: THREE.Object3D, y: number) { const g = k.group(0, y, 0.08, parent); HG.paddle(k, g); return g;
}
/** Hasta dónde llega el CUERPO (25-12-2026): la caja contaba también los cincuenta objetos guardados en la mano, y la punta de la caña de pescar encogía a media familia: el jefe y el
 *  padre medían 1,63 m al hablar y 1,80 m en el grupo; la novia, 1,59 en vez de 1,70. */
export function bodyTop(root: THREE.Object3D, skip: Set<THREE.Object3D>): number {
  const box = new THREE.Box3(), one = new THREE.Box3(); root.updateMatrixWorld(true);
  const walk = (o: THREE.Object3D) => { if (skip.has(o)) return; const g = (o as THREE.Mesh).geometry as THREE.BufferGeometry | undefined; if (g) { if (!g.boundingBox) g.computeBoundingBox(); box.union(one.copy(g.boundingBox!).applyMatrix4(o.matrixWorld)); } o.children.forEach(walk); };
  walk(root); return box.max.y;
}
/** Lo que lleva en la mano (HandThings.ts). Cada cosa se dibuja la primera vez que se enseña: aquí solo se deja su sitio, y al ponerla visible se monta con su vapor, sus migas, sus gotas y el
 *  acabado del reparto (25-12-2026: cada personaje cargaba con las ciento y pico en cada mano: ocho mil piezas escondidas que se recorrían en cada fotograma). */
function commonProps(k: Kit, el: THREE.Object3D, y = -0.36, sd = 1) {
  const out = {} as Record<ThingName, THREE.Group>;
  for (const [n, q] of Object.entries(THINGS) as [ThingName, Thing][]) {
    const o = k.group(0, y + (q.dy ?? 0), q.z, el); if (q.flip) o.rotation.z = Math.PI; o.scale.setScalar(1.7 * (q.s ?? 1)); o.userData.upright = !FOLLOW_HAND.has(n); o.userData.propName = n; out[n] = o;   // ×1,7: tamaño de dibujo animado (a escala real no se leían en el móvil)
    const make = () => {
      q.make(k, o, sd, { bill: billMat, screw: (kk, g) => bigScrew(kk as Kit, g as THREE.Group, 0, 0.1, 0.04, 0.72) });
      if (HOT_PROPS.includes(n)) [0, 1, 2].forEach((i) => HP.steamPuff(o, i));   // VAPOR en lo caliente y MIGAS en lo que se muerde (24-12-2026): piezas pequeñas que anima uprightProps
      if (DRINKS.has(n)) [0, 1, 2].forEach((i) => { const dr = k.ball(0.014, n === "coffee" || n === "mug" ? 0x6a3a1e : 0x8fd0f4, 0, 0.1, 0, o); dr.userData.splash = i; dr.visible = false; dr.castShadow = false; });   // gotas que saltan al correr o con un susto
      const bl = new THREE.Mesh(new THREE.CircleGeometry(0.075, 16), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28, depthWrite: false })); bl.rotation.x = -Math.PI / 2; bl.position.y = -0.052; bl.userData.blob = true; bl.visible = false; o.add(bl);   // sombra de contacto: solo cuando el objeto está en el suelo o en una mesa
      if (CRUMB_PROPS.includes(n)) [0, 1, 2, 3].forEach((i) => { const cr = k.ball(0.009, 0xe2c08a, 0, 0, 0.03, o); cr.userData.crumb = i; cr.visible = false; cr.castShadow = false; });
      if (has("cel_look")) castMaterials(o, OUTSET);
    };
    let on = false, made = false; Object.defineProperty(o, "visible", { configurable: true, enumerable: true, get: () => on, set: (v: boolean) => { on = v; if (v && !made) { made = true; make(); } } });
  }
  return out;
}

function gesture(bt: number, t: number, from?: string) {
  if (from !== undefined) return 1;   // con pose anterior: el paso de una a otra lo hace rigFor (muelle), sin bajar los brazos
  const u = Math.min(1, Math.max(0, bt / 0.32));
  return 1 - (t < 0.32 ? 0.3 : 1) * (1 - u) ** 2 * (1 + 2 * u);
}
function plaid() {
  const cv = document.createElement("canvas"); cv.width = cv.height = 128; const c = cv.getContext("2d")!;
  c.fillStyle = "#c8282e"; c.fillRect(0, 0, 128, 128); c.fillStyle = "#7a1418";
  for (let i = 0; i < 4; i++) { c.fillRect(i * 32 + 10, 0, 8, 128); c.fillRect(0, i * 32 + 10, 128, 8); }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/** Equipación de PARODIA (backlog S4 `parody_kit`, 18-12-2026; sátira de EE. UU.: «fan de los Celtics», NFL, NASCAR…). Camiseta de tirantes
 *  con los dos colores del equipo y un número, bufanda a rayas y, si se pide, mano de espuma. Nunca escudo ni nombre oficial: solo colores
 *  reconocibles y un número (los logos de parodia van en pancartas). Se pone encima de la ropa de Earl o de Rocco y se quita sola. */
function teamKit(k: Kit, torso: THREE.Group, r: number, y: number, sx: number, sz: number) {
  const g = new THREE.Group(); torso.add(g); g.visible = false;
  const body = new THREE.MeshToonMaterial({ color: 0x2e8b3a, gradientMap: grad() }), trim = new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad() });
  const jersey = new THREE.Mesh(new THREE.CapsuleGeometry(r * 1.04, 0.3, 6, 18), body);
  jersey.position.y = y; jersey.scale.set(sx, 1, sz); jersey.castShadow = true; jersey.add(new THREE.Mesh(jersey.geometry, OUT(0.035))); g.add(jersey);
  const ring = (yy: number, rr: number, w: number) => { const m = new THREE.Mesh(new THREE.TorusGeometry(rr, w, 8, 28), trim); m.rotation.x = Math.PI / 2; m.scale.set(sx, sz, 1); m.position.y = yy; g.add(m); return m; };
  ring(y - 0.27, r * 1.02, 0.018); ring(y + 0.2, r * 1.0, 0.02);   // ribete de abajo y raya del pecho
  // número: calcomanía en un trozo de cilindro delante (su u va de izquierda a derecha vista de frente, sin espejos) y otra detrás
  const cv = document.createElement("canvas"); cv.width = 256; cv.height = 256; fine(cv); const cx = cv.getContext("2d")!;
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const dmat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false });
  [0, Math.PI].forEach((rot) => { const d = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.06, r * 1.06, 0.26, 16, 1, true, -0.6, 1.2), dmat);
    d.position.y = y + 0.02; d.scale.set(sx, 1, sz); d.rotation.y = rot; g.add(d); });
  const scarfA = new THREE.MeshToonMaterial({ color: 0x2e8b3a, gradientMap: grad() });
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(r * 0.78, 0.055, 10, 24), scarfA); scarf.rotation.x = Math.PI / 2; scarf.position.set(0, y + 0.31, 0.02); g.add(scarf);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.3, 0.03), trim); tail.position.set(0.19, y + 0.16, r * sz + 0.02); tail.rotation.z = 0.18; g.add(tail);   // al lado: nunca encima del número
  // héroe de videojuego INVENTADO (19-12-2026, vídeo de las setas): capa que ondea, cinta en la cintura y emblema de estrella en el pecho.
  // Nada de peto, gorra con letra ni bigote de fontanero: es un héroe propio de Earl/Rocco.
  const hero = new THREE.Group(); torso.add(hero); hero.visible = false;
  const capeM = new THREE.MeshToonMaterial({ color: 0x8a2ad6, gradientMap: grad(), side: THREE.DoubleSide }), sashM = new THREE.MeshToonMaterial({ color: 0xffd23a, gradientMap: grad() });
  const cape = new THREE.Mesh(new THREE.PlaneGeometry(r * 2.1, 0.78, 4, 8), capeM); cape.position.set(0, y - 0.12, -r * sz - 0.05); cape.castShadow = true; hero.add(cape);
  const capePos = (cape.geometry as THREE.BufferGeometry).attributes.position as THREE.BufferAttribute, cape0 = Float32Array.from(capePos.array as Float32Array);
  const sash = new THREE.Mesh(new THREE.TorusGeometry(r * 1.02, 0.035, 8, 28), sashM); sash.rotation.x = Math.PI / 2; sash.scale.set(sx, sz, 1); sash.position.y = y - 0.2; hero.add(sash);
  const starS = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? 0.035 : 0.08; (i ? starS.lineTo : starS.moveTo).call(starS, Math.cos(a) * rr, -Math.sin(a) * rr); }
  const star = new THREE.Mesh(new THREE.ShapeGeometry(starS), new THREE.MeshBasicMaterial({ color: 0xffd23a })); star.position.set(0, y + 0.12, r * sz * 1.05 + 0.01); hero.add(star);
  // traje de héroe GRANDE (20-12-2026, mejora 9 de 10: «la transformación casi no se nota»): mono del color de la capa encima de la
  // ropa, emblema redondo grande en el pecho, cuello alto, cinturón con hebilla y la capa más larga y ancha. PROPUESTA: bloqueada hasta
  // que Luis apruebe su aspecto (channel.json → humor.hero_plus_approved; validate._outfit_rules). Sigue siendo un héroe inventado.
  const plus = new THREE.Group(); torso.add(plus); plus.visible = false;
  const suitM = new THREE.MeshToonMaterial({ color: 0x8a2ad6, gradientMap: grad() }), embM = new THREE.MeshToonMaterial({ color: 0xffd23a, gradientMap: grad() });
  const suit = new THREE.Mesh(new THREE.CapsuleGeometry(r * 1.05, 0.32, 6, 18), suitM); suit.position.y = y; suit.scale.set(sx, 1, sz); suit.castShadow = true;
  suit.add(new THREE.Mesh(suit.geometry, OUT(0.035))); plus.add(suit);
  const collar = new THREE.Mesh(new THREE.TorusGeometry(r * 0.72, 0.06, 10, 24), suitM); collar.rotation.x = Math.PI / 2; collar.position.set(0, y + 0.3, 0); plus.add(collar);
  const emb = new THREE.Mesh(new THREE.CircleGeometry(0.15, 28), embM); emb.position.set(0, y + 0.07, r * sz * 1.07 + 0.012); plus.add(emb);
  const embStar = new THREE.Mesh(new THREE.ShapeGeometry(starS), suitM); embStar.scale.setScalar(1.45); embStar.position.set(0, y + 0.07, r * sz * 1.07 + 0.02); plus.add(embStar);
  const belt = new THREE.Mesh(new THREE.TorusGeometry(r * 1.06, 0.05, 8, 28), embM); belt.rotation.x = Math.PI / 2; belt.scale.set(sx, sz, 1); belt.position.y = y - 0.22; plus.add(belt);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.09, 0.03), embM); buckle.position.set(0, y - 0.22, r * sz * 1.08 + 0.03); plus.add(buckle);
  // pajarita (25-12-2026, la boda del vecino: el novio y el padrino iban en sudadera, sin nada que dijera «boda»): grande, por fuera de la capucha
  const tie = new THREE.Group(), tieM = new THREE.MeshToonMaterial({ color: 0x15151c, gradientMap: grad() }); torso.add(tie); tie.visible = false; tie.position.set(0, y + 0.25, r * sz + 0.05);
  { const w = new THREE.Shape(); w.moveTo(0.01, -0.032); w.quadraticCurveTo(0.09, -0.1, 0.165, -0.1); w.quadraticCurveTo(0.2, 0, 0.165, 0.1); w.quadraticCurveTo(0.09, 0.1, 0.01, 0.032); w.closePath();
    const wg = new THREE.ExtrudeGeometry(w, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2, curveSegments: 10 }); wg.translate(0, 0, -0.02);
    [0, Math.PI].forEach((a) => { const m = new THREE.Mesh(wg, tieM); m.rotation.y = a; m.castShadow = true; tie.add(m); }); const kn = new THREE.Mesh(new THREE.SphereGeometry(0.042, 16, 12), tieM); kn.scale.set(0.9, 1.1, 1); kn.position.z = 0.02; tie.add(kn); }
  let key = "";
  const set = (o?: Outfit, t = 0) => {
    const big = o?.kind === "hero_plus";
    tie.visible = o?.kind === "bowtie"; if (tie.visible) tieM.color.set(o?.c1 ?? "#15151c");
    plus.visible = big; sash.visible = star.visible = !big;
    if (big && o) { suitM.color.set(o.c1 ?? "#8a2ad6"); embM.color.set(o.c2 ?? "#ffd23a"); }
    cape.scale.set(big ? 1.45 : 1, big ? 1.5 : 1, 1); cape.position.y = big ? y - 0.28 : y - 0.12;
    hero.visible = o?.kind === "hero" || big;
    if (hero.visible && o) {
      capeM.color.set(o.c1 ?? "#8a2ad6"); sashM.color.set(o.c2 ?? "#ffd23a");
      for (let i = 0; i < capePos.count; i++) { const yy = cape0[i * 3 + 1], down = (0.39 - yy) / 0.78; capePos.setZ(i, cape0[i * 3 + 2] - 0.12 * down * down - 0.05 * down * Math.sin(t * 6 + cape0[i * 3] * 4)); }
      capePos.needsUpdate = true;
    }
    g.visible = o?.kind === "jersey";
    if (!g.visible || !o) return;
    scarf.visible = tail.visible = o.scarf !== false;
    const k2 = `${o.c1}|${o.c2}|${o.num}`; if (k2 === key) return; key = k2;
    const c1 = o.c1 ?? "#2e8b3a", c2 = o.c2 ?? "#ffffff";
    body.color.set(c1); scarfA.color.set(c1); trim.color.set(c2);
    cx.clearRect(0, 0, 256, 256); cx.font = "bold 190px sans-serif"; cx.textAlign = "center"; cx.textBaseline = "middle";
    cx.lineWidth = 14; cx.strokeStyle = c2 === "#1d1d22" ? "#ffffff" : "#1d1d22"; cx.fillStyle = c2;
    const n = (o.num ?? "1").slice(0, 2); cx.strokeText(n, 128, 140); cx.fillText(n, 128, 140);
    tex.needsUpdate = true;
  };
  return set;
}
/** Armadura CASERA (22-12-2026, vídeo de Times Square: `"outfit": {"kind": "armor"}`). Original y de broma: caja de mudanza de
 *  pecho con «HOMEMADE» a rotulador y cinta americana, solapas de la caja, hombreras de cartón, tubos de secadora en los brazos y dos
 *  sopladores de hojas verdes a la espalda con las boquillas hacia abajo (son los propulsores de `fly`). Nada de rojo y dorado, ni
 *  círculo brillante en el pecho, ni casco con máscara: el casco (`hat: armor`, Cartoon.ts) es otra caja con la cara al aire. */
function armorKit(k: Kit, torso: THREE.Group, LA: { sh: THREE.Group; el: THREE.Group }, RA: { sh: THREE.Group; el: THREE.Group }, r: number, y: number, sx: number, sz: number) {
  const g = new THREE.Group(); torso.add(g); g.visible = false;
  const CB = 0xc49a62, CBD = 0x9a7444, TAPE = 0xa8adb5, GRN = 0x3f8f3a, BLK = 0x26262a, DUCT = 0xc8ccd2;
  const W = r * sx * 2 * 1.2, D = r * sz * 2 * 1.3, H = 0.62, top = y + 0.04 + H / 2;
  k.box(W, H, D, CB, 0, y + 0.04, 0, 0.03, g);
  [top - 0.05, y + 0.04 - H / 2 + 0.06].forEach((yy) => k.box(W + 0.01, 0.07, D + 0.01, TAPE, 0, yy, 0, 0.01, g));   // cinta arriba y abajo
  [-1, 1].forEach((sd) => k.box(0.06, H * 0.8, 0.012, TAPE, sd * W * 0.36, y + 0.04, D / 2 + 0.004, 0.003, g));   // tiras verticales delante
  const txt = label(k, ["HOME", "MADE"], W * 0.56, 0.3, "#c49a62", "#1d1d22", 0, 0, 0); txt.removeFromParent(); txt.position.set(0, y + 0.06, D / 2 + 0.008); g.add(txt);
  const nr = label(k, ["v2027"], 0.2, 0.07, "#c49a62", "#2a4ad6", 0, 0, 0); nr.removeFromParent(); nr.position.set(W * 0.16, y - 0.13, D / 2 + 0.008); nr.rotation.z = 0.12; g.add(nr);
  [-1, 1].forEach((sd) => { const f = k.box(W * 0.9, 0.02, 0.2, CBD, 0, top + 0.06, sd * (D / 2 + 0.05), 0.005, g); f.rotation.x = sd * 0.75; });   // solapas de la caja abiertas
  [-1, 1].forEach((sd) => { const pd = k.box(0.24, 0.09, D * 0.8, CB, sd * (W / 2 + 0.02), top + 0.02, 0, 0.03, g); pd.rotation.z = -sd * 0.28; k.box(0.06, 0.1, D * 0.82, TAPE, sd * (W / 2 + 0.02), top + 0.025, 0, 0.01, g).rotation.z = -sd * 0.28; });   // hombreras
  // sopladores de hojas a la espalda: cuerpo verde, motor negro, tubo gris que baja y se abre hacia fuera; boquilla marcada (`nozzle`)
  [-1, 1].forEach((sd) => { const b = k.group(sd * W * 0.26, top - 0.12, -D / 2 - 0.12, g);
    k.box(0.2, 0.24, 0.17, GRN, 0, 0, 0, 0.05, b); k.cyl(0.07, 0.07, 0.12, BLK, 0, 0.02, -0.1, b, 14).rotation.x = Math.PI / 2; k.box(0.05, 0.05, 0.05, 0xf2c82a, 0, 0.14, 0.02, 0.01, b);
    const tube = k.group(0, -0.08, 0, b); tube.rotation.z = sd * 0.22; k.cyl(0.05, 0.062, 0.62, 0x8a8e96, 0, -0.31, 0, tube, 14); k.cyl(0.068, 0.068, 0.06, BLK, 0, -0.62, 0, tube, 14);
    const nz = k.group(0, -0.66, 0, tube); nz.userData.nozzle = sd; });
  // tubos de secadora en los brazos (anillados), siguen al brazo
  const sleeves: THREE.Group[] = [];
  [LA, RA].forEach((A) => [A.sh, A.el].forEach((seg, j) => { const s0 = new THREE.Group(); s0.visible = false; seg.add(s0); sleeves.push(s0);
    k.cyl(0.085, 0.085, 0.22, DUCT, 0, j ? -0.12 : -0.15, 0, s0, 14); for (let q = 0; q < 4; q++) k.mesh(new THREE.TorusGeometry(0.086, 0.012, 6, 16), 0x9aa0a8, 0, (j ? -0.03 : -0.06) - q * 0.06, 0, 0.003, s0).rotation.x = Math.PI / 2; }));
  return (on: boolean) => { g.visible = on; sleeves.forEach((s0) => { s0.visible = on; }); };
}
/** Material de la cara dibujada. `alphaTest`: lo vacío de la calcomanía no cuenta (24-12-2026: escribía profundidad y la tinta repasaba SU
 *  borde, que asoma un poco por fuera de la cabeza: era la segunda raya, con un hueco claro en medio, de la mandíbula y la nuca). */
const faceMat = (map: THREE.Texture) => crisp(new THREE.MeshBasicMaterial({ map, transparent: true, alphaTest: 0.02 }));
/** Visera de gorra: media luna que sale de debajo de la copa, redondeada por delante y algo caída por los lados (24-12-2026: era una
 *  tabla rectangular y en cada primer plano se le veían las esquinas). `out` = lo que asoma hacia delante; por detrás se mete en la copa. */
const bill = (k: Kit, w: number, out: number, c: number, x: number, y: number, z: number, p: THREE.Object3D, th = 0.036, line = 0.03) => {
  return k.mesh(billGeo(w, out, th), c, x, y, z, line, p);
};
function buildEarl3D(k: Kit) {
  const root = k.group(0, 0, 0); root.userData.air = true;   // se coloca en el suelo en cada fotograma
  const body = k.group(0, 0, 0, root);
  const P = new THREE.MeshToonMaterial({ map: plaid(), gradientMap: grad() });
  const SK = 0xf2b88f, JE = 0x3d5f99, BO = 0x7a4a22, HA = 0x7a4a22;
  const HB = has("hero_body");   // propuesta 21-12-2026: piernas con volumen, botas redondas, hombros y manos de dibujo
  const leg = (x: number) => { const hip = k.group(x, 0.7, 0, body); if (has("cel_look")) return hoseLeg(k, hip, 0.34, 0.3, JE, [0.12, 0.102, 0.094], true, (knee) => { cartoonShoe(k, knee, { w: 0.098, z0: -0.1, z1: 0.245, bottom: -0.36, color: BO }); }); const th = k.cyl(HB ? 0.118 : 0.095, HB ? 0.1 : 0.09, 0.34, JE, 0, -0.17, 0, hip); th.castShadow = true;
    const knee = k.group(0, -0.34, 0, hip); k.ball(HB ? 0.104 : 0.094, JE, 0, 0, 0, knee);   /* rodilla redonda: doblada, los dos cilindros se veían partidos (24-12-2026) */ k.cyl(HB ? 0.1 : 0.09, HB ? 0.088 : 0.085, 0.3, JE, 0, -0.15, 0, knee);
    if (HB) roundShoe(k, knee, BO, -0.36, 0.07, 0.08, 0.17); else k.box(0.18, 0.1, 0.3, BO, 0, -0.31, 0.07, 0.05, knee); return { hip, knee }; };
  const L = leg(-0.11), R = leg(0.11);
  const soil = soilPants(k, body, L, R, 0.7, 0.11, HB ? 0.118 : 0.095, 0.34);   // pantalón manchado (21-12-2026)
  const torso = k.group(0, 0.7, 0, body);
  // camisa de cuadros abierta sobre la camiseta, que se abre hacia abajo y deja salir la barriga (Wear.ts, 24-12-2026)
  const TK: Trunk = { r: profile([[0.19, -0.07], [0.228, 0], [0.255, 0.1], [0.26, 0.24], [0.256, 0.36], [0.25, 0.48], [0.236, 0.58], [0.2, 0.655], [0.14, 0.71], [0.07, 0.745], [0.001, 0.757]]), sx: 1.05, sz: 0.8, y0: -0.07, y1: 0.757,
    belly: (y) => 0.055 * Math.exp(-Math.pow((y - 0.17) / 0.15, 2)) };
  { const tee = k.mesh(trunkGeo(TK), 0xffffff, 0, 0, 0, 0.02, torso); tee.geometry.translate(0, -0.19, 0); tee.position.y = 0.19; tee.userData.jig = "belly"; trunkFolds(tee, TK, 0.055, "open"); }   // con inercia (Cartoon.ts)
  const LOW = has("clean_frame") ? 0.25 : 0.236;   // el vuelo de la camisa abajo: de espaldas, el cinturón le asomaba por en medio como una etiqueta marrón (31-12-2026)
  const CL = has("cel_look"), shirt = new THREE.Mesh(openCoat({ ...TK, ...(CL ? { r: (y: number) => Math.max(TK.r(y), y < 0.12 ? LOW : 0) } : {}), belly: (y) => (CL ? 0.05 : 0.03) * Math.exp(-Math.pow((y - 0.17) / 0.15, 2)) }, CL ? -0.082 : -0.05, 0.75, (u) => 0.2 + 0.52 * Math.pow(1 - u, 0.8) + 0.16 * Math.pow(u, 6), CL ? 0.03 : 0.022), P);   /* con el acabado de serie, siempre por fuera de la barriga: rozándose, el borde salía a puntadas */ shirt.castShadow = true; shirt.receiveShadow = true; shirt.add(new THREE.Mesh(shirt.geometry, OUT(0.016))); torso.add(shirt);
  const kit = CL ? celOutfits(k, torso, { ...TK, r: (y) => Math.max(TK.r(y), y < 0.12 ? LOW : 0) + 0.03 }, () => [LA, RA], [shirt]) : teamKit(k, torso, 0.26, 0.33, 1.08, 0.98);   // equipación de parodia (S4)
  if (CL) { hipPiece(k.mesh(pelvisGeo(0.247, 0.206, 0.03), JE, 0, 0.7, 0, 0, body)); waistBelt(k, torso, 0.247, 0.206, 0.0, 0x5a3a1a, 0.07); }   // la camisa abierta cae por fuera: el cinturón solo se ve en la abertura
  else waistBelt(k, torso, 0.262, 0.222, 0.0, 0x5a3a1a, 0.07);   // cinturón pegado al cuerpo (antes una caja de 0,56 × 0,44 que sobresalía)
  const arm = (x: number) => {
    if (has("clay_depth")) return clayArm(k, torso, x, 0.6, .30, 0xc8282e, SK, SK);
    const sh = k.group(x, 0.6, 0, torso); k.cyl(0.06, 0.055, 0.3, SK, 0, -0.15, 0, sh);
    const el = k.group(0, -0.3, 0, sh); k.cyl(0.055, 0.05, 0.28, SK, 0, -0.14, 0, el); const hand = k.ball(0.075, SK, 0, -0.31, 0, el); return { sh, el, hand }; };
  const LA = arm(-0.33), RA = arm(0.33);
  const armor = armorKit(k, torso, LA, RA, 0.26, 0.33, 1.08, 0.98);   // armadura casera (22-12-2026)
  if (HB) { bigHands([LA, RA]); if (!CL) [-1, 1].forEach((sd) => { const cap = k.ball(0.1, 0xc8282e, 0.29 * sd, 0.6, 0, torso); cap.scale.set(1, 0.85, 0.95); }); }   // hombros redondos
  // objetos en la mano del brazo más levantado (para que se vean)
  const mkProps = (A: { el: THREE.Group }) => {
    const beer = k.group(0, -0.36, 0.09, A.el); k.cyl(0.055, 0.055, 0.17, 0xc9d3dc, 0, 0, 0, beer); k.cyl(0.057, 0.057, 0.06, 0x2f6bd8, 0, -0.01, 0, beer);
    const flag = k.group(0, -0.33, 0.05, A.el); k.cyl(0.014, 0.014, 0.9, 0x8a6a3a, 0, -0.1, 0, flag);
    const f = label(k, [""], 0.5, 0.3, "#d6262e", "#fff", 0, 0, 0); f.removeFromParent(); f.position.set(0.26, -0.42, 0); f.rotation.z = Math.PI; flag.add(f);
    const st = label(k, ["★★★"], 0.2, 0.15, "#2a3f8a", "#ffffff", 0, 0, 0); st.removeFromParent(); st.position.set(0.11, -0.5, 0.002); st.rotation.z = Math.PI; flag.add(st);
    const phone = k.group(0, -0.36, 0.09, A.el); HP.phone(k, phone, "on");
    const pbank = k.group(0, -0.36, 0.07, A.el); k.box(0.08, 0.14, 0.028, 0x2a6ad6, 0, 0, 0, 0.008, pbank); k.ball(0.008, 0x3aff7a, 0.02, -0.05, 0.015, pbank).material = T(0x3aff7a, 0.9);
    k.cyl(0.004, 0.004, 0.25, 0xffffff, 0, 0.18, 0, pbank, 4);
    const banana = k.group(0, -0.36, 0.07, A.el); const bb = k.mesh(new THREE.TorusGeometry(0.1, 0.026, 8, 12, 2.0), 0xffd23a, 0, 0.05, 0, 0.01, banana); bb.rotation.set(0, Math.PI / 2, 2.2); banana.scale.setScalar(1.7);
    const ruler = k.group(0, -0.36, 0.07, A.el); k.box(0.035, 0.32, 0.008, 0xf2d24a, 0, -0.1, 0, 0.003, ruler);   // regla de 30 cm (vídeo de la HOA)
    for (let q = 0; q < 6; q++) k.box(0.014, 0.003, 0.01, 0x1d1d22, 0.008, -0.24 + q * 0.05, 0.002, 0.001, ruler);
    beer.userData.upright = true; asThings({ beer, flag, phone, pbank, banana, ruler }); return { beer, flag, phone, pbank, banana, ruler, ...commonProps(k, A.el, -0.36, A === LA ? -1 : 1) };
  };
  const PL = mkProps(LA), PR = mkProps(RA);
  // cabeza
  const head = k.group(0, 0.62, 0, torso); head.scale.setScalar(1.38); head.userData.head = true;
  const skull = k.ball(0.3, SK, 0, 0.3, 0, head);
  [-0.29, 0.29].forEach((x) => CL ? cartoonEar(k, head, x, 0.29, 0.06, SK) : k.ball(0.06, SK, x, 0.29, 0, head));
  let teenWas = false;
  const beard = k.mesh(CL ? chinBeard(0.306) : new THREE.SphereGeometry(0.306, 32, 18, Math.PI * 0.1, Math.PI * 0.8, Math.PI * 0.62, Math.PI * 0.36), HA, 0, 0.29, 0.02, 0, head); beard.userData.beard = true;   // sin cáscara: es una capa pegada a la cara y su borde abierto asomaba como un pincho junto a la mandíbula
  { const mu = k.mesh(CL ? mulletGeo(0.32) : new THREE.SphereGeometry(0.32, 24, 16, Math.PI * 1.15, Math.PI * 0.7, Math.PI * 0.3, Math.PI * 0.5), HA, 0, 0.26, -0.03, 0.03, head);   // mullet por detrás
    mu.material = (mu.material as THREE.Material).clone(); mu.material.side = THREE.DoubleSide; }   // de frente se ve por dentro: sin las dos caras salía negro en vez de castaño (24-12-2026)
  k.mesh(new THREE.SphereGeometry(0.06, 24, 16), 0xf07a6a, 0, 0.28, 0.3, 0, head).userData.nose = 0xf0302a;   // nariz quemada (sin cáscara: hundida en la cara, asomaba como un anillo suelto; su línea la pone la tinta)
  const capG = k.group(0, 0.3, 0, head); capG.userData.jig = "hat";   // gorra con inercia (Cartoon.ts): gira sobre la cabeza
  const cap = k.mesh(new THREE.SphereGeometry(0.315, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.42), 0xd6262e, 0, 0.06, 0, 0.035, capG);
  bill(k, 0.45, 0.255, 0xc41f28, 0, 0.18, 0.21, capG).rotation.x = 0.03;   // visera de media luna, un tono más oscura que la copa
  k.mesh(new THREE.SphereGeometry(0.026, 14, 10), 0xc41f28, 0, 0.374, 0, 0.016, capG);   // botón de arriba
  label(k, ["USA"], 0.24, 0.12, "#ffffff", "#d6262e", 0, 0, 0).removeFromParent();
  const usa = label(k, ["USA"], 0.22, 0.11, "#ffffff", "#d6262e", 0, 0.28, 0.27); usa.removeFromParent(); capG.add(usa);
  if (CL) { (usa as THREE.Mesh).geometry = curvedPatch(0.3225, 0.21, 0.108, 0.87); usa.position.set(0, 0.06, 0); } else usa.rotation.x = -0.45;   // parche cosido a la curva de la gorra: plano, de perfil flotaba
  // corona de cartón dorada (vídeo del CAPTCHA): encima de la gorra, solo con prop "crown"
  const crown = k.group(0, 0.6, 0, head); crown.visible = false;
  k.mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.1, 24, 1, true), 0xf2c84a, 0, 0, 0, 0.02, crown).material = T(0xf2c84a);
  for (let q = 0; q < 6; q++) { const a = (q / 6) * Math.PI * 2; const sp = k.mesh(new THREE.ConeGeometry(0.05, 0.12, 6), 0xf2c84a, 0.23 * Math.sin(a), 0.1, 0.23 * Math.cos(a), 0.015, crown); void sp; k.ball(0.025, [0xd6262e, 0x2a6ad6][q % 2], 0.235 * Math.sin(a), 0.0, 0.235 * Math.cos(a), crown); }
  // aureola dorada (vídeo de la DMV del cielo): flota sobre la gorra, solo con prop "halo"
  const halo = k.group(0, 0.78, 0, head); halo.visible = false;
  k.mesh(new THREE.TorusGeometry(0.2, 0.035, 10, 32), 0xffd84a, 0, 0, 0, 0.015, halo).rotation.x = Math.PI / 2;
  (halo.children[0] as THREE.Mesh).material = T(0xffd84a, 0.85);
  k.ups.push((t) => { halo.position.y = 0.78 + 0.03 * Math.sin(t * 3); });
  // cara: textura en un plano curvo delante de la calavera
  const fc = document.createElement("canvas"); fc.width = 256; fc.height = 256; fine(fc, FACE_HD.hero); const fx = fc.getContext("2d")!; const ft = new THREE.CanvasTexture(fc); ft.colorSpace = THREE.SRGBColorSpace;
  const eyes = { x: 92, y: 100, rx: 25, ry: 28, iris: "#475465", brow: "#7a4a22", thickness: 11, roof: 39 };
  const face = new THREE.Mesh(faceSurface(eyes, 0.318, Math.PI * 0.24, Math.PI * 0.52, Math.PI * 0.26, Math.PI * 0.5), faceMat(ft));
  if (has("clay_depth")) shapeLips(face.geometry);
  face.position.set(0, 0.3, 0); head.add(face);
  const drawFace = (p: Person3D, open: number, t: number) => {
    const { mood } = p;
    const c = fx; c.clearRect(0, 0, 256, 256); c.lineWidth = 7; c.strokeStyle = "#1d1d22";
    const blink = Math.sin(t * 2.1) > 0.985;
    if (has("clay_depth")) drawEyes(c, eyes, faceOf(p), t, open);
    else [[92, 100], [164, 100]].forEach(([x, y], i) => {
      c.save();
      if (has("cartoon_face") && !blink && (mood === "shock" || mood === "scared")) {
        const pop = 1 + 0.14 * Math.max(0, Math.sin(t * 13));
        c.translate(x, y); c.scale(pop, pop); c.translate(-x, -y);
      }
      c.fillStyle = "#fff"; c.beginPath(); c.ellipse(x, y, mood === "shock" ? 30 : 25, blink ? 4 : mood === "shock" ? 34 : 28, 0, 0, Math.PI * 2); c.fill(); c.stroke();
      if (!blink) { c.fillStyle = "#1d1d22"; c.beginPath(); c.arc(x + 3, y + 4, 11, 0, Math.PI * 2); c.fill(); c.fillStyle = "#fff"; c.beginPath(); c.arc(x + 7, y - 1, 4, 0, Math.PI * 2); c.fill(); }
      const a = mood === "angry" ? 14 : mood === "scared" || mood === "shock" ? -12 : mood === "smug" ? -5 : 0, sg = i ? -1 : 1;
      c.strokeStyle = "#7a4a22"; c.lineWidth = 11; c.beginPath(); c.moveTo(x - 22, y - 34 - (a * sg) / 2); c.lineTo(x + 22, y - 34 + (a * sg) / 2); c.stroke(); c.strokeStyle = "#1d1d22"; c.lineWidth = 7;
      c.restore();
    });
    expression(c, mood, t, true, true, p); // marcas de la actitud (vena, sudor, lágrimas, rubor…): siempre
    if (has("clay_depth")) drawLips(c, "beard", open, mood, p, t);
    if (p.outfit?.teen) teenFace(c, open);   // 26-12-2026: granos y aparato
    if (has("clay_depth")) void 0;
    else {
      c.fillStyle = "#5a1a1a";
      if (open > 0.06) { c.beginPath(); c.ellipse(128, 186, 34 - 6 * open, 7 + 30 * open, 0, 0, Math.PI * 2); c.fill(); c.stroke(); c.fillStyle = "#e0606a"; c.beginPath(); c.ellipse(128, 196 + 14 * open, 16, 5 + 6 * open, 0, 0, Math.PI * 2); c.fill(); c.fillStyle = "#fff"; c.fillRect(108, 180 - 26 * open, 40, 9); c.fillStyle = "#5a1a1a"; c.fillRect(124, 180 - 26 * open, 10, 9); }
      else if (mood === "happy" || mood === "smug") { c.fillStyle = "#fff"; c.beginPath(); c.moveTo(92, 178); c.quadraticCurveTo(128, 222, 164, 178); c.closePath(); c.fill(); c.stroke(); c.fillStyle = "#1d1d22"; c.fillRect(122, 178, 12, 16); }
      else { c.beginPath(); c.ellipse(128, 192, 16, mood === "shock" ? 20 : 11, 0, 0, Math.PI * 2); c.fill(); c.stroke(); }
    }
    ft.needsUpdate = true;
  };
  const deg = (a: number) => (a * Math.PI) / 180;
  const pose = (p: Person3D, t: number, open: number, X: number, Z: number) => {
    const run = p.pose === "run", walk = p.pose === "walk";
    root.position.set(X, 0, Z);
    body.rotation.y = run || walk || (p.pose === "fall" && p.heading !== undefined) ? cheat3q(p.heading ?? Math.PI / 2.4) : (p.turn ?? 0) + 0.15 * noise(t * 0.32, seedOf(p.fx, t - p.bt) + 50);   // gira un poco, sin vaivén de péndulo (20-12-2026)   // de lado al andar (hacia la derecha); de frente, girando un poco
    const r = alive(rigFor(p, t), p, t, open);
    const kk = gesture(p.bt, t, p.from);
    if (run || walk) {
      const st = stepOf(p), cyc = cycleOf(p, t, run, st), a = run ? 0.8 : 0.45, s1 = Math.sin(cyc);
      const gy = gaitLegs(L, R, cyc, run, root.scale.x, p.dist !== undefined && (p.gaitK ?? 1), st); legsToTravel(L.hip, R.hip, p); void a;   // pies que pisan sin resbalar (21-12-2026)
      const aa = run ? 1.0 : 0.6; LA.sh.rotation.set(-aa * s1, 0, 0); RA.sh.rotation.set(aa * s1, 0, 0);
      if (has("clay_depth")) strideArms(LA, RA, run, s1);
      else LA.el.rotation.x = RA.el.rotation.x = -(run ? 1.4 : 0.3);
      body.position.y = gy; body.rotation.z = 0; torso.rotation.z = (run ? 0.025 : 0.05) * Math.sin(cyc);   /* vaivén de cadera y vuelo en la carrera (19-12-2026) */ torso.rotation.x = (run ? 0.3 : 0.05) + 0.09 * Math.abs(Math.sin(cyc)); torso.rotation.y = (run ? 0.16 : 0.1) * s1;   /* hombros que giran contra las piernas (19-12-2026) */   // pie apoyado en el suelo (la cadera baja al abrir las piernas) + bote al pasar; inclinación al apoyar, como los virales
    } else {
      L.hip.rotation.set(0, 0, -0.04); R.hip.rotation.set(0, 0, 0.04); L.knee.rotation.x = R.knee.rotation.x = 0; body.position.y = 0; torso.rotation.x = 0;
      if (has("clay_depth")) {
        poseArm(LA, -1, r[0], r[1], kk);
        poseArm(RA, 1, r[2], r[3], kk);
      } else {
        LA.sh.rotation.set(0, 0, -deg(r[0]) * kk); LA.el.rotation.set(0, 0, -deg(r[1]) * kk); RA.sh.rotation.set(0, 0, deg(r[2]) * kk); RA.el.rotation.set(0, 0, deg(r[3]) * kk); relaxArms(LA, RA, r, kk);
      }
    }
    actArms(p, LA, RA);   // brazos hacia delante de las acciones (beber, abrir la puerta, sentado)
    waddle(p, body, torso, L, R, LA, RA);   // andar de pato (21-12-2026)
    soil(p, t);   // pantalón manchado
    head.rotation.z = deg(r[4]) * kk * 0.6 + 0.03 * Math.sin(t * 3); head.position.y = 0.62 + 0.008 * Math.sin(t * 2.2);
    const squeeze = has("squash_stretch") ? squash(p.bt, p.pose, p.mood) : 0;
    torso.scale.set(1 + squeeze * 0.4, 1 + 0.012 * Math.sin(t * 2.2) - squeeze, 1 + squeeze * 0.4);
    beard.position.y = 0.3 - 0.03 * open;
    if (p.outfit?.teen || teenWas) { beard.visible = !p.outfit?.teen; teenWas = !!p.outfit?.teen; }
    const useL = propInLeft(p.pose, run || walk, (p as { prop?: string }).prop), Pp = useL ? PL : PR, Po = useL ? PR : PL;
    crown.visible = p.prop === "crown"; halo.visible = p.prop === "halo"; Pp.beer.visible = p.prop === "beer"; Pp.flag.visible = p.prop === "flag"; Pp.phone.visible = p.prop === "phone"; Pp.pbank.visible = p.prop === "powerbank"; Pp.banana.visible = p.prop === "banana"; Pp.ruler.visible = p.prop === "ruler"; Po.beer.visible = Po.flag.visible = Po.phone.visible = Po.pbank.visible = Po.banana.visible = Po.ruler.visible = false; for (const n of COMMON_PROPS) { Pp[n].visible = p.prop === n; Po[n].visible = false; }
    { const bm = (Pp as unknown as Record<string, THREE.Object3D>).phone_light?.userData.beam as THREE.Object3D | undefined; if (bm) { bm.updateWorldMatrix(true, false); const el = bm.matrixWorld.elements, nz = el[6] / (Math.hypot(el[4], el[5], el[6]) || 1); bm.visible = !["phone", "plead", "sneak"].includes(p.pose) && Math.abs(nz) < 0.7; } }   // apuntando a cámara o de espaldas se veía como un disco gris
      // al oído o pegado al cuerpo, el haz no le lava la ropa
    bite(p, Pp as unknown as Record<string, THREE.Object3D>, Po as unknown as Record<string, THREE.Object3D>);
    kit(p.outfit, t); armor(p.outfit?.kind === "armor");
    const fq = faceOf(p), fo = chew(p, open); drawFace(fq, fo, t); if (has("clean_frame")) root.userData.redoFace = keepFace(() => drawFace(fq, fo, t));
    pickProp = (p as { gap?: number }).gap === undefined ? (p as { prop?: string }).prop : undefined; pickHid = backGrab(p);
    if (p.pose !== "run" && p.pose !== "walk") bigPose(p.pose, p.bt, t, body, torso, L, R, X);   // jump / fall / dance
    moodBody(faceOf(p).mood, t, head, torso);   // lenguaje corporal de la actitud
    settle(p, t, open, body, head, L, R);   // peso, cabeza al hablar y piernas que se asientan (19-12-2026)
    perform(p, t, { body, torso, head, L, R, LA, RA, open, inLeft: p.prop ? propInLeft(p.pose, false, p.prop) : undefined, big: !!p.prop && TWO_HANDS.has(p.prop) }, (d) => alive(rigFor({ ...p, bt: p.bt + d }, t + d), { ...p, bt: p.bt + d }, t + d, open), aliasOf, faceOf(p).mood, flatFoot);   // cuerpo entero (24-12-2026)
  };
  root.updateMatrixWorld(true);
  const hgt = new THREE.Box3().setFromObject(root).max.y;
  root.scale.setScalar(PERSON_M / hgt);   // norma común: mide 1,8 m de las botas a la gorra
  root.visible = false;
  return { root, pose: blended(root, pose) };
}

// ------------------------------------------------------------------ Rocco, el mapache de ORYNAX (Luis, 13-12-2026: personaje propio, «muy distinto de Earl»)
// Mapache de pie, con sudadera turquesa con capucha y bolsillo, pañuelo naranja, cola anillada, orejas redondas y antifaz. Mismas piezas,
// luz, contorno y sombra que los escenarios, mismas poses que Earl (RIG) y boca que habla con la voz. Mide lo mismo que una persona (1,8 m).
/** Variantes de la familia de Rocco (Luis, 18-12-2026: «dale mapache»): mismo mapache, otra ropa, otro pelaje y detalles. */
type RaccoonVar = { kind?: "possum"; gown?: boolean; role?: "cop" | "boss" | "doctor" | "cashier" | "santa" | "dad"; fur?: number; hood?: number; scarf?: number | null; h?: number; glasses?: boolean; stache?: boolean; lashes?: boolean; bow?: number; cap?: number; apron?: number; pearls?: boolean };
/** Un mapache cualquiera: pelo, sudadera, pañuelo, gorra o lazo, y estatura, de su número. */
const coonFolk = (i: number): RaccoonVar => { const r = (q: number) => { const x = Math.sin((i + 1) * 91.7 + q * 37.3) * 43758.5453; return x - Math.floor(x); }, of = <T,>(a: T[], q: number) => a[Math.floor(r(q) * a.length) % a.length], fem = r(1) < 0.45, hood = of([0xd9553f, 0x3f7fd0, 0xf2b82a, 0x4fae4a, 0x8a5cd6, 0xe86aa6, 0xf2efe6, 0x4a5a78, 0xe88a3a], 2), scarf = of([0xf2efe6, 0x2a3f6a, 0xc0283a, 0xf2b82a, 0x3a7a5a], 3);
  return { fur: of([0x8c8c92, 0x8a7a68, 0xa39480, 0x6f6f78, 0x9c9ca0, 0x75665a], 4), hood, scarf: r(5) < 0.3 ? null : scarf, h: 0.86 + 0.2 * r(6), glasses: r(7) < 0.25, stache: !fem && r(8) < 0.2, lashes: fem, bow: fem && r(9) < 0.6 ? of([0xe0305a, 0xffd23a, 0x3f7fd0, 0xff8fc0], 10) : undefined, cap: !fem && r(11) < 0.35 ? of([0x2a3f6a, 0xc0283a, 0x3a7a5a, 0x2b2f3a], 12) : undefined }; };
export const RACCOON_FAMILY: Record<string, RaccoonVar> = {
  dad: { role: "dad", fur: 0x7a7f88, hood: 0x7a5a3a, scarf: null, glasses: true, stache: true },
  mom: { fur: 0xa2a6ae, hood: 0xd86a8a, scarf: null, glasses: true, lashes: true, bow: 0xff6ab4, pearls: true, h: 0.95 },
  brother: { hood: 0xd23a3a, scarf: null, cap: 0x2a5ad0, h: 0.98 },
  sister: { fur: 0x9a9ea6, hood: 0xb06ad8, scarf: 0xffd23a, lashes: true, bow: 0xff6ab4, h: 0.92 },
  girlfriend: { fur: 0x969aa3, hood: 0xf4f4f2, scarf: 0xe03a4a, lashes: true, bow: 0xe03a4a, h: 0.95 },
  // reparto nuevo en el mundo de Rocco (19-12-2026, pendiente de que Luis lo apruebe)
  cop: { role: "cop", fur: 0x7e838c, hood: 0x2b3a6c, scarf: null, stache: true, h: 1.02 },
  boss: { role: "boss", fur: 0x8a8f98, hood: 0xf4f4f2, scarf: null, glasses: true },
  doctor: { role: "doctor", fur: 0x9a9ea6, hood: 0x6ac0d8, scarf: null, glasses: true, lashes: true, h: 0.96 },
  cashier: { role: "cashier", hood: 0xf4ecdc, scarf: null, cap: 0x2f8f5a, apron: 0x2f8f5a, lashes: true, h: 0.96 },   // de verde: con gorra y camisa rojas y peto azul recordaba a un personaje protegido (27-12-2026)
  mocker: { fur: 0x9ca0a8, hood: 0x2ecc71, scarf: null, cap: 0xffd23a, glasses: true, h: 1.03 },
  margaret: { fur: 0xc2dcf4, hood: 0xd4e9ff, scarf: null, gown: true, lashes: true, pearls: true, bow: 0x86aee0, h: 0.95 },   // Margaret, la fantasma, en el mundo de Rocco (26-12-2026)
  mei: { fur: 0xc8cad0, hood: 0xd6404a, scarf: null, glasses: true, lashes: true, bow: 0xffd23a, h: 0.86 },   // la abuela Mei (Chinatown, 31-12-2026)
  loretta: { fur: 0xb6b9c0, hood: 0xa678e0, scarf: 0xfff2dc, glasses: true, lashes: true, pearls: true, bow: 0x7a4ac0, h: 0.92 },   // Miss Loretta en el mundo de Rocco (26-12-2026)
  santa: { role: "santa", fur: 0xa8acb4, hood: 0xd6262e, scarf: null, h: 1.04 },   // Papá Noel mapache (21-12-2026)
  grandma: { fur: 0xc4c6cc, hood: 0x8a5ab0, scarf: null, glasses: true, lashes: true, pearls: true, bow: 0xe8d8f0, h: 0.9 },  possum: { kind: "possum", role: "boss", fur: 0xd9d8dc, hood: 0xf4f4f2, scarf: null, h: 1.02 },   // el jefe que también disimula (26-12-2026): zarigüeya, cara blanca, orejas negras, nariz y cola rosas
};
function buildRocco3D(k: Kit, v: RaccoonVar = {}) {
  const root = k.group(0, 0, 0); root.userData.air = true;
  const body = k.group(0, 0, 0, root);
  const POSSUM = v.kind === "possum", FUR = v.fur ?? 0x8e939c, DARK = 0x3a3d44, LIGHT = POSSUM ? 0xffffff : 0xe6e3da, HOOD = v.hood ?? 0x22a39a, SCARF = v.scarf === undefined ? 0xff8a1a : v.scarf;
  const HB = has("hero_body");   // propuesta 21-12-2026
  // quien lleva uniforme o traje lo lleva entero (24-12-2026): por debajo de la americana asomaba el bajo blanco de la camisa, como unos calzoncillos
  const PANTS = v.gown ? 0xffffff : has("cel_look") ? ({ boss: 0x33363e, cop: 0x232e54, santa: HOOD, doctor: HOOD } as Record<string, number>)[v.role ?? ""] : undefined; if (PANTS !== undefined) hipPiece(k.mesh(pelvisGeo(0.29, 0.236, 0.035), PANTS, 0, 0.62, 0, 0, body));
  const leg = (x: number) => { const hip = k.group(x, 0.62, 0, body); if (has("cel_look")) return hoseLeg(k, hip, 0.3, 0.26, PANTS ?? FUR, [0.118, 0.102, 0.088], false, (knee) => { cartoonShoe(k, knee, { w: 0.09, z0: -0.085, z1: 0.215, bottom: -0.31, color: DARK, paw: true }); }); const th = k.cyl(HB ? 0.115 : 0.1, HB ? 0.1 : 0.095, 0.3, FUR, 0, -0.15, 0, hip); th.castShadow = true;
    const knee = k.group(0, -0.3, 0, hip); k.ball(HB ? 0.104 : 0.099, FUR, 0, 0, 0, knee);   /* rodilla redonda: doblada, los dos cilindros se veían partidos (24-12-2026) */ k.cyl(HB ? 0.1 : 0.095, HB ? 0.085 : 0.08, 0.26, FUR, 0, -0.13, 0, knee);
    if (HB) roundShoe(k, knee, DARK, -0.31, 0.06, 0.068, 0.15); else k.box(0.17, 0.08, 0.26, DARK, 0, -0.27, 0.06, 0.04, knee); return { hip, knee }; };
  const L = leg(-0.12), R = leg(0.12);
  const soil = soilPants(k, body, L, R, 0.62, 0.12, HB ? 0.115 : 0.1, 0.3);   // pantalón manchado (21-12-2026)
  const torso = k.group(0, 0.62, 0, body);
  // el tronco como superficie (Wear.ts): cae recto hasta un bajo con goma (24-12-2026: era una píldora y acababa en pico entre las piernas, como un bañador)
  const TR: Trunk = { r: profile([[0.001, -0.066], [0.228, -0.06], [0.256, -0.03], [0.27, 0.06], [0.274, 0.2], [0.27, 0.42], [0.256, 0.53], [0.215, 0.63], [0.15, 0.7], [0.07, 0.742], [0.001, 0.755]]), sx: 1.08, sz: 0.85, y0: -0.066, y1: 0.755 };
  const hoodie = new THREE.Mesh(trunkGeo(TR), T(HOOD)); hoodie.castShadow = true; hoodie.receiveShadow = true;
  hoodie.add(new THREE.Mesh(hoodie.geometry, OUT(0.016))); torso.add(hoodie); if (!v.gown && !["boss", "doctor", "santa"].includes(v.role ?? "")) trunkFolds(hoodie, TR, v.role === "cop" || v.role === "dad" ? 0.035 : 0.012, v.role === "cop" || v.role === "dad" ? "tuck" : "loose");
  const neckwear: THREE.Object3D[] = []; const kit = has("cel_look") ? celOutfits(k, torso, TR, () => [LA, RA], [], neckwear) : teamKit(k, torso, 0.27, 0.33, 1.1, 1.02);   // tapa el bolsillo canguro   // equipación de parodia (S4)
  // ropa según su papel (Roles.ts, 24-12-2026: todos llevaban la misma sudadera de otro color)
  if (v.role === "cop") { copShirt(k, torso, TR, HOOD, T(0xf2c84a, 0.2)); waistBelt(k, torso, 0.286, 0.225, -0.01, 0x1d1d22, 0.07, 0xb8bcc4); }
  else if (v.role === "boss") { jacket(k, torso, TR, 0x3a3e46); necktie(k, torso, TR, 0xc8202a); collar(k, torso, TR, 0xf4f4f2, 0.026); }
  else if (v.role === "doctor") { jacket(k, torso, TR, 0xf6f6f4, true); stethoscope(k, torso, TR); }
  else if (v.role === "cashier") { apron(k, torso, TR, v.apron ?? 0x2f8f5a); nameTag(k, torso, TR); }
  else if (v.role === "santa") { santaTrim(k, torso, TR); waistBelt(k, torso, 0.292, 0.23, 0.1, 0x1d1d22, 0.08, 0xf2c84a); }
  else if (v.role === "dad") { braces(k, torso, TR, 0xa83232); waistBelt(k, torso, 0.286, 0.225, -0.01, 0x3a2a1a); }
  else if (v.gown) {   // la novia mapache (25-12-2026): vestido hasta los pies, dos volantes y lazo; antes, sudadera blanca y las patas al aire
    const pts = [[0.292, 0.06], [0.3, 0.0], [0.322, -0.14], [0.366, -0.34], [0.418, -0.55], [0.412, -0.585]].map(([x, y]) => new THREE.Vector2(x, y)).reverse(), sk = k.mesh(new THREE.LatheGeometry(pts, 44), 0xffffff, 0, 0, 0, 0.02, torso); sk.scale.z = 0.86; sk.castShadow = true;
    [[0.34, -0.2], [0.386, -0.4]].forEach(([q, y]) => { const r1 = k.mesh(new THREE.TorusGeometry(q, 0.022, 10, 48), 0xf3e6ee, 0, y, 0, 0, torso); r1.rotation.x = Math.PI / 2; r1.scale.y = 0.86; r1.userData.gown = true; });
    const sash = k.mesh(new THREE.CylinderGeometry(0.297, 0.303, 0.08, 40, 1), 0xf4a6c0, 0, 0.05, 0, 0.012, torso); sash.scale.z = 0.86; }
  else { hoodieBits(k, torso, TR, v.hood !== undefined ? shade(HOOD, 0.88) : 0x1c8a82, !v.pearls);
    const hem = k.mesh(new THREE.CylinderGeometry(1, 0.96, 0.06, 36, 1), shade(HOOD, 0.82), 0, -0.03, 0, 0.014, torso); hem.scale.set(0.27 * 1.08 + 0.004, 1, 0.27 * 0.85 + 0.004); }   // goma del bajo
  if (SCARF !== null) { const sc = k.mesh(new THREE.TorusGeometry(0.2, 0.06, 10, 22), SCARF, 0, 0.64, 0.02, 0.02, torso); sc.rotation.x = Math.PI / 2; neckwear.push(sc); }   // pañuelo
  if (v.pearls) pearls(k, torso, TR);   // collar de perlas
  if (!v.role && !v.gown) { const hood = k.mesh(new THREE.SphereGeometry(0.22, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), HOOD, 0, 0.6, -0.16, 0.02, torso); hood.rotation.x = -1.2; }   // capucha caída
  // cola anillada (gris oscuro y claro), curvada hacia arriba por detrás
  const tail = k.group(0, 0.12, -0.2, torso); tail.userData.tail = true; const brush = has("cel_look") && !POSSUM ? bushyTail(T(0xffffff), LIGHT, DARK, 1.02, 0.122) : null; if (brush) tail.add(brush.mesh);
  if (POSSUM) { const c = new THREE.CatmullRomCurve3([[0, -0.04, 0], [0.1, -0.12, -0.12], [0.34, 0.02, -0.2], [0.52, 0.36, -0.16], [0.44, 0.7, -0.1], [0.28, 0.72, -0.08]].map(([x, y, z]) => new THREE.Vector3(x, y, z))); const m = k.mesh(new THREE.TubeGeometry(c, 40, 0.05, 12, false), 0xf0a0b4, 0, 0, 0, 0.012, tail); m.castShadow = true; k.ball(0.05, 0xf0a0b4, 0.28, 0.72, -0.08, tail); k.ups.push((t) => { tail.rotation.z = 0.12 * Math.sin(t * 2.4); }); }   // de una pieza y con humor (Critter.ts)
  if (!brush && !POSSUM) for (let i = 0; i < 7; i++) { const a = -0.3 - i * 0.2; k.mesh(new THREE.SphereGeometry(0.1 - i * 0.004, 14, 10), i % 2 ? DARK : LIGHT, 0, -0.05 + i * 0.07 + Math.max(0, i - 3) * 0.03, -0.08 - i * 0.07 * Math.cos(a), 0.02, tail).scale.set(1, 1.25, 1); }
  const arm = (x: number) => {
    const SL = has("cel_look") ? (v.role === "boss" ? 0x3a3e46 : v.role === "doctor" ? 0xf6f6f4 : v.role === "santa" ? HOOD : null) : null;   // con chaqueta o bata, la manga es la de la chaqueta
    if (has("clay_depth")) return clayArm(k, torso, x, 0.55, .28, SL ?? HOOD, SL ?? FUR, DARK);
    const sh = k.group(x, 0.55, 0, torso); k.cyl(0.07, 0.062, 0.28, HOOD, 0, -0.14, 0, sh);
    const el = k.group(0, -0.28, 0, sh); k.cyl(0.058, 0.05, 0.26, FUR, 0, -0.13, 0, el); const hand = k.ball(0.07, DARK, 0, -0.29, 0, el); return { sh, el, hand }; };
  const LA = arm(-0.34), RA = arm(0.34);
  const armor = armorKit(k, torso, LA, RA, 0.27, 0.33, 1.1, 1.02);   // armadura casera (22-12-2026)
  if (HB) { bigHands([LA, RA]); if (!has("cel_look")) [-1, 1].forEach((sd) => { const cap = k.ball(0.1, HOOD, 0.29 * sd, 0.55, 0, torso); cap.scale.set(1, 0.85, 0.95); }); }   // hombros redondos
  const mkProps = (A: { el: THREE.Group }) => {
    const phone = k.group(0, -0.34, 0.09, A.el); HP.phone(k, phone, "on");
    const banana = k.group(0, -0.34, 0.07, A.el); const bb = k.mesh(new THREE.TorusGeometry(0.1, 0.026, 8, 12, 2.0), 0xffd23a, 0, 0.05, 0, 0.01, banana); bb.rotation.set(0, Math.PI / 2, 2.2); banana.scale.setScalar(1.7);
    const pizza = k.group(0, -0.34, 0.08, A.el); const sl = k.mesh(new THREE.ConeGeometry(0.16, 0.02, 3), 0xf2c060, 0, 0, 0, 0.005, pizza); sl.rotation.x = Math.PI / 2;
    [[0.02, 0.03], [-0.03, -0.02], [0.03, -0.05]].forEach(([x, y]) => k.cyl(0.022, 0.022, 0.012, 0xc8282e, x, 0.012, y, pizza, 10));
    const plate = k.group(0, -0.36, 0.1, A.el); k.cyl(0.15, 0.13, 0.012, 0xffffff, 0, 0, 0, plate, 22).rotation.x = Math.PI / 2;   // plato con cara humana (vídeo del cubo)
    const pf = label(k, ["◉  ◉", "▲", "‿‿‿"], 0.2, 0.2, "#ffffff", "#1d1d22", 0, 0, 0); pf.removeFromParent(); pf.position.z = 0.008; plate.add(pf);
    asThings({ phone, banana, pizza, plate }); return { phone, banana, pizza, plate, ...commonProps(k, A.el, -0.34, A === LA ? -1 : 1) };
  };
  const PL = mkProps(LA), PR = mkProps(RA);
  // cabeza
  const head = k.group(0, 0.66, 0, torso); head.scale.setScalar(1.42); head.userData.head = true;
  k.ball(0.3, FUR, 0, 0.3, 0, head).scale.set(1.08, 0.98, 1); const ears: THREE.Group[] = [];
  [-1, 1].forEach((s) => {   // mechones de las mejillas y orejas redondas con el interior oscuro
    ([[0.275, 0.25, 1.75, 0.155], [0.25, 0.165, 2.2, 0.15]] as const).forEach(([cx, cy, rz, ln]) => { const ch = k.mesh(tuftGeo(ln, 0.085, 0.35), LIGHT, s * cx, cy, 0.03, 0.02, head); ch.scale.x = -s; ch.rotation.z = -s * rz; if (has("clean_frame")) { ch.rotation.order = "YXZ"; ch.userData.tuft = s; } });   // dos mechones de pelo por mejilla, curvos (24-12-2026: eran dos conos rectos)
    const up = brush ? 0.078 : 0;   // con el acabado de serie gira desde donde nace (Critter.actEars), no sobre su propio centro
    const ear = k.group(s * (0.2 - up * 0.343), 0.56 - up * 0.94, -0.02, head); ear.userData.ear = s; ears.push(ear); k.mesh(new THREE.SphereGeometry(0.1, 20, 14), POSSUM ? 0x2b2d33 : FUR, 0, up, 0, 0.02, ear).scale.set(1, brush ? 1.16 : 1.1, 0.45);
    k.mesh(new THREE.SphereGeometry(0.06, 18, 12), POSSUM ? 0xf0a0b4 : DARK, 0, up - 0.005, 0.03, 0.01, ear).scale.set(1, brush ? 1.16 : 1.1, 0.4); ear.rotation.z = -s * 0.35;
  });
  const nose = k.ball(POSSUM ? 0.062 : 0.055, POSSUM ? 0xf08aa4 : 0x1d1d22, 0, 0.24, 0.31, head); nose.scale.set(1.2, 0.85, 1); nose.userData.nose = POSSUM ? 0xf0302a : 0xc42a38;
  if (v.bow !== undefined) { const rb = ribbon(k, head, v.bow, -0.2, 0.585, 0.06); rb.rotation.z = 0.22; rb.userData.bow = true; }   // lazo junto a la oreja
  if (v.role === "cop") policeCap(k, head, 0.5, 0.262, 0x1a2444, T(0xf2c84a, 0.2), (g) => { bill(k, 0.4, 0.18, 0x15151b, 0, 0.0, 0.19, g, 0.032, 0.022).rotation.x = 0.3; });
  if (v.role === "santa") { santaBeard(k, head, [0.312, 0.294, 0.3], 0.3, 0.165, 0.335, 1.5); santaHat(k, head, 0.5, 0.262); }
  if (v.stache) mustache(k, head, 0xc8c8cc, 0.12, 0, 0.182, 0.322, -1, 0.012);
  if (v.cap !== undefined) { const cg = k.group(0, 0.3, 0, head); cg.userData.jig = "hat";   // en su grupo (25-12-2026): con otro sombrero puesto se quita, como la de Earl
    const cp = k.mesh(new THREE.SphereGeometry(0.3, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.42), v.cap, 0, 0.06, 0, 0.03, cg); cp.scale.set(1.1, 0.9, 1.05);
    if (v.role === "cashier") bill(k, 0.42, 0.2, shade(v.cap, 0.9), 0, 0.145, 0.22, cg).rotation.x = 0.05;
    else { bill(k, 0.36, 0.2, v.cap, 0, 0.14, -0.26, cg, 0.03, 0.02);   // gorra hacia atrás: por delante se ve el hueco y la tira de ajuste
      const TC: Trunk = { r: (y) => 0.3 * Math.sqrt(Math.max(0.01, 1 - ((y - 0.36) / 0.27) ** 2)), sx: 1.1, sz: 1.05, y0: 0.42, y1: 0.63 };
      k.mesh(patch(TC, (q) => { const w = 0.078 * Math.sqrt(Math.max(0, 1 - (q * 0.98) ** 2)); return [0.436 + 0.072 * q, -w, w]; }, 0.003, 10, 10), shade(FUR, 0.72), 0, -0.3, 0, 0.006, cg);
      k.mesh(patch(TC, (q) => [0.426 + 0.024 * q, -0.088, 0.088], 0.012, 10, 3), shade(v.cap, 0.86), 0, -0.3, 0, 0.006, cg); } }
  const fc = document.createElement("canvas"); fc.width = 256; fc.height = 256; fine(fc, FACE_HD.hero); const fx = fc.getContext("2d")!; const ft = new THREE.CanvasTexture(fc); ft.colorSpace = THREE.SRGBColorSpace;
  const eyes = { x: 88, y: 108, rx: 24, ry: 26, iris: "#8a5025", brow: "#ece9e0", thickness: 18, dark: true, glass: !!v.glasses };
  const face = new THREE.Mesh(faceSurface(eyes, 0.312, Math.PI * 0.2, Math.PI * 0.6, Math.PI * 0.24, Math.PI * 0.56), faceMat(ft));
  if (v.role === "santa" && has("clean_frame")) shapeLips(face.geometry, 0.085);   // la boca, por delante de la barba (26-12-2026: hablaba sin boca)
  face.position.set(0, 0.3, 0); face.scale.set(1.08, 0.98, 1); head.add(face);
  const drawFace = (p: Person3D, open: number, t: number) => {
    const { mood } = p;
    const c = fx; c.clearRect(0, 0, 256, 256);
    if (POSSUM) { c.fillStyle = "#ffffff"; c.beginPath(); c.moveTo(128, 26); c.bezierCurveTo(222, 40, 240, 120, 206, 190); c.quadraticCurveTo(170, 246, 128, 246); c.quadraticCurveTo(86, 246, 50, 190); c.bezierCurveTo(16, 120, 34, 40, 128, 26); c.fill(); c.fillStyle = "#8b8894"; [88, 168].forEach((x) => { c.beginPath(); c.ellipse(x, 104, 33, 37, x < 128 ? 0.35 : -0.35, 0, Math.PI * 2); c.fill(); }); }   // cara de corazón blanca y ojeras
    else if (v.role !== "santa" || !has("clean_frame")) { c.fillStyle = "#ece9e0"; c.beginPath(); c.ellipse(128, 188, 62, 48, 0, 0, Math.PI * 2); c.fill(); }            // hocico claro (el de Papá Noel es la barba)
    if (!has("clay_depth")) [[86, 56], [170, 56]].forEach(([x, y]) => { c.beginPath(); c.ellipse(x, y, 30, 14, 0, 0, Math.PI * 2); c.fill(); });   // cejas claras
    if (!POSSUM) { c.fillStyle = "#2b2d33"; c.beginPath(); c.moveTo(18, 92); c.quadraticCurveTo(128, 60, 238, 92); c.quadraticCurveTo(246, 140, 196, 146); c.quadraticCurveTo(128, 120, 60, 146); c.quadraticCurveTo(10, 140, 18, 92); c.fill(); }   // antifaz
    const blink = Math.sin(t * 2.3 + 1) > 0.985;
    const lash = () => { if (v.lashes) [[88, 108], [168, 108]].forEach(([x, y], i) => { c.strokeStyle = "#111"; c.lineWidth = 4; [-1, 0, 1].forEach((j) => { c.beginPath(); c.moveTo(x + j * 9 + (i ? 4 : -4), y - 24); c.lineTo(x + j * 12 + (i ? 9 : -9), y - 36); c.stroke(); }); }); };
    if (has("clean_frame")) lash();   // por debajo de la ceja (26-12-2026: con el ceño fruncido parecían puntos de sutura en las cejas blancas)
    if (has("clay_depth")) { drawEyes(c, eyes, faceOf(p), t, open); if (!has("clean_frame")) lash();
      [[88, 108], [168, 108]].forEach(([x, y]) => {
        if (v.glasses) { c.strokeStyle = "#d8c07a"; c.lineWidth = 6; c.beginPath(); c.arc(x, y, 34, 0, Math.PI * 2); c.stroke(); }
      }); }
    else [[88, 108], [168, 108]].forEach(([x, y], i) => {
      c.save();
      if (has("cartoon_face") && !blink && (mood === "shock" || mood === "scared")) {
        const pop = 1 + 0.14 * Math.max(0, Math.sin(t * 13));
        c.translate(x, y); c.scale(pop, pop); c.translate(-x, -y);
      }
      c.fillStyle = "#fff"; c.lineWidth = 5; c.strokeStyle = "#111";
      c.beginPath(); c.ellipse(x, y, mood === "shock" ? 28 : 24, blink ? 4 : mood === "shock" ? 32 : 26, 0, 0, Math.PI * 2); c.fill(); c.stroke();
      if (!blink) { c.fillStyle = "#3a2a12"; c.beginPath(); c.arc(x + 2, y + 3, 12, 0, Math.PI * 2); c.fill(); c.fillStyle = "#111"; c.beginPath(); c.arc(x + 2, y + 3, 6, 0, Math.PI * 2); c.fill(); c.fillStyle = "#fff"; c.beginPath(); c.arc(x + 7, y - 3, 4, 0, Math.PI * 2); c.fill(); }
      const a = mood === "angry" ? 14 : mood === "scared" || mood === "shock" ? -12 : mood === "smug" ? -6 : 0, sg = i ? -1 : 1;
      c.strokeStyle = "#ece9e0"; c.lineWidth = 9; c.beginPath(); c.moveTo(x - 22, y - 38 - (a * sg) / 2); c.lineTo(x + 22, y - 38 + (a * sg) / 2); c.stroke();
      c.restore();
    });
    expression(c, mood, t, has("clean_frame") && (v.cap !== undefined || v.role === "santa"), false, p, true);   // marcas de la actitud (vena, sudor, lágrimas, rubor…): siempre
    if (has("clay_depth")) { drawLips(c, "muzzle", open, mood, p, t);
      }
    else {
      c.strokeStyle = "#111"; c.lineWidth = 6; c.fillStyle = "#4a1a1a";
      if (open > 0.06) { c.beginPath(); c.ellipse(128, 206, 26 - 4 * open, 6 + 22 * open, 0, 0, Math.PI * 2); c.fill(); c.stroke(); c.fillStyle = "#fff"; c.fillRect(118, 200 - 22 * open * 0.5, 9, 10); c.fillRect(129, 200 - 22 * open * 0.5, 9, 10); }   // dos paletas
      else if (mood === "happy" || mood === "smug") { c.beginPath(); c.moveTo(98, 200); c.quadraticCurveTo(128, 232, 158, 200); c.stroke(); c.fillStyle = "#fff"; c.fillRect(119, 206, 8, 10); c.fillRect(129, 206, 8, 10); }
      else { c.beginPath(); c.ellipse(128, 210, 12, mood === "shock" ? 16 : 8, 0, 0, Math.PI * 2); c.fill(); c.stroke(); }
      c.beginPath(); c.moveTo(128, 168); c.lineTo(128, 192); c.stroke();
    }
    ft.needsUpdate = true;
  };
  const deg = (a: number) => (a * Math.PI) / 180;
  const pose = (p: Person3D, t: number, open: number, X: number, Z: number) => {
    const run = p.pose === "run", walk = p.pose === "walk";
    root.position.set(X, 0, Z);
    body.rotation.y = run || walk || (p.pose === "fall" && p.heading !== undefined) ? cheat3q(p.heading ?? Math.PI / 2.4) : (p.turn ?? 0) + 0.15 * noise(t * 0.32, seedOf(p.fx, t - p.bt) + 50);   // gira un poco, sin vaivén de péndulo (20-12-2026)
    const r = alive(rigFor(p, t), p, t, open);
    const kk = gesture(p.bt, t, p.from);
    if (run || walk) {
      const st = stepOf(p), cyc = cycleOf(p, t, run, st), a = run ? 0.8 : 0.45, s1 = Math.sin(cyc);
      const gy = gaitLegs(L, R, cyc, run, root.scale.x, p.dist !== undefined && (p.gaitK ?? 1), st); legsToTravel(L.hip, R.hip, p); void a;   // pies que pisan sin resbalar (21-12-2026)
      const aa = run ? 1.0 : 0.6; LA.sh.rotation.set(-aa * s1, 0, 0); RA.sh.rotation.set(aa * s1, 0, 0);
      if (has("clay_depth")) strideArms(LA, RA, run, s1);
      else LA.el.rotation.x = RA.el.rotation.x = -(run ? 1.4 : 0.3);
      body.position.y = gy; body.rotation.z = 0; torso.rotation.z = (run ? 0.025 : 0.05) * Math.sin(cyc);   /* vaivén de cadera y vuelo en la carrera (19-12-2026) */ torso.rotation.x = (run ? 0.3 : 0.05) + 0.09 * Math.abs(Math.sin(cyc)); torso.rotation.y = (run ? 0.16 : 0.1) * s1;   /* hombros que giran contra las piernas (19-12-2026) */   // pie apoyado en el suelo (la cadera baja al abrir las piernas) + bote al pasar; inclinación al apoyar, como los virales
    } else {
      L.hip.rotation.set(0, 0, -0.04); R.hip.rotation.set(0, 0, 0.04); L.knee.rotation.x = R.knee.rotation.x = 0; body.position.y = 0; torso.rotation.x = 0;
      if (has("clay_depth")) {
        poseArm(LA, -1, r[0], r[1], kk);
        poseArm(RA, 1, r[2], r[3], kk);
      } else {
        LA.sh.rotation.set(0, 0, -deg(r[0]) * kk); LA.el.rotation.set(0, 0, -deg(r[1]) * kk); RA.sh.rotation.set(0, 0, deg(r[2]) * kk); RA.el.rotation.set(0, 0, deg(r[3]) * kk); relaxArms(LA, RA, r, kk);
      }
    }
    if (brush) { const act = { pose: p.pose, mood: faceOf(p).mood, state: buzzOf(p as never), bt: p.bt, from: p.from, side: p.gap !== undefined ? -(p.pair ?? 1) : -1, turn: run || walk ? 0 : body.rotation.y }, b = jiggle(p, t); brush.mesh.visible = !root.userData.boxed && !TUCKED.has(p.ride ?? ""); brush.update(act, t, b); actEars(ears, act, t, b); root.userData.onFloor = () => { root.updateWorldMatrix(true, false); tail.updateWorldMatrix(true, false); brush.update(act, t, b, root.matrixWorld.clone().invert().multiply(tail.matrixWorld)); }; }
    else tail.rotation.set(0.15 * Math.sin(t * 2.4), 0.35 * Math.sin(t * (run ? 9 : 3.1)), 0);   // la cola no para
    actArms(p, LA, RA);   // brazos hacia delante de las acciones (beber, abrir la puerta, sentado)
    waddle(p, body, torso, L, R, LA, RA);   // andar de pato (21-12-2026)
    soil(p, t);   // pantalón manchado
    head.rotation.z = deg(r[4]) * kk * 0.6 + 0.03 * Math.sin(t * 3); head.position.y = 0.66 + 0.008 * Math.sin(t * 2.2);
    const squeeze = has("squash_stretch") ? squash(p.bt, p.pose, p.mood) : 0;
    torso.scale.set(1 + squeeze * 0.4, 1 + 0.012 * Math.sin(t * 2.2) - squeeze, 1 + squeeze * 0.4);
    nose.position.y = 0.24 + 0.01 * open;
    const useL = propInLeft(p.pose, run || walk, (p as { prop?: string }).prop), Pp = useL ? PL : PR, Po = useL ? PR : PL;
    (Object.keys(Pp) as (keyof typeof Pp)[]).forEach((n) => { Pp[n].visible = p.prop === n; Po[n].visible = false; });
    bite(p, Pp as unknown as Record<string, THREE.Object3D>, Po as unknown as Record<string, THREE.Object3D>);
    kit(p.outfit, t); armor(p.outfit?.kind === "armor");
    const fq = faceOf(p), fo = chew(p, open); drawFace(fq, fo, t); if (has("clean_frame")) root.userData.redoFace = keepFace(() => drawFace(fq, fo, t));
    pickProp = (p as { gap?: number }).gap === undefined ? (p as { prop?: string }).prop : undefined; pickHid = backGrab(p);
    if (p.pose !== "run" && p.pose !== "walk") bigPose(p.pose, p.bt, t, body, torso, L, R, X);   // jump / fall / dance
    moodBody(faceOf(p).mood, t, head, torso);   // lenguaje corporal de la actitud
    settle(p, t, open, body, head, L, R);   // peso, cabeza al hablar y piernas que se asientan (19-12-2026)
    perform({ ...p, rocco: true }, t, { body, torso, head, L, R, LA, RA, open, inLeft: p.prop ? propInLeft(p.pose, false, p.prop) : undefined, big: !!p.prop && TWO_HANDS.has(p.prop) }, (d) => alive(rigFor({ ...p, bt: p.bt + d }, t + d), { ...p, bt: p.bt + d }, t + d, open), aliasOf, faceOf(p).mood, flatFoot);   // cuerpo entero (24-12-2026)
  };
  root.updateMatrixWorld(true);
  const hgt = new THREE.Box3().setFromObject(root).max.y;
  root.scale.setScalar((PERSON_M * (v.h ?? 1)) / hgt);
  root.visible = false;
  return { root, pose: blended(root, pose) };
}
// ------------------------------------------------------------------ Gary, el personaje secundario de What If Earl (Luis, 14-12-2026: diseño aprobado)
// El vecino perfecto que denuncia a Earl: lo contrario de Earl en silueta y color. Estrecho y recto, polo salmón metido por dentro, caquis con
// cinturón, zapatillas blancas, raya al lado, gafas y su carpeta de denuncias (siempre en la mano salvo prop "none"). Mismas piezas, luz,
// contorno, poses (RIG) y 1,8 m que Earl; habla con su propia voz (channel.json → humor.secondary.voice).
function buildGary3D(k: Kit, wear?: Record<string, any>) {   // `wear.robe`: en bata, con el nombre de su dueño en el pecho (30-12-2026)
  const root = k.group(0, 0, 0); root.userData.air = true;
  const body = k.group(0, 0, 0, root);
  const RB = wear?.robe as number | undefined, SK = 0xf2c8a8, POLO = RB ?? 0xf4a38c, COL = RB ? 0xffffff : 0xf8c4b4, KH = RB ? SK : 0xd8c08f, SH = RB ? 0xd6303a : 0xf6f6f2, HAIR = 0xc9b27a;
  const HB = has("hero_body");   // propuesta 21-12-2026: torso con forma, piernas con volumen, zapatillas redondas, hombros y manos
  const leg = (x: number) => { const hip = k.group(x, 0.74, 0, body); if (has("cel_look")) return hoseLeg(k, hip, 0.36, 0.32, KH, [0.104, 0.09, 0.082], true, (knee) => { cartoonShoe(k, knee, { w: 0.088, z0: -0.09, z1: 0.225, bottom: -0.385, color: SH }); }); const th = k.cyl(HB ? 0.1 : 0.08, HB ? 0.084 : 0.075, 0.36, KH, 0, -0.18, 0, hip); th.castShadow = true;
    const knee = k.group(0, -0.36, 0, hip); k.ball(HB ? 0.088 : 0.079, KH, 0, 0, 0, knee);   /* rodilla redonda: doblada, los dos cilindros se veían partidos (24-12-2026) */ k.cyl(HB ? 0.084 : 0.075, HB ? 0.072 : 0.07, 0.32, KH, 0, -0.16, 0, knee);
    if (HB) { roundShoe(k, knee, SH, -0.385, 0.065, 0.068, 0.16); return { hip, knee }; }
    k.box(0.15, 0.08, 0.28, SH, 0, -0.34, 0.06, 0.04, knee);
    k.box(0.152, 0.02, 0.282, 0xbfbfbf, 0, -0.375, 0.06, 0.008, knee); return { hip, knee }; };   // suela gris de la zapatilla
  const L = leg(-0.09), R = leg(0.09);
  const torso = k.group(0, 0.74, 0, body);
  if (RB) { const sk = k.mesh(new THREE.LatheGeometry([[0.2, 0.06], [0.225, -0.05], [0.262, -0.4], [0.25, -0.41]].map(([x, y]) => new THREE.Vector2(x, y)), 34), RB, 0, 0, 0, 0.016, torso); sk.scale.z = 0.86; k.mesh(new THREE.TorusGeometry(0.218, 0.024, 10, 34), 0xffffff, 0, 0.03, 0, 0.008, torso).rotation.x = Math.PI / 2; k.box(0.05, 0.2, 0.02, 0xffffff, 0.06, -0.08, 0.215, 0.01, torso); inked(torso, [String(wear?.name ?? "EARL")], 0.13, 0.055, 0.1, 0.36, 0.178, "#ffffff").rotation.x = -0.12; }
  const polo = HB ? new THREE.Mesh(torsoShape(false), T(POLO)) : new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.36, 6, 16), T(POLO));
  if (HB) { polo.position.y = -0.04; polo.scale.set(1.08, 1, 0.76); } else { polo.position.y = 0.34; polo.scale.set(1.0, 1, 0.72); } polo.castShadow = true;
  polo.add(new THREE.Mesh(polo.geometry, OUT(0.035))); torso.add(polo);
  if (HB) { const TG: Trunk = { r: profile(torsoProfile(false).map(([q, y]) => [q, y - 0.04])), sx: 1.08, sz: 0.76, y0: -0.04, y1: 0.72 }; if (!RB) trunkFolds(polo, TG, 0.07, "tuck");
    k.mesh(patch(TG, (v) => [0.38 + 0.2 * v, -0.022, 0.022], 0.007, 4), COL, 0, 0, 0, 0.006, torso);   // tapeta
    [-1, 1].forEach((s) => k.mesh(patch(TG, (v) => { const a2 = 0.012 + 0.03 * v, b2 = 0.075 + 0.05 * v; return [0.55 + 0.075 * v, Math.min(a2 * s, b2 * s), Math.max(a2 * s, b2 * s)]; }, 0.02, 6, 6), COL, 0, 0, 0, 0.012, torso));   // cuello del polo, posado en los hombros
    [0.52, 0.45].forEach((y) => { const bt = k.mesh(new THREE.SphereGeometry(0.0125, 12, 8), 0xffffff, 0, 0, 0, 0, torso); stick(bt, TG, 0, y, 0.01); bt.scale.z = 0.5; }); }   // botones
  else { [-1, 1].forEach((s) => { const c = k.box(0.12, 0.03, 0.07, COL, 0.065 * s, 0.6, 0.12, 0.01, torso); c.rotation.z = 0.35 * s; });
    [0.5, 0.44].forEach((y) => k.ball(0.012, 0xffffff, 0, y, 0.15, torso)); }
  if (has("cel_look")) hipPiece(k.mesh(pelvisGeo(0.203, 0.144, 0.055), KH, 0, 0.74, 0, 0, body));
  waistBelt(k, torso, HB ? 0.185 * 1.08 : 0.152, HB ? 0.185 * 0.76 : 0.11, HB ? 0.035 : 0.03, 0x3a2a1a, 0.055);   // cinturón con hebilla pegado al cuerpo: polo por dentro
  const arm = (x: number) => { if (has("cel_look")) { const a = clayArm(k, torso, x, 0.6, .29, POLO, SK, SK); if (x > 0) { k.cyl(0.0592, 0.0592, 0.024, 0xc8c8cc, 0, -0.186, 0, a.el, 26); const w = k.cyl(0.03, 0.03, 0.014, 0xf4f1e6, 0, -0.186, 0.062, a.el, 24); w.rotation.x = Math.PI / 2; k.mesh(new THREE.TorusGeometry(0.03, 0.006, 8, 24), 0xc8c8cc, 0, -0.186, 0.066, 0, a.el); } return a; }   // Gary también, con brazo de dibujo y dedos
    const sh = k.group(x, 0.6, 0, torso); k.cyl(0.065, 0.06, 0.12, POLO, 0, -0.05, 0, sh); k.cyl(0.048, 0.046, 0.2, SK, 0, -0.18, 0, sh);
    const el = k.group(0, -0.29, 0, sh); k.cyl(0.046, 0.042, 0.27, SK, 0, -0.135, 0, el); const hand = k.ball(0.065, SK, 0, -0.29, 0, el);
    k.cyl(0.03, 0.03, 0.012, 0xc8c8cc, 0, -0.22, 0, el, 12); return { sh, el, hand }; };   // reloj
  const LA = arm(HB ? -0.29 : -0.27), RA = arm(HB ? 0.29 : 0.27);
  if (HB) { bigHands([LA, RA], 1.22, 1.2, 2); if (!has("cel_look")) [-1, 1].forEach((sd) => { const cap = k.ball(0.085, POLO, 0.25 * sd, 0.6, 0, torso); cap.scale.set(1, 0.85, 0.95); }); }   // hombros redondos
  const mkProps = (A: { el: THREE.Group }) => {
    const clipboard = k.group(0, -0.36, 0.07, A.el); k.box(0.24, 0.32, 0.014, 0x8a6a3a, 0, -0.08, 0, 0.004, clipboard);
    const sheet = label(k, ["VIOLATION", "#47", "_______", "_______"], 0.2, 0.26, "#ffffff", "#1d1d22", 0, 0, 0); sheet.removeFromParent(); sheet.position.set(0, -0.09, 0.009); sheet.rotation.z = Math.PI; clipboard.add(sheet);
    k.box(0.1, 0.035, 0.02, 0xb8b8bc, 0, 0.065, 0.006, 0.004, clipboard);
    const phone = k.group(0, -0.36, 0.09, A.el); HP.phone(k, phone, "on");
    const tape = k.group(0, -0.36, 0.07, A.el); k.cyl(0.07, 0.07, 0.05, 0xf2c84a, 0, 0, 0, tape, 16).rotation.x = Math.PI / 2; k.box(0.025, 0.3, 0.004, 0xf2e04a, 0.06, -0.16, 0, 0.002, tape);
    const whistle = k.group(0, -0.36, 0.07, A.el); k.box(0.09, 0.04, 0.04, 0xc8c8cc, 0, 0, 0, 0.015, whistle);
    asThings({ clipboard, phone, tape, whistle }); return { clipboard, phone, tape, whistle, ...commonProps(k, A.el, -0.36, A === LA ? -1 : 1) };
  };
  const PL = mkProps(LA), PR = mkProps(RA);
  // cabeza: alargada, raya al lado bien peinada
  const head = k.group(0, 0.62, 0, torso); head.scale.setScalar(1.3); head.userData.head = true;
  const skull = k.ball(0.27, SK, 0, 0.3, 0, head); skull.scale.set(0.95, 1.1, 0.95);
  [-0.26, 0.26].forEach((x) => has("cel_look") ? cartoonEar(k, head, x, 0.28, 0.052, SK) : k.ball(0.05, SK, x, 0.28, 0, head));
  combHair(k, head, "short", HAIR, [0.2565, 0.297, 0.2565], 0.3, 0.028, { part: -1, puff: 0.2, thick: 0.12, locks: 11, front: 0.64 });   // repeinado con raya al lado (Hair.ts)
  // 26-12-2026 (nivel de estudio): era el único del reparto con ojos de dos círculos, sin párpados ni boca que siga la voz. Misma cara de siempre (gafas redondas, raya al lado), dibujada como las demás
  const NEW = has("clean_frame"); k.mesh(new THREE.SphereGeometry(NEW ? 0.052 : 0.04, 20, 14), NEW ? 0xf0b494 : 0xeab89a, 0, NEW ? 0.262 : 0.27, 0.27, NEW ? 0.012 : 0, head).userData.nose = 0xf0443a;   // nariz recta
  const fc = document.createElement("canvas"); fc.width = 256; fc.height = 256; fine(fc, FACE_HD.rest); const fx = fc.getContext("2d")!; const ft = new THREE.CanvasTexture(fc); ft.colorSpace = THREE.SRGBColorSpace;
  const eyes = { x: 94, y: 106, rx: 21, ry: 24, iris: "#4f7a5a", brow: "#9a7f42", thickness: 10, glass: true };
  const face = new THREE.Mesh(NEW ? faceSurface(eyes, 0.2825, Math.PI * 0.24, Math.PI * 0.52, Math.PI * 0.22, Math.PI * 0.55) : new THREE.SphereGeometry(0.29, 24, 16, Math.PI * 0.24, Math.PI * 0.52, Math.PI * 0.22, Math.PI * 0.55), faceMat(ft));
  if (NEW) shapeLips(face.geometry, 0.004); face.position.set(0, 0.3, 0); face.scale.set(0.95, 1.1, 0.95); head.add(face);
  const drawFace = (mood: string, open: number, t: number, who?: Person3D) => {
    const c = fx; c.clearRect(0, 0, 256, 256); c.lineWidth = 6; c.strokeStyle = "#1d1d22";
    if (NEW && who) { const q = faceOf(who); drawEyes(c, eyes, q.mood === "neutral" && !q.state ? { ...q, mood: "bored" } : q, t, open);   // de normal, un poco de desaprobación
      c.strokeStyle = "#1d1d22"; c.lineWidth = 5; for (const x of [94, 162]) { c.beginPath(); c.arc(x, 106, 31, 0, Math.PI * 2); c.stroke(); } c.beginPath(); c.moveTo(125, 104); c.quadraticCurveTo(128, 101, 131, 104); c.stroke();
      expression(c, mood, t, true, false, q); drawLips(c, "beard", open, mood, q, t); ft.needsUpdate = true; return; }
    const blink = Math.sin(t * 1.7 + 1) > 0.985;
    [[94, 104], [162, 104]].forEach(([x, y], i) => {
      c.save();
      if (has("cartoon_face") && !blink && (mood === "shock" || mood === "scared")) {
        const pop = 1 + 0.14 * Math.max(0, Math.sin(t * 13));
        c.translate(x, y); c.scale(pop, pop); c.translate(-x, -y);
      }
      c.fillStyle = "#fff"; c.beginPath(); c.ellipse(x, y, mood === "shock" ? 22 : 17, blink ? 3 : mood === "shock" ? 24 : mood === "smug" ? 12 : 18, 0, 0, Math.PI * 2); c.fill(); c.stroke();
      if (!blink) { c.fillStyle = "#1d1d22"; c.beginPath(); c.arc(x + 2, y + 2, 8, 0, Math.PI * 2); c.fill(); c.fillStyle = "#fff"; c.beginPath(); c.arc(x + 5, y - 2, 3, 0, Math.PI * 2); c.fill(); }
      c.lineWidth = 5; c.beginPath(); c.arc(x, y, 30, 0, Math.PI * 2); c.stroke(); c.lineWidth = 6;   // gafas redondas
      const a = mood === "angry" ? 16 : mood === "scared" || mood === "shock" ? -12 : mood === "smug" ? 10 : 4, sg = i ? -1 : 1;   // siempre un poco de desaprobación
      c.strokeStyle = "#8a7a4a"; c.lineWidth = 7; c.beginPath(); c.moveTo(x - 20, y - 40 - (a * sg) / 2); c.lineTo(x + 20, y - 40 + (a * sg) / 2); c.stroke(); c.strokeStyle = "#1d1d22"; c.lineWidth = 6;
      c.restore();
    });
    expression(c, mood, t);   // marcas de la actitud (vena, sudor, lágrimas, rubor…): siempre
    c.lineWidth = 5; c.beginPath(); c.moveTo(124, 104); c.lineTo(132, 104); c.stroke(); c.lineWidth = 6;   // puente de las gafas
    c.fillStyle = "#5a1a1a";
    if (open > 0.06) { c.beginPath(); c.ellipse(128, 190, 24 - 4 * open, 5 + 22 * open, 0, 0, Math.PI * 2); c.fill(); c.stroke(); c.fillStyle = "#fff"; c.fillRect(112, 186 - 20 * open, 32, 7); }
    else if (mood === "happy" || mood === "smug") { c.beginPath(); c.moveTo(100, 188); c.quadraticCurveTo(140, 206, 160, 180); c.stroke(); }   // sonrisita de lado
    else if (mood === "shock") { c.beginPath(); c.ellipse(128, 192, 12, 16, 0, 0, Math.PI * 2); c.fill(); c.stroke(); }
    else { c.beginPath(); c.moveTo(106, 192); c.lineTo(150, 190); c.stroke(); }   // labios apretados
    ft.needsUpdate = true;
  };
  const deg = (a: number) => (a * Math.PI) / 180;
  const pose = (p: Person3D, t: number, open: number, X: number, Z: number) => {
    const run = p.pose === "run", walk = p.pose === "walk";
    root.position.set(X, 0, Z);
    body.rotation.y = run || walk || (p.pose === "fall" && p.heading !== undefined) ? cheat3q(p.heading ?? -Math.PI / 2.4) : (p.turn ?? -0.12) - 0.1 * Math.sin(t * 0.6);   // mira un poco hacia Earl (que está a su izquierda)
    const r = alive(rigFor(p, t), p, t, open);
    const kk = gesture(p.bt, t, p.from);
    if (run || walk) {
      const st = stepOf(p), cyc = cycleOf(p, t, run, st), a = run ? 0.8 : 0.45, s1 = Math.sin(cyc);
      const gy = gaitLegs(L, R, cyc, run, root.scale.x, p.dist !== undefined && (p.gaitK ?? 1), st); legsToTravel(L.hip, R.hip, p); void a;   // pies que pisan sin resbalar (21-12-2026)
      const aa = run ? 1.0 : 0.6; LA.sh.rotation.set(-aa * s1, 0, 0); RA.sh.rotation.set(aa * s1, 0, 0); LA.el.rotation.x = RA.el.rotation.x = -(run ? 1.4 : 0.3);
      body.position.y = gy; body.rotation.z = 0; torso.rotation.z = (run ? 0.025 : 0.05) * Math.sin(cyc);   /* vaivén de cadera y vuelo en la carrera (19-12-2026) */ torso.rotation.x = (run ? 0.3 : 0.02) + 0.09 * Math.abs(Math.sin(cyc));   // pie apoyado en el suelo (la cadera baja al abrir las piernas) + bote al pasar; inclinación al apoyar, como los virales
    } else {
      L.hip.rotation.set(0, 0, -0.02); R.hip.rotation.set(0, 0, 0.02); L.knee.rotation.x = R.knee.rotation.x = 0; body.position.y = 0; torso.rotation.x = 0;
      LA.sh.rotation.set(0, 0, -deg(r[0]) * kk); LA.el.rotation.set(0, 0, -deg(r[1]) * kk); RA.sh.rotation.set(0, 0, deg(r[2]) * kk); RA.el.rotation.set(0, 0, deg(r[3]) * kk); relaxArms(LA, RA, r, kk);
      if (r[0] < 25 && r[2] < 25 && (p.prop ?? "clipboard") === "clipboard") { LA.sh.rotation.set(-0.5, 0, -0.15); LA.el.rotation.set(-1.25, 0, 0); }   // de pie: la carpeta contra el pecho
    }
    actArms(p, LA, RA);   // brazos hacia delante de las acciones (beber, abrir la puerta, sentado)
    waddle(p, body, torso, L, R, LA, RA);   // andar de pato (21-12-2026)
    head.rotation.z = deg(r[4]) * kk * 0.6 + 0.02 * Math.sin(t * 2.6); head.position.y = 0.62 + 0.006 * Math.sin(t * 2.0); head.rotation.x = -0.05;   // barbilla alta
    torso.scale.set(1, 1 + 0.01 * Math.sin(t * 2.0), 1);
    const prop = p.prop ?? (FREE_HANDS(aliasOf(p.pose)) ? undefined : "clipboard");
    const standClip = !(run || walk) && r[0] < 25 && r[2] < 25 && prop === "clipboard";
    const useL = standClip ? true : propInLeft(p.pose, run || walk, (p as { prop?: string }).prop), Pp = useL ? PL : PR, Po = useL ? PR : PL;
    (Object.keys(Pp) as (keyof typeof Pp)[]).forEach((n) => { Pp[n].visible = prop === n; Po[n].visible = false; });
    bite({ pose: p.pose, bt: p.bt, prop: prop as string | undefined }, Pp as unknown as Record<string, THREE.Object3D>, Po as unknown as Record<string, THREE.Object3D>);   // la familia y el reparto también se lo llevan a la boca
    const fm = faceOf(p).mood, fo = chew(p, open); drawFace(fm, fo, t, p); if (has("clean_frame")) root.userData.redoFace = keepFace(() => drawFace(fm, fo, t, p));   // Gary y el reparto también mastican
    pickProp = (p as { gap?: number }).gap === undefined ? (p as { prop?: string }).prop : undefined; pickHid = backGrab(p);
    if (p.pose !== "run" && p.pose !== "walk") bigPose(p.pose, p.bt, t, body, torso, L, R, X);   // jump / fall / dance
    moodBody(faceOf(p).mood, t, head, torso);   // lenguaje corporal de la actitud
    settle(p, t, open, body, head, L, R);   // peso, cabeza al hablar y piernas que se asientan (19-12-2026)
    perform(p, t, { body, torso, head, L, R, LA, RA, open, inLeft: p.prop ? propInLeft(p.pose, false, p.prop) : undefined, big: !!p.prop && TWO_HANDS.has(p.prop) }, (d) => alive(rigFor({ ...p, bt: p.bt + d }, t + d), { ...p, bt: p.bt + d }, t + d, open), aliasOf, faceOf(p).mood, flatFoot);   // cuerpo entero (24-12-2026)
  };
  root.updateMatrixWorld(true);
  const hgt = new THREE.Box3().setFromObject(root).max.y;
  root.scale.setScalar(PERSON_M / hgt);   // norma común: 1,8 m
  root.visible = false;
  return { root, pose: blended(root, pose) };
}

// ------------------------------------------------------------------ familia (Luis, 18-12-2026: «unos personajes como su padre, su madre,
// hermano y hermana, novia, un perrete y un gato que se ponen cuando sea necesario»). Salen en el hueco del secundario con el gráfico
// mascota `who: "dad" | "mom" | "brother" | "sister" | "girlfriend" | "dog" | "cat"` y hablan con `speaker: <el mismo>` (voz en
// channel.json → humor.family). Mismo acabado, contorno, poses (RIG) y escala real que Earl; los animales a su tamaño real.
type FamSpec = { h: number; skin: number; top: number; top2?: number; bottom: number; skirt?: boolean; shoes: number; belly: number;
  hair: "bald" | "bun" | "spiky" | "ponytail" | "long" | "short" | "crop" | "curls" | "afro" | "braids" | "locs" | "puffs" | "fade" | "bob"; hairC: number; glasses?: boolean; stache?: number; lashes?: boolean; lips?: string;
  pearls?: boolean; hoodie?: boolean; suspenders?: number; earrings?: number; santa?: boolean 
  hat?: "police" | "cap" | "cap_back" | "none"; hatC?: number; tank?: boolean; /** pantalón corto de correr: la pierna al aire */ shorts?: boolean; badge?: boolean; tie?: number; coat?: number; apron?: number; tag?: boolean; steth?: boolean; swat?: boolean; stripe?: number; long?: boolean; beard?: number; gown?: boolean; /** camisa o vestido de flores: color de la flor */ floral?: string; /** letras en el pecho (camiseta de la reunión familiar) */ tee?: string[] };
/** La misma persona con la camiseta de la reunión familiar (26-12-2026). */
export const REUNION = { c: 0x6a2fb8, ink: "#ffd23a", text: ["JOHNSON", "FAMILY", "REUNION"] };
export const teeOf = (f: FamSpec, text: string[] = REUNION.text): FamSpec => ({ ...f, top: REUNION.c, top2: undefined, coat: undefined, apron: undefined, hoodie: false, suspenders: undefined, stripe: undefined, floral: undefined, tie: undefined, tag: false, pearls: false, bottom: f.skirt ? 0xf4f1e8 : f.bottom === REUNION.c ? 0x2a3a5a : f.bottom, tee: text });
/** La misma persona de luto: ellos, traje y corbata negros; ellas, de negro entero. */
export const mournOf = (f: FamSpec): FamSpec => (f.lashes || f.skirt ? { ...f, top: 0x2a2a36, top2: undefined, bottom: 0x24242e, apron: undefined, hoodie: false, floral: undefined, stripe: undefined, tee: undefined, shoes: 0x17171c } : { ...f, top: 0xf4f4f2, top2: undefined, coat: 0x2a2a36, bottom: 0x24242e, tie: 0x15151c, apron: undefined, hoodie: false, floral: undefined, stripe: undefined, suspenders: undefined, tee: undefined, shoes: 0x17171c });
/** Quien lleva velo va de novia (25-12-2026, «you get married at the door»: salía con velo, blusa roja y falda negra): la misma persona, de blanco y con falda hasta los pies. */
export const brideOf = (f: FamSpec): FamSpec => ({ ...f, top: 0xffffff, top2: undefined, bottom: 0xffffff, coat: undefined, apron: undefined, hoodie: false, tag: false, skirt: true, gown: true, shoes: 0xf4f4f2 });
export const FAMILY: Record<string, FamSpec> = {
  dad: { h: 1.8, skin: 0xf0b48c, top: 0x4a7a4a, top2: 0x2e5a2e, bottom: 0x7a6a50, shoes: 0x5a3a1a, belly: 1.25, hair: "bald", hairC: 0xb8b8b8, glasses: true, stache: 0xb0b0b0, suspenders: 0xa83232 },
  mom: { h: 1.68, skin: 0xf4c4a4, top: 0xd86a8a, top2: 0x9a3a5a, bottom: 0x8a5ab0, skirt: true, shoes: 0x8a3a5a, belly: 1.08, hair: "bun", hairC: 0x8a6a4a, glasses: true, lashes: true, lips: "#c8406a", pearls: true },
  brother: { h: 1.78, skin: 0xf2b88f, top: 0x3a6ad0, top2: 0x2a4ea0, bottom: 0x5a6a7a, shoes: 0xf4f4f2, belly: 0.95, hair: "spiky", hairC: 0x6a4a22, hoodie: true },
  sister: { h: 1.64, skin: 0xf2b88f, top: 0xb06ad8, top2: 0x8a4ab0, bottom: 0x3d5f99, shoes: 0xf4f4f2, belly: 0.9, hair: "ponytail", hairC: 0x7a4a22, lashes: true, lips: "#d0506a", hoodie: true },
  girlfriend: { h: 1.7, skin: 0xe8b896, top: 0xe03a4a, bottom: 0x2a2a3a, skirt: true, shoes: 0x1d1d22, belly: 0.92, hair: "long", hairC: 0x3a2214, lashes: true, lips: "#c0283a", earrings: 0xffd23a },
  // reparto nuevo (19-12-2026, propuesta para Luis: los papeles que más salen en las historias de EE. UU.). Bloqueados hasta que él apruebe
  // su aspecto (channel.json → humor.cast_approved; validate._family_rules)
  cop: { h: 1.82, skin: 0xe8a880, top: 0x23305a, top2: 0x1a2444, bottom: 0x1a2444, shoes: 0x1d1d22, belly: 1.18, hair: "short", hairC: 0x3a2a1a, stache: 0x3a2a1a, hat: "police", hatC: 0x1a2444, badge: true },
  boss: { h: 1.8, skin: 0xf2c8a8, top: 0xf4f4f2, top2: 0x3a3e46, bottom: 0x3a3e46, shoes: 0x1d1d22, belly: 1.1, hair: "bald", hairC: 0x9a9a9a, glasses: true, tie: 0xc8202a, coat: 0x3a3e46 },
  doctor: { h: 1.72, skin: 0xc8946a, top: 0x6ac0d8, bottom: 0x6ac0d8, shoes: 0xf4f4f2, belly: 0.95, hair: "bun", hairC: 0x1d1414, glasses: true, lashes: true, coat: 0xf6f6f4, steth: true },
  cashier: { h: 1.74, skin: 0x8a5a3a, top: 0xd6262e, bottom: 0x2a2a35, shoes: 0x1d1d22, belly: 0.98, hair: "ponytail", hairC: 0x1d1414, lashes: true, apron: 0x2a6ad6, tag: true },
  // personaje burlón (20-12-2026, mejora 7 de 10; patrón de los virales analizados): el vecino chulo que se ríe de cada desastre.
  // Bloqueado hasta que Luis apruebe su aspecto y su voz (channel.json → humor.mocker_approved; validate._family_rules)
  mocker: { h: 1.84, skin: 0xf2c09a, top: 0x2ecc71, top2: 0x1e9a52, bottom: 0x8a8f98, shoes: 0xf4f4f2, belly: 0.9, hair: "spiky", hairC: 0xe8c860, glasses: true, hoodie: true, earrings: 0xffd23a },
  // Papá Noel (21-12-2026, idea de Luis: «pillas a un ladrón y es Papá Noel»): traje rojo con ribete blanco, cinturón negro con hebilla
  // dorada, barba y bigote blancos de algodón, gorro con borla, guantes blancos y botas negras. Personaje libre (tradición popular).
  santa: { h: 1.78, skin: 0xf4c2a8, top: 0xd6262e, bottom: 0xd6262e, shoes: 0x1d1d22, belly: 1.42, hair: "short", hairC: 0xf4f4f2, santa: true },
  // Miss Loretta (26-12-2026, idea de Luis: el único blanco del barrio): la vecina que manda en la calle desde su mecedora. Habla (voz en channel.json → humor.family.loretta)
  // la abuela Mei, 84 años, la que manda en la mesa de mahjong de Chinatown (31-12-2026): chaleco acolchado rojo, moño blanco y gafas. Habla (humor.family.mei)
  mei: { h: 1.44, skin: 0xf0cda4, top: 0x4a5a86, top2: 0xd6404a, bottom: 0x3a3f58, shoes: 0x1d1d22, belly: 1.12, hair: "bun", hairC: 0xeceef2, glasses: true, lashes: true, lips: "#c84a5a", earrings: 0x3aa87a },
  loretta: { h: 1.62, skin: 0xa86e4a, top: 0xfff2dc, top2: 0xa678e0, bottom: 0x7a4ac0, skirt: true, shoes: 0x5a3a7a, belly: 1.08, hair: "curls", hairC: 0xdfe0ea, glasses: true, pearls: true, lashes: true, lips: "#a83a5a", earrings: 0xfff6e0 },
  grandma: { h: 1.6, skin: 0xf0c8b0, top: 0xe8d8f0, top2: 0x8a5ab0, bottom: 0x8a5ab0, skirt: true, shoes: 0x5a3a2a, belly: 1.05, hair: "bun", hairC: 0xe8e8e8, glasses: true, pearls: true, lips: "#c8607a" },
  // Margaret (26-12-2026, recreación del compañero de piso): la fantasma que venía con el piso desde 1893. Vestido claro, moño y perlas; la cola y el flote los pone la pieza (`actor` con `ghost: true`, Pieces14.ghostly). Habla (voz en channel.json → humor.family.margaret); pendiente de que Luis la vea
  margaret: { h: 1.72, skin: 0xb9dcf6, top: 0xd4e9ff, bottom: 0xd4e9ff, skirt: true, gown: true, shoes: 0xd4e9ff, belly: 0.9, hair: "bun", hairC: 0x86aee0, lashes: true, lips: "#4a6ac0", pearls: true, earrings: 0xf4fbff },
};
export const CAST_NEW = ["cop", "boss", "doctor", "cashier", "loretta", "mei", "grandma", "mocker", "santa", "margaret"] as const;
// Vecinos para crowd_cast (23-12-2026, Nochebuena en la casa equivocada): otra familia con jersey de Navidad, distinta de la de Earl
export const CROWD_CAST: Record<string, FamSpec> = {
  // LOS VECINOS DE LA BARBACOA (26-12-2026): gente con nombre, cada uno con su peinado, su ropa y su manera de estar
  // vecinos de Chinatown (31-12-2026): las otras dos de la mesa, el de la pescadería y la de la panadería
  lin: { h: 1.5, skin: 0xe8c094, top: 0x8a5ac0, bottom: 0x4a3a6a, shoes: 0x5a3a7a, belly: 1.2, hair: "curls", hairC: 0x8a8d98, lashes: true, lips: "#b8406a", floral: "#ffe08a", earrings: 0xffd23a },
  suyin: { h: 1.56, skin: 0xf2d0aa, top: 0x2fa88a, top2: 0xf4e8c8, bottom: 0x2a5a52, shoes: 0x2a2a30, belly: 0.98, hair: "bob", hairC: 0xd4d6de, glasses: true, lashes: true, lips: "#c0506a" },
  // la carne asada (31-12-2026): la abuela, el tío, la tía que lleva el baile y dos primos
  abuela: { h: 1.48, skin: 0xc98f66, top: 0xb8407a, top2: 0xfff0d8, bottom: 0x4a3a6a, skirt: true, shoes: 0x3a2a30, belly: 1.2, hair: "bun", hairC: 0xe8e8ee, apron: 0xfff4e0, glasses: true, lashes: true, lips: "#b8324a", earrings: 0xffd23a },
  tio: { h: 1.78, skin: 0xb87d54, top: 0xf4ecd8, bottom: 0x3a5a8a, shoes: 0x7a4a2a, belly: 1.36, hair: "short", hairC: 0x2a2220, stache: 0x2a2220 },
  tia: { h: 1.64, skin: 0xc68a60, top: 0xf0a020, bottom: 0xe0503a, skirt: true, shoes: 0xc0304a, belly: 1.14, hair: "long", hairC: 0x3a2420, lashes: true, lips: "#d0304a", earrings: 0xffd23a, floral: "#ffffff" },
  primo: { h: 1.8, skin: 0xbf865c, top: 0x2f8f6a, bottom: 0x2f3a55, shoes: 0xf4f4f2, belly: 1.0, hair: "short", hairC: 0x1f1a1a },
  prima: { h: 1.62, skin: 0xcf9870, top: 0x5a6ae0, bottom: 0x3a4460, shoes: 0xf4f4f2, belly: 0.94, hair: "ponytail", hairC: 0x2a1c1a, lashes: true, lips: "#d0506a" },
  mr_chen: { h: 1.74, skin: 0xe4b98a, top: 0xf4f4f2, bottom: 0x3a4a6a, shoes: 0x2f6f5a, belly: 1.16, hair: "short", hairC: 0x2a2624, apron: 0x2f6fd0, stache: 0x2a2624 },
  yuna: { h: 1.66, skin: 0xf2cfa6, top: 0xffd9e4, bottom: 0x4a4e60, shoes: 0xf4f4f2, belly: 0.94, hair: "ponytail", hairC: 0x1f1c20, apron: 0xe0506a, lashes: true, lips: "#d0506a" },
  bernice: { h: 1.76, skin: 0x8a5638, top: 0x18b4aa, top2: 0xffffff, bottom: 0x129089, shoes: 0xf4f4f2, belly: 0.94, hair: "bob", hairC: 0x9a9aa6, hoodie: true, lashes: true, lips: "#d0406a", earrings: 0xffd23a },
  odessa: { h: 1.5, skin: 0x9a6040, top: 0xffa62e, bottom: 0xf08a1e, skirt: true, shoes: 0xd6404a, belly: 1.24, hair: "afro", hairC: 0xf0f0f4, lashes: true, lips: "#b8324a", earrings: 0xff5aa8, floral: "#ffffff" },
  otis: { h: 1.86, skin: 0x8f5a3c, top: 0x2f86e0, bottom: 0xe8d8b0, shoes: 0x8a5a34, belly: 1.36, hair: "bald", hairC: 0xe4e4ea, stache: 0xe4e4ea, floral: "#ffe27a" },
  deejay: { h: 1.8, skin: 0xa86e4a, top: 0xffc62e, top2: 0xe0902a, bottom: 0x3a3e4e, shoes: 0xf4f4f2, belly: 0.96, hair: "locs", hairC: 0x2a1c18, hoodie: true },
  tanya: { h: 1.7, skin: 0xb07a54, top: 0xf0506a, bottom: 0xf4f1e8, shoes: 0xf4f4f2, belly: 0.96, hair: "braids", hairC: 0x2a1c18, lashes: true, lips: "#c8304a", earrings: 0xffd23a },
  marcus: { h: 1.84, skin: 0x7e4e34, top: 0x34a860, bottom: 0x2f4a78, shoes: 0xf4f4f2, belly: 1.02, hair: "fade", hairC: 0x221814, stache: 0x221814, stripe: 0xf4f4f2 },
  denise: { h: 1.68, skin: 0x9a6040, top: 0xffe04a, bottom: 0xffd23a, skirt: true, shoes: 0xf4f1e8, belly: 1.02, hair: "afro", hairC: 0x2a1c18, lashes: true, lips: "#c8304a", earrings: 0xffffff, floral: "#ff6a8a" },
  nia: { h: 1.22, skin: 0xa86e4a, top: 0xff7ab8, bottom: 0x7a5ae0, skirt: true, shoes: 0xffd23a, belly: 1.0, hair: "puffs", hairC: 0x2a1c18, lashes: true },
  jay: { h: 1.28, skin: 0x8a5638, top: 0xf07a2a, top2: 0xc85a1a, bottom: 0x3a5a9a, shoes: 0xf4f4f2, belly: 0.98, hair: "fade", hairC: 0x221814, hoodie: true },
  // dos soldados, uno de cada bando (25-12-2026: «two armies say it to each other»)
  soldier: { h: 1.8, skin: 0xf0b48c, top: 0x5f7f3c, top2: 0x3f5a28, bottom: 0x4a6632, shoes: 0x2a2420, belly: 1.05, hair: "crop", hairC: 0x3a2a1a, stache: 0x5a3a1a },
  soldier2: { h: 1.76, skin: 0xc08050, top: 0xd0ae6e, top2: 0x9a7c44, bottom: 0xa88a54, shoes: 0x5a3a1a, belly: 1.0, hair: "crop", hairC: 0x1d1d22 },
  n_dad: { h: 1.84, skin: 0xd9a07a, top: 0x2e7a3e, top2: 0xd6262e, bottom: 0x3a3a48, shoes: 0x2a2a2e, belly: 1.3, hair: "short", hairC: 0x3a2a1a, stache: 0x3a2a1a },
  n_mom: { h: 1.66, skin: 0xf2c8a8, top: 0xd6262e, top2: 0x2e7a3e, bottom: 0x2e4a7a, skirt: true, shoes: 0x2a2a2e, belly: 1.02, hair: "long", hairC: 0xe8c86a, lashes: true, lips: "#c8406a", earrings: 0xffd23a },
  n_brother: { h: 1.5, skin: 0xd9a07a, top: 0x2a6ad6, top2: 0xf4f4f2, bottom: 0x5a6a7a, shoes: 0xd6262e, belly: 0.95, hair: "spiky", hairC: 0x3a2a1a, hoodie: true },
  n_sister: { h: 1.45, skin: 0xf2c8a8, top: 0xf28ab8, top2: 0xf4f4f2, bottom: 0x8a5ab0, skirt: true, shoes: 0xf4f4f2, belly: 0.95, hair: "ponytail", hairC: 0xe8c86a },
  // 26-12-2026 · en ORYNAX la familia y los oficios son mapaches: con `h_` delante salen en persona (la clienta del banco, los policías que miran hacia abajo, el juez del concurso)
  ...Object.fromEntries(Object.entries(FAMILY).map(([n, f]) => [`h_${n}`, f])),
  // el padre de la novia (2-1-2027, «Change of plans, champ»): un armario con el pelo a cepillo, bigotón gris y rebeca mostaza, para reconocerlo de un vistazo en la segunda escena
  herdad: { h: 1.94, skin: 0xe8b08c, top: 0xf6f2e8, top2: 0xe2a11c, bottom: 0x3f4f78, shoes: 0x6a4024, belly: 1.3, hair: "crop", hairC: 0xaab0bc, stache: 0xaab0bc },
  dave: { h: 1.74, skin: 0xf4cdb0, top: 0xdfe8f2, bottom: 0x6a6458, shoes: 0x4a3222, belly: 0.94, hair: "crop", hairC: 0xb8803c, glasses: true, tie: 0x7a8a4a },
  banker: { h: 1.8, skin: 0xe8b896, top: 0xf4f4f2, top2: 0x2a3a5a, bottom: 0x2a3a5a, shoes: 0x1d1d22, belly: 1.16, hair: "short", hairC: 0x8a8a92, stache: 0x8a8a92, tie: 0x2a8a5a, coat: 0x2a3a5a },
  owner: { h: 1.72, skin: 0xf0c0a0, top: 0xf2e6c8, bottom: 0x8a5a34, shoes: 0x5a3a1a, belly: 1.3, hair: "bald", hairC: 0xe8e8e8, glasses: true, stache: 0xf0f0f0, suspenders: 0x2a6a4a },
  judge: { h: 1.76, skin: 0xf0c0a0, top: 0x1d1d26, bottom: 0x1d1d26, shoes: 0x1d1d22, belly: 1.2, hair: "short", hairC: 0xe8e8ee, glasses: true, long: true },
  detective: { h: 1.8, skin: 0xe8b896, top: 0xf4efe2, bottom: 0x5a5040, shoes: 0x3a2a1a, belly: 1.06, hair: "short", hairC: 0x3a2a1a, stache: 0x3a2a1a, tie: 0x6a2a2a, coat: 0xb89a68 },
  pj_dad: { h: 1.82, skin: 0xf0b48c, top: 0x8ab8e0, bottom: 0x8ab8e0, shoes: 0xe88aa8, belly: 1.28, hair: "bald", hairC: 0x8a6a4a, stache: 0x6a4a2a, long: true },
  pj_mom: { h: 1.66, skin: 0xf2c8a8, top: 0xf2a8c0, bottom: 0xf2a8c0, shoes: 0x8a6ad0, belly: 1.04, hair: "bun", hairC: 0xa8683a, lashes: true, lips: "#c8406a", long: true },
  pj_guy: { h: 1.78, skin: 0x9a6a48, top: 0xb8dca0, bottom: 0xb8dca0, shoes: 0xf4f4f2, belly: 1.0, hair: "crop", hairC: 0x1d1414, long: true },
  pj_gal: { h: 1.64, skin: 0xe0a880, top: 0xffdf8a, bottom: 0xffdf8a, shoes: 0x5ab0a8, belly: 0.94, hair: "long", hairC: 0x3a2214, lashes: true, long: true },
  jk_a: { h: 1.8, skin: 0xf0b48c, top: 0xf08a2a, top2: 0xf4f4f2, bottom: 0x3a5a8a, shoes: 0x5a3a1a, belly: 1.42, hair: "short", hairC: 0x3a2a1a, hoodie: true, long: true },
  jk_b: { h: 1.66, skin: 0xf2c8a8, top: 0x3ab0d0, top2: 0xf4f4f2, bottom: 0x2a2a3a, shoes: 0x8a3a5a, belly: 1.38, hair: "ponytail", hairC: 0xe8c86a, lashes: true, hoodie: true, long: true },
  jk_c: { h: 1.76, skin: 0x8a5a3a, top: 0xd6262e, top2: 0xf4f4f2, bottom: 0x4a4a55, shoes: 0xf4f4f2, belly: 1.4, hair: "crop", hairC: 0x1d1414, hoodie: true, long: true },
  jk_d: { h: 1.62, skin: 0xe8b896, top: 0x9a5ac8, top2: 0xf4f4f2, bottom: 0x5a6a7a, shoes: 0xffd23a, belly: 1.36, hair: "bun", hairC: 0x8a8a92, glasses: true, lashes: true, hoodie: true, long: true },
};
/** Cara de quince años (26-12-2026, «en casa de tu madre»): granos y una sonrisa de aparato que brilla. */
function teenFace(c: CanvasRenderingContext2D, open: number) {
  [[52, 148, 7], [70, 166, 5], [204, 150, 7], [188, 170, 5], [128, 52, 6], [104, 62, 4], [156, 58, 4]].forEach(([x, y, r]) => { c.fillStyle = "#e2503c"; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); c.fillStyle = "#ffd8b0"; c.beginPath(); c.arc(x - r * 0.25, y - r * 0.3, r * 0.4, 0, Math.PI * 2); c.fill(); });
  const y = 187 - 16 * open, w = 34; c.fillStyle = "#ffffff"; c.strokeStyle = "#200f19"; c.lineWidth = 5; c.beginPath(); c.moveTo(128 - w, y - 7); c.quadraticCurveTo(128, y - 2, 128 + w, y - 7); c.quadraticCurveTo(128 + w, y + 9, 128 + w - 8, y + 9); c.quadraticCurveTo(128, y + 17, 128 - w + 8, y + 9); c.quadraticCurveTo(128 - w, y + 9, 128 - w, y - 7); c.fill(); c.stroke();
  c.strokeStyle = "#7f8b9a"; c.lineWidth = 3; c.beginPath(); c.moveTo(128 - w + 5, y + 1); c.quadraticCurveTo(128, y + 7, 128 + w - 5, y + 1); c.stroke(); [-24, -12, 0, 12, 24].forEach((d) => { c.fillStyle = "#aab4c2"; const yy = y + 4 - (d * d) / 200; c.fillRect(128 + d - 4, yy - 4, 8, 8); c.strokeStyle = "#5a6472"; c.lineWidth = 1.5; c.strokeRect(128 + d - 4, yy - 4, 8, 8); });
}
const A_shade = (c: number) => shade(c, 0.8);
/** EL NEGRO, COMO EN LOS DIBUJOS (30-12-2026: el traje de los mariachis y el pelo negro eran una mancha lisa en la que no se veía ni el brazo): un gris muy oscuro con su tono, para que la línea de tinta y la sombra se vean encima. */
export const soot = (c: number, least = 0.235) => { const q = { h: 0, s: 0, l: 0 }, k = new THREE.Color(c); k.getHSL(q, THREE.SRGBColorSpace); return q.l < least ? k.setHSL(q.h, Math.min(0.5, q.s), least - 0.2 * Math.max(0, 0.1 - q.l), THREE.SRGBColorSpace).getHex(THREE.SRGBColorSpace) : c; };
function buildFamily3D(k: Kit, who: string, spec?: FamSpec, bare = false) {   // `bare`: sin los objetos de mano (gente del sitio que no lleva nada)
  const sp = { ...(spec ?? FAMILY[who] ?? FAMILY.brother) }; if (has("clean_frame")) for (const q of ["top", "top2", "bottom", "shoes", "hairC", "stache", "beard", "coat", "hatC"] as const) if (typeof sp[q] === "number") sp[q] = soot(sp[q] as number, /hair|stache|beard/.test(q) ? 0.195 : 0.235);
  if (has("clean_frame") && skinLike(sp.top, sp.skin) && skinLike(sp.top2, sp.skin)) sp.top2 = undefined;   // sin camisa (`"top"` del color de la piel): la rebeca de carne dejaba una raya por delante y un faldón
  if (has("cel_look") && !(sp.gown && has("clean_frame")) && [sp.coat, sp.top2, sp.top].includes(sp.bottom)) sp.bottom = shade(sp.bottom, 0.86);   // traje de un solo color: un tono de diferencia, o entre la chaqueta y la falda no hay línea (salía a puntadas)
  const root = k.group(0, 0, 0); root.userData.air = true;
  const body = k.group(0, 0, 0, root);
  const SK = sp.skin;
  const leg = (x: number) => { const hip = k.group(x, 0.74, 0, body); if (sp.shorts) { k.cyl(0.128 * sp.belly, 0.142 * sp.belly, 0.25, sp.bottom, 0, -0.09, 0, hip); k.cyl(0.1435 * sp.belly, 0.1435 * sp.belly, 0.03, 0xffffff, 0, -0.195, 0, hip); } if (has("cel_look")) return hoseLeg(k, hip, 0.36, 0.32, sp.gown ? 0xffffff : sp.skirt || sp.shorts ? SK : sp.bottom, sp.skirt ? [0.064, 0.058, 0.05] : [0.11 * Math.min(1.16, Math.max(0.88, sp.belly)), 0.092 * Math.min(1.1, Math.max(0.96, sp.belly)), 0.084], !sp.skirt, (knee) => {
      cartoonShoe(k, knee, { w: sp.skirt ? 0.076 : 0.09, z0: -0.09, z1: sp.skirt ? 0.215 : 0.23, bottom: -0.3805, color: sp.shoes }); });
    const B2 = has("body_v2"), tk = B2 ? 1.25 : 1;   // body_v2: piernas con volumen (muslo más grueso arriba, gemelo)
    const th = sp.skirt ? k.cyl(0.05 * tk, 0.048 * tk, 0.36, SK, 0, -0.18, 0, hip) : k.cyl(B2 ? 0.108 : 0.085, B2 ? 0.088 : 0.078, 0.36, sp.bottom, 0, -0.18, 0, hip); th.castShadow = true;
    const knee = k.group(0, -0.36, 0, hip); k.ball(sp.skirt ? 0.05 * tk : B2 ? 0.092 : 0.081, sp.skirt ? SK : sp.bottom, 0, 0, 0, knee);   /* rodilla redonda: doblada, los dos cilindros se veían partidos (24-12-2026) */ sp.skirt ? k.cyl(0.048 * tk, 0.042 * tk, 0.32, SK, 0, -0.16, 0, knee) : k.cyl(B2 ? 0.088 : 0.078, B2 ? 0.074 : 0.07, 0.32, sp.bottom, 0, -0.16, 0, knee);
    if (has("body_v2")) {   // zapato de dibujo: puntera redonda y suela
      const sh = k.mesh(new THREE.CapsuleGeometry(0.068, 0.16, 6, 12), sp.shoes, 0, -0.335, 0.065, 0.03, knee); sh.rotation.x = Math.PI / 2; sh.scale.set(1.1, 1, 0.72);
      k.box(0.15, 0.025, 0.3, A_shade(sp.shoes), 0, -0.368, 0.065, 0.01, knee);
    } else k.box(0.15, 0.08, 0.28, sp.shoes, 0, -0.34, 0.06, 0.04, knee); return { hip, knee }; };
  const wide = has("cel_look") && !sp.skirt ? Math.max(1, sp.belly) : 1;   // con barriga, piernas más separadas y gruesas: la cadera no cae sobre dos palillos
  const L = leg(-0.09 * wide), R = leg(0.09 * wide);
  const torso = k.group(0, 0.74, 0, body);
  const BODY2 = has("body_v2");   // propuesta 21-12-2026 (Luis: «ahora me gustaría que mejorara el cuerpo de los personajes»)
  const fem = !!(sp.skirt || sp.lashes);
  const shirt = BODY2 ? new THREE.Mesh(torsoShape(fem), T(sp.top)) : new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.36, 6, 16), T(sp.top));
  if (BODY2) { shirt.position.y = -0.04; shirt.scale.set(sp.belly * 1.14, 1, 0.78 * sp.belly); shirt.castShadow = true; }   // torso un poco más ancho: el cuerpo no se queda en palillo bajo la cabeza
  else { shirt.position.y = 0.34; shirt.scale.set(sp.belly, 1, 0.72 * sp.belly); shirt.castShadow = true; }
  shirt.add(new THREE.Mesh(shirt.geometry, OUT(0.035))); torso.add(shirt);
  // el tronco como superficie (Wear.ts): todo lo que se pone encima sigue su curva
  const tr = profile(torsoProfile(fem).map(([q, y]) => [q, y - 0.04])), sxT = sp.belly * 1.14, szT = 0.78 * sp.belly;
  const skH = sp.gown ? 0.7 : 0.42, skW = sp.gown ? 0.4 : 0.3, skirtR = (y: number) => 0.2 * sp.belly + (skW - 0.2 * sp.belly) * Math.min(1, (0.09 - y) / skH) + 0.004;   // con falda, por debajo de la cintura manda ella
  const TF: Trunk = sp.skirt ? { r: (y) => (y < 0.09 ? Math.max(y > -0.02 ? tr(y) : 0, skirtR(y) / sxT) : tr(y)), belly: (y) => (y < 0.09 ? Math.max(0, 0.8 * skirtR(y) - szT * Math.max(y > -0.02 ? tr(y) : 0, skirtR(y) / sxT)) : 0), sx: sxT, sz: szT, y0: -0.32, y1: 0.72 }
    : { r: tr, sx: sxT, sz: szT, y0: -0.04, y1: 0.72 };
  if (BODY2 && !sp.gown && !sp.santa && !sp.coat && (!sp.top2 || sp.hoodie || sp.suspenders)) trunkFolds(shirt, TF, sp.skirt ? 0.098 : sp.hoodie || sp.steth ? 0.03 : sp.badge ? 0.082 : 0.07, sp.hoodie || sp.steth ? "loose" : "tuck");   // la camisa metida en el pantalón y bajo el brazo (Creases.ts)
  let drape: ((L?: Leg, R?: Leg) => void) | null = null; const thigh = 0.11 * Math.min(1.16, Math.max(0.88, sp.belly)), covers: ((L?: Leg, R?: Leg) => void)[] = [], cover = (m: THREE.Mesh, lift?: (i: number) => number) => { if (has("clean_frame") && !sp.skirt && !sp.gown) covers.push(overLegs(m, torso, thigh, lift, [Math.max(0.185 * 1.14 * sp.belly, 0.19), Math.max(0.185 * 0.78 * sp.belly, 0.122)])); };   // lo que cae por fuera del pantalón
  if (sp.gown) {   // vestido de novia: falda con vuelo hasta los pies, dos volantes y lazo en la cintura
    const pts = [[0.2 * sp.belly, 0.09], [0.225, 0.0], [0.27, -0.16], [0.325, -0.36], [0.39, -0.6], [0.385, -0.63]].map(([x, y]) => new THREE.Vector2(x, y)).reverse(); const sk = k.mesh(new THREE.LatheGeometry(pts, 40), sp.bottom, 0, 0, 0, 0.03, torso); sk.scale.z = 0.86; sk.castShadow = true; sk.userData.gown = true;
    [[0.292, -0.24], [0.352, -0.45]].forEach(([q, y]) => { const r1 = k.mesh(new THREE.TorusGeometry(q, 0.02, 10, 44), 0xf3e6ee, 0, y, 0, 0, torso); r1.rotation.x = Math.PI / 2; r1.scale.y = 0.86; r1.userData.gown = true; });
    const sash = k.mesh(new THREE.CylinderGeometry(0.2 * sp.belly + 0.012, 0.2 * sp.belly + 0.022, 0.07, 32, 1), 0xf4a6c0, 0, 0.09, 0, 0, torso); sash.scale.z = 0.84; sash.userData.gown = true; }
  else if (sp.skirt && has("cel_look")) drape = drapedSkirt(k as never, torso, sp.bottom, 0.2 * sp.belly, 0.3, 0.42).drape;   // la tela se apoya en el muslo que se levanta (Skirt.ts, 25-12-2026)
  else if (sp.skirt) { const sk = k.cyl(0.2 * sp.belly, 0.3, 0.42, sp.bottom, 0, -0.12, 0, torso, 24); sk.scale.z = 0.8; }   // falda acampanada hasta la rodilla
  else if (has("cel_look") && !sp.santa && (sp.hoodie || sp.steth)) { const rx = 0.185 * 1.14 * sp.belly, rz = Math.max(0.185 * 0.78 * sp.belly, 0.125);   // sudadera o casaca: cae por fuera, sin cinturón encima
    const in0 = has("clean_frame") ? 0.02 : 0.004; hipPiece(k.mesh(pelvisGeo(rx - in0, rz - in0, 0.03), sp.bottom, 0, 0.74, 0, 0, body)); /* al ladear el cuerpo la cadera asomaba por fuera del bajo y le daba un bocado (31-12-2026) */ const hem = k.mesh(new THREE.CylinderGeometry(1, 0.97, 0.06, 32, 1), sp.hoodie ? shade(sp.top, 0.82) : sp.top, 0, -0.005, 0, 0, torso); hem.scale.set(rx + 0.012, 1, rz + 0.012); cover(hem); if (has("clean_frame") && !sp.skirt && !sp.gown) cover(k.mesh(hemLid(TF), sp.top, 0, 0, 0, 0, torso)); }
  else { if (has("cel_look") && !sp.santa) hipPiece(k.mesh(pelvisGeo(Math.max(0.185 * 1.14 * sp.belly + 0.002, 0.2), Math.max(0.185 * 0.78 * sp.belly + 0.002, 0.122), 0.055), sp.bottom, 0, 0.74, 0, 0, body));
    if (!(has("cel_look") && sp.apron)) waistBelt(k, torso, (BODY2 ? 0.185 * 1.14 : 0.152) * sp.belly, (BODY2 ? 0.185 * 0.78 : 0.152 * 0.72) * sp.belly, BODY2 ? 0.035 : 0.03, sp.santa ? 0x1d1d22 : 0x3a2a1a, sp.santa ? 0.09 : undefined, sp.santa ? 0xf2c84a : undefined); }
  if (sp.santa) {   // ribete blanco de algodón: franja delante y bajo de la chaqueta
    const fz = (BODY2 ? 0.185 * 0.78 : 0.152 * 0.72) * sp.belly;
    if (BODY2) santaTrim(k, torso, TF); else { k.box(0.1, 0.62, 0.04, 0xf6f6f2, 0, 0.34, fz * 1.02 + 0.02, 0.02, torso);
    const hem = k.mesh(new THREE.TorusGeometry(1, 0.26, 8, 28), 0xf6f6f2, 0, -0.03, 0, 0.01, torso); hem.rotation.x = Math.PI / 2; hem.scale.set(0.152 * sp.belly + 0.01, fz + 0.01, 0.2); }
  }   // cinturón pegado al cuerpo
  const V2 = has("cast_v2");   // propuesta 21-12-2026 (Luis: «mejorar cómo se ven los personajes, las caras, los cuerpos… de todos»)
  // ropa encima de la camisa como una capa redondeada que se abre por delante (antes dos tablas planas pegadas al pecho)
  const overShell = (color: number, y: number, len: number, front: number) => {
    if (BODY2) { cover(jacket(k, torso, TF, color, len > 0.5), (i) => (i % 74 <= 36 ? 0.024 : 0) /* `openCoat`: 37 de fuera y 37 de dentro por fila */); return; }   // abierta por delante de verdad (Roles.ts)
    const sh = BODY2 ? new THREE.Mesh(torsoShape(fem, (len + 0.4) / 0.76), T(color)) : new THREE.Mesh(new THREE.CapsuleGeometry(0.2, len, 6, 16), T(color));
    sh.position.y = BODY2 ? y - 0.38 : y;   // la forma va de 0 a 0,76 con el centro en 0,38
    sh.scale.set(sp.belly * (BODY2 ? 1.2 : 1.07), 1, (BODY2 ? 0.82 : 0.76) * sp.belly); sh.castShadow = true;
    sh.add(new THREE.Mesh(sh.geometry, OUT(0.035))); torso.add(sh);
    const st = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, len, 6, 16), T(front)); st.position.set(0, y, 0.02); st.scale.set(sp.belly * 0.42, 1.005, 0.78 * sp.belly); torso.add(st);
  };
  if (sp.badge && BODY2) copShirt(k, torso, TF, sp.top, T(0xf2c84a, 0.2));   // uniforme: camisa cerrada, corbata, bolsillo y placa
  else if (V2 && sp.top2 && !sp.hoodie && !sp.suspenders && !sp.coat) overShell(sp.top2, 0.34, 0.34, sp.top);
  else if (!V2 && sp.top2 && !sp.hoodie && !sp.suspenders) [-1, 1].forEach((sd) => k.box(0.1, 0.5, 0.03, sp.top2!, 0.11 * sd * sp.belly, 0.34, 0.13 * sp.belly, 0.01, torso));   // rebeca abierta
  else if (sp.top2 && sp.suspenders) shirtPocket(k, torso, TF, sp.top2);
  if (sp.hoodie) { const hood = k.mesh(new THREE.TorusGeometry(0.14, 0.05, 10, 20), sp.top2 ?? sp.top, 0, 0.66, -0.06, 0.02, torso); hood.rotation.x = Math.PI / 2.4;
    if (BODY2) hoodieBits(k, torso, TF, sp.top2 ?? sp.top);
    else k.box(0.22, 0.12, 0.02, sp.top2 ?? sp.top, 0, 0.18, 0.145 * sp.belly, 0.01, torso); }   // capucha y bolsillo canguro
  if (sp.stripe !== undefined && BODY2) stripes(k, torso, TF, sp.stripe);
  if (sp.floral && BODY2) floral(torso, { ...TF, y0: sp.skirt ? -0.02 : -0.035, y1: 0.64 }, sp.floral);
  if (sp.tee && BODY2) chestText(torso, { ...TF, r: (y) => TF.r(y) + 0.012 }, sp.tee, REUNION.ink, "#2c1050", 0.13, 0.33, 0.15 * Math.min(1.25, Math.max(1, sp.belly)));
  if (sp.suspenders && BODY2) braces(k, torso, TF, sp.suspenders);
  else if (sp.suspenders) [-1, 1].forEach((s) => k.box(0.035, 0.56, 0.02, sp.suspenders!, 0.09 * s, 0.32, 0.15 * sp.belly, 0.005, torso));
  // uniformes y ropa de trabajo (reparto nuevo, 19-12-2026)
  if (sp.coat && V2) { const long = sp.long ?? sp.coat === 0xf6f6f4; overShell(sp.coat, long ? 0.22 : 0.32, long ? 0.62 : 0.38, sp.top); }
  else if (sp.coat) {   // chaqueta de traje o bata: dos paños abiertos por delante, hasta la cadera (bata hasta medio muslo)
    const long = sp.long ?? sp.coat === 0xf6f6f4;
    [-1, 1].forEach((sd) => { const pn = k.box(0.2 * sp.belly, long ? 0.82 : 0.6, 0.05, sp.coat!, 0.12 * sd * sp.belly, long ? 0.2 : 0.3, 0.135 * sp.belly, 0.02, torso); pn.rotation.y = -0.18 * sd; });
    k.box(0.44 * sp.belly, long ? 0.82 : 0.6, 0.3 * sp.belly, sp.coat, 0, long ? 0.2 : 0.3, -0.03, 0.06, torso).scale.set(1, 1, 0.9);
  }
  if (sp.tie && BODY2) { necktie(k, torso, TF, sp.tie); collar(k, torso, TF, 0xf4f4f2, 0.026); }
  else if (sp.tie) { const tz = (V2 ? 0.17 : 0.155) * sp.belly; k.box(0.07, 0.36, 0.02, sp.tie, 0, 0.4, tz, 0.008, torso); k.box(0.09, 0.06, 0.025, sp.tie, 0, 0.6, tz, 0.008, torso); }
  if (sp.apron && BODY2) apron(k, torso, TF, sp.apron);
  else if (sp.apron) { k.box(0.34 * sp.belly, 0.62, 0.02, sp.apron, 0, 0.18, 0.155 * sp.belly, 0.01, torso); k.box(0.2, 0.1, 0.022, A_shade(sp.apron), 0, 0.12, 0.17 * sp.belly, 0.005, torso); }
  if (sp.tag) { if (BODY2) nameTag(k, torso, TF); else k.box(0.12, 0.05, 0.02, 0xf4f4f2, -0.1, 0.5, 0.17 * sp.belly, 0.005, torso); }
  if (sp.badge) { if (!BODY2) { const b = k.mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.02, 6), 0xf2c84a, -0.1, 0.5, 0.15 * sp.belly, 0.005, torso); b.rotation.x = Math.PI / 2; b.material = T(0xf2c84a, 0.2); }
    const bx = (BODY2 ? 0.185 * 1.14 : 0.152) * sp.belly, bz = (BODY2 ? 0.185 * 0.78 : 0.152 * 0.72) * sp.belly;
    waistBelt(k, torso, bx + 0.008, bz + 0.008, 0.04, 0x1d1d22, 0.07, 0xb8bcc4); k.box(0.08, 0.12, 0.06, 0x1d1d22, bx * 0.85, 0.0, bz * 0.6, 0.02, torso); }   // cinturón de servicio y funda, pegados al cuerpo
  if (sp.steth && BODY2) stethoscope(k, torso, TF);
  else if (sp.steth) { const tb = k.mesh(new THREE.TorusGeometry(0.12, 0.012, 6, 20, Math.PI * 1.2), 0x1d1d22, 0, 0.56, 0.1, 0.004, torso); tb.rotation.z = Math.PI * 1.4; k.ball(0.03, 0xb8bcc4, 0.05, 0.42, 0.15 * sp.belly, torso); }
  if (sp.pearls && BODY2) pearls(k, torso, TF);
  else if (sp.pearls) for (let i = 0; i < 9; i++) { const a = Math.PI * (0.15 + 0.7 * (i / 8)); k.ball(0.018, 0xf6f2e8, Math.cos(a) * 0.12, 0.62 - Math.sin(a) * 0.06, 0.12, torso); }
  // con chaqueta, bata o rebeca la manga es la de esa prenda, y larga (24-12-2026: el jefe llevaba traje con mangas cortas blancas)
  const over = has("cel_look") && V2 && !sp.badge && !sp.hoodie && !sp.suspenders ? sp.coat ?? sp.top2 : undefined;
  const arm = (x: number) => { if (over !== undefined) return clayArm(k, torso, x * sp.belly, 0.6, .29, over, over, SK); if (has("clay_depth")) return clayArm(k, torso, x * sp.belly, 0.6, .29, sp.tank ? SK : sp.top, sp.hoodie || sp.santa ? sp.top : SK, sp.santa ? 0xf6f6f2 : SK);   // acabado de Codex (norma)
    const sh = k.group(x * sp.belly, 0.6, 0, torso); k.cyl(0.065, 0.06, 0.14, sp.top, 0, -0.06, 0, sh); k.cyl(0.05, 0.047, 0.2, sp.hoodie ? sp.top : SK, 0, -0.18, 0, sh);
    const el = k.group(0, -0.29, 0, sh); k.cyl(0.047, 0.043, 0.27, sp.hoodie ? sp.top : SK, 0, -0.135, 0, el); const hand = k.ball(0.062, SK, 0, -0.29, 0, el); return { sh, el, hand }; };
  const LA = arm(BODY2 ? -0.3 : -0.27), RA = arm(BODY2 ? 0.3 : 0.27);
  const famPaddle = paddleMesh(k, RA.el, -0.36); famPaddle.scale.setScalar(2.1); famPaddle.visible = false;   // la familia también juega (22-12-2026)
  const famProps = (bare ? {} : commonProps(k, RA.el)) as Record<string, THREE.Object3D>; delete famProps.paddle;   // y lleva lo que diga el guion (23-12-2026: el lector del encargado, la bolsa de la suegra…)
  if (BODY2) [LA, RA].forEach((A) => { const h = (A as { hand?: THREE.Object3D }).hand; if (!h) return; h.scale.multiplyScalar(1.22);   // manos de dibujo un poco más grandes
    const r = HAND_RIG.get(h); if (r) { r.sx *= 1.22; r.sy *= 1.22; r.sz *= 1.22; } });
  if (BODY2 && !has("cel_look")) [-1, 1].forEach((sd) => { const cap = k.ball(0.09, sp.coat ?? (sp.top2 && !sp.hoodie && !sp.suspenders ? sp.top2 : sp.top), 0.27 * sd * sp.belly, 0.6, 0, torso); cap.scale.set(1, 0.85, 0.95); });   // hombros
  // cabeza grande de dibujo (como Earl y Gary)
  const head = k.group(0, 0.62, 0, torso); head.scale.setScalar(1.3); head.userData.head = true;
  const skull = k.ball(0.27, SK, 0, 0.3, 0, head); skull.scale.set(1.0, 1.05, 0.96);
  [-0.265, 0.265].forEach((x) => has("cel_look") ? cartoonEar(k, head, x, 0.28, 0.052, SK) : k.ball(0.05, SK, x, 0.28, 0, head));
  if (sp.earrings) [-0.27, 0.27].forEach((x) => k.ball(0.022, sp.earrings!, x, 0.21, 0.01, head));
  k.mesh(new THREE.SphereGeometry(sp.belly > 1.1 ? 0.06 : 0.042, 22, 14), sp.belly > 1.1 ? ruddy(SK) : shade(SK, 0.93), 0, 0.27, 0.27, 0, head).userData.nose = 0xf0443a;   // nariz (la del padre, de patata), del tono de su piel y sin cáscara (dejaba un anillo)
  const HC = sp.hairC;
  {
    combHair(k, head, sp.hair, HC, [0.27, 0.2835, 0.2592], 0.3);   // una sola masa de pelo con mechones, raya, patillas y nuca (Hair.ts, 24-12-2026)
  }
  if (sp.beard !== undefined) { k.mesh(chinBeard(0.279), sp.beard, 0, 0.3, 0, 0, head).scale.set(1, 1.05, 0.96); mustache(k, head, sp.beard, 0.13, 0, 0.232, 0.264, -1, 0.012); }   // barba cerrada de los figurantes (FigureCast.ts); la boca va dibujada encima
  if (sp.stache) mustache(k, head, sp.stache, 0.14, 0, 0.236, 0.266, -1, 0.012);   // bigote con cuerpo (antes, dos óvalos pintados)
  const fc = document.createElement("canvas"); fc.width = 256; fc.height = 256; fine(fc, FACE_HD.rest); const fx = fc.getContext("2d")!; const ft = new THREE.CanvasTexture(fc); ft.colorSpace = THREE.SRGBColorSpace;
  if (sp.santa) { santaBeard(k, head, [0.27, 0.2835, 0.2592], 0.3, 0.24, 0.285); santaHat(k, head, 0.52, 0.285); }   // barba blanca de algodón que baja al pecho, bigote y gorro con borla
  if (sp.swat) swatGear(k, head, torso, TF, [0.27, 0.2835, 0.2592], 0.3, (w, h) => { const l = label(k, ["SWAT"], w, h, "#2c313c", "#ffffff", 0, 0, 0); l.removeFromParent(); return l; });
  if (sp.hat === "cap" || sp.hat === "cap_back") {   // gorra de béisbol (grupos: la rueda de reconocimiento, aficionados); `cap_back`, con la visera por detrás
    const hc = sp.hatC ?? 0xd02a2a;
    k.mesh(new THREE.SphereGeometry(0.312, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.46), hc, 0, 0.4, -0.01, 0.026, head).scale.set(1, 0.92, 0.98);
    const bl = bill(k, 0.45, 0.23, shade(hc, 0.9), 0, 0.455, sp.hat === "cap" ? 0.19 : -0.2, head); if (sp.hat === "cap") bl.rotation.x = 0.05; else bl.rotation.set(0.25, Math.PI, 0);
  }
  if (sp.hat === "police") policeCap(k, head, 0.5, 0.292, sp.hatC ?? 0x1a2444, T(0xf2c84a, 0.2), (g) => { bill(k, 0.44, 0.2, 0x15151b, 0, 0.0, 0.2, g, 0.032, 0.022).rotation.x = 0.3; });   // gorra de plato con visera y placa
  const eyes: Parameters<typeof faceSurface>[0] = V2 ? { x: 92, y: 110, rx: 24, ry: 27, iris: sp.lashes ? "#5a7a4a" : "#475465", brow: "#" + sp.hairC.toString(16).padStart(6, "0"), thickness: 11 }
    : { x: 94, y: 106, rx: 19, ry: 21, iris: sp.lashes ? "#5a7a4a" : "#475465", brow: "#" + sp.hairC.toString(16).padStart(6, "0"), thickness: 9 };
  if (sp.lashes && has("clean_frame")) eyes.lashes = true; if (sp.glasses) eyes.glass = true;
  const face = new THREE.Mesh(has("clay_depth") ? faceSurface(eyes, 0.2825, Math.PI * 0.24, Math.PI * 0.52, Math.PI * 0.22, Math.PI * 0.55)
    : new THREE.SphereGeometry(0.29, 24, 16, Math.PI * 0.24, Math.PI * 0.52, Math.PI * 0.22, Math.PI * 0.55), faceMat(ft));
  if (has("clay_depth")) shapeLips(face.geometry, sp.santa ? 0.05 : 0.004);   // pegada a la piel (24-12-2026): iba 4 cm por delante y de perfil la boca flotaba fuera de la cara
  face.position.set(0, 0.3, 0); face.scale.set(1.0, 1.05, 0.96); head.add(face);
  const drawFace = (p: Person3D, open: number, t: number) => {
    const mood = faceOf(p).mood;
    const c = fx; c.clearRect(0, 0, 256, 256); c.lineWidth = 6; c.strokeStyle = "#1d1d22";
    const blink = Math.sin(t * 1.9 + who.length) > 0.985;
    const clay = has("clay_depth");
    if (clay) drawEyes(c, eyes, faceOf(p), t, open);   // ojos con relieve que miran hacia el gesto (Codex)
    [[94, 106], [162, 106]].forEach(([x, y], i) => {
      if (clay) {   // encima de los ojos de Codex: pestañas y gafas de cada uno
        if (sp.lashes && !eyes.lashes) { c.lineWidth = 4; [-1, 0, 1].forEach((j) => { c.beginPath(); c.moveTo(x + j * 9 + (i ? 4 : -4), y - 19); c.lineTo(x + j * 12 + (i ? 9 : -9), y - 30); c.stroke(); }); c.lineWidth = 6; }
        if (sp.glasses) { c.lineWidth = 5; c.beginPath(); c.roundRect(x - 30, y - 26, 60, 52, 12); c.stroke(); c.lineWidth = 6; }
        return;
      }
      c.fillStyle = "#fff"; c.beginPath(); c.ellipse(x, y, mood === "shock" ? 22 : 17, blink ? 3 : mood === "shock" ? 24 : mood === "smug" ? 11 : 19, 0, 0, Math.PI * 2); c.fill(); c.stroke();
      if (!blink) { c.fillStyle = "#1d1d22"; c.beginPath(); c.arc(x + 2, y + 2, 8, 0, Math.PI * 2); c.fill(); c.fillStyle = "#fff"; c.beginPath(); c.arc(x + 5, y - 2, 3, 0, Math.PI * 2); c.fill(); }
      if (sp.lashes && !blink) { c.lineWidth = 4; [-1, 0, 1].forEach((j) => { c.beginPath(); c.moveTo(x + j * 9 + (i ? 4 : -4), y - 17); c.lineTo(x + j * 12 + (i ? 9 : -9), y - 28); c.stroke(); }); c.lineWidth = 6; }
      if (sp.glasses) { c.lineWidth = 5; c.beginPath(); c.roundRect(x - 30, y - 24, 60, 48, 12); c.stroke(); c.lineWidth = 6; }
      const a = mood === "angry" ? 16 : mood === "scared" || mood === "shock" ? -12 : mood === "happy" ? -4 : 0, sg = i ? -1 : 1;
      c.strokeStyle = "#" + HC.toString(16).padStart(6, "0"); c.lineWidth = 8; c.beginPath(); c.moveTo(x - 20, y - 38 - (a * sg) / 2); c.lineTo(x + 20, y - 38 + (a * sg) / 2); c.stroke(); c.strokeStyle = "#1d1d22"; c.lineWidth = 6;
    });
    if (sp.glasses) { c.lineWidth = 5; c.beginPath(); c.moveTo(124, 104); c.lineTo(132, 104); c.stroke(); c.lineWidth = 6; }
    expression(c, mood, t, has("clean_frame") && (sp.hair !== "bald" || !!sp.hat || !!sp.santa), false, faceOf(p));   // marcas de la actitud (vena, sudor, lágrimas, rubor…): siempre
    if (sp.stache && !clay) { c.fillStyle = "#" + sp.stache.toString(16).padStart(6, "0"); c.beginPath(); c.ellipse(108, 162, 28, 13, 0.15, 0, Math.PI * 2); c.ellipse(148, 162, 28, 13, -0.15, 0, Math.PI * 2); c.fill(); c.stroke(); }
    if (clay) { drawLips(c, "beard", open, mood, faceOf(p), t);
      ft.needsUpdate = true; return; }
    c.fillStyle = "#5a1a1a";
    const lip = sp.lips;
    if (open > 0.06) { c.beginPath(); c.ellipse(128, 192, 22 - 4 * open, 5 + 22 * open, 0, 0, Math.PI * 2); c.fill(); if (lip) { c.strokeStyle = lip; c.lineWidth = 7; } c.stroke(); c.strokeStyle = "#1d1d22"; c.lineWidth = 6; c.fillStyle = "#fff"; c.fillRect(114, 188 - 20 * open, 28, 7); }
    else if (mood === "shock" || mood === "scared") { c.beginPath(); c.ellipse(128, 194, 12, 16, 0, 0, Math.PI * 2); c.fill(); c.stroke(); }
    else { c.strokeStyle = lip ?? "#1d1d22"; c.lineWidth = lip ? 9 : 6; c.beginPath();
      if (mood === "angry") { c.moveTo(104, 198); c.quadraticCurveTo(128, 184, 152, 198); } else { c.moveTo(102, 186); c.quadraticCurveTo(128, mood === "sad" ? 176 : 208, 154, 186); }
      c.stroke(); c.strokeStyle = "#1d1d22"; c.lineWidth = 6; }
    ft.needsUpdate = true;
  };
  const deg = (a: number) => (a * Math.PI) / 180;
  const pose = (p: Person3D, t: number, open: number, X: number, Z: number) => {
    const run = p.pose === "run", walk = p.pose === "walk";
    root.position.set(X, 0, Z); famPaddle.visible = p.prop === "paddle"; Object.entries(famProps).forEach(([kk, o]) => { o.visible = kk === p.prop; }); bite({ pose: (p as { nib?: boolean }).nib ? "eat" : p.pose, bt: p.bt, prop: p.prop }, famProps);   // también se lo llevan a la boca
    body.rotation.y = run || walk || (p.pose === "fall" && p.heading !== undefined) ? cheat3q(p.heading ?? -Math.PI / 2.4) : (p.turn ?? -0.12) - 0.1 * Math.sin(t * 0.6 + who.length);   // mira un poco hacia Earl
    const r = alive(rigFor(p, t), p, t, open), kk = gesture(p.bt, t, p.from);
    if (run || walk) {
      const st = stepOf(p), cyc = cycleOf(p, t, run, st), a = run ? 0.8 : 0.45, s1 = Math.sin(cyc);
      const gy = gaitLegs(L, R, cyc, run, root.scale.x, p.dist !== undefined && (p.gaitK ?? 1), st); legsToTravel(L.hip, R.hip, p); void a;   // pies que pisan sin resbalar (21-12-2026)
      const aa = run ? 1.0 : 0.6; LA.sh.rotation.set(-aa * s1, 0, 0); RA.sh.rotation.set(aa * s1, 0, 0);
      if (has("clay_depth")) strideArms(LA, RA, run, s1); else LA.el.rotation.x = RA.el.rotation.x = -(run ? 1.4 : 0.3);
      body.position.y = gy; body.rotation.z = 0; torso.rotation.z = (run ? 0.025 : 0.05) * Math.sin(cyc);   /* vaivén de cadera y vuelo en la carrera (19-12-2026) */ torso.rotation.x = (run ? 0.3 : 0.02) + 0.09 * Math.abs(Math.sin(cyc));   // pie apoyado en el suelo (la cadera baja al abrir las piernas) + bote al pasar; inclinación al apoyar, como los virales
    } else {
      L.hip.rotation.set(0, 0, -0.02); R.hip.rotation.set(0, 0, 0.02); L.knee.rotation.x = R.knee.rotation.x = 0; torso.rotation.x = 0;
      body.position.y = 0;
      if (has("clay_depth")) { poseArm(LA, -1, r[0], r[1], kk); poseArm(RA, 1, r[2], r[3], kk); }
      else { LA.sh.rotation.set(0, 0, -deg(r[0]) * kk); LA.el.rotation.set(0, 0, -deg(r[1]) * kk); RA.sh.rotation.set(0, 0, deg(r[2]) * kk); RA.el.rotation.set(0, 0, deg(r[3]) * kk); relaxArms(LA, RA, r, kk); }
    }
    actArms(p, LA, RA);   // brazos hacia delante de las acciones (beber, abrir la puerta, sentado)
    waddle(p, body, torso, L, R, LA, RA);   // andar de pato (21-12-2026)
    head.rotation.z = deg(r[4]) * kk * 0.6 + 0.02 * Math.sin(t * 2.4); head.position.y = 0.62 + 0.006 * Math.sin(t * 2.0);
    torso.scale.set(1, 1 + 0.012 * Math.sin(t * 2.0), 1);
    const fq = faceOf(p), fo = chew(p, open); drawFace(fq, fo, t); if (has("clean_frame")) root.userData.redoFace = keepFace(() => drawFace(fq, fo, t));
    pickProp = (p as { gap?: number }).gap === undefined ? (p as { prop?: string }).prop : undefined; pickHid = backGrab(p);
    if (p.pose !== "run" && p.pose !== "walk") bigPose(p.pose, p.bt, t, body, torso, L, R, X);   // jump / fall / dance
    moodBody(faceOf(p).mood, t, head, torso);   // lenguaje corporal de la actitud
    settle(p, t, open, body, head, L, R);   // peso, cabeza al hablar y piernas que se asientan (19-12-2026)
    perform(p, t, { body, torso, head, L, R, LA, RA, open, inLeft: p.prop ? propInLeft(p.pose, false, p.prop) : undefined, big: !!p.prop && TWO_HANDS.has(p.prop) }, (d) => alive(rigFor({ ...p, bt: p.bt + d }, t + d), { ...p, bt: p.bt + d }, t + d, open), aliasOf, faceOf(p).mood, flatFoot);   // cuerpo entero (24-12-2026)
  };
  root.updateMatrixWorld(true);
  root.scale.setScalar(sp.h / bodyTop(root, new Set([...Object.values(famProps), famPaddle])));   // altura real de cada uno, sin contar lo que puede llevar en la mano
  root.visible = false;
  const posed = blended(root, pose), fall = drape as ((L?: Leg, R?: Leg) => void) | null;
  return { root, pose: ((...q: Parameters<typeof posed>) => { posed(...q); if (root.userData.noLegs) { L.hip.visible = R.hip.visible = false; fall?.(); } else { fall?.(L, R); covers.forEach((f) => f(L, R)); } root.userData.redrape = root.userData.noLegs ? undefined : () => { fall?.(L, R); covers.forEach((f) => f(L, R)); }; }) as typeof posed   /* noLegs (`"legs": false` en el actor): a gatas y de frente, las rodillas que asoman bajo la falda parecían unas manitas; metido en una cama, los pies salían por debajo (26-12-2026) */, body, head, LA, RA, torso, trunk: TF, props: famProps, paddle: famPaddle };
}

/** Perro y gato (Luis, 18-12-2026: «un perrete y un gato»): a cuatro patas y a su tamaño real (perro 0,6 m, gato 0,38 m hasta las
 *  orejas). Poses: de pie mueven la cola; run corren; cheer saltan; panic/recoil/shock: el perro se encoge y tiembla, el gato arquea el
 *  lomo. Cuando les toca hablar abren la boca con la voz. */
export const PETS: Record<string, PetSpec> = {
  dog: { h: 0.62, fur: 0xd8a04a, fur2: 0xf6e2c0, ear: "flop", len: 0.62, tail: "wag", collar: 0xd6262e, nose: 0x1d1d22 },
  cat: { h: 0.38, fur: 0x8a8a92, fur2: 0xe8e8ec, ear: "point", len: 0.46, tail: "curl", collar: 0x2a6ad0, nose: 0xe88a9a },
};
const buildPet3D = (k: Kit, who: string) => buildPet(k, PETS[who] ?? PETS.dog, who, T, OUT);
/** Gente de los grupos con el detalle del reparto (Luis, 22-12-2026: «si es una reunión de 8 personajes, deberían verse bien, con detalle,
 *  no ser todos monigotes iguales»): cada uno distinto (piel, peinado y color, altura, complexión, ropa según el sitio, gafas, bigote…). */
const CR_SKINS = [0xf6d2b8, 0xf0c09a, 0xe0a878, 0xc68a5a, 0xa06a42, 0x7a4e30, 0x5a3a24];
const CR_HAIR = [0x1d1414, 0x3a2214, 0x6a4a22, 0xa87a3a, 0xd8b060, 0x8a2a1a, 0xb8b8b8, 0xe8e8e8];
const CR_TOPS = [0xd6262e, 0x2a6ad6, 0x3a9a4a, 0xffb02a, 0x8a4ac8, 0x2ab8b8, 0xe8508a, 0xf4f4f2, 0x3a3a40, 0x6a8ab8, 0xc87a3a, 0x9ac83a];
const BLOCK = new Set(["block", "reunion", "mourners"]), BLOCK_SKINS = [0xb07a54, 0x7e4e34, 0x9a6040, 0x6e432c, 0xa86e4a, 0x8a5638];   // la barbacoa del barrio (26-12-2026)
const CR_HAIRS: FamSpec["hair"][] = ["short", "long", "bun", "ponytail", "spiky", "bald", "short", "long"];
export function crowdSpec(i: number, kind: string): FamSpec {
  const r = (k: number) => { const x = Math.sin((i + 1) * 91.7 + k * 37.3) * 43758.5453; return x - Math.floor(x); };
  const pick = <T,>(a: T[], k: number) => a[Math.floor(r(k) * a.length) % a.length];
  const fem = r(1) < 0.48, hair = fem ? pick(["long", "bun", "ponytail", "short"] as FamSpec["hair"][], 2) : pick(["short", "spiky", "bald", "short", "long"] as FamSpec["hair"][], 2);
  const top = pick(CR_TOPS, 3), office = kind === "office";
  const sp: FamSpec = { h: (fem ? 1.6 : 1.72) + 0.16 * r(4), skin: pick(CR_SKINS, 5), top: office ? pick([0xf4f4f2, 0xdfe8f4, 0xf2e8d8, 0xe8d0e0], 6) : top,
    bottom: office ? pick([0x2a2a35, 0x3a3e46, 0x4a3a2a], 7) : pick([0x2a3a5a, 0x3a3a40, 0x6a7a8a, 0x5a4a3a, 0x2a2a2e], 7), skirt: fem && r(8) < (office ? 0.45 : 0.3),
    shoes: pick([0x1d1d22, 0x5a3a1a, 0xf4f4f2, 0x8a3a2a], 9), belly: 0.88 + 0.4 * r(10) * r(10), hair, hairC: pick(CR_HAIR, 11),
    glasses: r(12) < 0.3, stache: !fem && r(13) < 0.22 ? pick(CR_HAIR, 11) : undefined, lashes: fem, lips: fem && r(14) < 0.6 ? pick(["#c8406a", "#a83a4a", "#d0506a"], 15) : undefined,
    earrings: fem && r(16) < 0.4 ? 0xffd23a : undefined };
  if (office) { if (!fem || r(17) < 0.5) { sp.coat = pick([0x3a3e46, 0x2a3a5a, 0x5a4a3a, 0x1d1d22], 18); sp.top2 = undefined; if (!fem) sp.tie = pick([0xc8202a, 0x2a6ad6, 0x3a9a4a, 0x8a4ac8], 19); } }
  else if (r(20) < 0.3) { sp.hoodie = true; sp.top2 = A_shade(top); }
  else if (r(21) < 0.3) sp.top2 = pick(CR_TOPS, 22);
  else if (r(28) < 0.45) { sp.stripe = pick(CR_TOPS, 29); if (sp.stripe === sp.top) sp.stripe = 0xf4f4f2; }
  if (BLOCK.has(kind)) {   // la gente de la barbacoa del barrio (26-12-2026): peinados, tonos y ropa de verano como los de Miss Loretta y compañía
    const old = r(30) < 0.24; sp.skin = pick(BLOCK_SKINS, 31); sp.hair = fem ? pick(old ? ["curls", "bob", "afro"] : ["afro", "braids", "locs", "bob", "puffs", "curls"] as FamSpec["hair"][], 32) as FamSpec["hair"] : pick(["fade", "bald", "locs", "fade", "afro", "crop"] as FamSpec["hair"][], 32); sp.hairC = old ? pick([0xdfe0ea, 0x9a9aa6, 0xf0f0f4], 33) : pick([0x2a1c18, 0x221814, 0x3a2620], 33);
    sp.top = pick([0xf0506a, 0xffc62e, 0x2f86e0, 0x34a860, 0xf07a2a, 0x18b4aa, 0xa678e0, 0xfff2dc, 0xff7ab8], 34); sp.top2 = undefined; sp.hoodie = false; sp.stripe = undefined; sp.bottom = pick([0x2f4a78, 0xf4f1e8, 0xe8d8b0, 0x3a3e4e, 0x7a5ae0], 35); sp.stache = !fem && r(13) < 0.4 ? sp.hairC : undefined; sp.floral = r(36) < 0.38 ? pick(["#ffffff", "#ffe27a", "#ff6a8a"], 37) : undefined; sp.shoes = pick([0xf4f4f2, 0x8a5a34, 0xd6404a, 0xffd23a], 9);
    if (kind === "reunion") return { ...teeOf(sp) }; if (kind === "mourners") return { ...mournOf(sp) }; return sp; }
  if (kind) sp.stripe = undefined;   // con uniforme, sin rayas
  if (kind === "samples") { sp.top = 0xf4f4f2; sp.coat = undefined; sp.top2 = undefined; sp.apron = 0xd6262e; sp.hoodie = false; sp.bottom = 0x2a2a35; sp.hat = "cap"; sp.hatC = 0xd6262e; sp.tie = undefined; sp.tag = true; }   // polo blanco con delantal rojo y gorra de la tienda
  if (kind === "choir") { sp.coat = 0xb01e2a; sp.top = 0xf4f4f2; sp.hoodie = false; sp.tie = undefined; sp.glasses = r(25) < 0.3; }   // túnica roja de coro, cuello blanco
  if (kind === "swat") { sp.top = 0x1d1d22; sp.top2 = undefined; sp.coat = undefined; sp.bottom = 0x26262c; sp.hoodie = false; sp.skirt = false; sp.swat = true; sp.tie = undefined; sp.glasses = false; sp.earrings = undefined; if (sp.hair !== "bald") sp.hair = "crop"; }
  if (kind === "police") { sp.top = 0x2a3a6a; sp.top2 = undefined; sp.coat = undefined; sp.bottom = 0x1d2440; sp.hoodie = false; sp.skirt = false; sp.hat = "police"; sp.hatC = 0x1d2440; sp.tie = undefined; sp.badge = true; }
  if (kind === "lab") { sp.coat = 0xf6f6f4; sp.top = pick([0xdfe8f4, 0xf2e8d8, 0xc8d8e8], 24); sp.hoodie = false; sp.glasses = r(25) < 0.55; sp.tie = r(26) < 0.4 ? pick([0x2a4a8a, 0x8a2a2a], 27) : undefined; }   // bata blanca de científico
  if (kind === "suspect") { sp.hat = "cap"; sp.hatC = 0xd02a2a; sp.top = pick([0x3a3a40, 0x5a6a7a, 0x2a3a5a, 0x6a4a3a], 23); sp.hoodie = false; sp.skirt = false; sp.lashes = false; sp.lips = undefined; sp.earrings = undefined; if (sp.hair === "long" || sp.hair === "bun" || sp.hair === "ponytail") sp.hair = "short"; }
  return sp;
}
/** Cada uno del grupo, haciendo algo según el sitio (Luis, 22-12-2026 09:45: «en la discoteca que cada uno baile distinto, que no haya dos
 *  sincronizados; en la reunión uno con el ordenador, otro con papel y boli; en el campo uno con bebida, otro con palomitas, otro animando,
 *  otro con una pancarta»). Papel por persona (`crowdRole`), sin dos vecinos iguales; cada uno a su ritmo y con su semilla de baile. */
export const CROWD_ROLES: Record<string, Record<string, string[]>> = {
  // sitio → acto → papeles (se reparten en orden barajado: nunca dos seguidos iguales)
  office: { sit_around: ["laptop", "notes", "coffee", "papers", "phone", "laptop", "think", "notes"], stare: ["coffee", "papers", "stand", "phone", "notes"],
    laugh: ["laugh", "laugh_coffee", "laugh", "clap"], point: ["point", "papers", "point", "coffee"], clap: ["clap", "coffee", "clap", "papers"],
    panic: ["panic", "papers_drop", "panic", "phone"], dance: ["dance", "dance", "dance_cup", "clap", "film"], cheer: ["cheer", "clap", "coffee", "papers"] },
  stadium: { cheer: ["sign", "foam", "popcorn", "cup", "cheer", "flag", "film", "hotdog", "clap", "cheer"], chant: ["sign", "cheer", "foam", "flag", "cup", "cheer"],
    clap: ["clap", "cup", "clap", "popcorn", "foam"], stare: ["cup", "popcorn", "stand", "hotdog", "film"], laugh: ["laugh", "laugh_cup", "point", "laugh", "popcorn"],
    point: ["point", "film", "point", "cup"], dance: ["dance", "dance_cup", "dance", "foam", "film"], panic: ["panic", "popcorn_drop", "panic", "cup"],
    sit_around: ["cup", "popcorn", "phone", "hotdog", "stand"] },
  club: { dance: ["dance", "dance", "dance_cup", "dance", "film", "dance", "dance_cup", "cheer"], cheer: ["cheer", "dance_cup", "film", "cheer", "clap"],
    stare: ["cup", "stand", "phone", "stand"], laugh: ["laugh", "laugh_cup", "point", "film"], point: ["point", "film", "point", "cup"],
    clap: ["clap", "cup", "clap", "film"], panic: ["panic", "cup_drop", "panic", "phone"], sit_around: ["cup", "phone", "cup", "stand"], chant: ["cheer", "dance_cup", "clap", "cup"] },
  class: { sit_around: ["notes", "raise_hand", "book", "phone", "notes", "think", "laptop", "raise_hand"], stare: ["book", "stand", "notes", "phone"],
    laugh: ["laugh", "point", "laugh", "book"], point: ["point", "raise_hand", "point", "notes"], clap: ["clap", "book", "clap", "notes"],
    panic: ["panic", "papers_drop", "panic", "phone"], cheer: ["cheer", "raise_hand", "clap", "book"], dance: ["dance", "dance", "clap", "film"], chant: ["cheer", "raise_hand", "clap"] },
  wedding: { sit_around: ["toast", "film", "clap", "cup", "think", "toast"], stare: ["toast", "stand", "film", "cup"], clap: ["clap", "toast", "clap", "film"],
    cheer: ["toast", "cheer", "film", "clap", "toast", "cheer"], laugh: ["laugh", "laugh_cup", "point", "film"], point: ["point", "film", "point", "toast"],
    dance: ["dance", "dance_cup", "dance", "toast", "film"], panic: ["panic", "cup_drop", "panic", "film"], chant: ["cheer", "toast", "clap"] },
  restaurant: { sit_around: ["eat", "cup", "eat", "phone", "eat", "toast"], stare: ["eat", "stand", "cup", "phone"], laugh: ["laugh", "eat", "laugh_cup", "point"],
    point: ["point", "eat", "point", "cup"], clap: ["clap", "cup", "clap", "eat"], cheer: ["cheer", "toast", "clap", "eat"], dance: ["dance", "dance_cup", "clap", "film"],
    panic: ["panic", "cup_drop", "panic", "eat"], chant: ["cheer", "cup", "clap"] },
  gym: { stare: ["dumbbell", "stand", "cup", "dumbbell", "phone"], cheer: ["cheer", "dumbbell", "clap", "flex"], clap: ["clap", "dumbbell", "clap", "cup"],
    laugh: ["laugh", "dumbbell", "point", "laugh_cup"], point: ["point", "dumbbell", "point", "film"], dance: ["dance", "dumbbell", "dance", "clap"],
    panic: ["panic", "dumbbell", "panic", "cup_drop"], sit_around: ["cup", "dumbbell", "phone", "cup"], chant: ["cheer", "dumbbell", "clap"] },
  samples: { cheer: ["tray", "cheer", "tray", "clap", "tray", "cheer"], clap: ["clap", "tray", "clap"], stare: ["tray", "stand", "tray"], point: ["point", "tray", "point"],
    laugh: ["laugh", "tray", "laugh"], dance: ["dance", "tray", "dance"], panic: ["panic", "tray", "panic"], chant: ["cheer", "tray", "clap"], sit_around: ["tray", "cup", "stand"] },
  lab: { stare: ["notes", "stand", "coffee", "notes", "phone", "papers"], point: ["point", "notes", "point", "coffee", "point"], cheer: ["cheer", "notes", "clap", "cheer"],
    clap: ["clap", "notes", "clap", "coffee"], laugh: ["laugh", "notes", "laugh_coffee"], panic: ["panic", "papers_drop", "panic"], sit_around: ["laptop", "notes", "coffee", "laptop"],
    dance: ["dance", "dance", "clap"], chant: ["cheer", "notes", "clap"] },
  block: { dance: ["dance", "dance_cup", "dance", "clap", "dance", "dance"], cheer: ["cheer", "cup", "clap", "cheer", "hotdog", "cheer"], stare: ["cup", "stand", "eat", "stand", "phone", "hotdog"], laugh: ["laugh", "laugh_cup", "laugh", "point"], point: ["point", "cup", "point", "stand"],
    clap: ["clap", "cup", "clap", "cheer"], panic: ["panic", "cup_drop", "panic", "panic"], sit_around: ["cup", "eat", "stand", "hotdog"], chant: ["cheer", "clap", "cup"] },
  reunion: { cheer: ["cheer", "clap", "cheer", "cup", "cheer"], clap: ["clap", "cheer", "clap"], dance: ["dance", "dance_cup", "dance", "clap"], stare: ["stand", "cup", "stand"], laugh: ["laugh", "laugh_cup", "laugh"], point: ["point", "stand", "point"], panic: ["panic", "panic"], sit_around: ["cup", "eat"], chant: ["cheer", "clap"] },
  casual: { dance: ["dance", "dance", "dance_cup", "clap", "film", "dance"], cheer: ["cheer", "cup", "clap", "film", "cheer", "hotdog"],
    stare: ["stand", "cup", "phone", "hotdog"], laugh: ["laugh", "laugh_cup", "point", "film"], point: ["point", "film", "point", "cup"],
    clap: ["clap", "cup", "clap", "film"], panic: ["panic", "cup_drop", "panic", "phone"], sit_around: ["cup", "phone", "papers", "stand", "hotdog"], chant: ["cheer", "cup", "clap"] },
};
export function crowdKind(place: string, spec: string) {
  if (spec.startsWith("lineup")) return "suspect";
  if (/^(toon_)?ck/.test(place)) return /photo|shirt|tree|gary|whisper/.test(place) ? "reunion" : /grave|eulogy/.test(place) ? "mourners" : "block";   // la barbacoa del barrio: de verano, con la camiseta de la familia o de luto
  if (/meatthrone|sample/.test(place)) return "samples";   // las señoras de las muestras del almacén (23-12-2026)
  if (/launch|space|nasa|mission|rocket|moon/.test(place)) return "lab";   // científicos con bata (23-12-2026)
  if (/carol|choir/.test(place) || spec.startsWith("sing")) return "choir";   // coro con túnica roja y cuello blanco (23-12-2026)
  if (/swat|raid/.test(place)) return "swat";   // equipo SWAT: todo negro con casco (24-12-2026)
  if (/copstreet|cops|police|navy|chase/.test(place)) return "police";   // policías de uniforme azul con gorra (24-12-2026)
  if (/classroom|homeroom|schoolroom/.test(place)) return "class";   // alumnos con libros y manos en alto (25-12-2026: en clase salía gente de oficina con portátil)
  if (/board|office|meeting|ceo|cubicle|class|court|council|hoa|dmv|bank|lab|newsroom|interview/.test(place)) return "office";
  if (/stadium|arena|stands|tailgate|nascar|wrestl|rodeo|bowl|field|court_|ballpark|race|gym_|pickle/.test(place)) return "stadium";
  if (/class|lecture|exam|library|college/.test(place)) return "class";
  if (/wedding|chapel|church|reception|banquet|gala|prom/.test(place)) return "wedding";
  if (/restaurant|diner|cafe|food|kitchen|bbq|buffet|pizza|taco|burger|picnic|thanksgiving|xmasden|dining/.test(place)) return "restaurant";
  if (/gym|fitness|crossfit|yoga/.test(place)) return "gym";
  if (/club|disco|party|bar|wedding|festival|concert|vegas|prom|rave|karaoke|springbreak/.test(place)) return "club";
  return "casual";
}
export function crowdRole(j: number, kind: string, act: string) {   // j = puesto en el grupo (0 = el más cercano: lo más vistoso primero)
  if (act === "vote") return "raise_hand";   // votan a mano alzada (23-12-2026)
  if (act === "offer") return j % 3 === 2 ? "offer_cocoa" : "offer";   // le traen una taza
  if (act === "flee") return "";
  if (act === "cry") return ["hankie", "sob", "hug_self", "hankie2", "hankie", "facepalm", "sob"][j % 7];   // pañuelo en el ojo, tapándose la cara o sonándose (25-12-2026)
  if (act === "sing") return "book";   // coro: cada uno con su cancionero (23-12-2026)
  const L = CROWD_ROLES[kind === "suspect" ? "casual" : kind]?.[act];
  if (!L || kind === "suspect") return "";
  return L[j % L.length];   // las listas no tienen dos papeles iguales seguidos (salvo bailar, que va con semilla propia)
}
const SIGN_TXT = ["GO TEAM!", "DEFENSE!", "#1 FAN", "LET'S GO!", "HI MOM!", "WE BELIEVE"];
function signBoard(k: Kit, parent: THREE.Object3D, i: number) {
  const c = document.createElement("canvas"); c.width = 256; c.height = 150; fine(c); const g = c.getContext("2d")!;
  const col = ["#d6262e", "#2a6ad6", "#3a9a4a", "#8a4ac8"][i % 4];
  g.fillStyle = "#fbf8ee"; g.fillRect(0, 0, 256, 150); g.lineWidth = 14; g.strokeStyle = col; g.strokeRect(7, 7, 242, 136);
  g.fillStyle = col; g.font = "900 40px Montserrat, Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(SIGN_TXT[i % SIGN_TXT.length], 128, 78, 176);
  const board = k.box(0.92, 0.5, 0.02, 0xfbf8ee, 0, 0, 0, 0.012, parent); board.userData.way = ["rim", -0.1];
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.48), new THREE.MeshLambertMaterial({ map: new THREE.CanvasTexture(c) }));
  face.position.set(0, 0, 0.012); board.add(face); return board;
}
/** Quiénes son los del grupo (25-12-2026): salían siempre los mismos dos (el calvo de la sudadera morada y la rubia de la camiseta turquesa) en todos los vídeos, y a veces dos
 *  gemelos seguidos. Cada sitio tiene su gente —la misma si allí pasan varias cosas— y nadie comparte peinado y color de pelo, ni camiseta, con los cuatro anteriores. */
/** Piel clara, media u oscura: dos seguidos nunca del mismo tono, para que en cada grupo haya de todo (en la calle salían cinco de seis iguales). */
const skinTone = (f: FamSpec, kind = "") => BLOCK.has(kind) ? f.skin : (f.skin >= 0xd00000 ? 0 : f.skin >= 0x900000 ? 1 : 2);
export function crowdFolk(place: string, kind: string, n: number): number[] {
  let h = 7; for (const c of place) h = (h * 31 + c.charCodeAt(0)) % 9973; const out: number[] = [], sp: FamSpec[] = [];
  for (let j = 0; j < n; j++) for (let q = 0; q < 40; q++) { const i = (h % 499) + j * 3 + q * 101, a = crowdSpec(i, kind), near = sp.slice(-4);
    if (q < 39 && (near.length && skinTone(near[near.length - 1], kind) === skinTone(a, kind) || near.some((b) => (b.hair === a.hair && (b.hairC === a.hairC || b.skin === a.skin)) || (!FIXED_TOP.has(kind) && b.top === a.top && b.coat === a.coat) || (b.stache !== undefined && a.stache !== undefined)))) continue; out.push(i); sp.push(a); break; }
  return out;
}
const FIXED_TOP = new Set(["office", "samples", "choir", "swat", "police", "lab", "suspect", "reunion", "mourners"]);   // van de uniforme: la ropa se repite
export const crowdMaker = (scene: THREE.Scene, kind: string, act = "", cast?: string[], folk?: number[]) => (i0: number, j = 0) => {
  const i = folk?.[j] ?? i0, k = new Kit(); k.s = scene;
  // crowd_cast (23-12-2026, cena de Nochebuena): los primeros del grupo son personajes del reparto (abuela, madre, padre, hermano…),
  // sentados a la mesa con los papeles del sitio, en vez de gente cualquiera
  const w = cast?.[j], fam = w ? FAMILY[w] ?? CROWD_CAST[w] : undefined;
  if (w && NARRATOR === "rocco" && w in RACCOON_FAMILY) {   // en ORYNAX la familia sentada a la mesa también es de mapaches (24-12-2026): la madre salía mapache sola y persona en el grupo
    const rc = buildRocco3D(k, RACCOON_FAMILY[w]); rc.root.userData.celActor = true;
    return { root: rc.root, role: "stand", pose: (p: Person3D, t0: number, open: number, X: number, Z: number) => { const t = t0 * (0.82 + 0.36 * ((i * 0.618) % 1)) + i * 1.93; rc.pose({ ...p, prop: undefined, fx: ((i * 0.377) % 1) * 0.9 + 0.05 }, t, open, X, Z); const A = rc.root.userData.arms as Parameters<typeof seatedAct>[1] | undefined; if (p.pose === "sit" && A) seatedAct(crowdRole(j, kind, act), A, t, p.bt, i); } };
  }
  const m = buildFamily3D(k, fam ? w! : "crowd", fam ?? crowdSpec(i, kind)); if (!m) return null;
  m.root.userData.celActor = true;   // con la luz y la línea de personaje (26-12-2026: el pueblo entero salía con la sombra difuminada y la rayita del decorado, y de noche con la cara gris)
  const role = crowdRole(j, kind, act), { LA, RA, head, body } = m;
  const inHand = (A: { el: THREE.Object3D }) => A.el;
  const HY = -0.33;   // la mano, en el antebrazo
  const ph = i * 1.93, spd = 0.82 + 0.36 * ((i * 0.618) % 1), seed = ((i * 0.377) % 1) * 0.9 + 0.05;   // ritmo y semilla propios
  // objetos del papel: cada uno en un asa en la mano que se mantiene derecha aunque el brazo se mueva (el vaso no se tumba), un 35 % más
  // grandes que a escala (a la distancia del grupo se perdían)
  const held: { g: THREE.Object3D; A: { sh: THREE.Object3D; el: THREE.Object3D }; tilt: number }[] = [];
  const hold = (A: { sh: THREE.Object3D; el: THREE.Object3D }, tilt = 0) => { const g = k.group(0, HY, 0.05, A.el); g.scale.setScalar(1.35); held.push({ g, A, tilt }); return g; };
  const col3 = [0xd6262e, 0x2a6ad6, 0xf4f4f2][i % 3], col4 = [0xffd23a, 0x2a6ad6, 0xd6262e, 0x3a9a4a][i % 4];
  if (/cup/.test(role)) { const g = hold(RA); if (i % 3 === 0 && (kind === "stadium" || kind === "club" || kind === "casual")) FP.beerMug(k, k.group(0, 0.05, 0, g)); else if (i % 3 === 1 && kind !== "wedding") FP.soda(k, k.group(0, 0.05, 0, g)); else HG.cup(k, g, [0xe0302e, 0x3a7fe0, 0xf6f4ee][i % 3]); }   // cada uno lo suyo: jarra, lata o vaso de fiesta
  if (/coffee/.test(role)) HP.coffee(k, k.group(0, 0.055, 0, hold(RA)));
  if (role === "hotdog") { const q = k.group(0, 0.04, 0, hold(RA)); q.rotation.z = Math.PI / 2; HP.hotdog(k, q); }
  if (/popcorn/.test(role)) HG.popcorn(k, k.group(0, 0.06, 0, hold(LA)));
  if (role === "tray") HG.sampleTray(k, k.group(0, 0.06, 0, hold(LA, 0)));   // bandeja de muestras con vasitos y albóndigas
  if (/^offer/.test(role)) { const g = hold(RA); g.scale.setScalar(1.7); HG.mug(k, g, role === "offer_cocoa" ? 0xd8302e : 0xf6f4ee); }   // taza de chocolate con nubes
  if (role === "foam") { const q = k.group(0, 0.13, -0.06, hold(RA)); q.scale.setScalar(0.82); HP.foamFinger(k, q, [0xffc62e, 0x2f6fe0, 0xe0302e, 0x2f9a4a][i % 4]); }
  if (/phone|film/.test(role)) { const q = k.group(0, 0.06, 0, hold(RA, role === "film" ? 0 : -0.5)); q.rotation.y = Math.PI; q.scale.setScalar(0.85); HP.phone(k, q, "on"); }   // la pantalla para quien la mira y las cámaras hacia fuera
  if (/notes/.test(role)) { const q = k.group(0, 0.06, 0, hold(LA, -0.9)); HG.notepad(k, q); q.children.forEach((c) => { if (c.userData.pen) c.visible = false; }); const pen = hold(RA, -0.4); k.cyl(0.009, 0.009, 0.15, 0x2a4ac8, 0, 0.05, 0, pen, 10); k.cyl(0.0095, 0.0095, 0.03, 0xffc62e, 0, 0.115, 0, pen, 10); }
  if (/papers/.test(role)) { const g = hold(LA, -0.5); k.box(0.22, 0.29, 0.01, 0xfbf8ee, 0.08, 0.06, 0, 0.004, g); [0, 1, 2, 3, 4].forEach((r) => k.box(0.15, 0.008, 0.002, 0x3a3e46, 0.08, 0.14 - r * 0.04, 0.006, 0.001, g)); }
  if (role === "eat") { const q = k.group(0, 0.05, 0, hold(RA)); [HP.burger, FP.pizzaSlice, FP.sandwich][i % 3](k, q); }   // hamburguesa, pizza o sándwich
  if (role === "toast") HG.flute(k, k.group(0, 0.06, 0, hold(RA)));   // copa de champán
  if (/^hankie/.test(role)) { const g = hold(RA); const c = k.box(0.17, 0.17, 0.02, 0xffffff, 0, 0.02, 0.05, 0.008, g); c.rotation.z = 0.35; k.box(0.12, 0.14, 0.018, 0xf0f4fa, 0.05, -0.05, 0.052, 0.008, g).rotation.z = -0.3; }
  if (role === "book") { const q = k.group(0.07, 0.05, 0, hold(LA, -0.6)); q.scale.setScalar(0.85); HG.book(k, q, [0xc8323a, 0x2f6fd6, 0x2f9a5a][i % 3]); }
  if (role === "dumbbell") HG.dumbbell(k, hold(RA), col4);
  if (role === "flag") HG.pennant(k, hold(RA), col4);
  let laptop: THREE.Object3D | null = null;
  if (role === "laptop") { laptop = k.group(0, 0, 0, body); k.box(0.34, 0.02, 0.24, 0x9aa0aa, 0, 0, 0, 0.008, laptop); const scr = k.box(0.34, 0.23, 0.012, 0x3a3e46, 0, 0.11, -0.12, 0.008, laptop); scr.rotation.x = -0.25;
    k.box(0.3, 0.19, 0.002, 0x7ab8e8, 0, 0.11, -0.112, 0, laptop).rotation.x = -0.25; }
  const sign = role === "sign" ? signBoard(k, body, i) : null;
  const BASE: Record<string, string> = { hankie: "stand", hankie2: "stand", sob: "stand", tray: "stand", offer: "stand", offer_cocoa: "stand", eat: "stand", toast: "stand", book: "stand", dumbbell: "stand", raise_hand: "stand", flex: "flex", laptop: "stand", notes: "stand", coffee: "stand", phone: "stand", papers: "stand", think: "think", cup: "stand", hotdog: "stand",
    popcorn: "stand", sign: "stand", foam: "cheer", flag: "stand", film: "stand", dance_cup: "dance", laugh_cup: "laugh", laugh_coffee: "laugh", papers_drop: "panic", popcorn_drop: "panic", cup_drop: "panic" };
  const MOOD: Record<string, string> = { hankie: "cry", hankie2: "cry", sob: "cry", tray: "happy", offer: "sad", offer_cocoa: "sad", eat: "happy", toast: "happy", book: "bored", dumbbell: "angry", raise_hand: "happy", laptop: "bored", notes: "confused", coffee: "bored", phone: "bored", papers: "confused", cup: "happy", hotdog: "happy", popcorn: "happy", sign: "happy", foam: "happy", flag: "happy", film: "smug" };
  const pose = (p: Person3D, t0: number, open: number, X: number, Z: number) => {
    const t = t0 * spd + ph, seated = p.pose === "sit";
    const jumpy = p.pose === "recoil";   // se sobresalta con lo gordo que le pasa a él (lo decide Crowd3D)
    const greet = p.pose === "wave" && !seated;   // le están nombrando: saluda con lo que lleve en la mano (25-12-2026)
    const base = jumpy ? "recoil" : greet ? "wave" : role in BASE ? (seated ? "sit" : BASE[role]) : role && role !== "stand" && !seated ? role : p.pose;
    const bt = p.bt;
    const busy = role in BASE && !/dance|laugh|drop|offer/.test(role);   // quien le tiende la taza se gira hacia él   // con algo en las manos: de cara, apenas girado hacia él (si no, se ve la espalda y no el objeto)
    m.pose({ ...p, ...calmly(base, i), pose: base, mood: jumpy || greet ? p.mood : MOOD[role] ?? p.mood, fx: seed, turn: busy && !p.fixed ? (p.turn || 0) * 0.3 : p.turn }, t, open, X, Z);
    if (has("cel_look")) cartoonPass(m.root, { ...p, pose: base, mood: jumpy || greet ? p.mood : MOOD[role] ?? p.mood, fx: seed, prop: undefined } as Person3D, t, rigFor);   // manos con la forma de cada gesto, como el reparto (25-12-2026: iban siempre a medio abrir)
    head.rotation.x = 0;
    if (laptop) { laptop.visible = true; laptop.position.set(0, seated ? (p.fixed ? 0.8 : 0.62) : 0.95, seated && p.fixed ? 0.4 : 0.28); }   // en la reunión, encima de la mesa
    const up = (A: { sh: THREE.Object3D; el: THREE.Object3D }, s: number, sh: number, el: number, z = 0.12) => { A.sh.rotation.set(sh, 0, z * s); A.el.rotation.set(el, 0, 0); };
    const sipU = (() => { const u = (t * 0.27) % 1; return u < 0.18 ? Math.sin((u / 0.18) * Math.PI) : 0; })();   // de vez en cuando un sorbo
    switch (jumpy || greet ? "" : role) {
      case "laptop": up(LA, -1, -0.85, -0.6 + 0.1 * Math.sin(t * 13), 0.1); up(RA, 1, -0.85, -0.6 + 0.1 * Math.sin(t * 13 + 1.7), 0.1); head.rotation.x = 0.3; break;   // teclea mirando la pantalla
      case "notes": up(LA, -1, -0.75, -1.0); up(RA, 1, -0.9, -1.05 + 0.08 * Math.sin(t * 16), 0.05 + 0.05 * Math.sin(t * 9)); head.rotation.x = 0.35; break;   // escribe en la libreta
      case "papers": up(LA, -1, -0.9, -0.9, 0.05); up(RA, 1, -0.9, -0.9, 0.05); head.rotation.x = 0.3; break;
      case "phone": up(RA, 1, -0.8, -1.25 + 0.05 * Math.sin(t * 2)); up(LA, -1, -0.7, -1.2); head.rotation.x = 0.4; break;
      case "film": up(RA, 1, -2.2 + 0.05 * Math.sin(t * 3), -0.25, 0.15); break;   // graba con el móvil en alto
      case "coffee": case "cup": case "hotdog": up(RA, 1, -0.5 - 0.9 * sipU, -1.15 - 0.9 * sipU); head.rotation.x = -0.25 * sipU; break;
      case "popcorn": up(LA, -1, -0.55, -1.1); up(RA, 1, -0.6 - 0.9 * sipU, -1.4 - 0.8 * sipU); break;
      case "foam": RA.sh.rotation.set(-0.3, 0, 2.5 + 0.25 * Math.sin(t * 8)); RA.el.rotation.set(0, 0, 0.2); break;
      case "flag": RA.sh.rotation.set(-0.2, 0, 2.3 + 0.35 * Math.sin(t * 4)); RA.el.rotation.set(0, 0, 0.3 * Math.sin(t * 4 + 1)); break;
      case "eat": up(RA, 1, -0.55 - 0.95 * sipU, -1.2 - 0.85 * sipU); head.rotation.x = -0.1 * sipU; break;   // bocado de vez en cuando
      case "toast": { const u = (t * 0.33) % 1, cl = u < 0.25 ? Math.sin((u / 0.25) * Math.PI) : 0; up(RA, 1, -0.7 - 0.9 * cl - 0.6 * sipU, -1.2 + 0.6 * cl - 0.6 * sipU); break; }   // brinda (alza la copa) y bebe
      case "hankie": case "hankie2": case "sob": {   // sollozos: los hombros a golpes y la mano en la cara, a ratos
        const so = Math.max(0, Math.sin(t * 7.3)) * (Math.sin(t * 1.3) > -0.4 ? 1 : 0.2); m.torso.rotation.x += 0.1 + 0.05 * so; m.body.position.y += 0.012 * so; head.rotation.x = 0.1; head.updateMatrix();
        const eye = (sd: number, y: number, z = 0.4) => new THREE.Vector3(0.14 * sd, y + 0.02 * Math.sin(t * 9 + sd), z).applyMatrix4(head.matrix), pole = new THREE.Vector3(0.5, -1, 0.2);
        if (role === "sob") { const pk = 0.13 * Math.max(0, Math.sin(t * 0.9)); handTo(LA, eye(-1, 0.24 - pk), -1, 1, pole); handTo(RA, eye(1, 0.24 - pk), 1, 1, pole); } else { handTo(RA, role === "hankie2" ? new THREE.Vector3(0.02, 0.06, 0.43).applyMatrix4(head.matrix) : eye(1, 0.12), 1, 1, pole); up(LA, -1, -0.25, -0.5); }
        break; }
      case "book": up(LA, -1, -0.85, -1.0, 0.05); up(RA, 1, -0.7, -1.1, 0.1); head.rotation.x = 0.35; break;
      case "raise_hand": { const u = Math.min(1, Math.max(0, (bt - 0.2 - 0.3 * (i % 3)) / 0.3)); RA.sh.rotation.set(-0.15, 0, (0.15 + 2.6 * u) + 0.12 * Math.sin(t * 6) * u); RA.el.rotation.set(0, 0, 0.15); break; }   // levanta la mano con ganas
      case "dumbbell": { const c = 0.5 + 0.5 * Math.sin(t * 3.2); up(RA, 1, -0.35, -0.3 - 1.9 * c, 0.15); head.rotation.x = -0.05; break; }   // curl de bíceps
      case "think": break;
      case "tray": up(LA, -1, -1.0, -0.55, 0.15); break;   // la bandeja delante, a la altura del pecho
      case "offer": case "offer_cocoa": up(RA, 1, -1.5 - 0.08 * Math.sin(t * 2.2), -0.1, 0.05); break;   // le tiende la taza
    }
    const did = seated && !jumpy ? seatedAct(role, [LA, RA], t, bt, i) : null; if (did?.nod) head.rotation.x += did.nod;   // sentado también celebra, aplaude, se ríe o señala
    const lk = p as Person3D & { lookYaw?: number; lookW?: number };   // mira a él o al de al lado (lo decide Crowd3D)
    if (lk.lookYaw !== undefined && lk.lookW) { let rel = lk.lookYaw - body.rotation.y; rel = Math.atan2(Math.sin(rel), Math.cos(rel));
      const by = body.rotation.y, hy = Math.max(-1.3 - by, Math.min(1.3 - by, Math.max(-1.0, Math.min(1.0, rel))));   // la cara nunca más de 1,3 rad de la cámara: sin nuca
      head.rotation.y += hy * lk.lookW; head.rotation.x *= 1 - 0.7 * lk.lookW; }   // moodBody la pone a cero en cada fotograma
    held.forEach((h) => { h.g.rotation.set(-(h.A.sh.rotation.x + h.A.el.rotation.x) + h.tilt, 0, -(h.A.sh.rotation.z + h.A.el.rotation.z)); });   // el objeto, derecho
    if (has("cel_look") && !jumpy) { const c = Math.cos(body.rotation.y), q = Math.sin(body.rotation.y), grab = (A: { el: THREE.Object3D }, sd: number, to: Grip, x: number, y: number, z: number) => { const h = A.el.children.find((o) => HANDS.has(o)); if (h) pinHand(h, { to, palm: [x * sd * c + z * q, y, -x * sd * q + z * c] }); };   // y la mano, cerrada sobre él
      held.forEach((h) => (role === "tray" ? grab(h.A, -1, "flat", 0, 1, 0) : grab(h.A, h.A === LA ? -1 : 1, "grip", -1, 0, 0))); did?.hands.forEach(([A, sd, to, x, y, z]) => { if (!held.some((h) => h.A === A)) grab(A, sd, to, x, y, z); }); if (laptop) { grab(LA, -1, "claw", 0, -1, 0); grab(RA, 1, "claw", 0, -1, 0); } }
    if (sign) holdBoth(sign, [LA, RA], head, [-0.06, 0, 0], t, 0, 0.07 * Math.sin(t * 2.6), 0.5 + 0.5 * Math.sin(t * 5.2));   // lo menea delante del pecho, cogido por los dos lados (25-12-2026: el cartel se quedaba en el suelo, a sus pies)
    if (laptop && !seated) keys(t);
    void bt;
  };
  /** Las dos manos en las teclas; `y`: a qué altura del mundo se apoya el portátil (la mesa o sus muslos). */
  const keys = (t: number, y?: number) => { const torso = LA.sh.parent; if (!laptop || !torso) return; m.root.updateWorldMatrix(true, true); const w = laptop.getWorldScale(new THREE.Vector3()).y || 1;
    if (y !== undefined) { laptop.position.y += (y + 0.012 - laptop.getWorldPosition(new THREE.Vector3()).y) / w; laptop.updateWorldMatrix(true, true); }
    ([[LA, -1], [RA, 1]] as const).forEach(([A, sd]) => { handTo(A, torso.worldToLocal(laptop!.localToWorld(new THREE.Vector3(sd * 0.1, 0.07 + 0.014 * Math.max(0, Math.sin(t * 13 + 1.7 * sd)), 0.06))), sd, 1, new THREE.Vector3(0.9, -0.6, -0.2)); A.el.userData.held = true; }); };
  return { root: m.root, pose, role, after: laptop ? (y: number | undefined, t0: number) => keys(t0 * spd + ph, y) : undefined };
};

/** Actor de una acción narrada (boda, juicio, concierto…; 25-12-2026): gente del reparto vestida para su papel, con su cara, sus manos y sus gestos. La ropa, lo
 *  que lleva y lo que hace en cada paso están en StageCast.ts. `n`: cuántos hay antes que él con el mismo papel; `acts`: todo lo que hará en la acción. */
function stageActor(k: Kit, costume: string, hold: string | undefined, n: number, sit: boolean, acts: string[], stage = "") {
  const sp = stageSpec(costume, n, crowdSpec as never) as FamSpec, m = buildFamily3D(k, "crowd", sp), hat = dressStage(k, m, costume, n), it = stageItem(k, m, hold);
  // solo los objetos que va a usar: los otros cincuenta pesaban y agrandaban su caja (lo del sitio que «estorba» se oculta por esa caja)
  const keep = new Set(acts.map((a) => stageDo(a, costume, hold).prop)); Object.entries(m.props).forEach(([q, o]) => { if (!keep.has(q)) { o.removeFromParent(); delete m.props[q]; } });
  const seat = sit ? (stage === "flight" ? planeSeat(T) : buildSeat(T)) : null; if (seat) k.s.add(seat); m.root.userData.celActor = true;
  const act = (a: string, t0: number, sbt: number, ph: number, yaw: number, X: number, Y: number, Z: number, gap = 9) => {
    const d = stageDo(a, costume, hold), t = d.march || a === "salute" ? t0 : t0 + ph, open = d.pose === "scream" ? 0.8 + 0.15 * Math.sin(t * 17) : d.talk ? Math.max(0, Math.sin(t * 9) * Math.sin(t * 3.1)) : 0;
    const p = { fx: 0.5, pose: sit ? "sit" : d.pose, mood: d.mood, bt: sbt, from: "stand", prop: d.prop, turn: yaw, heading: d.march ? yaw : undefined, ...(a === "kiss" && gap < 1 && has("clean_frame") ? { pair: Math.sign(yaw) || 1, gap, turn: faceTurn(gap * Math.sign(yaw), 0) } : {}) /* pegada a él: con las manos en su hombro, no un beso al aire */ } as Person3D;
    m.root.rotation.y = 0; m.root.userData.yaw = yaw; headsBack(m.root); m.pose(p, t, open, X, Z); m.root.position.y += Y;
    cartoonPass(m.root, p, t, rigFor); stageArms(m, hold, a, t, sbt, ph); hatPass(m.root, hat, 9); uprightProps(m.root, t); stageHands(m, it, a, t, sbt, ph, yaw, sit); m.root.visible = true;
    if (seat) { seat.visible = true; fitSeat(seat, m.root); }
  };
  return { root: m.root, item: it?.o ?? (hold === "paddle" ? m.paddle : hold ? m.props[STAGE_PROP[hold]] : undefined) ?? (hold ? m.head : null), act, look: sp, hands: [m.LA, m.RA] };
}
/** La gente que pone el sitio, cambiada por gente del reparto cuando el sitio ya está montado y comprobado (FigureCast.ts). Los más cercanos viven (charlan, beben,
 *  leen, pasan andando y miran al protagonista cuando hace algo gordo); los demás posan quietos y se funden con el sitio. */
function castFigures(k: Kit, stand: number) {
  if (!has("cel_look")) return; const figs: THREE.Object3D[] = []; k.s.traverse((o) => { if (o.userData.fig) figs.push(o); }); if (!figs.length) return;
  k.s.updateMatrixWorld(true); const info = (g: THREE.Object3D) => g.userData.fig as FigInfo, far = (g: THREE.Object3D) => (info(g).walk ? 5 : Math.hypot(1.2 * g.position.x, g.position.z - stand)); figs.sort((a, b) => far(a) - far(b));
  const gone = new Set(figs.flatMap((g) => (g.userData.figUps ?? []) as ((t: number) => void)[])), left = k.ups.filter((u) => !gone.has(u)); k.ups.length = 0; k.ups.push(...left);
  const solid = k.s.children.filter((o) => o.userData.kind && !o.userData.air && !o.userData.fig && !o.userData.plane).map((o) => new THREE.Box3().setFromObject(o)).filter((b) => !b.isEmpty() && b.max.y > 0.9 && b.max.x - b.min.x < 7);
  figs.forEach((g, n) => {
    const f = info(g), kk = new Kit(); kk.s = new THREE.Scene(); g.children.slice().forEach((c) => { if (c !== k.focus) c.removeFromParent(); }); g.scale.set(1, 1, 1); g.rotation.set(0, 0, 0);
    const prop = f.act === "drink" ? "cup" : f.act === "eat" ? "burger" : f.act === "read" ? "book" : undefined, m = buildFamily3D(kk, "crowd", figSpec(f, crowdSpec as never) as FamSpec, !prop);
    Object.entries(m.props).forEach(([q, o]) => { if (q !== prop) { o.removeFromParent(); delete m.props[q]; } }); m.paddle.removeFromParent();
    const hat = dressFig(kk, m, f, (c) => { policeCap(kk, m.head, 0.5, 0.292, c, T(0xf2c84a, 0.2), (v) => { bill(kk, 0.44, 0.2, 0x15151b, 0, 0.0, 0.2, v, 0.032, 0.022).rotation.x = 0.3; }); }), it = f.phone || f.ketchup ? stageItem(kk, m, f.phone ? "phone" : "ketchup") : null, seat = f.sit ? buildSeat(T) : null;
    g.add(m.root); if (seat) g.add(seat); m.root.visible = true; g.userData.figBody = true;
    // la cabeza de dibujo ocupa más que la de antes: si toca un mueble alto o a otro, se queda un poco más pequeño
    const X = g.position.x, Z = g.position.z, H = m.root.scale.x * 1.72, hit = (s: number) => { const r = 0.35 * s, y = f.sit ? 1.15 : (H - 0.4) * s, b = new THREE.Box3(new THREE.Vector3(X - r, y - r, Z - r), new THREE.Vector3(X + r, y + r, Z + r)); return solid.some((q) => q.intersectsBox(b)) || figs.some((o) => o !== g && !info(o).walk && Math.hypot(o.position.x - X, o.position.z - Z) < 0.74 * s); };
    m.root.scale.multiplyScalar(f.walk || !hit(1) ? 1 : !hit(0.9) ? 0.9 : 0.84);
    const near = figs.filter((o) => o !== g && !info(o).walk && Math.hypot(o.position.x - X, o.position.z - Z) < 1.9).sort((a, b) => Math.hypot(a.position.x - X, a.position.z - Z) - Math.hypot(b.position.x - X, b.position.z - Z))[0], chat = near && !f.walk ? Math.atan2(near.position.x - X, near.position.z - Z) : undefined, ph = (f.seed * 0.37) % 6.28;
    const play = (t: number) => {
      const w = f.walk; let p: Person3D, open = 0, film = false, look = 0;
      if (w) { const d = (w.off + t * w.sp) % (2 * w.L); g.position.x = w.dir > 0 ? -w.L + d : w.L - d; p = { fx: 0.5, pose: "walk", mood: typeof f.mood === "string" ? f.mood : "neutral", bt: t + 3, from: "walk", heading: w.dir * Math.PI / 2, dist: d } as Person3D; }
      else { const q = figState(f, t, { on: CROWD.on, dx: CROWD.x - X, dz: CROWD.z - Z, since: CROWD.since, strong: CROWD.strong, stink: CROWD.stink, act: CROWD.act }, WEATHER.w, chat); open = q.open; film = !!q.film; look = q.head; p = { fx: 0.5, pose: f.sit ? "sit" : q.pose, mood: q.mood, bt: q.bt, from: f.sit ? "sit" : q.from, prop: q.prop, turn: q.turn, ...calmly(f.sit ? "sit" : q.pose, f.seed) } as Person3D; }
      headsBack(m.root); m.pose(p, t + ph, open, 0, 0); if (look) { let y = look - m.body.rotation.y; y = Math.atan2(Math.sin(y), Math.cos(y)); m.head.rotation.y += 0.8 * Math.max(-0.85, Math.min(0.85, y)); }
      cartoonPass(m.root, p, t + ph, rigFor); if (it) it.o.visible = film; if (film) { filmArm(m, t + ph); stageHands(m, it, "hold", t + ph, 9, 0, p.turn ?? 0); } if (p.prop === "book") readArms(m); if (hat) hatPass(m.root, hat, 9); uprightProps(m.root, t + ph); m.root.visible = true;
      if (seat) { seat.visible = true; fitSeat(seat, m.root); seat.position.sub(g.position); }
    };
    play(n * 1.37); if (n < FIG_LIVE) { (play as CrowdUp).crowd = !f.walk; k.ups.push(play); }
  });
}
export const FAMILY_WHO = ["dad", "mom", "brother", "sister", "girlfriend", "dog", "cat", "cop", "boss", "doctor", "cashier", "loretta", "mei", "grandma", "mocker", "santa", "margaret"] as const;
const buildCast2 = (k: Kit, who: string, bride = false) => who in PETS ? buildPet3D(k, who)
  : NARRATOR === "rocco" && who in RACCOON_FAMILY ? buildRocco3D(k, bride ? { ...RACCOON_FAMILY[who], role: undefined, hood: 0xffffff, scarf: null, cap: undefined, pearls: true, gown: true } : RACCOON_FAMILY[who])   // en ORYNAX la familia es de mapaches
  : who in FAMILY ? buildFamily3D(k, who, bride ? brideOf(FAMILY[who]) : undefined) : null;


// ------------------------------------------------------------------ caricaturas (Luis, 14-12-2026: referencia @elrizoloco, «salen 2 alemanes y
// los hace muy grandes y gordos, ese tipo de cosas»): tipos de gente de EE. UU. exagerados, para sátira suave (se ríe de costumbres y
// estéticas, nunca de razas ni de cuerpos reales concretos). Salen a los lados de Earl con el campo del beat `extras` (máx. 2) y se
// mueven (celebran, señalan, se balancean). Mismo acabado, luz y contorno que Earl.
type CarSpec = { belly: number; w: number; h: number; skin: number; shirt: number; shirt2?: number; pants: number; shorts?: boolean; shoes: number; socks?: boolean;
  hat?: "bucket" | "cowboy" | "cap_back" | "headband" | "none"; hatC?: number; hair?: number; mullet?: boolean; bob?: boolean; shades?: boolean; stache?: boolean;
  prop?: "camera" | "cup" | "phone" | "foam" | "shaker" | "selfie" | "none"; mode: "cheer" | "point" | "sway"; tank?: boolean; buckle?: boolean; paint?: number };
export const CARICATURES: Record<string, CarSpec> = {
  tourist: { belly: 0.56, w: 1.15, h: 1.0, skin: 0xf6c8b0, shirt: 0x2aa8c8, shirt2: 0xffd23a, pants: 0xc8b48a, shorts: true, shoes: 0x8a5a3a, socks: true, hat: "bucket", hatC: 0xf4efe0, shades: true, prop: "camera", mode: "cheer" },
  texan: { belly: 0.6, w: 1.2, h: 1.05, skin: 0xe8b090, shirt: 0xc83a3a, shirt2: 0xf4f4f2, pants: 0x3a5a8a, shoes: 0x6a3a1a, hat: "cowboy", hatC: 0xf2e8d0, stache: true, buckle: true, prop: "none", mode: "point" },
  frat: { belly: 0.36, w: 1.3, h: 1.12, skin: 0xf0c0a0, shirt: 0xf4f4f2, pants: 0x7a8a9a, shorts: true, shoes: 0xf4f4f2, hat: "cap_back", hatC: 0x2a4a8a, tank: true, shades: true, prop: "cup", mode: "cheer" },
  karen: { belly: 0.4, w: 1.05, h: 1.02, skin: 0xf4d0b8, shirt: 0xb8a0c8, pants: 0x2a2a3a, shoes: 0x1d1d22, hair: 0xe8c878, bob: true, hat: "none", prop: "phone", mode: "point" },
  gymbro: { belly: 0.3, w: 1.5, h: 1.08, skin: 0xd8a080, shirt: 0x1d1d22, pants: 0x3a3a40, shorts: true, shoes: 0xf4f4f2, hat: "headband", hatC: 0xd6262e, tank: true, prop: "shaker", mode: "cheer" },
  fan: { belly: 0.58, w: 1.15, h: 1.0, skin: 0xf0c0a0, shirt: 0x2e8b3a, pants: 0x3a5a8a, shoes: 0xf4f4f2, hat: "none", hair: 0x5a3a1a, paint: 0x2e8b3a, prop: "foam", mode: "cheer" },
  florida: { belly: 0.55, w: 1.15, h: 1.0, skin: 0xf08a70, shirt: 0xff7a3a, shirt2: 0x3ad06a, pants: 0x3a6ab0, shorts: true, shoes: 0xffd23a, hat: "none", hair: 0x8a5a2a, mullet: true, shades: true, prop: "cup", mode: "sway" },
  influencer: { belly: 0.34, w: 1.0, h: 1.05, skin: 0xe8c0a0, shirt: 0xff7ab4, pants: 0xf4f4f2, shoes: 0xf4f4f2, hair: 0x2a1a10, hat: "none", shades: true, prop: "selfie", mode: "sway" },
};
/** Las mismas caricaturas, con el cuerpo, la cara y las manos del reparto (CaricatureCast.ts). */
function castCaricature(k: Kit, type: string, tint?: number) {
  const sp = carSpec(type, tint) as FamSpec, m = buildFamily3D(k, "crowd", sp), A = CAR_ACT[type] ?? CAR_ACT.tourist; dressCar(k, m, type, sp); m.root.userData.air = true; m.root.userData.celActor = true;
  Object.entries(m.props).forEach(([q, o]) => { if (q !== A.prop) { o.removeFromParent(); delete m.props[q]; } });
  const pose = (t0: number, X: number, Z: number, side: number, ph: number) => {
    const t = t0 + ph, p = { fx: 0.5, pose: A.pose, mood: A.mood, bt: t0 + 3, from: "stand", prop: A.prop, turn: -side * 0.3, ...calmly(A.pose, ph) } as Person3D;
    headsBack(m.root); m.pose(p, t, A.talk ? Math.max(0, Math.sin(t * 9) * Math.sin(t * 2.3)) : 0, X, Z); cartoonPass(m.root, p, t, rigFor); if (A.hat) hatPass(m.root, A.hat, 9); uprightProps(m.root, t); m.root.visible = true;
  };
  return { root: m.root, pose };
}
export function buildCaricature(k: Kit, type: string, tint?: number): { root: THREE.Object3D; pose: (t: number, X: number, Z: number, side: number, ph: number) => void } {
  if (has("cel_look") && has("cast_v2")) return castCaricature(k, type, tint);
  const sp = { ...(CARICATURES[type] ?? CARICATURES.tourist) }; if (tint !== undefined) { sp.shirt = tint; if (sp.paint !== undefined) sp.paint = tint; }
  const root = k.group(0, 0, 0); root.userData.air = true; const body = k.group(0, 0, 0, root);
  const legC = sp.shorts ? sp.skin : sp.pants, hipY = 0.62;
  [-1, 1].forEach((s) => { const hip = k.group(s * 0.16 * sp.w, hipY, 0, body); k.cyl(0.11, 0.1, 0.34, sp.pants, 0, -0.12, 0, hip, 14); k.cyl(0.085, 0.08, 0.3, legC, 0, -0.36, 0, hip, 12);
    if (sp.socks) k.cyl(0.088, 0.088, 0.12, 0xffffff, 0, -0.5, 0, hip, 12); if (has("cel_look")) cartoonShoe(k, hip, { w: 0.1, z0: -0.1, z1: 0.23, bottom: -0.615, color: sp.shoes }); else k.box(0.18, 0.09, 0.3, sp.shoes, 0, -0.57, 0.06, 0.04, hip); return hip; });
  const torso = k.group(0, hipY, 0, body);
  const R0 = sp.belly; const tb = new THREE.Mesh(new THREE.SphereGeometry(R0, 28, 20), T(sp.paint ?? sp.shirt)); tb.scale.set(sp.w, 1.15 * sp.h, 0.95); tb.position.y = R0 * 1.05; tb.castShadow = true; tb.add(new THREE.Mesh(tb.geometry, OUT(0.025))); torso.add(tb);
  if (sp.paint !== undefined) { const nv = k.ball(R0 * 0.08, 0xd8a080, 0, R0 * 0.7, R0 * 0.93, torso); void nv; }
  if (sp.shirt2) {
    // Estampado sobre la superficie de la barriga. Las antiguas piezas se hundían dentro de la camisa.
    const cv = document.createElement("canvas"); cv.width = 512; cv.height = 256; fine(cv);
    const ctx = cv.getContext("2d")!;
    ctx.fillStyle = "#" + sp.shirt.toString(16).padStart(6, "0"); ctx.fillRect(0, 0, 512, 256);
    for (let row = 0; row < 5; row++) for (let col = 0; col < 10; col++) {
      ctx.save(); ctx.translate(col * 51.2 + (row % 2 ? 36 : 16), row * 42 + 44);
      ctx.rotate(row + col);
      ctx.fillStyle = "#" + sp.shirt2.toString(16).padStart(6, "0");
      for (let petal = 0; petal < 5; petal++) {
        ctx.rotate(Math.PI * 0.4); ctx.beginPath(); ctx.ellipse(0, 8, 5, 8, 0, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = "#ff7040"; ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace;
    tb.material = new THREE.MeshStandardMaterial({ map, roughness: 0.72 });
  }
  if (sp.buckle) k.box(0.2, 0.13, 0.04, 0xf2c84a, 0, R0 * 0.22, R0 * 0.93, 0.02, torso);
  if (sp.tank) [-1, 1].forEach((s) => k.box(0.06, 0.3, 0.06, sp.shirt, s * 0.18 * sp.w, R0 * 2.0, R0 * 0.45, 0.02, torso));
  const shY = R0 * 1.75, armC = sp.tank || sp.paint !== undefined ? sp.skin : sp.shirt;
  const arms = [-1, 1].map((s) => { const sh = k.group(s * R0 * sp.w * 0.95, shY, 0, torso);
    if (has("cel_look")) { const el = k.group(0, -0.38, 0, sh), q = Math.max(1, sp.w * 0.72), hand = cartoonHand(k, el, 0.34, sp.skin, s); hand.scale.setScalar(1.12);
      if (armC === sp.skin) limb(k, sh, el, hand, 0.38, 0.34, armC, rings([...ballTop(0.1 * q), [0, 0.105 * q], [0.14, 0.092 * q], [0.4, 0.076], [0.62, 0.056], [0.68, 0.055], [0.7, 0.03]]));
      else { limb(k, sh, el, hand, 0.38, 0.34, armC, rings([...ballTop(0.1 * q), [0, 0.105 * q], [0.14, 0.096 * q], [0.32, 0.09], [0.325, 0.1], [0.372, 0.1], [0.376, 0.05]])); limb(k, sh, el, hand, 0.38, 0.34, sp.skin, rings([[0.26, 0.05], [0.31, 0.072], [0.45, 0.07], [0.62, 0.056], [0.68, 0.055], [0.7, 0.03]])); }
      HANDS.get(hand)?.pose({ to: s > 0 && ["cup", "phone", "shaker", "selfie"].includes(sp.prop ?? "") ? "grip" : sp.mode === "point" && s > 0 ? "point" : sp.mode === "cheer" ? "open" : "soft" }); return { sh, el }; }
    k.ball(0.11 * Math.max(1, sp.w * 0.8), armC, 0, 0, 0, sh); k.cyl(0.085 * Math.max(1, sp.w * 0.7), 0.075, 0.36, armC, 0, -0.2, 0, sh, 12);
    const el = k.group(0, -0.38, 0, sh); k.cyl(0.07, 0.065, 0.32, sp.skin, 0, -0.16, 0, el, 12); const hand = k.ball(0.085, sp.skin, 0, -0.34, 0, el); void hand; return { sh, el }; });
  // accesorio en la mano derecha (o colgado del cuello)
  const RA = arms[1];
  if (sp.prop === "cup") k.cyl(0.07, 0.055, 0.16, 0xd6262e, 0, -0.42, 0.06, RA.el, 14);
  if (sp.prop === "phone") k.box(0.09, 0.17, 0.02, 0x1d1d22, 0, -0.44, 0.07, 0.01, RA.el);
  if (sp.prop === "shaker") k.cyl(0.06, 0.06, 0.24, 0x3ad0ff, 0, -0.46, 0.05, RA.el, 14);
  if (sp.prop === "foam") { const f = k.box(0.22, 0.46, 0.06, sp.paint ?? sp.shirt, 0, -0.62, 0.06, 0.04, RA.el); void f; k.box(0.07, 0.2, 0.06, sp.paint ?? sp.shirt, 0, -0.92, 0.06, 0.03, RA.el); }
  if (sp.prop === "selfie") { k.cyl(0.012, 0.012, 0.9, 0x1d1d22, 0, -0.8, 0.05, RA.el, 6); k.box(0.1, 0.18, 0.02, 0x1d1d22, 0, -1.25, 0.05, 0.01, RA.el); }
  if (sp.prop === "camera") { k.box(0.24, 0.16, 0.12, 0x1d1d22, 0, R0 * 1.25, R0 * 0.95, 0.03, torso); k.cyl(0.05, 0.05, 0.08, 0x3a3e46, 0, R0 * 1.25, R0 * 0.95 + 0.08, torso, 12).rotation.x = Math.PI / 2; }
  // cabeza pequeña sobre el cuerpo grande
  const head = k.group(0, R0 * 2.25, 0, torso); const hs = 0.21;
  const skull = k.ball(hs, sp.skin, 0, hs, 0, head); skull.add(new THREE.Mesh(skull.geometry, OUT(0.02)));
  if (sp.hair !== undefined && !sp.bob) { const h = k.mesh(new THREE.SphereGeometry(hs * 1.04, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.45), sp.hair, 0, hs * 1.08, -0.01, 0.02, head); void h; }
  if (sp.mullet) k.box(0.3, 0.34, 0.1, sp.hair ?? 0x8a5a2a, 0, hs * 0.55, -hs * 0.95, 0.05, head);
  if (sp.bob) { const h = k.mesh(new THREE.SphereGeometry(hs * 1.12, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), sp.hair ?? 0xe8c878, 0.02, hs * 0.92, -0.03, 0.02, head); h.scale.set(1.15, 1.05, 1.1); h.rotation.z = 0.25; }   // corte asimétrico
  if (sp.hat === "bucket") { k.cyl(hs * 0.95, hs * 1.05, 0.16, sp.hatC ?? 0xf4efe0, 0, hs * 1.75, 0, head, 18); k.cyl(hs * 1.55, hs * 1.55, 0.025, sp.hatC ?? 0xf4efe0, 0, hs * 1.6, 0, head, 20); }
  if (sp.hat === "cowboy") { k.cyl(hs * 2.3, hs * 2.3, 0.03, sp.hatC ?? 0xf2e8d0, 0, hs * 1.62, 0, head, 24); k.cyl(hs * 0.85, hs * 1.0, 0.3, sp.hatC ?? 0xf2e8d0, 0, hs * 1.85, 0, head, 18); k.cyl(hs * 1.0, hs * 1.0, 0.04, 0x6a3a1a, 0, hs * 1.68, 0, head, 18); }
  if (sp.hat === "cap_back") { k.mesh(new THREE.SphereGeometry(hs * 1.05, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), sp.hatC ?? 0x2a4a8a, 0, hs * 1.1, 0, 0.02, head); bill(k, 0.27, 0.17, sp.hatC ?? 0x2a4a8a, 0, hs * 1.15, -hs * 0.85, head, 0.026, 0.018); }
  if (sp.hat === "headband") k.cyl(hs * 1.03, hs * 1.03, 0.06, sp.hatC ?? 0xd6262e, 0, hs * 1.45, 0, head, 18);
  const fc = document.createElement("canvas"); fc.width = 128; fc.height = 128; fine(fc, FACE_HD.hero); const fx = fc.getContext("2d")!; const ft = new THREE.CanvasTexture(fc); ft.colorSpace = THREE.SRGBColorSpace;
  const face = new THREE.Mesh(new THREE.SphereGeometry(hs * 1.01, 20, 14, Math.PI * 0.22, Math.PI * 0.56, Math.PI * 0.25, Math.PI * 0.55), faceMat(ft)); face.position.y = hs; head.add(face);
  const drawFace = (open: number) => { const c = fx; c.clearRect(0, 0, 128, 128); c.lineWidth = 4; c.strokeStyle = "#1d1d22";
    if (sp.shades) { c.fillStyle = "#1d1d22"; c.fillRect(30, 40, 30, 18); c.fillRect(68, 40, 30, 18); c.fillRect(58, 44, 12, 4); }
    else [[48, 50], [80, 50]].forEach(([x, y]) => { c.fillStyle = "#fff"; c.beginPath(); c.ellipse(x, y, 10, 12, 0, 0, 7); c.fill(); c.stroke(); c.fillStyle = "#1d1d22"; c.beginPath(); c.arc(x + 1, y + 2, 5, 0, 7); c.fill(); });
    if (sp.paint !== undefined) { c.fillStyle = `#${(sp.paint).toString(16).padStart(6, "0")}`; c.fillRect(22, 66, 14, 8); c.fillRect(92, 66, 14, 8); }
    if (sp.stache) { c.fillStyle = "#5a3a1a"; c.beginPath(); c.ellipse(64, 80, 24, 8, 0, 0, 7); c.fill(); }
    c.fillStyle = "#5a1a1a"; c.beginPath(); c.ellipse(64, 94, 18 - 4 * open, 4 + 14 * open, 0, 0, 7); c.fill(); c.stroke(); ft.needsUpdate = true; };
  drawFace(0.5);
  const pose = (t: number, X: number, Z: number, side: number, ph: number) => {
    root.position.set(X, 0, Z); body.rotation.y = -side * 0.25;
    const L = arms[0], Rr = arms[1]; const tt = t * 1 + ph;
    if (sp.mode === "cheer") { const up = 2.6 + 0.3 * Math.sin(tt * 9); L.sh.rotation.set(0, 0, -up); Rr.sh.rotation.set(0, 0, up); L.el.rotation.set(0, 0, -0.2); Rr.el.rotation.set(0, 0, 0.2); body.position.y = 0; torso.rotation.z = 0.06 * Math.sin(tt * 4.5); }
    else if (sp.mode === "point") { L.sh.rotation.set(0, 0, -0.15); Rr.sh.rotation.set(-1.3, 0, 0.3 * side); Rr.el.rotation.set(0, 0, 0); body.position.y = 0; torso.rotation.z = 0.05 * Math.sin(tt * 3); }
    else { L.sh.rotation.set(0, 0, -0.2 - 0.1 * Math.sin(tt * 2)); Rr.sh.rotation.set(0, 0, sp.prop === "selfie" ? 2.7 : 0.6 + 0.2 * Math.sin(tt * 2)); torso.rotation.z = 0.08 * Math.sin(tt * 1.8); body.position.y = 0; }
    head.rotation.z = 0.08 * Math.sin(tt * 4);
    drawFace(0.35 + 0.35 * Math.abs(Math.sin(tt * 6)));
  };
  root.updateMatrixWorld(true);
  const hgt = new THREE.Box3().setFromObject(root).max.y; root.scale.setScalar((PERSON_M * 1.08) / hgt);   // un poco más altos que Earl: «muy grandes»
  root.visible = false;
  return { root, pose };
}

/** Personaje de humor del canal (channel.json → humor.narrator), lo fija Episode.tsx con las props del render. */
let NARRATOR = "earl";
export const setNarrator = (n?: string | null) => { if (n) NARRATOR = n; };
// Luz de borde solo sobre la plastilina del reparto. Conserva los materiales
// compartidos del escenario y no necesita otra pasada ni otro mapa de sombras.
function rimLight(root: THREE.Object3D) {
  if (has("cel_look")) { castMaterials(root, OUTSET); return; }   // color plano con su sombra, sin reflejo en el borde
  if (!has("rim_light") && !has("clay_depth")) return;
  const copies = new Map<THREE.MeshStandardMaterial, THREE.MeshStandardMaterial>();
  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh) || !(obj.material instanceof THREE.MeshStandardMaterial)) return;
    const source = obj.material;
    let lit = copies.get(source);
    if (!lit) {
      lit = source.clone();
      lit.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace("#include <opaque_fragment>", `
          float edge = 1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0);
          float sky = smoothstep(-0.45, 0.9, dot(normal, vec3(-0.6, 0.8, 0.0)));
          outgoingLight += vec3(0.52, 0.67, 0.85) * edge * edge * sky;
          #include <opaque_fragment>
        `);
      };
      copies.set(source, lit);
    }
    obj.material = lit;
  });
}

export const NARRATORS = { earl: buildEarl3D, rocco: buildRocco3D } as const;
const buildNarrator = (k: Kit) => (NARRATORS[NARRATOR as keyof typeof NARRATORS] ?? buildEarl3D)(k);
/** Personaje secundario fijo del canal (channel.json → humor.secondary.character; pieza «cast: secondary», 14-12-2026). Sale con el gráfico
 *  mascota `who: "secondary"` y habla en las escenas con `speaker: "secondary"`. Un canal sin secundario no lo construye. */
let SECONDARY = "";
export const setSecondary = (n?: string | null) => { SECONDARY = n ?? ""; };
export const SECONDARIES = { gary: buildGary3D } as const;
const buildSecondary = (k: Kit) => { const f = SECONDARIES[SECONDARY as keyof typeof SECONDARIES]; return f ? f(k) : null; };

// ------------------------------------------------------------------ «cavity» (como el Workbench de Blender del taller de ChatGPT, 11-12-2026)
// Pasada de normales + sombreador de curvatura: aclara los cantos convexos y oscurece los huecos, así cada forma se lee con volumen.
export const CAVITY = LOOK === "clay";   // el acabado nuevo lleva cavity; el actual sigue igual hasta que Luis elija
/** LO QUE TIENE DOS CARAS EN EL MISMO SITIO (una hoja, una cinta, una brizna), en el pase de normales: ganaba a ratos la de delante y a ratos la de detrás, que mira al revés, y la hoja salía llena de rayitas (31-12-2026). Se vuelven todas hacia la cámara. */
const facing = (m: THREE.MeshNormalMaterial, on: boolean): THREE.MeshNormalMaterial => { if (on) m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace("gl_FragColor = vec4( packNormalToRGB( normal )", "if ( normal.z < -0.3 ) normal = -normal;\n\tgl_FragColor = vec4( packNormalToRGB( normal )"); }; return m; };
type Post = { cine?: CinePass; lines?: ReturnType<typeof celLines>; studio?: ReturnType<typeof studioUniforms>; rtC: THREE.WebGLRenderTarget; rtN: THREE.WebGLRenderTarget; rtF: THREE.WebGLRenderTarget; steps: [THREE.ShaderMaterial, THREE.WebGLRenderTarget][]; fmat: THREE.ShaderMaterial; mat: THREE.ShaderMaterial; quad: THREE.Mesh; scene: THREE.Scene; cam: THREE.OrthographicCamera; nmat: THREE.MeshNormalMaterial };
/** Suavizado de bordes (FXAA 3.11, escrito aquí): donde hay un salto de luz sigue el borde a los dos lados hasta donde se quiebra y mueve la
 *  lectura una fracción de píxel, así una línea casi horizontal o casi vertical queda recta en vez de a escalones. Lo liso no se toca. */
const EDGE_GLSL = `uniform sampler2D tF; uniform vec2 px; varying vec2 vUv;
  float Lm(vec4 c){ return dot(c.rgb, vec3(0.299, 0.587, 0.114)) + 0.35 * c.a; }
  float at(vec2 o){ return Lm(texture2D(tF, vUv + o * px)); }
  void main(){
    vec4 c = texture2D(tF, vUv); float m = Lm(c), u = at(vec2(0., 1.)), d = at(vec2(0., -1.)), l = at(vec2(-1., 0.)), r = at(vec2(1., 0.));
    float hi = max(m, max(max(u, d), max(l, r))), lo = min(m, min(min(u, d), min(l, r))), rg = hi - lo;
    gl_FragColor = c;
    if (rg < max(0.035, (hi - 0.35 * c.a) * 0.1)) return;
    float ul = at(vec2(-1., 1.)), ur = at(vec2(1., 1.)), dl = at(vec2(-1., -1.)), dr = at(vec2(1., -1.));
    float eh = abs(ul + dl - 2. * l) + 2. * abs(u + d - 2. * m) + abs(ur + dr - 2. * r), ev = abs(ul + ur - 2. * u) + 2. * abs(l + r - 2. * m) + abs(dl + dr - 2. * d);
    bool hz = eh >= ev; float n = hz ? u : r, s = hz ? d : l, gn = abs(n - m), gs = abs(s - m), gr = 0.25 * max(gn, gs);
    float side = gn >= gs ? 1. : -1., mean = 0.5 * ((gn >= gs ? n : s) + m);
    vec2 across = (hz ? vec2(0., 1.) : vec2(1., 0.)) * px * side, along = (hz ? vec2(1., 0.) : vec2(0., 1.)) * px, base = vUv + across * 0.5;
    float sp = 0., sn = 0., ep = 0., en = 0.; bool dp = false, dn = false;
    for (int i = 0; i < 8; i++) {
      float st = i < 2 ? 1. : i < 5 ? 2. : i < 7 ? 4. : 8.;
      if (!dp) { sp += st; ep = Lm(texture2D(tF, base + along * sp)) - mean; dp = abs(ep) >= gr; }
      if (!dn) { sn += st; en = Lm(texture2D(tF, base - along * sn)) - mean; dn = abs(en) >= gr; }
      if (dp && dn) break;
    }
    float near = min(sp, sn), off = 0.5 - near / (sp + sn); bool good = ((sp < sn ? ep : en) < 0.) != (m - mean < 0.);
    float box = (2. * (u + d + l + r) + ul + ur + dl + dr) / 12., sub = clamp(abs(box - m) / rg, 0., 1.); sub = (3. - 2. * sub) * sub * sub; sub = sub * sub * 0.6;
    gl_FragColor = texture2D(tF, vUv + across * max(good ? off : 0., sub));
  }`;
/** EXPOSICIÓN PIEZA A PIEZA (24-12-2026): junto a una lámpara, un letrero color crema con letras azules salía blanco con letras lila, y la
 *  pared con un disco quemado. La luz que recibe una pieza por encima de lo normal se cuenta solo en parte (como el ojo, que se adapta):
 *  se sigue viendo dónde está la lámpara, pero el dibujo y las letras se leen. Lo que da luz propia (neones, pantallas) no se toca. */
let soft = false;
function softExposure() {
  if (soft) return; soft = true;
  for (const k of ["physical", "standard", "toon"] as const) { const l = THREE.ShaderLib[k]; if (!l || l.fragmentShader.includes("luzTope")) continue;
    l.fragmentShader = l.fragmentShader.replace("#include <opaque_fragment>", `{ vec3 own = totalEmissiveRadiance, lit = max(outgoingLight - own, vec3(0.)); float base = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b));   // luzTope
		float q = max(lit.r, max(lit.g, lit.b)) / max(base, 0.02); if (q > SOFT_AT) outgoingLight = own + lit * ((SOFT_AT + (q - SOFT_AT) * 0.3) / q); }
	#include <opaque_fragment>`.split("SOFT_AT").join(SOFT_AT.toFixed(2))); }
}
export const SOFT_AT = 1.15;   // veces su propio color: de ahí para arriba la luz cuenta un 30 %
function makePost(w: number, h: number): Post {
  const rw = has("draft_3d") ? W * Q : Math.min(w, W * Q), rh = has("draft_3d") ? H * Q : Math.min(h, H * Q);   // píxel de referencia de los efectos (hd_3d: igual que a 810 de ancho)
  const opts = { type: THREE.HalfFloatType, samples: 0 } as const;
  const rtC = new THREE.WebGLRenderTarget(w, h, opts), rtN = new THREE.WebGLRenderTarget(w, h, { type: THREE.UnsignedByteType, samples: 0, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });   // normales en 8 bits, a tamaño real y sin mezclar vecinos (24-12-2026): a media resolución el borde salía «mezclado» y la línea de un pliegue se partía en dos, con un hueco en medio (la nariz tenía anillos)
  // RESPLANDOR (rehecho el 24-12-2026). Se hacía leyendo la imagen en 12 puntos sueltos: una bombilla salía con doce bombillas fantasma
  // alrededor y las letras iluminadas, con sus copias. Ahora se separa lo que brilla a un cuarto de tamaño (media de verdad, sin parpadeos),
  // se desenfoca en horizontal y en vertical a un octavo, y se suma un segundo halo más ancho: una mancha de luz limpia. Cuesta lo mismo.
  const small = (d: number) => new THREE.WebGLRenderTarget(Math.max(2, Math.round(w / d)), Math.max(2, Math.round(h / d)), { ...opts, depthBuffer: false });
  const rtB = small(4), rtH = small(8), rtV = small(8), rtW = small(8), rtG = small(8), VS = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";
  const pass = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>) => new THREE.ShaderMaterial({ uniforms, vertexShader: VS, fragmentShader, depthTest: false, depthWrite: false });
  const bright = pass(`uniform sampler2D tC; uniform vec2 px; varying vec2 vUv;
      vec3 hot(vec2 o){ vec3 s = min(texture2D(tC, vUv + o * px).rgb, vec3(6.)); float l = dot(s, vec3(0.2126, 0.7152, 0.0722));   // lo que brilla (setas, gemas, neones, focos)
        float mx = max(s.r, max(s.g, s.b)), sat = (mx - min(s.r, min(s.g, s.b))) / max(mx, 1e-3); return s * smoothstep(0.95, 1.5, l) * mix(0.25, 1.0, smoothstep(0.3, 0.65, sat)); }
      void main(){ gl_FragColor = vec4((hot(vec2(1., 1.)) + hot(vec2(-1., 1.)) + hot(vec2(1., -1.)) + hot(vec2(-1., -1.))) * 0.25, 1.); }`, { tC: { value: rtC.texture }, px: { value: new THREE.Vector2(1 / w, 1 / h) } });
  const blur = (t: THREE.Texture, dx: number, dy: number, add = "") => pass(`uniform sampler2D tC; uniform sampler2D tK; uniform vec2 px; varying vec2 vUv;
      void main(){ vec3 a = texture2D(tC, vUv).rgb * 0.2; a += (texture2D(tC, vUv + px).rgb + texture2D(tC, vUv - px).rgb) * 0.175; a += (texture2D(tC, vUv + 2. * px).rgb + texture2D(tC, vUv - 2. * px).rgb) * 0.12;
        a += (texture2D(tC, vUv + 3. * px).rgb + texture2D(tC, vUv - 3. * px).rgb) * 0.068; a += (texture2D(tC, vUv + 4. * px).rgb + texture2D(tC, vUv - 4. * px).rgb) * 0.037; gl_FragColor = vec4(${add || "a"}, 1.); }`,
    { tC: { value: t }, tK: { value: rtV.texture }, px: { value: new THREE.Vector2(dx / rtH.width, dy / rtH.height) } });
  const steps: [THREE.ShaderMaterial, THREE.WebGLRenderTarget][] = [[bright, rtB], [blur(rtB.texture, 1, 0), rtH], [blur(rtH.texture, 0, 1), rtV], [blur(rtV.texture, 2.6, 0), rtW], [blur(rtW.texture, 0, 2.6, "texture2D(tK, vUv).rgb * 0.34 + a * 0.3"), rtG]];
  const studio = has("clay_depth") ? studioUniforms(new THREE.DepthTexture(w, h, THREE.UnsignedIntType)) : undefined;
  const ink = !!studio && has("cartoon_ink");   // acabado de dibujos animados (20-12-2026, en prueba hasta que Luis lo apruebe)
  if (studio) rtC.depthTexture = studio.depthMap.value;
  // Las normales comparten la profundidad del color y solo pintan lo que se ve (24-12-2026): por la cara de dentro de una tela o del pelo asomaban las rayas de lo que hay detrás
  if (studio && has("cel_look")) rtN.depthTexture = studio.depthMap.value;
  const cel = !!studio && has("cel_look"), lines = cel ? celLines(w, h, rtC.texture, rtN.texture, studio!.depthMap.value) : undefined; if (cel) installCel();   // acabado de serie de dibujos (24-12-2026)
  const cine = cel && has("cine_look") ? cinePass(w, h, rtC.texture, rtN.texture, studio!.depthMap.value, studio!.spots) : undefined; if (cine) bright.uniforms.tC.value = cine.rt.texture;   // acabado de cine, en prueba (Cine.ts)
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...studio, tG: { value: rtG.texture }, cineDay: CINE_DAY, tC: { value: cine ? cine.rt.texture : rtC.texture }, tN: { value: rtN.texture }, px: { value: new THREE.Vector2(1 / rw, 1 / rh) }, pn: { value: new THREE.Vector2(1 / w, 1 / h) }, nk: { value: w / rw }, ...(lines ? { tL: { value: lines.tex }, ...paintUniforms() } : {}), ...lookUniforms() },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: `uniform sampler2D tC; uniform sampler2D tN; uniform sampler2D tG; uniform vec2 px; uniform vec2 pn; uniform float nk; varying vec2 vUv;
      ${studio ? studioShader : ""}
      ${LOOK_GLSL_HEAD.replace("mix(0.88, 1.0,", studio ? "mix(tidy > 0.5 ? 1. : 0.88, 1.0," : "mix(0.88, 1.0,")}
      vec4 N(vec2 o){ return texture2D(tN, vUv + o * pn); }   // o en píxeles de la imagen
      vec4 C(vec2 o){ return texture2D(tC, vUv + o * px); }
      float L(vec4 c){ return dot(c.rgb, vec3(0.299, 0.587, 0.114)) + 0.35 * c.a; }
      ${studio ? LOOK_GLSL_DEPTH : "vec4 dof(vec4 c){ return c; } vec3 rayLight(){ return vec3(0.); }"}
      // Nitidez (20-12-2026): se devuelve el detalle fino que se pierde al alisar (diferencia con la media de los 4 vecinos, acotada para
      // no hacer halos ni grano) ANTES del desenfoque de fondo, que lo respeta.
      vec4 crisp(){ vec4 c = C(vec2(0.)); vec3 m = (C(vec2(1., 0.)).rgb + C(vec2(-1., 0.)).rgb + C(vec2(0., 1.)).rgb + C(vec2(0., -1.)).rgb) * 0.25;
        return vec4(max(c.rgb + clamp(c.rgb - m, -0.09, 0.09) * 0.65, 0.), c.a); }
      vec3 glow(){ return texture2D(tG, vUv).rgb; }   // calculado antes, ya desenfocado (steps)
      ${cel ? CEL_INK_GLSL + PAINT_GLSL : ink ? INK_GLSL : ""}
      ${cine ? `uniform float cineDay; void main(){ here(); vec4 c = C(vec2(0.)); c.rgb += glow() * mix(1.9, .32, cineDay); gl_FragColor = sRGBTransferOETF(vec4(max(c.rgb, 0.), 1.)); }` : cel ? `void main(){ here(); id0 = texture2D(tC, vUv).a; vec4 c = dof(C(vec2(0.))); c.rgb = gouache(c.rgb, id0); c.rgb = mix(vec3(dot(c.rgb, vec3(0.2126, 0.7152, 0.0722))), c.rgb, 1.12) + glow();
        gl_FragColor = sRGBTransferOETF(vec4(look(inked(studio(max(c.rgb, 0.))) + rayLight()), min(c.a * 2.5, 1.))); }` : `void main(){
        ${studio ? "here();" : ""}
        vec4 c = dof(crisp()); float k = floor(2. * nk + 0.5);
        ${ink ? "c.rgb = cartoon(c.rgb);" : ""} c.rgb += glow();   // la luz va por encima del dibujo y de la tinta: antes pasaba por las bandas de sombra y salía a escalones
        vec4 r = N(vec2(k,0.)), l = N(vec2(-k,0.)), u = N(vec2(0.,k)), d = N(vec2(0.,-k));
        float ok = step(0.5, min(min(r.a, l.a), min(u.a, d.a)));
        float cv = ((r.x - l.x) + (u.y - d.y)) * ok;               // >0 canto convexo, <0 hueco
        cv = clamp(cv * 2.2, -0.7, 0.7);
        float m = cv > 0.0 ? 1.0 + cv * 0.42 : 1.0 + cv * 0.75;
        gl_FragColor = sRGBTransferOETF(vec4(look(${studio ? "studio(c.rgb * m)" : "c.rgb * m"} + rayLight()), c.a));
      }`}`,
    depthTest: false, depthWrite: false, blending: THREE.NoBlending,
  });
  // Los bordes se suavizan al FINAL, con la tinta ya puesta (24-12-2026): antes se suavizaba el dibujo y la línea de tinta se pintaba
  // después, a escalones, y era justo el borde que más se ve. Va sobre la imagen terminada, en 8 bits.
  const rtF = new THREE.WebGLRenderTarget(w, h, { samples: 0, depthBuffer: false });
  const fmat = new THREE.ShaderMaterial({ uniforms: { tF: { value: rtF.texture }, px: { value: new THREE.Vector2(1 / w, 1 / h) } },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }", fragmentShader: EDGE_GLSL, depthTest: false, depthWrite: false, transparent: true });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); const scene = new THREE.Scene(); scene.add(quad);
  if (ink && !cel) softExposure();
  return { studio, rtC, rtN, rtF, steps, fmat, mat, quad, scene, cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), nmat: facing(new THREE.MeshNormalMaterial(cel ? { side: THREE.DoubleSide, depthFunc: THREE.EqualDepth, depthWrite: false } : {}), cel), lines, cine };
}
// Acabado de cine (19-12-2026, Luis: «haz las 10»): desenfoque de fondo en los primeros planos, color según el momento, rayos de luz
// entre los huecos del cielo y fotograma de impacto (blanco y negro con rayos) en golpes, caídas y gritos. Todo en el mismo pase final.
type LookIn = { calm?: boolean; evBt?: number; evAt?: number; wx?: boolean; spot?: boolean; zap?: boolean; t?: number; hero: { X: number; Z: number; pose: string; bt: number; mood: string; /** cuándo y dónde pega el que se cae (x, y) */ hit?: number; at?: [number, number] } | null; focus2?: { X: number; Z: number } | null; two?: boolean; close: boolean; base: string; indoor: boolean;
  tod?: string; party: boolean; grade?: string; stage: string };
/** Color según el momento: [saturación, calidez, contraste, exposición] y tinte. `grade` del beat manda si lo escribe el guion. */
export const GRADES: Record<string, [number, number, number, number, [number, number, number]]> = {
  base: [1.06, 0.15, 1.03, 1, [1, 1, 1]], party: [1.25, 0.5, 1.08, 1, [1.05, 0.95, 1.1]], boss: [1.15, 0.3, 1.12, 0.98, [1.12, 0.92, 0.9]],
  power: [1.4, 0.4, 1.06, 1.06, [1.05, 1, 1.08]], sad: [0.6, -0.5, 0.95, 0.95, [0.92, 0.97, 1.08]], night: [0.92, -0.3, 1.05, 1, [0.95, 0.98, 1.1]],
  sunset: [1.1, 0.35, 1.03, 1.02, [1.03, 0.99, 0.975]], sepia: [0.12, 0.8, 1.08, 1.02, [1.12, 0.98, 0.78]], dream: [1.15, 0.35, 0.88, 1.08, [1.04, 1, 1.08]],
  oldfilm: [0.0, 0.6, 1.2, 0.98, [1.08, 1, 0.86]], warm: [1.1, 0.7, 1.03, 1.02, [1.06, 1, 0.94]], cool: [0.95, -0.5, 1.04, 1, [0.94, 1, 1.08]], none: [1, 0, 1, 1, [1, 1, 1]],
};
/** La cara triste ya no apaga la película (24-12-2026): en una serie de dibujos los colores siguen siendo los suyos; solo se enfrían un poco. `grade: "sad"` escrito a mano, como siempre. */
const SAD_TOON: (typeof GRADES)[string] = [0.9, -0.2, 1, 0.98, [0.96, 0.99, 1.045]];
export function gradeFor(i: Pick<LookIn, "hero" | "base" | "tod" | "party" | "grade" | "stage"> & { indoor?: boolean }): string {
  if (i.grade && GRADES[i.grade]) return i.grade;
  const [st, step] = i.stage.split(":");
  if (st === "powerup" && step !== "eat") return "power";
  if (st === "boss_fight" || i.base === "toon_bosslair") return "boss";
  if (i.party) return "party";
  if (i.hero && (i.hero.mood === "sad" || i.hero.mood === "cry")) return "sad";
  if (i.tod === "night") return i.indoor && has("cel_look") ? "base" : "night";   // en casa, la noche ya la pinta Paint.nightRoom
  if (i.tod === "sunset") return "sunset";
  return "base";
}
/** Fotograma de impacto: 1 = blanco y negro, 2 = invertido; 0 = normal. Dos imágenes (a 15 por segundo) al empezar el golpe. */
export function impactAt(pose: string, bt: number, stage = "", hit = FALL_AT): number {
  const [st, step, sbt] = stage.split(":");
  const u = st === "boss_fight" && step === "hit" ? Number(sbt) - 0.12 : pose === "fall" ? bt - hit : pose === "punch" || pose === "scream" ? bt - 0.1 : -1;
  const d = pose === "fall" && has("clean_frame") ? 1 / 30 : 1 / 15; return u >= -1e-6 && u < d - 1e-6 ? 1 : u >= d - 1e-6 && u < 2 * d - 1e-6 ? 2 : 0;   // en una caída, un fotograma de cada: con cuatro no se veía el golpe, que es el mejor dibujo
}
/** La gente que pone el sitio (una por una: la vecina, el banquero), sin los animales, los que van andando ni los gigantes. */
/** ¿Está fundida con el resto del sitio (`mergeStatic`)? Entonces apagarla solo quita lo que se mueve: de la palmera se iban las hojas y quedaba el tronco (27-12-2026). */
const stuck = (o: THREE.Object3D): boolean => { if (o.userData.stuck === undefined) { let away = false, own = false; o.traverse((m) => { away ||= !!m.userData.mergedAway; own ||= !!m.userData.merged; }); o.userData.stuck = away && !own; } return o.userData.stuck as boolean; };
/** Piezas de las que en un sitio solo hay una: si la acción montada trae la suya, la otra no sale. */
const ONE_OF = /^(hp_sign|tip_tablet|hoop|goalposts|judge_bench|podium|contest_table|score_sign|doorbell_door|microwave_cart|email_desk|grill|wedding_arch|dj_booth|squat_rack|tv_camera|contract_table|hotdog_tower|giant_mushroom)$/;
const siteFolk = (s: THREE.Object3D) => s.children.filter((o) => o.visible && (o.userData.kind === "person" || o.userData.kind === "mascot") && !o.userData.going && !o.userData.big && !!headOf(o));
/** Los animales y las cosas con cara del sitio que cuentan como alguien. */
const creatures = (s: THREE.Object3D) => { const had = s.userData.creatures as { n: number; L: THREE.Object3D[] } | undefined; let L = had?.L; if (!L || had!.n !== s.children.length) { L = s.children.filter((o) => { if (o.userData.big || headOf(o) || !(o.userData.kind === "animal" || o.userData.kind === "mascot")) return false; let face = false; o.traverse((q) => { if ((q as THREE.Mesh).geometry?.userData?.face) face = true; }); return face || o.userData.kind === "animal"; }); s.userData.creatures = { n: s.children.length, L }; } return L.filter((o) => o.visible); };
const NEAR_FACE = new Set(["recoil", "scream", "think", "shush", "cough", "whisper", "facepalm", "cover", "ears", "listen", "phone", "eat", "drink", "hide", "yawn"]);   // gestos con la mano en la cara
const REACT_ZOOM = new Set(["eyes_pop", "jaw_drop", "heart_eyes", "money_eyes", "bighead", "steam"]);
const NO_BIRDS = new Set(["toon_pixelworld", "toon_launch", "toon_liftoff", "toon_bosslair"]);
const MOTE_SETS = new Set(["toon_mushroomwoods", "toon_bosslair", "toon_forest", "toon_attic", "toon_garage", "toon_cabin", "toon_clubhall", "toon_karaoke", "toon_stash"]);
const RAY_SETS: Record<string, number> = { toon_mushroomwoods: 0.5, toon_forest: 0.45, toon_swamp: 0.4, toon_campsite: 0.4 };
const LOOK_NOW = { tod: "", indoor: true };   // hora y si es interior, para el acabado de cine
function setLook(u: Record<string, THREE.IUniform>, c: THREE.PerspectiveCamera, i: LookIn) {
  LOOK_NOW.tod = String(i.tod ?? ""); LOOK_NOW.indoor = !!i.indoor;
  const gk = gradeFor(i), g = gk === "sad" && !i.grade && has("cel_look") ? SAD_TOON : GRADES[gk];
  (u.grade.value as THREE.Vector4).set(g[0], g[1], g[2], g[3]); (u.tint.value as THREE.Vector3).set(...g[4]);
  const head = i.hero ? new THREE.Vector3(i.hero.X, 1.45, i.hero.Z) : null;
  // cambio de enfoque: con dos personajes enfoca al que habla (el fondo se desenfoca un poco)
  const fp = i.focus2 ? new THREE.Vector3(i.focus2.X, 1.45, i.focus2.Z) : head;
  u.dofFocus.value = fp ? c.position.distanceTo(fp) : 0;
  u.dofAmt.value = has("clean_frame") ? 0 : head && i.close ? 7 : head && i.two ? 3.5 : 0;   // en pantalla limpia, el fondo nítido: el personaje se despega por el color, no por desenfoque
  const ev = i.evBt ?? -1, eu = ev - (i.evAt ?? 0);   // explosión o algo que se rompe: también su fotograma de impacto
  const imp = i.hero && !i.calm ? (impactAt(i.hero.pose, i.hero.bt, i.stage, i.hero.hit) || (eu >= 0 && eu < 1 / 15 ? 1 : eu >= 1 / 15 && eu < 2 / 15 ? 2 : 0)) : 0;
  u.impact.value = imp;
  // 21-12-2026: de noche casi todo queda por debajo del umbral fijo (0,22) y el fotograma de impacto salía negro o blanco LISO
  // («NOTHING HAPPENS» del botón rojo: parecía un fallo del vídeo, y es lo que el QA marcaba como fotograma roto). El umbral baja con la luz.
  u.impThr.value = i.tod === "night" ? 0.055 : i.spot || i.party ? 0.1 : i.tod === "sunset" ? 0.16 : 0.22;
  if (imp && head) { if (i.hero?.at) head.set(i.hero.at[0], i.hero.at[1], i.hero.Z); const q = head.clone().project(c); (u.impC.value as THREE.Vector2).set(q.x * 0.5 + 0.5, q.y * 0.5 + 0.5); }
  (u.spot.value as THREE.Vector3).set(0.5, 0.5, 0);
  if (i.spot && head) { const q = head.clone().project(c); (u.spot.value as THREE.Vector3).set(q.x * 0.5 + 0.5, q.y * 0.5 + 0.5 - 0.06, i.tod === "night" ? 2 : 1); }
  if (i.zap) { const fl = Math.floor((i.t ?? 0) * 15) % 3 === 0; (u.grade.value as THREE.Vector4).set(0.9, -0.6, 1.15, fl ? 1.35 : 0.95); (u.tint.value as THREE.Vector3).set(0.9, 1.0, 1.2); }
  u.flare.value = !has("cel_look") && !i.indoor && !i.tod && !i.party && !i.spot && !i.wx ? 0.6 : 0;
  u.rays.value = !i.indoor && i.tod !== "night" ? RAY_SETS[i.base] ?? 0 : 0;
}
function lookUniforms() {
  return { dofFocus: { value: 0 }, dofAmt: { value: 0 }, grade: { value: new THREE.Vector4(1, 0, 1, 1) }, tint: { value: new THREE.Vector3(1, 1, 1) },
    impact: { value: 0 }, impThr: { value: 0.22 }, flare: { value: 0 }, spot: { value: new THREE.Vector3(0.5, 0.5, 0) }, impC: { value: new THREE.Vector2(0.5, 0.5) }, sunUv: { value: new THREE.Vector2(0.8, 0.95) }, rays: { value: 0 } };
}
const LOOK_GLSL_HEAD = `uniform float dofFocus; uniform float dofAmt; uniform vec4 grade; uniform vec3 tint; uniform float impact; uniform float impThr; uniform vec2 impC; uniform vec2 sunUv; uniform float rays; uniform vec3 spot; uniform float flare;
  vec3 look(vec3 rgb){
    rgb *= grade.w * tint;
    if (spot.z > 0.5) { float sd = length((vUv - spot.xy) * vec2(1., 1.78)); rgb *= mix(spot.z > 1.5 ? 0.3 : 0.13, 1.08, smoothstep(0.42, 0.24, sd)); }   // foco de teatro (z = 2: el sitio ya estaba a oscuras y no se apaga del todo)
    rgb = mix(vec3(0.18), rgb, grade.z);
    float l = dot(rgb, vec3(0.2126, 0.7152, 0.0722));
    rgb = max(vec3(0.), mix(vec3(l), rgb, grade.x));
    rgb += vec3(0.04, 0.01, -0.03) * grade.y;
    { float l2 = dot(rgb, vec3(0.2126, 0.7152, 0.0722)); rgb += vec3(-0.006, 0.0, 0.018) * (1. - smoothstep(0.0, 0.45, l2)); }   // sombras un pelo frías (tono de cine, 19-12-2026)
    rgb *= mix(0.88, 1.0, smoothstep(0.98, 0.42, length((vUv - vec2(0.5, 0.52)) * vec2(1.0, 1.3))));   // viñeta suave: las esquinas bajan y la vista va al personaje
    // luces altas (24-12-2026): lo que pasaba de blanco se cortaba canal a canal y una cara junto a la lámpara salía amarilla; ahora se guarda
    // el color y solo se aclara un poco hacia el blanco cuanto más quemado está
    { float m = max(rgb.r, max(rgb.g, rgb.b)); if (m > 0.9) { float f = 0.9 + 0.1 * (1. - exp(-(m - 0.9) * 10.)); rgb = mix(rgb * (f / m), vec3(f), 0.45 * smoothstep(1.1, 4., m)); } }
    if (impact > 0.5) {
      vec2 d = vUv - impC; float a = atan(d.y, d.x * 0.5625), r = length(d * vec2(1., 1.78));
      float v = step(impThr, dot(rgb, vec3(0.2126, 0.7152, 0.0722)));
      float line = step(0.82, fract(a * 6.3662 + 0.37 * fract(sin(floor(a * 6.3662) * 91.7) * 43758.5))) * smoothstep(0.18, 0.42, r);
      v = clamp(v - line, 0., 1.);
      rgb = vec3(impact > 1.5 ? 1. - v : v);
    }
    return rgb;
  }`;
/** Acabado de DIBUJOS ANIMADOS (Luis, 20-12-2026: «que se acabe viendo como si fuera dibujos animados explicando historias locas»):
 *  1) contorno de tinta: donde salta la distancia (silueta de personas y objetos contra lo de detrás) o se dobla la superficie (cantos,
 *     pliegues), línea oscura de ~2 px, más fina y suave a lo lejos para que el fondo no se llene de rayas;
 *  2) sombreado por bandas (cel): la luz se queda en 3 tonos planos con borde suave en vez de un degradado de plastilina (el cielo no);
 *  3) colores un poco más vivos. Va en el pase final: vale para personajes, fondos y objetos a la vez, sin tocar ningún modelo. */
const INK_GLSL = `
  // 20-12-2026 (2.ª tanda, Luis: «llévalo más lejos: grosor de línea que varía, líneas interiores, sombreado cel más limpio, sombras
  // de color»). La línea engorda cerca y en el lado en sombra (como el trazo de un pincel) y afina a lo lejos; la silueta va en tinta
  // casi negra y los pliegues de dentro en el color de la pieza oscurecido (línea de color, como en las series); la sombra se va a violeta.
  vec2 inkEdge(float y0, float lum){
    float w = mix(2.5, 1.15, smoothstep(5., 26., d0)) * mix(1.22, 0.86, smoothstep(0.08, 0.6, lum));   // grosor en píxeles
    vec2 o[4]; o[0] = vec2(w, 0.); o[1] = vec2(-w, 0.); o[2] = vec2(0., w); o[3] = vec2(0., -w);
    float dr = distAt(o[0]), dl = distAt(o[1]), du = distAt(o[2]), dd = distAt(o[3]);
    // salto de distancia con segunda derivada: un suelo o una pared en pendiente NO hacen raya, solo los bordes de verdad
    float e = max(abs(dr + dl - 2. * d0), abs(du + dd - 2. * d0)) / max(min(d0, min(min(dr, dl), min(du, dd))), 0.4);
    // en el canto de una esfera su propia curva ya parece un salto y salía una segunda raya fina por dentro del contorno (mandíbulas,
    // brazos): cuanto más de canto se ve la superficie, más salto hace falta (24-12-2026)
    vec4 n0 = N(vec2(0.)); float th = 0.05 / clamp((n0.a >= 0.5 ? n0.z * 2. - 1. : 1.) * 1.6, 0.22, 1.);
    float de = smoothstep(th, th * 2., e);
    float nn = 0.;
    if (de < 1. && n0.a >= 0.5) { float ne = 0.;
      // segunda derivada: un canto redondeado gira poco a poco y no lleva raya; un pliegue de verdad (o el borde de una pieza sobre otra) sí
      vec3 nr = N(o[0] * nk).xyz, nl = N(o[1] * nk).xyz, nu = N(o[2] * nk).xyz, nd = N(o[3] * nk).xyz;
      ne = max(length(nr + nl - 2. * n0.xyz), length(nu + nd - 2. * n0.xyz)); nn = smoothstep(0.26, 0.42, ne); }
    float far = mix(0.25, 1., smoothstep(45., 14., min(d0, 999.)));   // lejos, línea más tenue
    float grass = d0 < 500. ? smoothstep(0.05, 0.22, y0) : 1.;   // matas, piedrecitas y marcas a ras de suelo: sin contorno (se llenaba de puntos)
    return vec2(de, nn * (1. - de)) * far * grass;   // x = silueta, y = pliegue interior
  }
  vec3 cartoon(vec3 c){
    float sky = step(500., d0);
    float l = dot(c, vec3(0.2126, 0.7152, 0.0722)), p = sqrt(max(l, 0.));
    float b = floor(p * 3.2) / 3.2, f = fract(p * 3.2), pq = b + smoothstep(0.4, 0.6, f) / 3.2;
    vec3 q = c * ((pq * pq) / max(l, 1e-4));
    q = mix(vec3(dot(q, vec3(0.2126, 0.7152, 0.0722))), q, 1.2);   // más color
    q *= mix(vec3(0.9, 0.92, 1.12), vec3(1.), smoothstep(0.1, 0.42, pq));   // sombras de color (violeta frío), no gris
    c = mix(c, q, 0.66 * (1. - sky));
    vec2 k = inkEdge(p0.y, l);
    c = mix(c, c * vec3(0.11, 0.09, 0.14), 0.88 * k.y);
    // de cerca, tinta casi negra (la misma que la cáscara de los personajes: antes era un morado más claro que ella y dejaba un halo
    // alrededor, que sobre un fondo oscuro parecía un brillo); a lo lejos, el morado suave de siempre, para que el fondo no pese
    return mix(c, mix(vec3(0.012, 0.01, 0.016), vec3(0.055, 0.04, 0.075), smoothstep(7., 22., d0)), 0.94 * k.x);
  }`;
const LOOK_GLSL_DEPTH = `
  // distancia de un píxel vecino (o = desplazamiento en píxeles): el rayo del píxel de en medio ya está hecho y solo se corre un poco
  float distAt(vec2 o){ float d = texture2D(depthMap, vUv + o * px).x; if (d >= 1.) return 1000.;
    vec4 q = ray0 + toWorld[0] * (2. * o.x * px.x) + toWorld[1] * (2. * o.y * px.y) + toWorld[2] * (d * 2. - 1.); return length(q.xyz / q.w - eye); }
  vec4 dof(vec4 c){
    if (dofAmt <= 0.) return c;
    float d = d0;
    float coc = clamp((d - dofFocus) / max(dofFocus, 0.5) - 0.18, 0., 1.) * dofAmt;
    if (coc < 0.6) return c;
    vec4 acc = c; float n = 1.;
    for (int i = 0; i < 12; i++) { float a = float(i) * 2.39996; float rr = sqrt((float(i) + 0.5) / 12.); vec2 o = vec2(cos(a), sin(a)) * rr * coc;
      if (distAt(o) > dofFocus * 1.05) { acc += C(o); n += 1.; } }
    return acc / n;
  }
  vec3 flareLight(){   // destellos del sol en la lente (exteriores soleados, solo si el sol se ve)
    if (flare <= 0. || texture2D(depthMap, sunUv).x < 1.) return vec3(0.);
    vec3 acc = vec3(0.); vec2 d = vec2(0.5) - sunUv;
    for (int k = 1; k <= 4; k++) { vec2 c = sunUv + d * (0.45 * float(k)); float r = 0.025 + 0.018 * float(k); float q = length((vUv - c) * vec2(1., 1.78));
      acc += vec3(1.0, 0.85 - 0.08 * float(k), 0.6 + 0.1 * float(k)) * smoothstep(r, r * 0.4, q) * 0.12; }
    float s = length((vUv - sunUv) * vec2(1., 1.78)); acc += vec3(1.0, 0.92, 0.75) * smoothstep(0.22, 0.0, s) * 0.25;
    return acc * flare;
  }
  vec3 rayLight(){
    if (rays <= 0.) return flareLight();
    vec2 dl = (sunUv - vUv) / 14.; vec2 uv = vUv; float acc = 0.; float w = 1.;
    for (int i = 0; i < 14; i++) { uv += dl; float sky = step(1., texture2D(depthMap, clamp(uv, 0.001, 0.999)).x); acc += sky * w; w *= 0.9; }
    float shaft = max(0., acc / 6.5 - 0.35);   // solo donde algo tapa parte del cielo (entre árboles): rayos, no velo
    return flareLight() + vec3(1.0, 0.86, 0.6) * shaft * 0.45 * rays * smoothstep(1.1, 0.15, length((vUv - sunUv) * vec2(1., 1.78)));
  }`;
/** La cara es una calcomanía (un casquete con la textura de ojos y boca, casi pegado a la cabeza). En el pase de normales su BORDE
 *  contaba como una arista y el contorno de tinta lo repasaba: con la cabeza girada 3/4 se veía una segunda línea de la sien a la
 *  barbilla, «como una doble cara» (Luis, 23-12-2026 00:31, en el hermano y en más personajes). La calcomanía no entra en ese pase: el
 *  contorno sale solo de la cabeza. Se reconoce por su material: básico, transparente y con la textura de la cara (`faceTex`). */
function isFaceDecal(o: THREE.Object3D): boolean {
  const m = (o as THREE.Mesh).material as (THREE.MeshBasicMaterial & { isMeshBasicMaterial?: boolean }) | undefined;
  return !!m && !!m.isMeshBasicMaterial && m.transparent && !!m.map && !!(m.map as THREE.Texture & { isCanvasTexture?: boolean }).isCanvasTexture && (o as THREE.Mesh).geometry?.type === "SphereGeometry";
}
/** La gente, los animales y las mascotas del sitio llevan la luz y la línea de personaje, un poco más finas que las del reparto (Cel.ts). Se hace una vez por pieza. */
const ALIVE = new Set(["person", "seated", "animal", "mascot", "crowd"]);
/** LOS PROTAGONISTAS DE UN SITIO PUESTO A MANO (31-12-2026): Earl y los suyos salían ahí con el acabado de los figurantes (la línea un tercio más fina, sin sombra de la visera ni de los brazos), porque son piezas del sitio. Una pieza `actor` es del reparto. */
const leads = (o: THREE.Object3D) => has("clean_frame") && o.userData.pieza === "actor";
function extrasLook(s: THREE.Scene) { const copies = (s.userData.celCopies ??= new Map()) as Map<THREE.Material, THREE.Material>;
  for (const o of s.children) if (!o.userData.celSeen) { o.userData.celSeen = true; o.traverse((q) => { const m = (q as THREE.Mesh).material as THREE.Material | undefined; if (m && !Array.isArray(m) && m.blending === THREE.AdditiveBlending) noLine(m); });   // la luz sumada (focos, abanicos, neones) no dibuja línea
    if (has("clean_frame") && !o.userData.merged) selfShade(o); if (!o.userData.celSet && (ALIVE.has(String(o.userData.kind)) || o.userData.celExtra || has("clean_frame") && isProp(o))) castMaterials(o, OUTSET, leads(o) ? "CEL_CAST" : "CEL_EXTRA", copies); else { const inside: THREE.Object3D[] = []; o.traverse((q) => { if (q.userData.celActor) inside.push(q); }); inside.forEach((q) => castMaterials(q, OUTSET, leads(o) ? "CEL_CAST" : "CEL_EXTRA", copies)); } } }
const mirror = (r: THREE.WebGLRenderer, p: Post, s: THREE.Scene, c: THREE.Camera, cine: CineSet) => p.cine!.reflect(r, s, c as THREE.PerspectiveCamera, cine, (v) => castLight(r, s, v));
function film(r: THREE.WebGLRenderer, p: Post, c: THREE.Camera, cine: CineSet) { p.cine!.run(r, c as THREE.PerspectiveCamera, cine, VOICE.now); for (const [m, rt] of p.steps) { p.quad.material = m; r.setRenderTarget(rt); r.render(p.scene, p.cam); } p.quad.material = p.mat; }
/** El acabado de cine, en prueba (`cine_look`): la calle de Cine en lugar del sitio de dibujos. */
function inCine(r: THREE.WebGLRenderer, p: Post, s: THREE.Scene, c: THREE.Camera) { const set = (s.userData.cineSet ??= s.userData.site === "toon_earlkitchen" ? buildCineKitchen(s) : s.userData.site === "toon_neonstreet" ? buildCineStreet(s) : plainSet(s, LOOK_NOW.indoor)) as CineSet; CINE_TINT.value.setRGB(1, 1, 1); if (set.plain) { if (LOOK_NOW.tod === "night") CINE_TINT.value.setRGB(0.66, 0.74, 1.0); else if (LOOK_NOW.tod === "sunset") CINE_TINT.value.setRGB(1.08, 0.88, 0.74); } set.root.visible = true; CINE_DAY.value = set.day ? 1 : 0; set.update(VOICE.now, c); const back = set.plain ? () => { /* el sitio de siempre se queda */ } : cineStage(s, set.back); try { renderCavity(r, p, s, c, set); } finally { back(); set.root.visible = false; } }
/** DE CERCA A LEJOS Y LO GRANDE AL FINAL (29-12-2026): three ordena por material, así que la pared se pintaba entera y luego se tapaba. Dibujando antes lo que tapa, el procesador no pinta lo que no se va a ver. La imagen es la misma. */
const FAR_R = new WeakMap<object, number>(), girth = (o: THREE.Object3D, g: THREE.BufferGeometry) => { let r = FAR_R.get(g); if (r === undefined) { if (!g.boundingSphere) g.computeBoundingSphere(); r = g.boundingSphere?.radius ?? 0; FAR_R.set(g, r); } return r * o.matrixWorld.getMaxScaleOnAxis() > 2.5 ? 1 : 0; };
type Item = { groupOrder: number; renderOrder: number; z: number; id: number; object: THREE.Object3D; geometry: THREE.BufferGeometry | null; material: THREE.Material };
/** Lo que no guarda su distancia (el cielo, las capas del horizonte) va primero y en su orden de siempre: lo demás se pinta encima. */
const loose = (m: THREE.Material) => (m.depthWrite && m.depthTest ? 1 : 0);
export const nearFirst = (a: Item, b: Item) => { const p = loose(a.material), q = loose(b.material); return a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || p - q || (p ? girth(a.object, a.geometry!) - girth(b.object, b.geometry!) : a.material.id - b.material.id) || a.z - b.z || a.id - b.id; };
function renderCavity(r: THREE.WebGLRenderer, p: Post, s: THREE.Scene, c: THREE.Camera, cine?: CineSet) {
  if (p.cine && !cine) { inCine(r, p, s, c); return; }
  const heads = new Set<THREE.Object3D>(), faced: THREE.Object3D[] = []; let turned: Turned = [];
  if (p.lines) { keepIds(r.getContext() as WebGL2RenderingContext); p.lines.camera(c as THREE.PerspectiveCamera); const faces: THREE.Mesh[] = []; s.traverse((o) => { if (o.userData.head) faced.push(o); if ((o.userData.ear === true || o.userData.tuft) && o.parent) heads.add(o.parent); if (!o.userData.celPaint && isFaceDecal(o)) faces.push(o as THREE.Mesh); }); faces.forEach(paintMask); if (has("clean_frame")) turned = faceAudience(faced, c); heads.forEach((h) => farSide(h, c)); extrasLook(s); if (cine) mirror(r, p, s, c, cine); castLight(r, s, c); }
  r.setClearColor(0x000000, 0);
  // El color ya calcula las sombras. Repetir el mapa 2048² para las normales
  // no cambia un solo píxel (MeshNormalMaterial ignora las luces).
  r.setRenderTarget(p.rtC); r.render(s, c);
  if (!cine) for (const [m, rt] of p.steps) { p.quad.material = m; r.setRenderTarget(rt); r.render(p.scene, p.cam); } p.quad.material = p.mat;
  // normales sin contornos, sin niebla y sin textos planos
  const hidden: THREE.Object3D[] = []; s.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (o.visible && m && (OUTSET.has(m) || (m.transparent && m.opacity < 0.9) || o.userData.noInk || isFaceDecal(o))) { o.visible = false; hidden.push(o); } });   // 21-12-2026: humo, vapor y cristales sin contorno de tinta (el humo de la parrilla salía como globos con borde)
  const fog = s.fog; s.fog = null; s.overrideMaterial = p.nmat;
  const shadows = r.shadowMap.enabled;
  try {
    r.shadowMap.enabled = false; r.autoClearDepth = !p.lines;
    r.setRenderTarget(p.rtN); r.render(s, c);
  } finally {
    r.shadowMap.enabled = shadows; r.autoClearDepth = true;
    s.overrideMaterial = null; s.fog = fog; hidden.forEach((o) => (o.visible = true));
    r.setRenderTarget(null);
  }
  if (cine) film(r, p, c, cine);
  heads.forEach(sidesBack); faceBack(turned);
  if (p.lines) { for (const [m, rt] of p.lines.steps) { p.quad.material = m; r.setRenderTarget(rt); r.render(p.scene, p.cam); } p.quad.material = p.mat; }
  r.setRenderTarget(p.rtF); r.render(p.scene, p.cam);
  p.quad.material = p.fmat; r.setRenderTarget(null); r.render(p.scene, p.cam); p.quad.material = p.mat;
  // signos y estrella de golpe: al final, sin que la tinta de detrás les pase por encima (overInk, 24-12-2026)
  const over = ((s.userData.sobre ?? []) as THREE.Object3D[]).some((o) => o.visible && o.parent);
  if (over) { const mask = c.layers.mask, bg = s.background, auto = r.autoClear; c.layers.set(OVER_INK); s.background = null; r.autoClear = false; r.shadowMap.enabled = false;
    try { r.render(s, c); } finally { c.layers.mask = mask; s.background = bg; r.autoClear = auto; r.shadowMap.enabled = shadows; } }
}

/** Construye algo que añade piezas a la escena y recuerda cuáles, para poder quitarlas todas cuando ya no se usa. */
function owned<T extends object>(scene: THREE.Scene, f: () => T | null): (T & { __nodes?: THREE.Object3D[] }) | null {
  const before = new Set(scene.children); const o = f() as (T & { __nodes?: THREE.Object3D[] }) | null;
  const added = scene.children.filter((c) => !before.has(c));
  if (!o) { added.forEach((n) => n.removeFromParent()); return null; }
  o.__nodes = added; return o;
}
/** Flecha de «este»: gorda, amarilla y con la línea del dibujo; la punta en el origen. */
const ARROW_H = 0.44;
function nameArrow() {
  const g = new THREE.Group(), sh = new THREE.Shape([[0, 0], [0.2, 0.21], [0.085, 0.21], [0.085, ARROW_H], [-0.085, ARROW_H], [-0.085, 0.21], [-0.2, 0.21]].map(([x, y]) => new THREE.Vector2(x, y))), geo = new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 });
  const m = new THREE.Mesh(geo, T(0xffd23a, 0.35)); m.castShadow = false; g.add(m); g.userData.air = true; g.userData.flat = true; return g;
}
const drop_ = (o: { __nodes?: THREE.Object3D[] } | null) => o?.__nodes?.forEach((n) => n.removeFromParent());
/** Animación «a dos» (11-12-2026, velocidad): el 3D se dibuja a 15 imágenes por segundo, como los dibujos animados clásicos; el resto
 *  (titulares, subtítulos, cuenta atrás) sigue a 30. En los fotogramas intermedios el lienzo conserva la imagen anterior. */
/** Movimientos de cámara dentro del plano (Luis, 12-12-2026: «cambios de cámara en el mismo plano, mucho dinamismo, dopamina pura»).
 *  Todos mantienen a Earl a su tamaño (≤ 1/3): giran, inclinan o estiran el fondo alrededor de él; los acercamientos fuertes solo van a
 *  objetos (plano de detalle). u = segundos desde el inicio del beat, d = duración del beat. */
/** PRIMER PLANO CON RÓTULO (23-12-2026, vista previa del vídeo del pavo: la tarjeta «40 MINUTES LEFT» tapaba la gorra y media frente).
 *  Si el beat lleva un rótulo de franja, la cámara se retira FACE_BAND_BACK m y la cabeza baja hasta quedar por debajo del rótulo. */
export const FACE_BAND_BACK = 0.55, FACE_BAND_LOW = 15;   // px de más para la gorra, que de cerca abulta más
export const GIVE_AT = 0.5, GIVE_HOLD = 0.45;   // cuándo cambia de mano lo que se da y cuánto sigue con el brazo alargado quien lo recibe
export const EAT_BACK = 1.15;   // comiendo, la cámara algo más atrás: la cara entera (25-12-2026: a 0,45 la cabeza no cabía a lo ancho y el titular le tapaba los ojos)
export const PROP_DIST = 1.35, PROP_LOOK_UP = -0.08;   // distancia de la cámara al objeto y cuánto mira por encima de él (el objeto queda bajo el centro)
let faceBand = false;
export const TALK_CLOSE = 0.95;   // m entre los dos: por debajo se están tocando y el plano del que habla es de los dos
export const FACE_HEAD_HALF = 0.5, FACE_TAN_X = Math.tan(33 * Math.PI / 180) * 9 / 16;   // media cabeza con aire (m) y medio ancho por metro de distancia a 66° en vertical
let faceSep = 0;   // separación entre los dos personajes del plano (0 = uno solo)
/** EL GESTO CABE EN EL PRIMER PLANO (23-12-2026, vídeo del pavo: en el primer plano de la abuela el pulgar arriba quedaba fuera de
 *  cuadro). En el plano de cara, los gestos de una mano (pulgar, saludo, señalar, saludo militar) se hacen junto a la mejilla. */
let faceShot = false;
export const FACE_HAND = new Set(["thumbs_up", "wave", "point", "salute"]);
export const FACE_DIST = 1.62;   // m de la cámara a la cara en el primer plano (cuerpo nuevo)
export const CAM_MOVES = ["orbit", "vertigo", "crane", "dutch", "whip", "crash", "push", "spin", "track", "face", "prop"] as const;
const easeIO = (x: number) => { const v = Math.min(1, Math.max(0, x)); return v * v * (3 - 2 * v); };
const easeOut = (x: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
/** Piezas del escenario que envuelven o rozan la cámara (caja + 15 cm): se ocultan en ese fotograma. Paredes, suelos y techos (dos
 *  lados de más de 6 m) nunca; las cajas de cada pieza se calculan una vez por escenario. */
const BLOCK_BOXES = new WeakMap<THREE.Object3D, { o: THREE.Object3D; bx: THREE.Box3 }[]>();
export function camBlockers(s: THREE.Object3D, cam: THREE.Vector3, skip: THREE.Object3D[] = []): THREE.Object3D[] {
  let list = BLOCK_BOXES.get(s);
  if (!list) {
    s.updateMatrixWorld(true); list = [];
    const walk = (o: THREE.Object3D, depth: number) => {
      if (o.userData.plane || o.userData.ground !== undefined) return;
      if (o.userData.split) { o.children.forEach((ch) => walk(ch, depth + 1)); return; }
      const bx = new THREE.Box3().setFromObject(o); if (bx.isEmpty()) return;
      const z = bx.getSize(new THREE.Vector3());
      if ([z.x, z.y, z.z].filter((v) => v > 6).length >= 2) { if (depth < 3 && !(o as THREE.Mesh).isMesh) o.children.forEach((ch) => walk(ch, depth + 1)); return; }   // grupos grandes (calle, zona): sus piezas una a una
      list!.push({ o, bx: bx.expandByScalar(0.15) });
    };
    s.children.forEach((o) => walk(o, 0));
    BLOCK_BOXES.set(s, list);
  }
  return list.filter(({ o, bx }) => !skip.includes(o) && bx.containsPoint(cam)).map(({ o }) => o);
}
/** La cámara nunca sale de una sala (Luis, 12-12-2026): se queda dentro de paredes, techo y suelo con 30 cm de margen. */
function confine(p: THREE.Vector3, r?: RoomDef) {
  if (!r) { p.y = Math.max(0.45, p.y); return; }
  const mx = r.hx - (r.plane ? 1.0 : 0.3);   // cabina de avión: los portaequipajes bajan hasta 1,93 m a 1,2–1,7 m del centro; la cámara se metía bajo ellos y se veía su interior en negro (21-12-2026)
  p.x = Math.min(mx, Math.max(-mx, p.x)); p.y = Math.min(r.camTop ?? r.ceil - 0.25, Math.max(0.45, p.y)); p.z = Math.min(r.z1 - 0.35, Math.max(r.z0 + 0.4, p.z));
}
function applyMove(c: THREE.PerspectiveCamera, move: string, u: number, d: number, pivot: THREE.Vector3, look: THREE.Vector3, insert: boolean, room?: RoomDef) {
  const q = Math.max(0.4, d), dir = look.clone().sub(c.position), drawn = has("clean_frame");   // pantalla limpia: ni vueltas alrededor de él (es lo que más delata el 3D) ni gran angular en la cara
  const yawAround = (a: number) => {   // gira cámara y mirada alrededor del eje vertical que pasa por Earl: él queda igual, el fondo gira
    const rot = (v: THREE.Vector3) => { const x = v.x - pivot.x, z = v.z - pivot.z; v.x = pivot.x + x * Math.cos(a) - z * Math.sin(a); v.z = pivot.z + x * Math.sin(a) + z * Math.cos(a); };
    rot(c.position); rot(look);
  };
  if (move === "whip" && cutFix()) yawAround(sweep(u).angle);
  else if (drawn && (move === "orbit" || move === "spin")) { flatPush(c, pivot, u + 0.12, 9, 0.1, 0.1 / q); return; }
  else if (move === "orbit") yawAround(0.55 * (easeIO(u / q) - 0.5) * 2);
  else if (move === "spin") yawAround(-0.9 * easeOut(u / q) + 0.45);
  else if (move === "face" && !insert) {   // primer plano de la cara de Earl con gran angular (pieza camera closeup, 15-12-2026): la cara llena la pantalla
    const head = new THREE.Vector3(pivot.x, pivot.y + 0.3, pivot.z), back = c.position.clone().sub(head).setY(0).normalize();   // altura de los ojos de Earl
    // 23-12-2026 (vídeo real de Costco): con el cuerpo nuevo de cabeza grande, a 1,15 m la cara no cabía: se veían solo ojos y nariz, la
    // corona quedaba detrás del titular y el subtítulo tapaba la boca. FACE_DIST deja la cabeza entera entre el titular y los subtítulos.
    // PRIMER PLANO DE DOS (23-12-2026, vista previa de «encerrado en Costco»: con el encargado al lado, la cámara se ponía entre los dos a
    // distancia de una sola cara y a Earl se le veía media cara, cortada por el borde). Con dos personajes se retira lo justo para que
    // quepan las dos cabezas enteras: media separación + FACE_HEAD_HALF a cada lado, con el ancho que da este objetivo (FACE_TAN_X).
    const two = faceSep > 0 ? (faceSep / 2 + FACE_HEAD_HALF) / FACE_TAN_X : 0;
    const dist = Math.max(two, (has("body_v2") ? FACE_DIST : 1.15) + (faceBand ? FACE_BAND_BACK : 0)) - 0.12 * easeIO(u / q);   // se acerca un poco durante el beat
    c.position.copy(head).addScaledVector(back, dist); c.position.y = head.y - 0.08; look.copy(head); look.y += 0.11; c.fov = 66;   // dejar la frente por debajo del titular
    if (drawn) { const far = Math.tan((33 * Math.PI) / 180) / Math.tan((15 * Math.PI) / 180); c.position.sub(head).multiplyScalar(far).add(head); c.position.y = head.y - 0.08; c.fov = 30; }   // la misma cara, del mismo tamaño, con un objetivo normal: de cerca y con gran angular la nariz crecía y la habitación se curvaba
  }
  else if (move === "prop" && !insert && heldEats && heldOn) {
    // PLANO CORTO DEL OBJETO (mejora 11 de las 20; el intento de la tarde, un zoom sobre el plano general, metía la cabeza en el titular).
    // DESDE EL 26-12-2026, SOLO COMIENDO: lo demás es la cara y la cosa, las dos enteras (Framing.thingAndFace, tras frameCast); este plano dejaba media cara cortada por el borde.
    // Aquí la cámara SE ACERCA de verdad al objeto que lleva en la mano: a PROP_DIST m, de frente, con el objeto en el centro de la
    // parte libre de la pantalla (entre el titular y los subtítulos). Se ven el objeto, la mano y el pecho; la cara queda fuera.
    // 24-12-2026: comiendo, la mano baja a la cintura entre mordisco y mordisco y la cámara la perseguía 60 cm abajo (se veían las piernas).
    // Ahora mira a la altura de la boca y solo acompaña un poco: es la hamburguesa la que entra y sale de cuadro, no el mundo entero.
    if (heldEats) { HELD_AT.y = pivot.y + 0.3 + 0.2 * (HELD_AT.y - pivot.y - 0.02); HELD_AT.x = pivot.x + 0.35 * (HELD_AT.x - pivot.x); }
    const back = c.position.clone().sub(HELD_AT).setY(0).normalize();
    c.position.copy(HELD_AT).addScaledVector(back, PROP_DIST * (heldPair ? 1.5 : 1) + (heldEats ? EAT_BACK : 0) - 0.08 * easeIO(u / q)); c.position.y = HELD_AT.y + 0.1; look.copy(HELD_AT); look.y += PROP_LOOK_UP; c.fov = 40;
  }
  else if (move === "track") { const off = 1.0 * (easeIO(u / q) - 0.5); c.position.x += off; look.x += off; }
  else if (move === "crane") { const h = -1.1 + 2.2 * easeIO(u / q); c.position.y = Math.max(0.45, c.position.y + h); look.y += h * 0.35; }
  else if (move === "vertigo") {   // dolly-zoom: la cámara se aleja y cierra el zoom, Earl no cambia de tamaño y el fondo se estira
    const d0 = c.position.distanceTo(pivot), k = 1 + 0.9 * easeIO(u / q), f0 = c.fov;
    c.position.addScaledVector(dir.normalize(), -(k - 1) * d0); confine(c.position, room);   // dentro de la sala: el zoom se ajusta a la distancia real
    const kk = c.position.distanceTo(pivot) / d0; c.fov = (2 * Math.atan(Math.tan((f0 * Math.PI) / 360) / kk) * 180) / Math.PI;
  } else if (move === "crash" && insert) {   // zoom de choque al objeto, con rebote
    const e = Math.min(1, u / 0.22), k = 1 + 2.2 * Math.pow(1 - e, 3) - 0.06 * Math.sin(Math.min(1, u / 0.5) * Math.PI);
    const dist = c.position.distanceTo(look); c.position.copy(look).addScaledVector(dir.normalize(), -dist * k);   // la distancia ANTES de mover (si no, 0 → negro)
  } else if (move === "push" && insert) { const k = 1 - 0.15 * easeIO(u / q), dist = c.position.distanceTo(look); c.position.copy(look).addScaledVector(dir.normalize(), -dist * k); }
  confine(c.position, room); c.lookAt(look);
  if (move === "whip" && !cutFix()) {   // latigazo al entrar: barrido rápido de 0,25 s que frena justo en el encuadre
    const e = Math.min(1, u / 0.25); c.rotateY(0.55 * Math.pow(1 - e, 2));   // 0,55 rad: con 1,1 se veía solo una pared lisa (el QA lo leyó como fotogramas rotos)
  }
  if (move === "dutch") c.rotateZ(0.22 * Math.sin(Math.min(1, u / q) * Math.PI) * (u < q / 2 ? 1 : 1));
  c.updateProjectionMatrix(); c.updateMatrixWorld();
}
/** Desenfoque de barrido del latigazo (y del zoom de choque) en píxeles: solo los primeros instantes del beat. */
export const moveBlur = (move: string | undefined, u: number) => (move === "whip" ? (cutFix() ? sweep(u).blur : 5 * Math.max(0, 1 - u / 0.22)) : move === "crash" ? 6 * Math.max(0, 1 - u / 0.2) : 0);


/** Caídas con física de verdad (18-12-2026, punto 4: «objetos que caen y rebotan»): campo `drop` del beat. Una lluvia de objetos del
 *  chiste cae desde 3–5 m a los lados y por detrás del protagonista (nunca delante ni encima de él), rebota en el suelo y se queda.
 *  La simulación (Rapier) se calcula entera al construir: mismo resultado en cada trozo del render y en Actions. */
export const DROPS = ["boxes", "cans", "balls", "presents", "money", "pizza", "tp", "samples", "suitcases", "fries", "drumsticks", "donuts", "burgers", "tacos", "hotdogs", "cookies", "sandwiches"] as const;
/** Piezas del sitio que tapan una puerta puesta en (X, Z), el hueco por donde se abre o a quien la abre. Nunca paredes, suelos ni piezas enormes. */
function inDoorway(set: THREE.Object3D, X: number, Z: number): THREE.Object3D[] {
  const bx = new THREE.Box3(); set.updateMatrixWorld(true);
  return set.children.filter((o) => { if (!o.userData.kind) return false; bx.setFromObject(o); if (bx.isEmpty() || bx.max.y < 0.2 || bx.max.x - bx.min.x > 6 || bx.max.z - bx.min.z > 6) return false;
    return bx.max.x > X - 0.66 && bx.min.x < X + DOOR_STAND.x + 0.4 && bx.max.z > Z - 0.3 && bx.min.z < Z + 2.6 && bx.min.y < 2.2; });
}
/** Muebles bajos y enteros alrededor de él (mesas, sillas, mostradores): lo que llueve cae encima y rebota (27-12-2026, F-04). Ni gente, ni lo que se va a quitar por estar pegado a él, ni lo alto o enorme. */
function solidNear(set: THREE.Object3D, X: number, Z: number): THREE.Object3D[] {
  const gone = new Set(stackedBehind(set, [{ X, Z }])), bx = new THREE.Box3(); set.updateMatrixWorld(true);
  return set.children.filter((o) => { if (!o.visible || !o.userData.kind || o.userData.kind === "person" || o.userData.kind === "seated" || gone.has(o)) return false; bx.setFromObject(o); if (bx.isEmpty()) return false;
    const dx = Math.max(bx.min.x - X, 0, X - bx.max.x), dz = Math.max(bx.min.z - Z, 0, Z - bx.max.z);
    return bx.max.y > FALL_FIXED.low && bx.max.y < FALL_FIXED.high && bx.max.x - bx.min.x < FALL_FIXED.wide && bx.max.z - bx.min.z < FALL_FIXED.wide && Math.hypot(dx, dz) < FALL_FIXED.far && Math.hypot(dx, dz) > FALL_FIXED.near; });
}
function buildDrop(k: Kit, kind: string, X: number, Z: number, seed: number, fixed: THREE.Object3D[] = [], others: { X: number; Z: number }[] = []) {
  const g = k.group(0, 0, 0); g.userData.air = true;
  const r = (i: number) => { const v = Math.sin((seed + 1) * 91.7 + i * 12.9898) * 43758.5453; return v - Math.floor(v); };
  const objs: THREE.Object3D[] = [];
  const n = kind === "money" ? 14 : has("cel_look") && !["boxes", "suitcases", "presents", "balls"].includes(kind) ? 16 : 10;   // lo menudo, en más cantidad y más junto: medio se iba fuera del cuadro (25-12-2026)
  for (let i = 0; i < n; i++) {
    const side = i % 2 ? 1 : -1, x = X + side * (has("cel_look") ? 0.62 + (n > 12 ? 0.75 : 1.0) * r(i) : 0.75 + 1.4 * r(i)), z = Z - 0.25 - 0.9 * r(i + 30), y = 2.6 + 2.4 * r(i + 60);
    let m: THREE.Object3D; const own = k.group(x, y, z, g);
    if (fallingThing(k, own, kind, i, billMat)) m = own;   // dibujado (Falling.ts, 25-12-2026)
    else if (kind === "cans") m = k.cyl(0.07, 0.07, 0.2, [0xd6262e, 0x2a6ad6, 0xf2c84a][i % 3], x, y, z, g, 12);
    else if (kind === "balls") m = k.ball(0.14, [0xff7a1a, 0x3ad06a, 0xff3ad0, 0x3ad0ff][i % 4], x, y, z, g);
    else if (kind === "presents") { m = k.box(0.38, 0.3, 0.38, [0xd6262e, 0x2e8b3a, 0x2a6ad6][i % 3], x, y, z, 0.03, g); k.box(0.4, 0.06, 0.08, 0xffd23a, 0, 0, 0, 0.01, m); k.box(0.08, 0.32, 0.4, 0xffd23a, 0, 0, 0, 0.01, m); }
    else if (kind === "money") m = k.box(0.3, 0.02, 0.14, 0x5aa04a, x, y, z, 0.005, g);
    else if (kind === "pizza") m = k.box(0.5, 0.06, 0.5, 0xd8b08a, x, y, z, 0.02, g);
    else if (kind === "tp") { m = k.cyl(0.075, 0.075, 0.12, 0xfaf8f2, x, y, z, g, 16); k.cyl(0.026, 0.026, 0.125, 0x9a7a5a, 0, 0, 0, m as THREE.Group, 10); }   // rollos de papel higiénico (21-12-2026)
    // 23-12-2026: vasitos de muestras, maletas, cucuruchos de patatas y muslos de pavo
    else if (kind === "samples") { m = k.cyl(0.06, 0.045, 0.08, 0xfbf8ee, x, y, z, g, 12); k.ball(0.035, 0xc8603a, 0, 0.04, 0, m as THREE.Group); }
    else if (kind === "suitcases") { const c = [0xd6262e, 0x2a6ad6, 0x3a9a4a, 0x8a4ac8, 0xffb02a][i % 5]; m = k.box(0.5, 0.36, 0.2, c, x, y, z, 0.04, g); k.box(0.16, 0.05, 0.04, 0x2a2a30, 0, 0.2, 0, 0.01, m); k.box(0.52, 0.03, 0.21, A_shade(c), 0, 0, 0, 0.005, m); }
    else if (kind === "fries") { m = k.box(0.2, 0.18, 0.11, 0xd6262e, x, y, z, 0.02, g); for (let q = 0; q < 6; q++) k.box(0.025, 0.15, 0.025, 0xf2c84a, -0.07 + q * 0.028, 0.12, (q % 2 ? 0.02 : -0.02), 0.005, m); }
    else if (kind === "drumsticks") { m = k.group(x, y, z, g); k.ball(0.1, 0xa85a22, 0, 0, 0, m as THREE.Group).scale.set(1, 1.4, 1); k.cyl(0.025, 0.025, 0.14, 0xf4ead8, 0, 0.17, 0, m as THREE.Group, 8); k.ball(0.035, 0xf4ead8, 0, 0.25, 0, m as THREE.Group); }
    else m = k.box(0.42, 0.34, 0.42, 0xc8955a, x, y, z, 0.03, g);   // cajas de cartón
    m.rotation.set(r(i + 5) * 3, r(i + 7) * 3, r(i + 9) * 3);
    if (kind === "balls") m.userData.shape = "ball"; else if (kind === "cans" || kind === "tp" || kind === "samples") m.userData.shape = "cyl";
    // LE CAE ENCIMA (27-12-2026, F-04): tres de ellos, uno detrás de otro, le dan en la cabeza y salen rebotados; antes todo caía a los lados y nada le tocaba
    if (i < 3 && has("cel_look") && kind !== "money") m.position.set(X + (r(i + 80) - 0.5) * 0.24, 3.3 + 1.5 * i, Z - 0.1 - 0.08 * r(i + 81));
    objs.push(m);
  }
  if (kind === "money" && has("cel_look")) {   // los billetes planean (Contact.flutter): bajan despacio de lado a lado y se posan planos
    if (has("clean_frame")) objs.forEach((m) => { m.userData.drop = { r: 0.15, h: 0.012, top: 9, thin: true, x: m.position.x, z: m.position.z }; });   // y si por el camino hay alguien, le resbalan por encima (Things.rain)
    const at = objs.map((m) => m.position.clone()); objs.forEach((m, i) => { at[i].y = 2.2 + 0.42 * i; if (i % 2 === 0) at[i].y = 1.9 + 0.3 * i; });
    return { g, step: Object.assign((t: number) => objs.forEach((m, i) => { const f = flutter(i, seed, at[i].y, t + 0.5); m.position.set(at[i].x + f.x, f.y, at[i].z + f.z); m.rotation.set(f.rx, f.ry, f.rz); }), { hits: [] as number[] }) };
  }
  if (has("cel_look")) {   // nada de lo que rebota en él puede acabar delante: se repite la caída con otro giro hasta que no pase
    for (let k2 = 0; k2 < 5; k2++) { const st = objs.map((m) => [m.position.clone(), m.quaternion.clone()] as const), stp = physicsDrop(objs, { seconds: 3, start: 0, restitution: kind === "balls" ? 0.7 : 0.35, friction: 0.6, spin: 5, seed: seed + k2 * 13, person: { X, Z }, others, fixed });
      stp(3); const bad = [{ X, Z }, ...others].some((q) => objs.some((m) => m.position.z > q.Z + 0.12 && Math.abs(m.position.x - q.X) < 0.55)); if (!bad || k2 === 4) return { g, step: stp }; objs.forEach((m, i) => { m.position.copy(st[i][0]); m.quaternion.copy(st[i][1]); }); }
  }
  const step = physicsDrop(objs, { seconds: 3, start: 0, restitution: kind === "balls" ? 0.7 : 0.35, friction: 0.6, spin: 5, seed });
  return { g, step };
}
export const ON_TWOS = true;
type Toon3DProps = { vista?: number;
  /** Plano normal SIN el zoom del plano lleno (23-12-2026): cuando el beat lleva un rótulo 2D colocado para el personaje a 1/3
   *  (sello, VS, chat, recibo, llamada…). Con el zoom la cabeza subía a la franja del sello y el rótulo caía sobre la cara. */
  /** cuándo dice la voz las palabras `marks` del beat (Beat.when) */ marks?: number[]; /** su mano con el móvil, de cerca (PhoneHand.ts) */ phone?: PhoneSay; titleRows?: number; /** pantalla limpia: en este plano no hay titular ni rótulo, y el dibujo usa todo el alto (Framing.openFrame) */ clean?: boolean; /** primer instante del vídeo: sin fotograma de impacto, que en blanco y negro invertido es la portada en TikTok (26-12-2026) */ opening?: boolean; /** el asiento que nombra la historia en este sitio (Seats.ts) */ seatSaid?: string; /** segundo plano seguido en este sitio */ again?: boolean; /** lo que tiene al lado ya se vio en el plano de antes */ known?: boolean; lapse?: boolean; wide?: boolean; punch?: boolean; lowTitle?: boolean; name: string; t: number; opacity?: number; size?: number; person?: Person3D | null; person2?: Person3D | null; shot?: number; named?: string; insert?: string; move?: string; bt?: number; bd?: number; extras?: string[]; react?: boolean; weather?: string; tod?: string; lights?: string; burst?: { kind: Burst; bt: number; seed: number }; who2?: string; drop?: { kind: string; bt: number; seed: number }; door?: string; stage?: { spec: string; bt: number; bd: number; partner?: string }; egg?: { kind: string; seed: number }; grade?: string; smash?: string; tv?: string; fx?: string; spotlight?: boolean; crowd?: string; crowdCast?: string[]; castMark?: number; crowdT?: number; ball?: string; launch?: string };
// Rapier (física 3D, rapier3d.ts) se carga antes de construir ningún escenario: así un escenario puede usar physicsDrop().
export const Toon3D: React.FC<Toon3DProps> = (p) => (usePhysics() ? <Toon3DInner {...p} /> : null);
/** Salto de tiempo (`timecard`, 24-12-2026): la gente va a cámara rápida mientras giran las agujas del reloj. */
export const LAPSE_X = 3, LAPSE_S = 2.3;
const Toon3DInner: React.FC<Toon3DProps> = ({ marks, phone, titleRows = 2, clean, seatSaid, again, known, lapse, punch, lowTitle, name, t: tRaw, opacity = 1, size, person, person2, shot: shot0 = 0, named, insert, react, move: move0, bt = 0, bd = 2, extras, burst, who2, drop, weather, tod, lights, door, stage, egg, grade, smash, tv, fx: fxKind, crowd: crowdSpec, crowdCast, castMark, crowdT, spotlight, ball, launch, wide, vista, opening }) => {
  const extra = (q: typeof person) => { const w = q && acted(q); return w?.pose === "climb" ? { ...w, dur: bd } as typeof person : w; };
  person = extra(person) ?? undefined; person2 = extra(person2) ?? undefined; const tableKind = person?.tabled ? (person.does === "from_table" ? "table" as const : "counter" as const) : null, down = !!(person?.down ?? person2?.down), climbs = person?.pose === "climb" || person2?.pose === "climb";   // lo que la frase dice que hace (Moves.ts)
  // con los dos personajes en plano, girar alrededor (orbit/spin) pone a uno detrás del otro: se cambia por un travelling lateral
  const move1 = person && person2 && (move0 === "orbit" || move0 === "spin") ? "track" : move0;
  const move = move1 === "prop" && !(person as { prop?: string } | null | undefined)?.prop ? undefined : move1;   // plano del objeto sin objeto en la mano: plano normal
  const fastSweep = cutFix() && move === "whip" && bt < SWEEP;
  const onTwos = ON_TWOS && !has("smooth_30") && !fastSweep;
  const t = onTwos ? Math.floor(tRaw * 15 + 1e-4) / 15 : tRaw;
  const speech = useContext(SpeechCtx), speaker = useContext(SpeakerCtx); const turn = useContext(TurnCtx);
  const second = speaker === "secondary" || (!!speaker && speaker !== "main" && speaker === who2);   // la frase es del hueco 2
  const mouth = second ? 0 : speech, mouth2 = second ? speech : 0;   // solo habla quien tiene la frase
  const last = useRef(""), sid = useContext(SceneIdCtx);   // escena a la que pertenece: las transiciones buscan aquí la cara
  const ref = useRef<HTMLCanvasElement>(null);
  const rRef = useRef<THREE.WebGLRenderer | null>(null);
  const pRef = useRef<Post | null>(null);
  // altura de la cámara de este plano (angleOf); los sitios se montan siempre con la normal, o cambiarían según quién los montara
  const ang = angleOf(person ? POSE_ALIAS[person.pose] ?? person.pose : undefined, person?.mood, !!person && !insert && !person2 && !crowdSpec && !stage && !move0 && !(person as { ride?: string }).ride && !(person as { path?: unknown }).path && !person.scale);
  const snowing = weather === "snow" && has("cel_look"), b = useMemo(() => { setCamAngle(0); setWideFrame(false); freshBeat(); setSnowfall(snowing); try { return (SETS[name] ?? suburb)(); } finally { setSnowfall(false); } }, [name, snowing]); b.s.userData.site = name; setCamAngle(ang);
  // si el titular nombra algo del sitio, el plano lo enseña (Named.ts)
  const steady = !insert && !stage && (!move0 || move0 === "push") && !vista && !(person as { ride?: string } | null | undefined)?.ride && !(person as { path?: unknown } | null | undefined)?.path && !(person as { dir?: unknown } | null | undefined)?.dir && !["walk", "run"].includes(String(person?.pose));
  // la cámara de ESTE plano, puesta antes de medir: `CAM_ANG` y `WIDE` son del módulo y aquí venían del fotograma anterior, así que dos pestañas podían
  // elegir planos distintos para el mismo beat (24-12-2026, visto en el vídeo entero: el reno salía o no según qué se hubiera pintado antes)
  const mine = () => { setCamAngle(ang); setWideFrame(!!wide); setClean(!!clean); };
  const shot1 = useMemo(() => (mine(), steady && named ? shotFor(b.s, name, shot0, named, [person?.fx, person2?.fx].filter((q): q is number => typeof q === "number"), person?.size ?? person2?.size ?? size, punch && !wide ? (person && person2 ? PUNCH_TWO : PUNCH) : 1, !!person?.hat) : shot0), [b, name, shot0, named, steady, punch, wide, !person?.hat, person?.fx, person2?.fx, person?.size, size, ang]);
  // …y si no nombra nada, que detrás de él haya sitio y no pared pelada (25-12-2026)
  const shot = useMemo(() => (mine(), steady && shot1 === shot0 && !wide && !crowdSpec && !(named && namedPieces((b.s.userData.piezas as Piece[] | undefined) ?? [], named).length) ? fullShot(b.s, name, shot0, [person?.fx, person2?.fx].filter((q): q is number => typeof q === "number"), person?.size ?? person2?.size ?? size) : shot1), [b, name, shot0, shot1, named, steady, wide, !!crowdSpec, person?.fx, person2?.fx, person?.size, size, ang]);
  const handy = useMemo(() => b.s.children.some((o) => o.userData.near || o.userData.nearX !== undefined), [b]);   // el sitio le pone algo al lado (la puerta, el regalo…)
  const stars = useMemo(() => (handy ? starsOf(b.s) : []), [b, handy]);
  const naming = useMemo(() => !!named && namedPieces((b.s.userData.piezas as Piece[] | undefined) ?? [], named).length > 0, [b, named]);   // la frase nombra algo que está en el sitio
  const e3 = useMemo(() => { const k = new Kit(); k.s = b.s; const actor = buildNarrator(k); if (actor) { rimLight(actor.root); actor.root.userData.shY = shoulderOf(actor.root); } return actor; }, [b]);
  // Segunda tanda de dibujos (19-12-2026 19:14, «mete todo»): estela de velocidad, nube de humo, cosas que se rompen, vehículos,
  // cartel en la mano y tele con el chiste
  const speed = useMemo(() => e3 ? buildSpeed(b.s, e3.root) : null, [b, e3]);
  const smears = useMemo(() => has("cel_look") ? buildSmears(b.s) : null, [b]);   // trazos detrás de las manos que van deprisa (Smear.ts)
  // Tercera tanda (19:35): estrellas de mareo, símbolos sobre la cabeza, grieta en el suelo, fuegos artificiales y objeto lanzado
  const dizzy = useMemo(() => buildDizzy(b.s), [b]);
  const ema = useMemo(() => buildEmanata(b.s, OUTSET), [b]);
  // lo que la historia enseña a su lado (`near`: la maleta con su cifra, la puerta): el signo de la cara sale por el otro (25-12-2026: el «!» tapaba el «51 LB» de la portada)
  const showSide = useMemo(() => { const q = b.s.children.map((o) => o.userData.nearX as number | undefined).filter((x): x is number => typeof x === "number" && Math.abs(x) > 0.3 && Math.abs(x) < 1.9); return q.length && q.every((x) => Math.sign(x) === Math.sign(q[0])) ? -Math.sign(q[0]) : 0; }, [b]);
  const saidSide = useMemo(() => (mine(), named && steady && person && !person2 ? namedSide(b.s, name, shot, named, person.fx, person.size ?? size) : 0), [b, name, shot, named, steady, person?.fx, person?.size, !person2, size, ang]);
  const crack = useMemo(() => buildCrack(b.s, OUTSET), [b]), pow = useMemo(() => buildPow(b.s, OUTSET), [b]);   // pow: estrella de golpe (24-12-2026)
  const fireworks = useMemo(() => owned(b.s, () => fxKind === "fireworks" ? buildFireworks(b.s, OUTSET) : null), [b, fxKind]);
  // Cuarta tanda (19:46): pensamiento, sudor, explosión, rayos, cosas que suben, onda en el suelo, alma que se sale
  const thinkKey = person?.think ?? "";
  const think = useMemo(() => thinkKey ? buildThink(b.s, OUTSET, thinkKey) : null, [b, thinkKey]);
  useLayoutEffect(() => () => { think?.s.removeFromParent(); }, [think]);
  const sweat = useMemo(() => buildSweat(b.s), [b]);
  const boom = useMemo(() => owned(b.s, () => fxKind === "boom" ? buildBoom(b.s) : null), [b, fxKind]);
  const zap = useMemo(() => owned(b.s, () => fxKind === "zap" ? buildZap(b.s, OUTSET, e3?.root) : null), [b, fxKind, e3]);
  const stream = useMemo(() => owned(b.s, () => fxKind && STREAMS[fxKind] ? buildStream(b.s, OUTSET, fxKind) : null), [b, fxKind]);
  const stink = useMemo(() => owned(b.s, () => fxKind === "stink" ? buildStink(b.s, OUTSET) : null), [b, fxKind]);   // peste (21-12-2026)
  const breach = useMemo(() => owned(b.s, () => fxKind === "breach" || fxKind === "breached" ? buildBreach(b.s) : null), [b, fxKind]);   // SWAT por el techo (24-12-2026)
  const dustFx = useMemo(() => owned(b.s, () => fxKind === "dust" ? buildDustCloud(b.s, OUTSET) : null), [b, fxKind]);   // nube de polvo (24-12-2026)
  const poleObj = useMemo(() => owned(b.s, () => { if (!person?.pole) return null; const g = new THREE.Group(); const m = new THREE.MeshToonMaterial({ color: 0x2a2e36 });
    const p1 = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, 4.6, 12), m); p1.position.y = 2.3; p1.castShadow = true; g.add(p1);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.9, 8), m); arm.rotation.z = Math.PI / 2; arm.position.set(0.42, 4.5, 0); g.add(arm);
    const hd = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.3, 14), m); hd.position.set(0.85, 4.4, 0); g.add(hd); const bl = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 8), new THREE.MeshBasicMaterial({ color: 0xfff2b8 })); bl.position.set(0.85, 4.27, 0); g.add(bl);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.3, 14), m); base.position.y = 0.15; g.add(base); g.visible = false; b.s.add(g); return g; }), [b, person?.pole]);   // la farola de las vueltas
  const feetFx = useMemo(() => owned(b.s, () => fxKind === "feetfire" || fxKind === "splash" ? buildFeetFx(b.s, OUTSET, fxKind) : null), [b, fxKind]);   // pies en llamas / corriendo sobre el agua (24-12-2026)
  const shock = useMemo(() => buildShock(b.s, OUTSET), [b]);
  const soul = useMemo(() => e3 ? buildSoul(b.s, e3.root) : null, [b, e3]);
  const clones = useMemo(() => owned(b.s, () => e3 && fxKind === "clones" ? buildClones(b.s, e3.root) : null), [b, e3, fxKind]);
  const costumes = useMemo(() => e3 ? buildCostumes(b.s, e3.root) : null, [b, e3]);
  const jets = useMemo(() => e3 ? buildJets(b.s, e3.root) : null, [b, e3]);
  const nyeBalls = useMemo(() => { const out: THREE.Object3D[] = []; b.s.traverse((o) => { if (o.userData.nyeBall) out.push(o); }); return out; }, [b]);
  const rocketParts = useMemo(() => { const out: THREE.Object3D[] = []; b.s.traverse((o) => { if (o.userData.rocketBody || o.userData.rocketFlame || o.userData.rocketSmoke) out.push(o); }); return out; }, [b]);   // despegue del cohete (23-12-2026)   // bola de Nochevieja   // chorros de los sopladores (vuelo, 22-12-2026)
  const thrown = useMemo(() => { const k = new Kit(); k.s = b.s; const g = k.group(0, 0, 0, b.s); g.visible = false; g.userData.air = true;
    const props = commonProps(k, g, 0) as Record<string, THREE.Object3D>; g.scale.setScalar(1.3); return { g, props }; }, [b]);
  const poof = useMemo(() => buildPoof(b.s), [b]);
  const phoneKey = phone ? JSON.stringify(phone) : "";
  const phoneSet = useMemo(() => owned(b.s, () => { if (!phoneKey) return null; const k = new Kit(); k.s = b.s; const q = phoneBeat(k, JSON.parse(phoneKey) as PhoneSay, heroLook()), flat = new Set<THREE.Material>(OUTSET); q.g.traverse((o) => { if (o.userData.noInk) flat.add((o as THREE.Mesh).material as THREE.Material); }); q.g.userData.celSeen = true; if (has("cel_look")) castMaterials(q.g, flat); return q; }), [b, phoneKey]);   // el móvil vivo del beat (25-12-2026)
  const focusO = phoneSet?.focus ?? b.focus;
  const hammers = person?.pose === "hammer" && has("cel_look");
  const pickTable = useMemo(() => owned(b.s, () => { if (!tableKind) return null; const k = new Kit(); k.s = b.s; return buildTable(k, b.s, tableKind); }), [b, tableKind]), stairs = useMemo(() => owned(b.s, () => { if (!climbs) return null; const k = new Kit(); k.s = b.s; return buildStairs(k, b.s, down); }), [b, climbs, down]);
  useLayoutEffect(() => () => { drop_(pickTable); drop_(stairs); }, [pickTable, stairs]);
  const bench = useMemo(() => owned(b.s, () => { if (!hammers) return null; const k = new Kit(); k.s = b.s; return buildBench(k, b.s, hammerHits, hammerNail, nailX); }), [b, hammers]);
  useLayoutEffect(() => () => drop_(bench), [bench]);
  const smashObj = useMemo(() => owned(b.s, () => { if (!smash) return null; if (!has("cel_look")) return buildSmash(b.s, smash); const k = new Kit(); k.s = b.s; return buildSmashDrawn(k, b.s, smash); }), [b, smash]);
  const rideAsk = person?.ride ?? person2?.ride, rideKind = rideAsk === "cart" && /\bpush(?:es|ed|ing)?\b/i.test(named ?? "") ? "push_cart" : rideAsk;   /* «you push the cart»: lo empuja, no va dentro (Push.ts, 26-12-2026) */ // también el acompañante (24-12-2026): el agente que se muda al cubo
  const crowd = useMemo(() => owned(b.s, () => crowdSpec ? buildCrowd(b.s, crowdSpec, [], crowdMaker(b.s, crowdKind(name, crowdSpec), crowdSpec.split(":")[0], crowdCast, crowdFolk(name, crowdKind(name, crowdSpec), 24)), () => buildSeat(T, seatKind(undefined, name, true))) : null), [b, crowdSpec, name, (crowdCast ?? []).join()]);   // gente que hace lo que dice la frase (22-12-2026)
  const ride = useMemo(() => owned(b.s, (): Ride | null => rideKind ? (has("cel_look") ? celRide(Object.assign(new Kit(), { s: b.s }), rideKind) : null) ?? buildRide(b.s, rideKind) : null), [b, rideKind]);
  // al cambiar de beat dentro de la misma escena, lo del beat anterior se quita del todo (si no, se quedaba congelado a la vista)
  // Cada cosa se quita SOLO cuando cambia ella (24-12-2026): con una limpieza común, al aparecer el público desaparecía el cubo en el que iba metido.
  useLayoutEffect(() => () => drop_(fireworks), [fireworks]);
  useLayoutEffect(() => () => drop_(boom), [boom]);
  useLayoutEffect(() => () => drop_(zap), [zap]);
  useLayoutEffect(() => () => drop_(stream), [stream]);
  useLayoutEffect(() => () => drop_(clones), [clones]);
  useLayoutEffect(() => () => drop_(smashObj), [smashObj]);
  useLayoutEffect(() => () => drop_(ride), [ride]);
  useLayoutEffect(() => () => drop_(stink), [stink]);
  useLayoutEffect(() => () => drop_(breach), [breach]);
  useLayoutEffect(() => () => drop_(dustFx), [dustFx]);
  useLayoutEffect(() => () => drop_(poleObj), [poleObj]);
  useLayoutEffect(() => () => drop_(feetFx), [feetFx]);
  useLayoutEffect(() => () => { crowd?.group.removeFromParent(); crowd?.members?.forEach((m) => m?.root.removeFromParent()); }, [crowd]);
  const signKey = person?.sign ?? "";
  const signObj = useMemo(() => { if (!signKey) return null; const k = new Kit(); k.s = b.s; const g = k.group(0, 0, 0, b.s); g.userData.air = true;
    if (has("cel_look")) {   // CARTÓN PINTADO A MANO (25-12-2026): recortado a tijera, con sus dobleces y la cinta que sujeta el palo
      const tx = signKey.toUpperCase().slice(0, 34), rows = signRows(tx), w = Math.min(1.12, Math.max(0.6, 0.31 + 0.064 * Math.max(...rows.map((q) => q.length)))), h = [0.42, 0.54, 0.66][rows.length - 1], cb = k.group(0, 0.3, 0, g); cb.name = "tablero";
      k.mesh(slab(softShape([[-w / 2, -h / 2 + 0.012, 0.02], [w / 2 - 0.01, -h / 2, 0.03], [w / 2, h / 2 - 0.016, 0.02], [-w / 2 + 0.014, h / 2, 0.03]]), 0.026, 0.006), 0xe3b878, 0, 0, 0, 0.018, cb);
      const board = label(k, rows, w - 0.2, h - 0.08, "#f3d6a2", "#1b1d2e", 0, 0, 0); board.removeFromParent(); board.position.z = 0.0155; cb.add(board); const st = k.cyl(0.017, 0.017, 0.55, 0x8a6a3a, 0, -0.1, -0.03, g); st.name = "palo"; g.userData.way = ["side", -0.1]; return g; }
    const board = label(k, [signKey.toUpperCase().slice(0, 18)], 0.9, 0.5, "#ffffff", "#1d1d22", 0, 0, 0); board.removeFromParent(); board.position.y = 0.3; g.add(board);
    k.box(0.92, 0.52, 0.03, 0x1d1d22, 0, 0.3, -0.02, 0.01, g); k.cyl(0.015, 0.015, 0.55, 0x8a6a3a, 0, -0.1, -0.03, g); return g; }, [b, signKey]);
  const tvObj = useMemo(() => { if (!tv) return null; const k = new Kit(); k.s = b.s; const g = k.group(0, 0, 0, b.s); g.userData.air = true;
    if (has("cel_look")) { tvSet(k, g, tv, has("clean_frame") && !INDOOR.has(toonBase(name))); return g; }   // con su mueble y su programa (TvSet.ts, 25-12-2026)
    k.box(0.5, 0.7, 0.4, 0x5a3a22, 0, 0.35, 0, 0.02, g); k.box(1.0, 0.62, 0.08, 0x1d1d22, 0, 1.05, 0, 0.02, g);
    const scr = label(k, [tv.toUpperCase().slice(0, 22)], 0.9, 0.52, "#2a6ad6", "#ffffff", 0, 0, 0, 0, true); scr.removeFromParent(); scr.position.set(0, 1.05, 0.045); g.add(scr); return g; }, [b, tv, name]);
  useLayoutEffect(() => () => { [signObj, tvObj].forEach((o) => o?.removeFromParent()); }, [signObj, tvObj]);
  // Dos bandos en pantalla (19-12-2026): dos mini protagonistas sobre los hombros, cada uno con su cartel, discutiendo
  const sidesKey = person?.sides ? `${person.sides.left}|${person.sides.right}` : "";
  const sides = useMemo(() => {
    if (!sidesKey) return null;
    const [lt, rt] = sidesKey.split("|");
    return [[lt, "#d6262e"], [rt, "#2a8a4a"]].map(([txt, bg]) => {
      const k = new Kit(); k.s = b.s; const a = buildNarrator(k); if (!a) return null; rimLight(a.root);
      const tag = label(k, [String(txt).toUpperCase().slice(0, 14)], 0.62, 0.2, bg, "#ffffff", 0, 0, 0, 0, true);
      return { a, tag, s0: a.root.scale.x };
    });
  }, [b, sidesKey]);
  useLayoutEffect(() => () => { sides?.forEach((q) => { q?.a.root.removeFromParent(); q?.tag.removeFromParent(); }); }, [sides]);
  const birds = useMemo(() => buildBirds(b.s), [b]);   // pájaros en el cielo (exteriores de día)
  const stepDust = useMemo(() => buildStepDust(b.s), [b]);   // polvo de los pasos
  const motes = useMemo(() => { const m = buildMotes(b.s); OUTSET.add(m.mat); return m; }, [b]);   // fuera del pase de normales (si no, salen como manchas oscuras)   // motas de polvo en la luz (salas oscuras, fiesta, bosque de setas, guarida)
  // Plano en primera persona (19-12-2026, «POV»): brazos del protagonista vistos desde sus ojos, con lo que lleva en la mano
  const pov = useMemo(() => {
    const k = new Kit(); k.s = b.s; const g = k.group(0, 0, 0, b.s); g.visible = false; g.userData.air = true; g.userData.celExtra = true;
    const col = NARRATOR === "rocco" ? [0x22a39a, 0x8e939c, 0x3a3d44] : [0xc8282e, 0xf2b88f, 0xf2b88f];
    const arm = (side: number) => {
      const a = k.group(0.3 * side, -0.55, -0.45, g); a.rotation.set(-1.05, 0, side * 0.16);
      if (has("cel_look")) {   // sus brazos de verdad: antebrazo de una pieza, manga y mano con dedos (25-12-2026: eran dos cilindros y una bola)
        const el = k.group(0, 0, 0, a), long = NARRATOR === "rocco", tube = (pts: [number, number][], c: number) => k.mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 22), c, 0, 0, 0, 0, a); el.rotation.x = Math.PI;
        tube([[0.07, -0.2], [0.082, 0.05], [0.074, 0.25], [0.056, 0.4], [0.054, 0.46]], col[1]); tube(long ? [[0.1, -0.3], [0.104, 0.05], [0.09, 0.3], [0.094, 0.32], [0.094, 0.375], [0.07, 0.38]] : [[0.1, -0.3], [0.108, 0.02], [0.106, 0.12], [0.112, 0.125], [0.112, 0.17], [0.08, 0.175]], col[0]);
        const palm = cartoonHand(k, el, 0.47, col[2], side); palm.scale.setScalar(1.12); return { a, hand: k.group(0, 0.5, 0, a), palm };
      }
      k.cyl(0.072, 0.062, 0.3, col[0], 0, 0.15, 0, a); k.cyl(0.056, 0.05, 0.2, col[1], 0, 0.38, 0, a);
      const hand = k.group(0, 0.5, 0, a); const palm = k.ball(0.07, col[2], 0, 0, 0, hand); palm.scale.set(1, 1.1, 0.85);
      return { a, hand, palm };
    };
    const L = arm(-1), R = arm(1);
    const props = commonProps(k, R.hand, 0.06) as Record<string, THREE.Object3D>;
    return { g, L, R, props };
  }, [b]);
  // hueco 2: el secundario del canal o, si el gráfico lo pide, alguien de la familia o la mascota (18-12-2026)
  const fam2 = who2 && (FAMILY_WHO as readonly string[]).includes(who2) ? who2 : "";
  const bride2 = person2?.hat === "veil";
  const e2 = useMemo(() => { const k = new Kit(); k.s = b.s; const actor = fam2 ? buildCast2(k, fam2, bride2) : buildSecondary(k); if (actor) { rimLight(actor.root); actor.root.userData.shY = shoulderOf(actor.root); } if (actor && fam2 === "cat" && has("cel_look")) actor.root.scale.multiplyScalar(1.3); /* de compañera de escena, algo más grande: a 38 cm no se le veía la cara en el móvil (25-12-2026) */ return actor; }, [b, fam2, bride2]);
  useLayoutEffect(() => { if (!e2) return; b.s.add(e2.root); return () => { e2.root.removeFromParent(); }; }, [b, e2]);
  // caricaturas a los lados de Earl (beat.extras, máx. 2; no con el secundario en plano)
  const exKey = (extras ?? []).slice(0, 2).join(",");
  const ex = useMemo(() => exKey ? exKey.split(",").map((ty) => { const [tp, tc] = ty.split(":"); const k = new Kit(); k.s = b.s; const actor = buildCaricature(k, tp, tc ? parseInt(tc, 16) : undefined); if (actor) rimLight(actor.root); return actor; }) : [], [b, exKey]);
  // acción narrada del beat (Stage3D): boda, detención, juicio… con su gente, sus piezas y sus planos
  const stKind = stage ? stage.spec.split(":")[0] : "";
  const stObj = useMemo(() => stKind && STAGES[stKind] ? buildStage(stKind, { newKit: () => new Kit() as unknown as never, piece: (kd, k, x, z, ry, o) => kitPiece(kd, k, x, z, ry, o), T,
    actor: has("cel_look") ? (k, costume, hold, n, sit, acts) => stageActor(k as unknown as Kit, costume, hold, n, sit, acts, stKind) : undefined },
    { outdoor: !INDOOR.has(toonBase(b.name)), partnerExt: !!person2 && !!STAGES[stKind].roles.partner, partnerProp: stage?.partner }) : null, [b, stKind, stage?.partner, !!person2]);   // eslint-disable-line react-hooks/exhaustive-deps
  const stHidden = useRef<{ key: string; objs: THREE.Object3D[] }>({ key: "", objs: [] });
  // 21-12-2026 (Luis: «aparecen dos personajes uno encima de otro»): figurantes del escenario justo detrás de un personaje principal
  const cwHidden = useRef<{ key: string; objs: THREE.Object3D[]; turned?: THREE.Object3D[]; moved?: [THREE.Object3D, number][] }>({ key: "", objs: [] });
  useLayoutEffect(() => () => { cwHidden.current.objs.forEach((o) => { o.visible = true; }); cwHidden.current.turned?.forEach((o) => { o.rotation.y -= Math.PI; }); cwHidden.current.moved?.forEach(([o, d]) => { o.position.z += d; }); cwHidden.current = { key: "", objs: [] }; }, [b]);
  useLayoutEffect(() => { if (!stObj) return; b.s.add(stObj.root); return () => { stObj.root.removeFromParent(); stHidden.current.objs.forEach((o) => { o.visible = true; }); stHidden.current = { key: "", objs: [] }; }; }, [b, stObj]);
  const fx = useMemo(() => buildParticles(), [b]);   // impact_particles (18-12-2026)
  const atm = useMemo(() => { const a = buildAtmos((m) => OUTSET.add(m)); a.mats.forEach((m) => OUTSET.add(m)); return a; }, [b]);   // clima y hora del día
  const nightKey = useMemo(() => buildNightKey(), [b]);   // luz de cara de noche (22-12-2026)
  useLayoutEffect(() => () => { atm.root.removeFromParent(); atm.stars.removeFromParent(); atm.dome.removeFromParent(); atm.drop(); }, [b, atm]);
  const party = useMemo(() => buildParty(), [b]);   // luces de fiesta
  useLayoutEffect(() => () => { party.root.removeFromParent(); }, [b, party]);
  const dropKey = drop ? `${drop.kind}|${drop.seed}` : "";
  const dropSet = useMemo(() => { if (!drop || insert || !(DROPS as readonly string[]).includes(drop.kind)) return null;
    const w = personWorld(b.name, person?.fx ?? 0.5, person?.size ?? size, 0, shot); const k = new Kit(); k.s = b.s;
    const w2 = person && person2 && has("clean_frame") ? personWorld(b.name, person2.fx, person2.size ?? size, 0, shot) : null, near = w2 && Math.hypot(w2.X - w.X, w2.Z - w.Z) > 0.35 ? [{ X: w2.X, Z: w2.Z }] : [];
    return buildDrop(k, drop.kind, w.X, w.Z, drop.seed, has("cel_look") ? solidNear(b.s, w.X, w.Z) : [], near); }, [b, dropKey]);   // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(() => { if (!dropSet) return; b.s.add(dropSet.g); return () => { dropSet.g.removeFromParent(); }; }, [b, dropSet]);
  useLayoutEffect(() => { b.s.add(fx.root); return () => { fx.root.removeFromParent(); }; }, [b, fx]);
  // Si cambia el reparto sin cambiar el fondo, retirar las mallas previas.
  useLayoutEffect(() => {
    ex.forEach(({root}) => b.s.add(root));
    return () => { ex.forEach(({root}) => root.removeFromParent()); };
  }, [b, ex]);
  const solids = useMemo(() => { b.s.updateMatrixWorld(true); return b.s.children.filter((o) => o.userData.kind && !o.userData.air).map((o) => new THREE.Box3().setFromObject(o)); }, [b]);
  // detalle escondido (ending spot_it, 19-12-2026): el mismo objeto absurdo en un rincón libre de cada escena, apoyado en el suelo
  const eggObj = useMemo(() => {
    if (!egg) return null;
    const room = INDOOR.has(toonBase(b.name)) ? ROOMS[toonBase(b.name)] ?? ROOMS.toon_living : undefined;
    const g = new THREE.Group(); const k = new Kit(); k.s = g as unknown as THREE.Scene;
    try { kitPiece(egg.kind, k, 0, 0, 0, { s: 0.55 }); } catch { return null; }
    g.scale.setScalar(egg.kind === "duck" ? 1 : 0.55); g.updateMatrixWorld(true);
    const sz = new THREE.Box3().setFromObject(g).getSize(new THREE.Vector3());
    const xs = [2.1, -2.1, 1.6, -1.6, 2.6, -2.6, 1.2, -1.2], zs = [-1.4, -2.2, -0.9, -2.8];
    const cand = xs.flatMap((x) => zs.map((z) => [x, z] as const));
    for (let j = 0; j < cand.length; j++) {
      const [x, z0] = cand[(j + egg.seed) % cand.length], z = room ? Math.max(room.z0 + 0.5, z0) : z0;
      if (room && Math.abs(x) > room.hx - 0.4) continue;
      const box = new THREE.Box3(new THREE.Vector3(x - sz.x / 2 - 0.1, 0.02, z - sz.z / 2 - 0.1), new THREE.Vector3(x + sz.x / 2 + 0.1, sz.y + 0.1, z + sz.z / 2 + 0.1));
      if (!solids.some((q) => q.intersectsBox(box))) { g.position.set(x, 0, z); g.rotation.y = (egg.seed % 5 - 2) * 0.35; return g; }
    }
    return null;
  }, [b, egg?.kind, egg?.seed, solids]);   // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(() => { if (!eggObj) return; b.s.add(eggObj); return () => { eggObj.removeFromParent(); }; }, [b, eggObj]);
  // obstáculos en planta para los recorridos (lo colgado y lo enorme no cuenta)
  const obst = useMemo(() => solids.filter((q) => q.min.y < 1.0 && q.max.x - q.min.x < 14 && q.max.z - q.min.z < 14).map((q) => ({ x0: q.min.x, x1: q.max.x, z0: q.min.z, z1: q.max.z })), [solids]);
  const chairKind = seatKind(seatSaid, name), bothSit = [person, person2].every((q) => q?.pose === "sit" || q?.pose === "stand_up" || q?.pose === "sit_down"), chairW = bothSit ? 0.56 : 1;   // el que nombra la frase (o la de antes, en este sitio) o el del sitio (Seats.ts)
  const seat = useMemo(() => buildSeat(T, chairKind, chairW), [b, chairKind, chairW]);
  const seat2 = useMemo(() => buildSeat(T, chairKind, chairW), [b, chairKind, chairW]);   // silla del segundo personaje (22-12-2026)
  const doorHid = useRef<{ k: string; s: THREE.Object3D | null; o: THREE.Object3D[] }>({ k: "", s: null, o: [] });
  const doorObj = useMemo(() => (door === "slide" || door === "swing" || door === "enter" || door === "close" ? buildDoor(T, (door === "enter" || door === "close" ? "swing" : door) as DoorKind, INDOOR.has(toonBase(b.name))) : null), [b, door]);
  useLayoutEffect(() => { b.s.add(seat); b.s.add(seat2); if (doorObj) b.s.add(doorObj.g); return () => { seat.removeFromParent(); seat2.removeFromParent(); doorObj?.g.removeFromParent(); }; }, [b, seat, seat2, doorObj]);
  useLayoutEffect(() => () => { dropGl(rRef.current); rRef.current = null; setHead(sid, null); }, []);
  useLayoutEffect(() => {
    if (!ref.current) return; setCamAngle(ang);
    const btq = move ? (onTwos ? Math.floor(bt * 15 + 1e-4) / 15 : bt) : 0;
    const key = `${phoneKey}|${name}|${person?.prop}|${person2?.prop}|${t}|${shot}|${insert}|${move}|${btq}|${person ? `${person.fx}|${person.pose}|${person.mood}` : ""}|${person2 ? `${person2.fx}|${person2.pose}|${person2.mood}` : ""}|${speaker}|${size}|${exKey}|${weather}|${tod}|${lights}|${door}|${who2 ?? ""}|${drop ? `${drop.kind}|${Math.round(drop.bt * 30)}` : ""}|${burst ? `${burst.kind}|${Math.round(burst.bt * 30)}` : ""}|${stage ? `${stage.spec}|${Math.round(stage.bt * 30)}` : ""}`;
    if (rRef.current && key === last.current) return;
    last.current = key;
    if (!rRef.current) {
      const r = guardGl(new THREE.WebGLRenderer({ canvas: ref.current, antialias: false, alpha: true, preserveDrawingBuffer: true }));
      r.setOpaqueSort(nearFirst as unknown as Parameters<typeof r.setOpaqueSort>[0]);
      r.setSize(W * Qr(), H * Qr(), false); r.setPixelRatio(1); r.setClearColor(0x000000, 0); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; rRef.current = r;
    }
    WEATHER.w = weather && !INDOOR.has(toonBase(b.name)) && !insert ? weather : "";   // la gente de fondo reacciona al tiempo (20-12-2026)
    BEAT.open = speech; BEAT.who = speaker; BEAT.marks = marks ?? []; BEAT.insert = !!insert; VOICE.start = VOICE.now - bt;
    { const F = b.s.userData.fore as { root: THREE.Object3D } | undefined; if (F) F.root.visible = false; hideUpper(b.s); }   // el primer término y lo que cuelga no cuentan para el encuadre: se colocan al final
    const setAt = (u: number) => { BEAT.bt = u; b.ups.forEach((f) => f(t - bt + u)); b.s.updateMatrixWorld(true); }, shotKey = `${(t - bt).toFixed(2)}|${bd.toFixed(2)}|${shot}|${insert ?? ""}|${move ?? ""}`;
    if (has("cel_look") && !insert && b.s.userData.shotKey !== shotKey) { b.s.userData.shotKey = shotKey; const pets = creatures(b.s); setAt(0); holdSpots(pets, false); setAt(Math.min(0.7, bd / 2)); holdSpots(pets, true); holdHeads(b.s.children.filter((o) => (o.userData.kind === "person" || o.userData.kind === "mascot") && !o.userData.going)); }   // dónde está cada uno para decidir el encuadre
    mine();   // en una transición se dibujan dos escenas a la vez y la segunda dejaba puesto lo suyo: la que salía cambiaba de encuadre siete fotogramas antes de irse (26-12-2026)
    if (has("clean_frame")) homeSigns(b.s);
    { const H = b.s.userData.planoHold as { k: string; S: Slide[]; W?: WordFix[]; G?: THREE.Object3D[] } | undefined; if ((H?.S.length || H?.W?.length || H?.G?.length) && !H.k.startsWith(`${shotKey}|`)) { slideAll(H.S, false); putWords(H.W, false); glare(H.G, false); b.s.userData.planoHold = undefined; } }   // los que se juntaron para otro plano vuelven a su sitio
    BEAT.bt = bt; BEAT.bd = bd; b.ups.forEach((u) => u(t));   // el reloj del beat, antes de mover el sitio: en un plano de detalle sin protagonista las luces de la Tierra no se apagaban nunca (24-12-2026)
    e3.root.visible = !!person;
    let pivot: THREE.Vector3 | null = null, sheets: Layers | undefined;
    const pair = person && e2 && person2 ? pairWorld(b.name, person.fx, person2.fx, person.size ?? size, t, shot) : null;   // nunca uno encima del otro
    const exOn = ex.length > 0 && !person2;   // con caricaturas, Earl en el centro y ellas a los lados (como los alemanes de la referencia)
    let lieAt: { X: number; Z: number; sd: number; y?: number } | null = null, lieAt2: { X: number; Z: number; sd: number; y?: number } | null = null;   // quien está tumbado en el suelo: dónde y hacia qué lado tiene los pies
    let bedOn: { X: number; Z: number; w: number; top: number } | null = null; for (const q of tucksOf(b.s)) { q.g.visible = false; q.g.removeFromParent(); }   // quien está metido en la cama
    let w1 = pair ? pair[0] : person ? personWorld(b.name, exOn ? 0.5 : person.fx, person.size ?? size, t, shot) : null; let w2 = pair ? pair[1] : null;
    if (!person && person2 && e2 && !w2) w2 = personWorld(b.name, person2.fx, person2.size ?? size, t, shot);   // el otro solo en plano (llamada de teléfono): se le encuadra como al protagonista (24-12-2026)
    const roomT = INDOOR.has(toonBase(b.name)) ? ROOMS[toonBase(b.name)] ?? ROOMS.toon_living : undefined;
    // puerta del beat: delante del protagonista (en la pared del fondo dentro; a 4,5 m en la calle) y, si anda sin recorrido, va hacia ella
    let doorAt: { X: number; Z: number } | null = null;
    if (doorObj && person && !insert) {
      if (swings(door) && has("cel_look") && !person2) person = { ...person, fx: Math.max(person.fx, 0.68) };   // él a un lado y la puerta entera al otro
      const st = personWorld(b.name, person.fx, person.size ?? size, 0, shot);
      const goes = person.pose === "walk" || person.pose === "run" || !swings(door) || !has("cel_look");
      doorAt = { X: Math.max(-3, Math.min(3, st.X - (swings(door) && has("cel_look") ? DOOR_STAND.x : 0))), Z: roomT ? roomT.z0 + (swings(door) && has("cel_look") ? 0.42 : 0.26) : goes ? st.Z - 4.5 : st.Z - DOOR_STAND.z };   // dentro: pegada a la pared (por delante). Con `open_door` sin andar, en la calle la puerta está a su lado: la mano se quedaba a cuatro metros del pomo (F-09)
      if (!goes && w1 && person.pose === "open_door") w1 = { X: doorAt.X + DOOR_STAND.x, Z: doorAt.Z + DOOR_STAND.z };
      // «enter» (23-12-2026, Luis: «que se le vea entrar en casa»): la puerta del fondo se abre y él entra andando hacia la cámara
      if (door === "enter") { if (!person.path) person = { ...person, pose: person.pose === "run" ? "run" : "walk", path: [[person.fx, doorAt.Z - st.Z + 0.55], [person.fx, 0]] }; }
      else if ((person.pose === "walk" || person.pose === "run") && !person.path) person = { ...person, path: [[person.fx, 0], [person.fx, doorAt.Z - st.Z + (swings(door) && has("cel_look") ? DOOR_STAND.z : roomT ? 0.95 : 0.9)]] };
    }
    const stOn = !!stObj && !!person && !!w1 && !insert;
    const stS = stOn && stage ? stageStep(stage.spec, stage.bt, stage.bd) : null;
    let stSlots: Record<string, { X: number; Z: number }> | null = null, stLid: { X: number; Z: number; y: number } | null = null; const stFit = { sx: 1, fz: 1 }, stIn = new Set<string>();
    if (stObj) stObj.root.visible = stOn;
    if (stOn && stS && w1) {
      const fit = fitStage(stObj!.kind, w1.X, w1.Z, roomT);
      stSlots = placeStage(stObj!, w1.X, w1.Z, fit.sx, fit.fz, stS.step); Object.assign(stFit, fit);
      // lo del escenario que estorba al montaje se oculta mientras dura (nunca atraviesa nada); nunca paredes, suelo ni techo
      const hk = `${w1.X.toFixed(2)}|${w1.Z.toFixed(2)}|${fit.sx}|${fit.fz.toFixed(2)}${stS.step.at && has("clean_frame") ? `|${stS.step.n}` : ""}`;
      if (stHidden.current.key !== hk) {
        stHidden.current.objs.forEach((o) => { o.visible = true; }); stHidden.current = { key: "", objs: [] };
        const clean = has("clean_frame"); if (clean) { const q = cwHidden.current; q.objs.forEach((o) => { o.visible = true; }); q.turned?.forEach((o) => { o.rotation.y -= Math.PI; }); q.moved?.forEach(([o, d]) => { o.position.z += d; }); cwHidden.current = { key: "", objs: [] }; }   // lo que se quitó en el plano anterior, de vuelta antes de decidir: según por dónde empezaba el trozo del vídeo, se escondía una cosa u otra
        const twins = new Map(clean ? stObj!.pieces.filter((q) => ONE_OF.test(q.def[0])).map((q) => [q.def[0], q] as const) : []); stObj!.pieces.forEach((q) => { q.g.visible = true; });
        b.s.updateMatrixWorld(true);
        const boxes = [...stObj!.pieces.map((p) => p.g), ...stObj!.roles.map((r) => r.g)].map((o) => new THREE.Box3().setFromObject(o).expandByScalar(0.12));
        boxes.push(new THREE.Box3(new THREE.Vector3(w1.X - 0.45, 0.05, w1.Z - 0.4), new THREE.Vector3(w1.X + 0.45, 2, w1.Z + 0.4)));
        const objs: THREE.Object3D[] = [];
        for (const o of b.s.children) {
          if (o === stObj!.root || !o.userData.kind && !twins.has(String(o.userData.pieza)) || !o.visible) continue;
          const twin = twins.get(String(o.userData.pieza)); if (twin?.g.visible) { if (twin.def[0] === "goalposts") twin.g.visible = false; else { o.visible = false; objs.push(o); continue; } }   // dos «FINAL BOSS» o dos pantallas de propina, una detrás de otra (27-12-2026): se queda la del número (los postes del estadio, los del sitio, que están donde toca)
          const q = new THREE.Box3().setFromObject(o); if (q.isEmpty() || q.max.x - q.min.x > 6 || q.max.z - q.min.z > 6) continue;
          if (boxes.some((x) => x.intersectsBox(q))) { o.visible = false; objs.push(o); }
        }
        stHidden.current = { key: hk, objs };
      }
      if (pair && stSlots.partner) w2 = stSlots.partner;
    }
    const trav = !stOn && person && (!pair || person.path || person.dir) && !exOn && !insert ? travelWorld(b.name, { ...person, dur: person.dur ?? bd }, person.size ?? size, shot, roomT, obst) : null;
    if (has("clean_frame") && trav && person && named && !trav.toward && b.s.userData.piezas) { const L = b.s.userData.piezas as Piece[], hit = namedPieces(L, named), me = person; if (hit.length) passBy(b.s, hit, L, (q) => travelWorld(b.name, { ...me, dur: me.dur ?? bd, bt: q }, me.size ?? size, shot, roomT, obst), bd); }
    let slide = 0; if (has("clean_frame") && trav?.toward && person?.path && !person.ride) { const P = person.path, end = travelWorld(b.name, { ...person, dur: person.dur ?? bd, bt: 60 }, person.size ?? size, shot, roomT, obst); if (end && Math.abs(P[P.length - 1][0] - P[0][0]) < 0.3) slide = stepIn(siteFolk(b.s), end.X, 2 * P[P.length - 1][0] - 1, [trav.Z0, end.Z]); }
    let hero = person?.take || person?.pose === "fall" ? { ...person, bd: person.bd ?? bd } : person;   // `bd`: la reacción exagerada vuelve a su sitio si el plano da tiempo (Keys.takeTimes)
    if (hero && w1 && has("clean_frame")) {   // quien atraviesa una pared sale despedido LEJOS del agujero, no de vuelta hacia él (28-12-2026)
      const own = hero, X = w1.X, hole = ((b.s.userData.piezas as Piece[] | undefined) ?? []).find((q) => q.kind === "brick_burst"), off = hole ? (hole.box.min.x + hole.box.max.x) / 2 - X : 0, out = (k?: string) => k === "blast" || k === "tumble", away = (k?: string) => Math.sign(off) * (k === "tumble" ? -1 : 1) /* rodando va hacia delante */;
      if (Math.abs(off) > 0.5 && !person2) { if (own.pose === "fall" && !own.side && out(own.spill)) { hero = { ...hero, side: away(own.spill) }; w1 = { X: X + Math.sign(off) * Math.min(Math.abs(off), 1.05), Z: w1.Z }; /* y sale de cerca de él: que se vea por dónde ha entrado */ } if (own.from === "fall" && !own.fromHand && out(own.fromSpill)) hero = { ...hero, fromSide: away(own.fromSpill) }; }
    }
    if (person && trav) {
      w1 = { X: trav.X, Z: trav.Z };
      const done = trav.arrived && !!person.path;
      if (person.pose === "fall" && person.spill === "slide" && person.path && has("clean_frame")) hero = { ...person, bd: person.bd ?? bd, heading: trav.heading };   // «you slide past your gate»: cruza el plano ya tumbado, los pies por delante
      else if (person.pose === "fall" && person.path) {   // inercia: corre, resbala al llegar y patina por el suelo hasta frenar
        const tf = Math.max(0, person.bt - trav.tArrive), slide = done ? 1.1 * (1 - Math.exp(-tf * 4.5)) : 0;
        w1 = { X: trav.X + Math.sin(trav.heading) * slide, Z: trav.Z + Math.cos(trav.heading) * slide };
        if (roomT) w1 = { X: Math.min(roomT.hx - 0.6, Math.max(-roomT.hx + 0.6, w1.X)), Z: Math.min(roomT.z1 - 1.2, Math.max(roomT.z0 + 0.7, w1.Z)) };
        trav.X = w1.X; trav.Z = w1.Z;
        const stop = person.thing ? travelWorld(b.name, { ...person, dur: person.dur ?? bd, bt: 60 }, person.size ?? size, shot, roomT, obst) : null, thingAt = stop ? [stop.X, stop.Z] as [number, number] : undefined;   // lo que va a pisar, ya en el suelo mientras corre
        hero = done ? { ...person, thingAt, pose: "fall", bt: tf, bd: (person.bd ?? bd) - trav.tArrive, heading: trav.heading } : { ...person, thingAt, pose: "run", heading: trav.heading, dist: trav.dist };
      } else {
        hero = { ...person, heading: trav.heading, dist: trav.dist, gaitK: trav.gaitK, left: trav.left, pose: trav.arrived && !person.path ? person.pose : done ? "stand" : person.pose === "run" ? "run" : "walk" };
        if (done) hero = { ...hero, bt: person.bt - trav.tArrive, from: person.pose === "run" ? "run" : "walk", fromMood: undefined };   // al llegar se asienta (settle)
      }
    }
    // el acompañante también puede andar (path en su gráfico): hacia Earl/Rocco, irse al fondo…
    const roomT2 = roomT;
    const trav2 = person2 && pair && (person2.path || person2.dir) && !insert ? travelWorld(b.name, { ...person2, dur: person2.dur ?? bd }, person?.size ?? size, shot, roomT2, obst) : null;
    // dónde va a pararse quien anda, si llega antes del corte: lo que estorbe allí se quita desde el principio del plano, no al llegar (26-12-2026: la vecina desaparecía justo cuando él se ponía a su lado)
    const goalOf = (q: Person3D | null | undefined, tr: { arrived: boolean } | null) => { if (!q?.path || !tr || tr.arrived || !has("cel_look")) return null; const g = travelWorld(b.name, { ...q, dur: q.dur ?? bd, bt: bd }, person?.size ?? size, shot, roomT, obst); return g && (g.arrived || (g.u ?? 0) > 0.93) ? { X: g.X, Z: g.Z } : null; /* casi: el corte lo pilla frenando */ }, goal = goalOf(person, trav), goal2 = goalOf(person2, trav2);
    let mate = person2?.take || person2?.pose === "fall" ? { ...person2, bd: person2.bd ?? bd } : person2;
    if (person2 && trav2) { w2 = { X: trav2.X, Z: trav2.Z }; mate = { ...person2, heading: trav2.heading, dist: trav2.dist, gaitK: trav2.gaitK, left: trav2.left, pose: trav2.arrived && person2.path ? "stand" : person2.pose === "run" ? "run" : "walk", ...(has("clean_frame") && trav2.arrived && person2.path ? { bt: person2.bt - trav2.tArrive, from: person2.pose === "run" ? "run" : "walk" } : {}) }; }   // también él se asienta al llegar: se quedaba de pie en un fotograma
    // 21-12-2026 (Luis: «de repente aparecen dos personajes uno encima de otro»): al andar los dos (`walk`/`path`) los límites de la sala
    // podían llevarlos al MISMO punto (pasillo: los dos acababan en el centro, fundidos). Nunca a menos de PAIR_GAP, anden o no.
    if (w1 && w2 && hero && mate) { const sd = Math.sign(w2.X - w1.X) || 1; hero = { ...hero, pair: sd }; mate = { ...mate, pair: -sd }; }
    if (w1 && w2 && person && person2 && !stOn) [w1, w2] = keepApart(w1, w2, person.fx <= person2.fx, roomT ? roomT.hx - 0.7 : undefined);
    // QUE SE TOQUEN (23-12-2026): abrazo, beso, empujón, puñetazo, dar y coger se hacían a 1 m, cada uno en su sitio, sin llegar al otro.
    // En esas acciones se acercan hasta CONTACT (m entre los dos) durante el gesto y vuelven a su sitio al cambiar de pose.
    let pairEnd: [number, number] | null = null;   // dónde van a quedar los dos cuando acaben de acercarse: el encuadre se decide con eso (26-12-2026: «Baby… who hurt you?» y «you whisper» cambiaban de plano a los 3 fotogramas, según se juntaban)
    if (w1 && w2 && person && person2 && !stOn && !trav && Math.abs(w1.Z - w2.Z) < 0.85) {
      const gap0 = Math.abs(w2.X - w1.X), want = contact(POSE_ALIAS[person.pose] ?? person.pose) ?? contact(POSE_ALIAS[person2.pose] ?? person2.pose);
      if (want && gap0 > want) { const kk = Math.min(1, Math.max(0, person.bt) / 0.3), d = (gap0 - want) * kk * kk * (3 - 2 * kk) / 2, sg = Math.sign(w2.X - w1.X) || 1; pairEnd = [w1.X + sg * (gap0 - want) / 2, w2.X - sg * (gap0 - want) / 2];
        w1 = { X: w1.X + sg * d, Z: w1.Z }; w2 = { X: w2.X - sg * d, Z: w2.Z }; }
    }
    // con toda la ropa puesta mide más de dos metros de ancho: quien va con él se aparta lo que ocupa la bola (25-12-2026: la abuela y la azafata quedaban metidas detrás)
    if (w1 && w2 && (person?.ride === "clothes_big" || person?.ride === "clothes_belt") && !stOn && !insert) { const sg = Math.sign(w2.X - w1.X) || 1, lack = ((who2 ?? "") in PETS ? 1.35 : 1.5) - Math.abs(w2.X - w1.X); if (lack > 0) { w1 = { X: w1.X - sg * lack * 0.35, Z: w1.Z }; w2 = { X: w2.X + sg * lack * 0.65, Z: w2.Z }; } }
    if (w1 && w2 && hero && mate && !insert && !stOn && (hero.pose === "throw" || (hero.pose === "kick" && hero.prop))) { const sg = Math.sign(w2.X - w1.X) || 1, lack = AIM_GAP - Math.abs(w2.X - w1.X); if (lack > 0) { w1 = { X: w1.X - sg * lack * 0.5, Z: w1.Z }; w2 = { X: w2.X + sg * lack * 0.5, Z: w2.Z }; } }   // para tirarle algo se aparta (F-03)
    if (w1 && w2 && hero && mate && !insert && !stOn && hero.pose === "pull" && mate.pose === "pull") { const sg = Math.sign(w2.X - w1.X) || 1, over = Math.abs(w2.X - w1.X) - TUG_GAP; if (over > 0) { w1 = { X: w1.X + sg * over * 0.5, Z: w1.Z }; w2 = { X: w2.X - sg * over * 0.5, Z: w2.Z }; } }   // echados hacia atrás no se llegaban a las manos (F-08)
    if (w1 && w2 && hero && mate) { const g = Math.min(1.25, Math.abs(w2.X - w1.X)); hero = { ...hero, gap: g, sh: e2?.root.userData.shY as number | undefined }; mate = { ...mate, gap: g, sh: e3?.root.userData.shY as number | undefined }; if (hero.pose === "pull" && mate.pose === "pull") { hero = { ...hero, tug: true }; mate = { ...mate, tug: true }; }   // Gestures.DUO: las manos van a donde está el otro
      { const sep0 = Math.abs(w2.X - w1.X), u = hero.pose === "shove" ? hero.bt - SHOVE_AT : hero.pose === "punch" ? hero.bt - JAB_T0 : hero.pose === "throw" ? hero.bt - throwHit(Math.max(0, sep0 - 0.54)) : hero.pose === "kick" && hero.prop ? hero.bt - kickHit(sep0) : -1; if (u > 0 && !insert && (who2 ?? "") in PETS === false) { const X = w2.X + (Math.sign(w2.X - w1.X) || 1) * knockSlide(hero.pose, u); w2 = { X: roomT ? Math.min(roomT.hx - 0.6, Math.max(-roomT.hx + 0.6, X)) : X, Z: w2.Z }; } } }   // el golpe lo echa hacia atrás (Contact.knockSlide)
    BEAT.close = 1;
    let lone = stOn || insert ? null : hero && w1 && !person2 && !trav ? hero : !person && mate && w2 && !trav2 ? mate : null;   // el único personaje del plano, sea quien sea (también su madre)
    if (lone) { const q = nearOne(b.s, POSE_ALIAS[lone.pose] ?? lone.pose, lone.bt); if (q) { BEAT.close = q.close; const add = { pair: q.pair, gap: q.gap, wrap: q.wrap, turn: faceTurn(q.gap * q.pair, 0), ...(q.top ? { top: q.top } : {}), ...(q.sh ? { sh: q.sh } : {}) }; if (lone === hero) hero = { ...hero, ...add }; else mate = { ...lone, ...add }; } }
    // …o de alguien que está en su sitio (Papá Noel en el sofá): el plano empieza con él ya a su lado
    let touched: Touched | null = null;
    if (hero && hero.pose === "pull" && /\bsh(?:ak(?:e|es|ing)|ook)\b/i.test(named ?? "")) { const h: Person3D = { ...hero, pose: "shake" }; if (lone === hero) lone = h; hero = h; }   // «YOU SHAKE HIM» con el gesto de tirar: se sacude
    { const me = lone === hero ? hero : lone ? mate : null, w = lone === hero ? w1 : w2; if (lone && me && w && me.gap === undefined && !ride) touched = touchOne(b.s, POSE_ALIAS[me.pose] ?? me.pose, w, named ?? "", roomT);
      if (touched && me) { const add = { pair: touched.pair, gap: touched.gap, wrap: touched.wrap, dz: touched.dz, dy: touched.dy, ...(touched.dy ? {} : { sh: ((touched.o.userData.shY ??= shoulderOf(touched.o) ?? 0) as number) || undefined }) /* la palmada, a la altura del hombro de quien sea: al padre, que es del sitio, le tapaba la cara */, turn: faceTurn(touched.gap * touched.pair, touched.dz) }, at = { X: touched.X, Z: touched.Z }; if (lone === hero) { hero = { ...me, ...add }; w1 = at; } else { mate = { ...me, ...add }; w2 = at; } }
      const spots = b.s.userData.spots as Spot[] | undefined; spots?.forEach(({ o, feet }) => { const m = (o.userData.roll as THREE.Object3D | undefined) ?? o, z0 = (m.userData.rock0 ??= m.rotation.z) as number, r = touched?.o === o && me ? -touched.pair * rocked(POSE_ALIAS[me.pose] ?? me.pose, me.bt) : 0; if (feet) { m.rotation.x = r * 1.5; m.position.x = r * 0.35; } else m.rotation.z = z0 + r; }); }
    let pushYaw = 0, pushAt: { X: number; Z: number } | null = null; const pusher = ride?.push && !insert ? (person?.ride ? hero : mate ?? person2) : null, pusherAt = person?.ride ? w1 : w2;   // lo que empuja va delante de él: hacia donde anda o, parado, hacia el lado libre
    if (pusher && pusherAt) { const other = person?.ride ? (person2 ? w2 : null) : w1, sd = other ? -(Math.sign(other.X - pusherAt.X) || 1) : pusher.dir ?? (Math.abs(pusher.turn ?? 0) > 0.2 ? Math.sign(pusher.turn!) : pusher.fx > 0.5 ? -1 : 1); pushYaw = pusher.pose === "walk" || pusher.pose === "run" ? pusher.heading ?? sd * Math.PI / 2 : sd * (other ? 0.6 : PUSH_YAW) /* con alguien al lado, más hacia el público: caben los tres sin abrir tanto el plano */; const far = ride!.reach ?? 1; pushAt = { X: pusherAt.X + Math.sin(pushYaw) * far, Z: pusherAt.Z + Math.cos(pushYaw) * far }; }
    if (hero && hero.gap === undefined && SOLO[hero.pose]) hero = { ...hero, pose: SOLO[hero.pose] };   // sin nadie al lado no se choca la mano con el aire
    {
      // Un figurante (de pie o sentado) pegado detrás de Earl o de su acompañante se lee en el móvil como «dos personajes encimados»
      // (sala de juntas, 21-12-2026: el jefe tapaba a dos sentados). Se ocultan mientras el personaje está ahí; se decide una vez por
      // colocación (no por fotograma: sin parpadeos) y mientras alguien anda no se toca nada.
      const pe = pairEnd as [number, number] | null, mains = insert ? [] : stOn ? (has("clean_frame") && stSlots && w1 ? [w1, ...Object.values(stSlots).filter((q) => w1!.Z - q.Z < 1.9)] : []) /* también en una boda o en un juicio: «al lado» de Earl asomaba la coleta de la vecina de detrás (27-12-2026) */ : [trav && !trav.arrived || !w1 ? goal : pe ? { X: pe[0], Z: w1.Z } : w1, person2 && w2 ? (trav2 && !trav2.arrived ? goal2 : pe ? { X: pe[1], Z: w2.Z } : w2) : null, trav && !trav.arrived ? null : pushAt].filter((p): p is { X: number; Z: number } => !!p);   // donde van a quedar: mientras se acercaban, la gente de detrás salía y entraba
      const ck = `${b.name}|${named && steady ? named : ""}|${punch ? 1 : 0}|` + mains.map((p) => `${p.X.toFixed(1)},${p.Z.toFixed(1)}`).join(";");
      if (cwHidden.current.key !== ck && !(trav && !trav.arrived && !goal) && !(trav2 && !trav2.arrived && !goal2)) {
        cwHidden.current.objs.forEach((o) => { if (!stHidden.current.objs.includes(o)) o.visible = true; });
        cwHidden.current.turned?.forEach((o) => { o.rotation.y -= Math.PI; }); cwHidden.current.moved?.forEach(([o, d]) => { o.position.z += d; });
        poseCamera(SIGHT_CAM, camDef(b.name), has("cel_look") ? t - bt : t, size ? fitPerson(b.name, size).dy : 0, shot, INDOOR.has(toonBase(b.name)) ? ROOMS[toonBase(b.name)] ?? ROOMS.toon_living : undefined);
        // lo que nombra el titular no se esconde por estar cerca (la taquilla, la cámara de la tele), salvo que se meta dentro de él
        const said = named && steady ? namedPieces((b.s.userData.piezas as Piece[] | undefined) ?? [], named).filter((q) => !mains.some((m) => q.box.max.x > m.X - 0.32 && q.box.min.x < m.X + 0.32 && q.box.max.z > m.Z - 0.3 && q.box.min.z < m.Z + 0.3)).map((q) => q.obj) : [];
        cwHidden.current = { key: ck, objs: stackedBehind(b.s, mains, { x: SIGHT_CAM.position.x, z: SIGHT_CAM.position.z }).filter((o) => !said.includes(o) && o !== touched?.o && o.parent !== touched?.o) };
        cwHidden.current.objs.forEach((o) => { o.visible = false; }); if (has("cel_look")) cwHidden.current.moved = elbowRoom(b.s, mains, (o) => said.includes(o) || o === touched?.o);
        if (mains.length) { frameCast(SIGHT_CAM, mains, 1.98); SIGHT_CAM.updateMatrixWorld(); const q = headsIn(b.s, SIGHT_CAM, mains, punch ? (mains.length > 1 ? 1.15 : 1.3) : 1); cwHidden.current.turned = q.turn; q.turn.forEach((o) => { o.rotation.y += Math.PI; }); [...q.hide, ...faceless(b.s, SIGHT_CAM)].filter((o) => !said.includes(o)).forEach((o) => { o.visible = false; cwHidden.current.objs.push(o); }); }
      }
    }
    // Relacionarse (18-12-2026): con dos en plano se miran (3/4, la cara sigue de cara al público); el que anda va hacia el otro
    if (hero && w1 && w2 && !(hero.pose === "walk" || hero.pose === "run")) hero = { ...hero, turn: faceTurn(w2.X - w1.X, w2.Z - w1.Z) };
    // puerta: las automáticas se abren al acercarse; la de madera la abre él con la mano al llegar (o con pose open_door)
    if (doorObj) {
      // lo que haya delante de la puerta o donde se abre (la fuente de agua de la oficina, una silla) no está mientras se usa
      { const dk = doorAt && swings(door) && has("cel_look") ? `${doorAt.X.toFixed(2)}|${doorAt.Z.toFixed(2)}` : ""; if (doorHid.current.k !== dk || doorHid.current.s !== b.s) { doorHid.current.o.forEach((o) => { o.visible = true; }); doorHid.current = { k: dk, s: b.s, o: dk && doorAt ? inDoorway(b.s, doorAt.X, doorAt.Z) : [] }; } doorHid.current.o.forEach((o) => { o.visible = false; }); }
      doorObj.g.visible = !!doorAt;
      if (doorAt && hero && w1) {
        doorObj.g.position.set(doorAt.X, 0, doorAt.Z);
        if (door === "enter") doorObj.update(Math.min(1, (person?.bt ?? 0) / 0.35));   // ya se está abriendo cuando empieza el plano
        else if (door === "slide") { doorObj.update((2.3 - Math.hypot(w1.X - doorAt.X, w1.Z - doorAt.Z)) / 0.9); if (trav?.arrived) hero = { ...hero, pose: "stand", turn: Math.PI }; }   // al llegar, de cara a la puerta
        else {
          // alarga la mano medio segundo antes de llegar y la puerta empieza a abrirse justo al llegar
          const t0 = trav ? trav.tArrive - 0.45 : 0, bt0 = (person?.bt ?? 0) - t0, reach = trav ? bt0 >= 0 : hero.pose === "open_door";
          if (trav && reach) hero = { ...hero, pose: "open_door", bt: bt0, turn: Math.PI }; const by = swings(door) && has("cel_look"); if (by && reach) hero = { ...hero, turn: DOOR_TURN };
          if (door === "close") { hero = { ...hero, turn: DOOR_TURN, shut: true }; const bk = (person?.bt ?? 0) - DOOR_SHUT; doorObj.update(doorClosing(person?.bt ?? 0)); if (bk > 0) doorObj.g.rotation.z = 0.004 * Math.exp(-bk * 14) * Math.cos(bk * 70); else doorObj.g.rotation.z = 0; } else doorObj.update(reach ? (by ? (bt0 - DOOR_PULL) / DOOR_S : (bt0 - 0.35) / 0.6) : 0);
        }
      }
    }
    // silla debajo del que se sienta o se levanta (nunca sentado en el aire)
    const sitting = !!hero && (hero.pose === "sit" || hero.pose === "stand_up" || hero.pose === "sit_down") && !insert;
    seat.visible = sitting && !!w1;
    // la silla va DETRÁS de las caderas según hacia dónde mira (antes siempre 0,1 m hacia el fondo: de lado, el respaldo le cortaba el cuerpo)
    if (sitting && w1) { seat.position.set(w1.X - Math.sin(hero?.turn ?? 0) * SEAT_BACK, 0, w1.Z - Math.cos(hero?.turn ?? 0) * SEAT_BACK); seat.rotation.y = hero?.turn ?? 0; }
    // …y debajo del segundo personaje (Luis, 22-12-2026: «sale el hermano sentado sobre el aire»): la silla solo se ponía al protagonista
    const sitting2 = !!mate && !((who2 ?? "") in PETS) && (mate.pose === "sit" || mate.pose === "stand_up" || mate.pose === "sit_down") && !insert;
    seat2.visible = sitting2 && !!w2;
    if (sitting2 && w2) { const ty = mate?.turn ?? 0; seat2.position.set(w2.X - Math.sin(ty) * SEAT_BACK, 0, w2.Z - Math.cos(ty) * SEAT_BACK); seat2.rotation.y = ty; }
    if (stS && hero && w1) {   // el protagonista hace lo que pide el paso (pose, cara y objeto) y mira a su pareja
      const sh = stS.step.hero ?? {}; const ps = stSlots?.partner;
      const falls = has("clean_frame") && hero.pose === "fall" && (sh.pose === "lie" || sh.pose === "fall"), pose1 = falls ? "fall" : sh.pose ?? hero.pose;   // «I fall down»: se cae de verdad, no aparece tumbado
      hero = { ...hero, pose: pose1, ...(pose1 === "fall" ? { spill: hero.spill ?? sh.spill, bd: Math.max(0.4, bd - Math.max(0, bt - stS.sbt)), cover: false } : {}), mood: sh.mood ?? hero.mood, prop: sh.prop ?? hero.prop, bt: stS.sbt, turn: ps ? faceTurn(ps.X - w1.X, ps.Z - w1.Z) : hero.turn, ...(sh.pose === "kiss" && ps ? { pair: Math.sign(ps.X - w1.X) || 1, gap: Math.min(1.25, Math.abs(ps.X - w1.X)) } : {}) };
      if (mate && w2) mate = { ...mate, pose: ["cheer", ...(has("clean_frame") ? ["kiss"] : [])].includes(stS.step.roles?.partner ?? "") ? stS.step.roles!.partner : mate.pose };
      animateStage(stObj!, stS.step, t, stS.sbt, w1);
      if (stS.i === 0) stObj!.pieces.forEach((q) => { const s0 = (q.g.userData.s0 ??= q.g.scale.x) as number; q.g.scale.setScalar(s0 * Math.max(0.001, popScale(stage!.bt))); });   // las piezas aparecen con rebote
    }
    { const go = launch === "go" ? Math.max(0, bt - 0.05) : 0;   // `"launch": "go"`: humo, llamarada y el cohete sube cada vez más rápido
      rocketParts.forEach((o) => { if (o.userData.rocketBody) o.position.y = 14 * go * go + 4 * go + (go > 0 ? 0.04 * Math.sin(t * 60) : 0);
        else if (o.userData.rocketFlame) { o.visible = go > 0; o.scale.set(1, 0.8 + 0.25 * Math.sin(t * 45), 1); }
        else if (o.userData.rocketSmoke) { o.visible = launch === "go"; const u = Math.min(1, 0.35 + bt / 1.2); o.children.forEach((c, j) => { const p0 = c.userData.p0 as THREE.Vector3 | undefined; if (!p0) return; c.position.set(p0.x * (1 + 1.4 * u), p0.y + 0.6 * u * (j % 3), p0.z * (1 + 0.8 * u)); c.scale.setScalar(0.3 + 1.1 * u); }); } }); }
    nyeBalls.forEach((o) => { const u = ball === "drop" ? Math.min(1, Math.max(0, (bt - 0.3) / 2.4)) : ball === "down" ? 1 : 0, e = u * u * (3 - 2 * u);   // `"ball": "drop"`: baja por el mástil
      o.position.y = (o.userData.y0 as number) + ((o.userData.y1 as number) - (o.userData.y0 as number)) * e; });
    if (hero && w1) {
      // mirada viva (19-12-2026): al otro personaje, a lo que cae del cielo
      if (!hero.glance) { if (drop) hero = { ...hero, glance: "up" }; else if (w2 && person2) hero = { ...hero, glance: w2.X > w1.X ? "right" : "left" }; }
      if (hero.take === "eyes_pop" || hero.take === "jaw_drop") hero = { ...hero, mood: hero.mood === "smug" ? "shock" : hero.mood, ...(hero.take === "jaw_drop" && has("clean_frame") && NEAR_FACE.has(String(hero.pose)) ? { pose: "stand" } : {}) /* con la boca hasta el pecho, los brazos caídos: los dedos atravesaban la barbilla */ };
      const moving = hero.pose === "walk" || hero.pose === "run";
      // en un vehículo las piernas no andan: se mueve el vehículo (y queda de 3/4 para que se lea)
      const released = hero.pose === "throw" && hero.bt >= THROW_AT;   // lanzar: coge impulso y suelta; luego el brazo queda estirado
      { const dk = dropSet && drop && !insert ? lastHit(dropSet.step.hits, drop.bt) : -1; if (dk >= 0 && dk < 0.6 && hero.knock === undefined) hero = { ...hero, knock: dk }; }   // cada cosa que le da en la cabeza se la sacude (F-04)
      if (smash && !insert && has("cel_look") && !person2 && hero.pose === "punch" && !hero.prop) hero = { ...hero, swat: hero.fx > 0.5 ? -1 : 1, turn: 0 };   // le da de verdad a lo que se rompe (F-06)
      const kicking = hero.pose === "kick" && !!hero.prop && !insert && !hero.ride;   // chuta lo que lleva: está en el suelo, no en la mano (Contact.ts, 27-12-2026)
      const thr0 = kicking ? { ...hero, prop: undefined, low: true } : hero.pose === "throw" ? { ...hero, pose: released && !has("cel_look") ? "point" : "throw", prop: released ? undefined : hero.prop } : hero;   // 25-12-2026: sigue en `throw` (Gestures.WHOLE.throw): el brazo acaba cruzado y mira a dónde ha ido
      // DAR ES ENTREGAR (30 mejoras, n.º 4): si le da algo a quien tiene al lado y el otro no lleva nada, a los GIVE_AT s el objeto pasa a la
      // mano del otro (antes se quedaba en la suya todo el beat). El que recibe alarga el brazo y luego se lo queda.
      const handing = hero.pose === "give" && !!hero.prop && !!person2 && !person2.prop && !insert;
      // BRINDIS (n.º 9): si los dos llevan bebida y él celebra, alargan los vasos el uno hacia el otro antes de seguir celebrando
      const toast = hero.pose === "cheer" && DRINKS.has(hero.prop ?? "") && !!person2 && DRINKS.has(person2.prop ?? "") && !insert && hero.bt < TOAST_S;
      const thr = toast ? { ...thr0, pose: "give" } : handing && hero.bt >= GIVE_AT ? { ...thr0, prop: undefined, gave: hero.bt - GIVE_AT } : thr0;
      const jet = person?.ride === "jetski", jetTurn = (Math.sin(moving ? (hero.heading ?? 0) : (thr.turn ?? 1)) >= 0 ? 1 : -1) * 1.25;   // moto de agua: de perfil (como la moto) y con las manos en el manillar
      const posed0 = ride?.push && person?.ride && !insert ? { ...thr, prop: undefined, turn: moving ? thr.turn : Math.sign(pushYaw) * PUSH_TURN } : ride && !insert ? { ...thr, pose: jet ? "pull" : moving ? "stand" : thr.pose, prop: jet ? undefined : thr.prop, turn: jet ? jetTurn : moving ? thr.turn : (thr.turn ?? 0) + 0.35 } : thr;
      const posed = crowd?.act === "lift" && !insert ? { ...posed0, pose: "lie" } : posed0;   // en volandas: tumbado sobre las manos de la gente
      // TUMBARSE ES TUMBARSE EN LA CAMA (revisión del 23-12-2026, vídeo del colchón: «I lie down» y Earl se tumbaba en el suelo, delante de
      // la cama, toda la historia). Si se tumba y hay una cama cerca, se tumba encima: cabeza hacia el cabecero, pies hacia la cámara.
      let bedAt = !insert && !crowd && !(trav && !trav.arrived) && (POSE_ALIAS[String(posed.pose)] ?? posed.pose) === "lie" ? nearestBed(b.s, w1, !person2 && (posed.pose === "lie" || posed.pose === "sleep")) : null;
      if (bedAt) w1 = { X: bedAt.x, Z: bedAt.z };
      const abed = !bedAt && !insert && !crowd && !ride && !person2 && !trav && abedSays(named ?? "", true) && ABED_POSES.has(aliasOf(String(posed.pose))) ? nearestBed(b.s, w1) : null; if (abed?.tuck && bedFree(b.s, abed)) { bedAt = abed; w1 = { X: abed.x, Z: abed.z }; }   // «SHE'S STILL IN BED» y estaba de pie, al lado (25-12-2026): se mete en la cama y hace desde allí su gesto
      const surf = crowd?.act === "lift" && !insert && has("clean_frame"), across = (!bedAt || !!bedAt.across) && (crowd?.act !== "lift" || surf), down1 = across && !surf && !bedAt && LYING.has(aliasOf(String(posed.pose))), side1 = w2 && person2 ? Math.sign(w2.X - w1.X) || 1 : 0; setLieAcross(across);   // en el suelo, tumbado de lado a la cámara
      if (bedAt?.across && bedAt.y > 0.2 && has("cel_look") && !w2) lieAt = { X: bedAt.x, Z: bedAt.z, sd: 1, y: bedAt.y };   // a lo largo de una cama o un sofá: el cuadro va a donde está tumbado (26-12-2026: en la cama con forma de coche salía pegado al borde y el resto era pared)
      if (down1 && !insert) { if (side1) w1 = { X: w1.X - 0.35 * side1, Z: w1.Z }; lieAt = { X: w1.X, Z: w1.Z, sd: side1 || ((hero.fx ?? 0.5) > 0.62 ? -1 : 1) }; }   // la cabeza, lejos del otro
      Object.assign(LIE, { across, side: down1 ? lieAt?.sd ?? 0 : bedAt || surf ? 1 : 0, yaw: bedAt || surf ? 0 : 0.26, dx: bedAt ? 0.8 : 0.9, asleep: person?.pose === "sleep" || fxKind === "zzz", bed: bedAt?.tuck ? bedAt.tuck.top + 0.07 : 0 }); if (bedAt?.tuck) { tucked(bedAt.tuck, String(hero.mood), t); bedOn = { X: bedAt.x, Z: bedAt.z, w: bedAt.w ?? 1.7, top: bedAt.tuck.top }; }
      heldOn = false; heldObj = null; heldPair = !!person2; heldEats = person?.pose === "eat" || person?.pose === "drink"; e3.root.userData.heldTrack = true;
      pickAt = null; pickLow = 1;
      if (hero.pose === "grab" && hero.prop && !insert) { const tops = (b.s.userData.tops ??= surfTops(b.s)) as THREE.Box3[]; pickAt = person?.tabled ? new THREE.Vector3(w1.X + TABLE_AT.x, TABLE_AT.y + 0.06, w1.Z + TABLE_AT.z) : nearestTop(tops, w1.X, w1.Z); if (pickAt) pickLow = PICK_TABLE_BEND; else if (has("cel_look")) pickLow = bendFor(e3.root, hero.prop); }
      faceShot = move === "face" && !insert;
      setAsleep(person?.pose === "sleep" || (fxKind === "zzz" && (POSE_ALIAS[String(posed.pose)] ?? posed.pose) === "lie")); const at3 = w1, held3 = heldAs(posed, second, !!(trav && !trav.arrived) || !!pushAt || !!hero.pole), body3 = (dt: number) => { headsBack(e3.root); e3.pose({ ...posed, speaks: !second, ...(second ? { mute: true } : {}), ...held3, ...(dt ? { bt: posed.bt - dt } : {}) }, t - dt, mouth, at3.X, at3.Z); }, trail3 = !!smears && bt >= BACK_S && !insert && !ride && !hero.pole && !TRAIL_OFF.has(aliasOf(String(posed.pose)));
      THING_PTS.length = 0; if (move === "prop" && !insert && !heldEats && person?.prop) for (const q of [0.5, 0.65, 0.8, 0.95]) {   // por dónde pasa la mano en todo el plano: el encuadre se calcula una vez
        body3(btq - q * bd); e3.root.updateMatrixWorld(true); uprightProps(e3.root, t - btq + q * bd); const it = heldObj ?? ownThing(e3.root); if (!it) break; e3.root.updateMatrixWorld(true); seenPoints(it, THING_PTS); const h = headOf(e3.root); if (h) seenPoints(h, THING_PTS); }
      if (cleanShot() && !insert && !move && !hero.pole && !hero.pov && !(trav && !trav.arrived) && !pushAt && !lieAt && !bedAt && !down1) holdMain(e3.root, `${shotKey}|${String(posed.pose)}|${posed.fx}`, (q) => { body3(posed.bt - q); hatPass(e3.root, hero!.hat ?? (hero!.outfit?.kind === "armor" ? "armor" : undefined), q, !!hero!.don); uprightProps(e3.root, t - posed.bt + q); keepReach(e3.root, heldObj ?? ownThing(e3.root), q < 0.1); }, [0.08, Math.min(0.9, 0.6 * bd)]); else freeMain(e3.root);   // con el sombrero que lleva en este plano: medido antes de ponérselo, el cuadro subía 160 px según por qué fotograma empezara cada máquina
      if (trail3) smears!.past(1, e3.root, body3); floorSpot(e3.root, insert ? null : spotKind(posed), posed.bt, body3, dropTime(posed)); body3(0); if (trail3) smears!.here(1); setAsleep(false); setLieAcross(false); LIE.across = false; LIE.bed = 0; faceShot = false; pivot = new THREE.Vector3(w1.X, 1.0, w1.Z);
      if (bedAt) e3.root.position.y += bedAt.y;
      fitSeat(seat, e3.root, undefined, undefined, posed.pose === "stand_up");
      if (ride && person?.ride && !insert) { const c = Math.min(1, bt / 0.5); e3.root.position.y += ride.lift * (ride.climb ? c * c * (3 - 2 * c) : 1); }
      crowd?.setMark(castMark ?? -1, bt);
      if (crowd && !insert) { crowd.update(true, w1.X, w1.Z, moving ? (hero.heading ?? 0) : 0, lapse && crowd.act !== "flee" ? t + LAPSE_X * Math.min(LAPSE_S, Math.max(0, bt)) : t, crowd.act === "flee" ? bt : crowdT ?? bt, w2 ? [{ x: w2.X, z: w2.Z }] : [], !!drop || !!hero.take || ["fall", "scream", "panic", "punch", "throw"].includes(String(hero.pose)) ? bt : -1, crowdView(b.name, size, shot, has("clean_frame") ? t - bt : t, w2 ? [w1, w2] : [w1], has("clean_frame") ? PERSON_M * giantFrame(hero) * (vista ?? 1) : undefined, has("clean_frame") && noCaptions() && !vista && giantK(hero) <= 1)); e3.root.position.y += (crowd.lift + (surf ? 0.05 * Math.abs(Math.sin(t * 5.2)) : 0)) * Math.min(1, (crowdT ?? bt) / 0.4); }
      if (costumes && !insert) e3.root.position.y += costumes.lift(hero.take, hero.bt);   // globos: se lo llevan hacia arriba
      { // FLECHA SOBRE QUIEN SE NOMBRA (30 mejoras, n.º 11; «la casa equivocada»: en «Mom», «Dad», «brother» no se veía a quién se nombraba)
        let ar = b.s.userData.castArrow as THREE.Group | undefined;
        const mem = castMark !== undefined && castMark >= 0 && crowd && !insert ? crowd.members?.[castMark] ?? null : null;
        if (mem && mem.root.visible) {
          if (!ar && has("cel_look")) { ar = nameArrow(); b.s.add(ar); b.s.userData.castArrow = ar; }   // de dibujo: una flecha gorda con su línea (era un cono de videojuego dando vueltas)
          if (!ar) { ar = new THREE.Group(); ar.userData.air = true; const cone = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.3, 4), new THREE.MeshBasicMaterial({ color: 0xffe14a, fog: false, toneMapped: false })); cone.rotation.x = Math.PI; cone.renderOrder = 5; ar.add(cone);
            const rim = new THREE.Mesh(new THREE.ConeGeometry(0.215, 0.37, 4), new THREE.MeshBasicMaterial({ color: 0x1d1d22, side: THREE.BackSide, fog: false })); rim.rotation.x = Math.PI; ar.add(rim); b.s.add(ar); b.s.userData.castArrow = ar; }
          const hw = headWorld(mem.root), hop = Math.abs(Math.sin(t * 6)); if (hw) { ar.position.set(hw.x, hw.y + 0.3 + 0.07 * hop, hw.z); ar.rotation.y = ar.userData.flat ? 0 : t * 2.5; if (ar.userData.flat) { const sq = Math.max(0, 1 - hop / 0.35) * 0.16; ar.scale.set(1 + sq, 1 - sq, 1); } ar.visible = true; } else ar.visible = false;
        } else if (ar) ar.visible = false; }
      const fly = !insert ? hero.fly : undefined;   // vuela con los sopladores (22-12-2026)
      if (fly) e3.root.position.y += flyLift(fly, hero.bt, t);
      { const [tz, tx] = flyTilt(fly, hero.bt, t); e3.root.rotation.z = tz; e3.root.rotation.x = tx; }
      jets?.update(!!fly && hero.outfit?.kind === "armor", fly, hero.bt, t);   // el superhéroe vuela sin sopladores: con su capa (24-12-2026)
      if (person?.ride) ride?.update(!insert, w1.X, w1.Z, ride.push ? pushYaw : rideKind === "clothes_car" || rideKind === "car" ? CAR_YAW : rideKind === "jetski" ? (posed.turn ?? 0) : moving ? (hero.heading ?? 0) : (posed.turn ?? 0), hero.dist ?? t * (moving ? 3 : 0), t, moving);
      const dusty = has("clean_frame") && trav && person && !person.ride ? { ...person, dist: trav.dist } : null;   // el polvo, donde y cuando pisa (Cartoon.buildStepDust)
      stepDust.update(!insert && (!ride || !!ride.push) && (moving || !!dusty && trav!.arrived), w1.X, w1.Z, trav?.heading ?? hero.heading ?? Math.PI / 2, (dusty ?? hero).pose === "run", t, dusty ? { c: cycleOf(dusty, t, dusty.pose === "run", stepOf(dusty)), K: (dusty.pose === "run" ? RUN_K : WALK_K) * (trav!.gaitK ?? 1), v: trav!.v ?? 1, after: trav!.arrived ? person!.bt - trav!.tArrive : 0, stomp: ((dusty as { mood0?: string }).mood0 ?? dusty.mood) === "angry" } : undefined);
      speed?.update(!insert && (!ride || !!ride.push) && hero.pose === "run", w1.X, w1.Z, hero.heading ?? Math.PI / 2, hero.bt, t);
      const pu = hero.poof ?? (stS && stS.def === STAGES.powerup && stS.step.n === "transform" ? stS.sbt : -1);
      poof.update(!insert && pu >= 0, w1.X, w1.Z, pu);
      stairs?.update(!insert && hero.pose === "climb", w1.X, w1.Z); if (pickTable) pickTable.update(!insert, w1.X, w1.Z);
      bench?.update(!insert && hero.pose === "hammer" && !person2 && !stOn && hero.turn === undefined, w1.X, w1.Z, hero.bt);
      smashObj?.update(!insert, w1.X + (hero.fx > 0.5 ? -1 : 1) * (has("cel_look") ? 0.64 : 0.85), w1.Z - 0.1, bt);   // más cerca: la mesita salía cortada por el borde (F-06)
      if (tvObj) { tvObj.visible = !insert; const far = has("cel_look") ? 0.9 : 1.1; if (has("cel_look")) tvObj.scale.setScalar(0.94); tvObj.position.set(w1.X + (hero.fx > 0.5 ? -far : far) * (smashObj ? -1 : 1), 0, w1.Z - (has("cel_look") ? 0.72 : 0.4)); tvObj.rotation.y = (hero.fx > 0.5 ? 1 : -1) * (smashObj ? -0.35 : 0.35); }
      setTakeNear(!!person2);
      takePass(e3.root, hero.take, hero.bt, t, hero.bd);   // reacciones extremas y aplastado
      bellyPass(e3.root, insert ? undefined : hero.belly, hero.bt, t, hero.pose);   // tripa que se hincha a tragos (Belly.ts)
      if (hero.scale && !insert) {   // GIGANTE (23-12-2026, Earl y las 47 galletas): «scale» = cuántas veces su tamaño; con take «grow» crece en 1,1 s con rebote
        e3.root.scale.multiplyScalar(giantK(hero)); }
      if (hero.up && !insert) e3.root.position.y += hero.up;
      bodyLights(e3.root, !insert && !!hero.lights, hero.bt, t);   // las luces de Navidad que le cuelgan los vecinos
      if (poleObj) { poleObj.visible = !insert && !!hero.pole; if (hero.pole && !insert) {   // VUELTAS A LA FAROLA (24-12-2026): agarrado con los brazos arriba, el cuerpo en horizontal gira alrededor como un ventilador
        const a = t * 7.5, px = w1.X, pz = w1.Z - POLE_R; poleObj.position.set(px, 0, pz);
        e3.root.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI - a).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -Math.PI / 2 + 0.12 * Math.sin(a * 2)));
        e3.root.position.set(px, 1.2 + 0.1 * Math.sin(t * 15), pz).sub(new THREE.Vector3(0, POLE_GRIP[0], POLE_GRIP[1]).multiplyScalar(e3.root.scale.x).applyQuaternion(e3.root.quaternion)); } }
      uprightProps(e3.root, t);   // lo que lleva en la mano no se vuelca al mover el brazo
      if (ride && person?.ride && !insert && has("cel_look")) { const gr = ride.grab ?? RIM[person.ride]; if (gr) gripRide(e3.root, ride, gr, aliasOf(String(posed.pose)), t, posed.prop ? (propInLeft(posed.pose, false, posed.prop) ? "l" : "r") : undefined); }   // agarrado al manillar, al volante o al borde (Rides.ts)
      hatPass(e3.root, insert ? undefined : hero.hat ?? (hero.outfit?.kind === "armor" ? "armor" : undefined), hero.bt, !!hero.don);   // con la armadura, su casco de caja   // sombrero o gafas
      const hw = headWorld(e3.root);
      const solo = !insert && !(stS && stS.step.shot === "detail" && stS.step.focus);   // en el plano de detalle de una acción manda otro: los signos de su cabeza (sudor, «!!», corazones) quedaban flotando delante
      dizzy.update(solo && dizzyOn(String(hero.pose), hero.take, hero.bt, String(hero.mood ?? ""), fxKind === "zzz"), hw, t);
      ema.update(!solo || (hero.pose === "fall" && has("clean_frame") && spillPhase(hero) !== "before") /* con el grito y el batacazo ya se entiende, y el «!» se quedaba flotando encima del cuerpo */ || hero.take === "soul" || hero.mark === false /* `mark: false`: sin el signo, que tapaba la cara del vecino de al lado (26-12-2026) */ ? undefined : String(hero.mood), hw, hero.bt, hero.gap !== undefined && !person2 ? -(hero.pair ?? 1) : saidSide ? -saidSide : person2 ? (hero.fx > 0.5 ? 1 : -1) : showSide || signSide(String(hero.pose), hero.fx));   // con alguien al lado, el signo sale por fuera: entre los dos le tapaba la cara al otro
      { const own = has("clean_frame") && hero.pose === "fall" ? 99 : FALL_AT;   // el polvo, la onda y la grieta de una caída los lleva el que se cae (SpillFx.ts)
        crack.update(!insert, w1.X, w1.Z, crackAt(String(hero.pose), hero.take, hero.bt, own)); shock.update(w1.X, w1.Z, insert ? -1 : crackAt(String(hero.pose), hero.take, hero.bt, own)); }
      think?.update(!solo ? null : hw, hero.bt, hero.fx > 0.5 ? -1 : 1);
      sweat.update(solo && sweatOn(String(hero.pose), String(hero.mood)), hw, t);
      boom?.update(!insert, w1.X, w1.Z, hero.fx > 0.5 ? -1 : 1, bt);
      zap?.update(!insert, w1.X, w1.Z, t);
      stream?.update(solo, hw, t, (person?.fx ?? 0.5) > 0.56 ? -1 : 1);
      stink?.update(!insert, w1.X, w1.Z, t);
      feetFx?.update(!insert, w1.X, w1.Z, t, hero.heading ?? 0, solesOf(e3.root), moving ? (hero.pose === "run" ? RUN_MS : WALK_MS) : 0);
      const soulAt = soulOf(hero); soul?.update(!insert && hero.take === "soul" && soulAt >= 0, soulAt, t, bedOn && has("clean_frame") ? -0.72 : hero.pose === "lie" || !w1 ? 0 : hero.pose === "fall" && has("clean_frame") ? spillSpot(hero) * e3.root.scale.x : soulSide(hero, w1, person2 ? w2 : null), bedOn && has("clean_frame") ? 0.86 : undefined);   // en la cama sale por arriba y se queda a su lado: encima de su cara parecían dos (27-12-2026)
      costumes?.update(insert ? undefined : hero.take, hero.bt, t, hero.pose === "lie");
      clones?.update(!insert, bt);
      fireworks?.update(!insert, w1.X, w1.Z, bt);
      { const far = hero.fx > 0.5 ? -1 : 1, at2 = !!(w2 && person2), dir = at2 ? Math.sign(w2!.X - w1.X || 1) : far, from = new THREE.Vector3(w1.X + 0.34 * dir, 1.62, w1.Z + 0.12), to = at2 ? new THREE.Vector3(w2!.X - 0.2 * dir, 1.42, w2!.Z + 0.16) : new THREE.Vector3(w1.X + 3 * far, 0.2, w1.Z - 2.5);
        const ap = hero.pose === "throw" && !insert ? throwArc(from, to, hero.bt, undefined, at2) : null; thrown.g.visible = !!ap;
        const kf = hero.pose === "kick" && !!hero.prop && !insert && !hero.ride ? kickFly(w1.X, w1.Z, at2 ? w2! : null, dir, hero.bt) : null;
        const jab = hero.pose === "punch" && at2 && !insert ? jabHit(hero.bt, 2) : -1;   // uno de cada dos puñetazos, justo cuando llega (Gestures.jab)
        pow.update(ap && at2 ? to.clone().add(new THREE.Vector3(0, 0.05, 0.3)) : kf && kf.at ? kf.at.clone().add(new THREE.Vector3(0, 0.05, 0.3)) : jab >= 0 ? new THREE.Vector3(w2!.X - 0.24 * dir, 1.5, w2!.Z + 0.34) : null, ap ? hero.bt - throwHit(Math.abs(to.x - from.x)) : kf && kf.at ? kf.hit : jab);
        if (ap) { const spin = Math.min(hero.bt, throwHit(Math.abs(to.x - from.x)) + 0.45); thrown.g.position.copy(ap); thrown.g.rotation.set(spin * 14, spin * 9, 0); Object.entries(thrown.props).forEach(([kk, o]) => { o.visible = kk === (hero!.prop ?? "ball"); }); 
          let q = e3.root.userData.throwK as Record<string, number> | undefined; if (!q) q = e3.root.userData.throwK = {}; const nm = hero.prop ?? "ball"; if (!q[nm]) { let sc = 0; e3.root.traverse((o) => { if (!sc && o.userData.propName === nm) sc = o.getWorldScale(new THREE.Vector3()).x; }); q[nm] = sc ? sc / (thrown.props[nm]?.scale.x || 1.7) : 0.7; } thrown.g.scale.setScalar(q[nm]); }   // en el aire mide lo mismo que en la mano (salía al doble)
        if (kf) { thrown.g.visible = true; thrown.g.position.copy(kf.pos); thrown.g.rotation.set(-kf.roll * 9, 0, -dir * kf.roll * 6); const nm = hero.prop!; Object.entries(thrown.props).forEach(([kk, o]) => { o.visible = kk === nm; });
          let q = e3.root.userData.throwK as Record<string, number> | undefined; if (!q) q = e3.root.userData.throwK = {}; if (!q[nm]) { let sc = 0; e3.root.traverse((o) => { if (!sc && o.userData.propName === nm) sc = o.getWorldScale(new THREE.Vector3()).x; }); q[nm] = sc ? sc / (thrown.props[nm]?.scale.x || 1.7) : 0.7; } thrown.g.scale.setScalar(q[nm]); } }
      const ju = hero.pose === "jump" ? (hero.bt % 1) : -1, air = ju > 0.18 && ju < 0.78 ? (() => { const a = (ju - 0.18) / 0.6; return 4 * a * (1 - a) * JUMP_H; })() : 0;
      const arms = e3.root.userData.arms as [ArmQ, ArmQ] | undefined, hd = headOf(e3.root), stick = signObj?.getObjectByName("palo"), signBoth = !!signObj && has("cel_look") && !insert && !SIGN_NOT_HELD.has(aliasOf(String(hero.pose))) && !hero.prop && !ride && !!arms?.[0]?.sh && !!arms[1]?.sh && !!hd; if (stick) stick.visible = !signBoth;
      if (signObj && signBoth) { signObj.visible = true; signObj.scale.setScalar(w2 ? 0.86 : 1); signObj.children.slice(0, 1).forEach((ch) => { ch.position.x = 0; }); holdBoth(signObj, arms!, hd!, [-0.1, 0, 0], t, 0, 0.035 * Math.sin(t * 2.5)); }   // con las dos manos delante del pecho: en alto y a un lado se cortaba con el borde («MISTER WHISKERS», 25-12-2026)
      cartoonPass(e3.root, hero, t, rigFor, air); thingsTrue(e3.root); HG.leadBeams(e3.root, ["walk", "run"].includes(aliasOf(String(posed.pose))), t);   // manos con forma, estirones e inercia (Cartoon.ts)
      if (signObj) {   // cartel en la mano más alta
        let hy = -1; const hp = new THREE.Vector3(w1.X + 0.35, 1.6, w1.Z);
        e3.root.updateMatrixWorld(true); e3.root.traverse((o) => { if (o.userData.handRig) { const q = o.getWorldPosition(new THREE.Vector3()); const qy = q.y + (q.x >= w1!.X ? 0.4 : 0); if (qy > hy) { hy = qy; hp.copy(q); }   // con los dos brazos en alto, siempre en la misma mano (24-12-2026: el cartel saltaba de lado y se cortaba)
          } });
        if (!signBoth) {
        signObj.visible = !insert; signObj.position.set(hp.x, hp.y + 0.3, hp.z + 0.05); signObj.rotation.set(0, 0, 0.06 * Math.sin(t * 2.5)); signObj.scale.setScalar(1);
        // el tablero nunca detrás de la cabeza (revisión del 23-12-2026, «MISTER WHISKERS»: con la mano baja el cartel quedaba a la altura
        // de la cabeza y se leía «ISKERS»): se desplaza hacia fuera lo que haga falta; el palo sigue en la mano, sujeto por un lado
        { const side = hp.x >= w1.X ? 1 : -1, need = Math.min(0.45, Math.max(0, SIGN_CLEAR - Math.abs(hp.x - w1.X)));
          signObj.children.slice(0, has("cel_look") ? 1 : 2).forEach((ch) => { ch.position.x = side * need; }); } }
      }
    } else { stepDust.update(false, 0, 0, 0, false, t); costumes?.update(undefined, 0, t); clones?.update(false, 0); think?.update(null, 0, 1); sweat.update(false, null, t); boom?.update(false, 0, 0, 1, 0); zap?.update(false, 0, 0, t); stream?.update(false, null, t); stink?.update(false, 0, 0, t); feetFx?.update(false, 0, 0, t); shock.update(0, 0, -1); soul?.update(false, 0, t); dizzy.update(false, null, t); ema.update(undefined, null, 0, 1); pow.update(null, -1); crack.update(false, 0, 0, -1); fireworks?.update(false, 0, 0, 0); thrown.g.visible = false; ride?.update(false, 0, 0, 0, 0); crowd?.update(false, 0, 0, 0, t, 0, []); speed?.update(false, 0, 0, 0, 0, t); poof.update(false, 0, 0, -1); smashObj?.update(false, 0, 0, 0); if (signObj) signObj.visible = false; if (tvObj) tvObj.visible = false; }
    sides?.forEach((q, i) => {
      if (!q) return; const on = !!(hero?.sides && w1 && !insert && !hero.pov); q.a.root.visible = on; q.tag.visible = on; if (!on) return;
      const side = i ? 1 : -1, talk = hero!.sides!.talk === (i ? "right" : "left"), X = w1!.X + side * 0.62, Z = w1!.Z + 0.12;
      const mp: Person3D = { fx: 0.5, pose: talk ? (Math.floor(t * 1.3 + i) % 2 ? "point" : "plead") : "cross_arms", mood: talk ? (i ? "smug" : "angry") : "bored", bt: hero!.bt, from: "stand", turn: -side * 0.55, glance: i ? "left" : "right" };
      q.a.pose(mp, t, talk ? mouth : 0, X, Z + 0.25); q.a.root.scale.setScalar(q.s0 * 0.36 * (talk ? 1.08 : 1));
      const hover = 1.18 + 0.04 * Math.sin(t * 3 + i * 2); q.a.root.position.y = hover;
      q.tag.position.set(X, hover - 0.12, Z + 0.45); q.tag.rotation.set(0, 0, 0);
    });
    { // la gente del sitio mira al protagonista cuando hace algo gordo (19-12-2026)
      ALARM.bt = fxKind === "chirp" ? bt : 99; BEAT.bt = bt; { const bw = w1 ?? w2; BEAT.on = !!bw && !insert; BEAT.skew = bw && has("cel_look") ? lookSkew(b.name, shot) : 0; BEAT.two = w1 && w2 && person2 ? w2.X : null; if (bw) { BEAT.x = bw.X; BEAT.z = bw.Z; } BEAT.mouth = w1 && !insert ? mouthOf(e3.root) : null; b.ups.forEach((u) => { if ((u as { near?: boolean }).near) u(t); }); }
      const gagBig = !!hero && (!!hero.take || ["boom", "zap", "clones", "fireworks", "stink"].includes(String(fxKind)) || !!smash);   // los gags también hacen girarse a la gente (19-12-2026)
      const big = !!hero && !insert && (gagBig || ["fall", "dance", "jump", "cheer", "scared"].includes(String(hero.pose)) || ["shock", "angry", "scared", "evil", "love"].includes(String(hero.mood)) || !!drop);
      if (!person && w2 && person2 && crowd && !insert) crowd.update(true, w2.X, w2.Z, 0, t, crowdT ?? bt, [{ x: w2.X, z: w2.Z }], -1, crowdView(b.name, size, shot, has("clean_frame") ? t - bt : t, [w2], has("clean_frame") ? PERSON_M * (vista ?? 1) : undefined, has("clean_frame") && noCaptions() && !vista));   // grupo alrededor del secundario cuando el protagonista no sale
      { const aw = w1 ?? w2; dustFx?.update(!insert && !!aw, aw?.X ?? 0, aw?.Z ?? 0, t);
        if (breach) { const ms = (crowd?.members ?? []).filter((m) => m && m.root.visible) as { root: THREE.Object3D }[];
          breach.update(!insert && !!w1, ms.slice(0, 5).map((m) => m.root), w1?.X ?? 0, w1?.Z ?? 0, fxKind === "breached" ? 9 : bt, (roomT as { h?: number } | undefined)?.h ?? 3.2); } }
      CROWD.act = crowd && !insert ? ({ vote: "sit_around", offer: "stare", flee: "panic" } as Record<string, string>)[crowd.act] ?? crowd.act : "";   // la gente del escenario también hace lo que dice la frase (22-12-2026)
      CROWD.on = (big || !!CROWD.act) && !!w1; CROWD.x = w1?.X ?? 0; CROWD.z = w1?.Z ?? 0; CROWD.since = t - (hero?.bt ?? 0);
      CROWD.stink = !!hero && !insert && fxKind === "stink";   // con peste la gente se aparta tapándose la nariz (21-12-2026)
      CROWD.strong = !CROWD.stink && !!hero && (hero.pose === "fall" || hero.mood === "shock" || !!drop || fxKind === "boom" || fxKind === "zap" || !!smash);
      if (CROWD.on) b.ups.forEach((u) => { if ((u as CrowdUp).crowd) u(t); });
    }
    ex.forEach((c, i) => {   // a ±0,95 m de Earl y un poco por detrás; se esconde si choca con algo del escenario
      c.root.visible = false; if (!exOn || !w1 || insert) return;
      const side = ex.length === 1 ? 1 : i ? 1 : -1, X = w1.X + side * 0.95, Z = w1.Z - 0.35;
      const box = new THREE.Box3(new THREE.Vector3(X - 0.5, 0.05, Z - 0.45), new THREE.Vector3(X + 0.5, 2.0, Z + 0.45));
      if (solids.some((q) => q.intersectsBox(box))) return;
      c.pose(t, X, Z, side, i * 1.7); c.root.visible = true;
    });
    if (e2) e2.root.visible = !!person2;
    if (e2 && person2 && w2) {   // el secundario: mismo suelo, misma escala; la cámara mira al punto medio entre los dos
      let m2 = mate ?? person2;
      // A QUIEN LE DAN, LE MUEVE (27-12-2026, F-02): aunque el guion le tenga de pie, hablando o señalando, cuando le llega el puñetazo, el empujón, lo
      // que le tiran o lo que le chutan da el respingo; hasta ese momento sigue con lo suyo
      if (hero && w1 && !insert && STRUCK_FROM.has(POSE_ALIAS[m2.pose] ?? m2.pose)) { const sep = Math.abs(w2.X - w1.X), at = hero.pose === "throw" ? throwHit(Math.max(0, sep - 0.54)) : hero.pose === "kick" && hero.prop ? kickHit(sep) : hero.gap !== undefined && hero.pose === "punch" ? JAB_T0 : hero.gap !== undefined && hero.pose === "shove" ? SHOVE_AT : -1;
        if (at >= 0 && hero.bt >= at) m2 = { ...m2, pose: "recoil", mood: hero.pose === "shove" ? "shock" : "scared", from: m2.pose, bt: hero.bt - at, knock: hero.pose === "punch" ? jabHit(hero.bt) : hero.bt - at }; }
      if (hero?.pose === "throw" && w1 && HIT_BACK.has(POSE_ALIAS[m2.pose] ?? m2.pose)) { const hit = throwHit(Math.max(0, Math.abs(w2.X - w1.X) - 0.54)), u = hero.bt - hit; m2 = u < 0 ? { ...m2, pose: "stand", from: undefined, bt: hero.bt } : { ...m2, bt: u, from: "stand" }; }   // se protege (o cae) cuando le da, no antes
      if (hero && hero.gap !== undefined && (hero.pose === "punch" || hero.pose === "shove") && HIT_BACK.has(POSE_ALIAS[m2.pose] ?? m2.pose)) {   // el puñetazo y el empujón también: reacciona cuando le llega, y cada golpe le sacude la cabeza
        const u = hero.bt - (hero.pose === "punch" ? JAB_T0 : SHOVE_AT), kn = hero.pose === "punch" ? jabHit(hero.bt) : u; m2 = u < 0 ? { ...m2, pose: "stand", from: undefined, bt: hero.bt } : { ...m2, bt: u, from: "stand", knock: kn }; }
      const p2a = w1 && !(m2.pose === "walk" || m2.pose === "run") ? { ...m2, turn: faceTurn(w1.X - w2.X, w1.Z - w2.Z), glance: m2.glance ?? (w1.X > w2.X ? "right" : "left") } : m2;
      const takes = !!hero && hero.pose === "give" && !!hero.prop && !m2.prop && !insert;   // le están dando algo: lo recibe
      const toast2 = !!hero && hero.pose === "cheer" && DRINKS.has(hero.prop ?? "") && DRINKS.has(m2.prop ?? "") && !insert && hero.bt < TOAST_S;
      const p2 = toast2 ? { ...p2a, pose: "give" } : takes ? { ...p2a, pose: hero!.bt < GIVE_AT + GIVE_HOLD ? "give" : "talk", prop: hero!.bt >= GIVE_AT ? hero!.prop : undefined } : ride?.push && !person?.ride && person2?.ride && p2a.pose !== "walk" && p2a.pose !== "run" ? { ...p2a, prop: undefined, turn: Math.sign(pushYaw) * PUSH_TURN } : p2a;
      const lying2 = !insert && LYING.has(aliasOf(String(p2.pose))), abed2 = !lying2 && !w1 && !insert && !trav2 && !crowd && abedSays(named ?? "", false) && ABED_POSES.has(aliasOf(String(p2.pose))), near2 = lying2 || abed2 ? nearestBed(b.s, w2, false) : null, bed2 = near2 && (lying2 || near2.tuck && bedFree(b.s, near2)) ? near2 : null, down2 = lying2 && !bed2;
      if (bed2?.tuck) { if (!w1) bedOn = { X: bed2.x, Z: bed2.z, w: bed2.w ?? 1.7, top: bed2.tuck.top }; w2 = { X: bed2.x, Z: bed2.z }; tucked(bed2.tuck, String(p2.mood), t); setAsleep(p2.pose === "sleep" || fxKind === "zzz"); Object.assign(LIE, { across: false, bed: bed2.tuck.top + 0.07, asleep: p2.pose === "sleep" || fxKind === "zzz" }); }
        // el otro también se tumba atravesado y con la cara al público (antes, un bulto visto desde los pies): delante de él y con la cabeza hacia fuera
      if (down2) { const s2 = w1 ? Math.sign(w2.X - w1.X) || 1 : 0; if (w1) w2 = { X: w1.X + 0.8 * s2, Z: w1.Z + 0.62 }; lieAt2 = { X: w2.X, Z: w2.Z, sd: s2 ? -s2 : 1 }; setLieAcross(true); setAsleep(p2.pose === "sleep" || fxKind === "zzz"); Object.assign(LIE, { across: true, side: lieAt2.sd, yaw: 0.2, dx: 0.9, asleep: p2.pose === "sleep" || fxKind === "zzz" }); }
      const at2 = w2, held2 = heldAs(p2 as Person3D, !second, !!(trav2 && !trav2.arrived)), body2 = (dt: number) => { headsBack(e2.root); e2.pose({ ...p2, speaks: second, ...(second ? {} : { mute: true }), ...held2, ...(dt ? { bt: p2.bt - dt } : {}) }, t - dt, mouth2, at2.X, at2.Z); }, trail2 = !!smears && bt >= BACK_S && !insert && !person2?.ride && !TRAIL_OFF.has(aliasOf(String(p2.pose)));
      if (cleanShot() && !insert && !move && !(trav2 && !trav2.arrived) && !lying2 && !bed2 && !down2) holdMain(e2.root, `${shotKey}|${String(p2.pose)}|${p2.fx}`, (q) => { body2(p2.bt - q); hatPass(e2.root, p2.hat, q); uprightProps(e2.root, t - p2.bt + q); keepReach(e2.root, ownThing(e2.root), q < 0.1); }, [0.08, Math.min(0.9, 0.6 * bd)]); else freeMain(e2.root);
      if (trail2) smears!.past(2, e2.root, body2); floorSpot(e2.root, insert ? null : spotKind(p2), p2.bt, body2, dropTime(p2)); body2(0); if (trail2) smears!.here(2); if (lying2 || bed2) { setLieAcross(false); setAsleep(false); LIE.across = false; LIE.bed = 0; } cartoonPass(e2.root, p2, t, rigFor); takePass(e2.root, p2.take, p2.bt, t, bd); bellyPass(e2.root, insert ? undefined : p2.belly, p2.bt, t, p2.pose); hatPass(e2.root, insert ? undefined : p2.hat, p2.bt); uprightProps(e2.root, t); HG.leadBeams(e2.root, ["walk", "run"].includes(aliasOf(String(p2.pose))), t);
      e2.root.rotation.z = hero?.pose === "shake" && hero.gap !== undefined && w1 && !insert ? -(Math.sign(w2.X - w1.X) || 1) * rocked("shake", hero.bt) : 0;   // le sacuden (24-12-2026)
      if (!person?.ride && person2?.ride) { const go = p2.pose === "walk" || p2.pose === "run"; ride?.update(!insert, w2.X, w2.Z, ride.push ? pushYaw : p2.turn ?? 0, p2.dist ?? (ride?.push && go ? t * 1.3 : 0), t, go); if (ride && !insert) e2.root.position.y += ride.lift; if (ride?.push && ride.grab && !insert && has("cel_look")) gripRide(e2.root, ride, ride.grab, aliasOf(String(p2.pose)), t, undefined); }
      fitSeat(seat2, e2.root, undefined, undefined, p2.pose === "stand_up");
      pivot = pivot ? pivot.add(new THREE.Vector3(w2.X, 1.0, w2.Z)).multiplyScalar(0.5) : new THREE.Vector3(w2.X, 1.0, w2.Z);
    }
    // cámara: quieta de base (21-12-2026); los movimientos solo con `cam`, al andar o en los golpes
    const c = b.cam; poseCamera(c, camDef(b.name), t, size ? fitPerson(b.name, size).dy : 0, shot, INDOOR.has(toonBase(b.name)) ? ROOMS[toonBase(b.name)] ?? ROOMS.toon_living : undefined);
    const room = INDOOR.has(toonBase(b.name)) ? ROOMS[toonBase(b.name)] ?? ROOMS.toon_living : undefined;
    const riding = !!trav && has("clean_frame") && (person?.pose === "run" || person?.pose === "walk" && !ride?.push) && !!person.ride && !!person.path && !trav.toward && !!ride?.hull && Math.abs(Math.sin(trav.heading)) > 0.8;   // montado y de lado: la cámara va con el vehículo
    if (trav) { const fk = riding || person?.pose === "run" && !person.path ? 1 : 0.8; c.position.x += trav.shift ?? 0; const fz = person?.path && door !== "enter" && trav.Z < trav.Z0 ? WALK_AWAY_FOLLOW : trav.toward && door !== "enter" ? COME_FOLLOW : fk;   // hacia el fondo se queda atrás: si no, parece que anda en el sitio (24-12-2026)
      c.position.x += fk * (trav.X - trav.X0); c.position.z += fz * (trav.Z - trav.Z0); confine(c.position, room); c.updateMatrixWorld(); }   // la cámara le sigue
    // Golpe de cámara al caer (virales medidos: 6–7 fotogramas, cambia de lado en CADA fotograma, se apaga solo)
    if (hero && hero.pose === "fall" && !insert) {
      const th = has("clean_frame") ? lastThud(hero) : { since: hero.bt - FALL_AT, k: 1 }, fb = th?.since ?? -1, f = Math.floor(fb * 30);
      if (fb >= 0 && f < 7) { const k = th!.k * (1 - f / 7) * (f % 2 ? -1 : 1); c.position.x += 0.035 * k; c.position.y += 0.02 * k; c.rotateZ(0.006 * k); c.updateMatrixWorld(); }
    }
    if (phoneSet) { const at = w1 ?? w2 ?? { X: 0, Z: 0.9 }; phoneSet.g.visible = !!insert; phoneSet.g.position.set(at.X, 1.42, at.Z); phoneSet.g.rotation.y = Math.atan2(b.base.x - b.look.x, b.base.z - b.look.z); phoneSet.update(bt, t); }   // su mano con el móvil, donde estaría él
    if (launch === "go" && !insert) { const body = rocketParts.find((o) => o.userData.rocketBody);   // despegue: plano general del cohete que sube (23-12-2026)
      if (body) { const P = body.getWorldPosition(new THREE.Vector3()), up = Math.max(0, body.position.y); c.position.set(P.x - 4, 1.7, P.z + 30); c.lookAt(P.x, 8 + up * 0.75, P.z); c.updateMatrixWorld(); } }
    const stF = stS && stS.step.shot === "detail" ? stageFocus(stObj!, stS.step.focus) : null;
    const stOcc: THREE.Object3D[] = []; let stLook: THREE.Vector3 | null = null;
    // LA REACCIÓN, SIN LA PIEZA FLOTANDO DETRÁS (26-12-2026: la mano gigante que lava el algodón de azúcar salía en el cielo, detrás de su cara): lo que solo está para enseñarlo de cerca no está en el sitio
    if (react && cleanShot() && b.focus && !b.focus.userData.plano) { let g: THREE.Object3D = b.focus; while (g.parent && g.parent !== b.s) g = g.parent; if (g.visible && g.userData.air && (g.userData.kind === "prop" || g.userData.kind === "sign")) { g.visible = false; stOcc.push(g); } }
    if (stF) {   // paso de detalle de la acción: de frente a quien enseña el objeto (anillos, mazo, esposas, bebé), cara y objeto en plano
      b.s.updateMatrixWorld(true); const role = stObj!.roles.find((r) => r.item === stF || r.g === stF), look = stLook = detailCam(c, stF, role, stS!.sbt, (q) => confine(q, room));
      // lo que se cruza entre la cámara y el objeto (cabezas, el protagonista, un mostrador) no sale en este plano (truco de rodaje)
      const keep = new Set<THREE.Object3D>([stObj!.root, ...(role ? [role.g] : [])]);
      const cand = [...b.s.children.filter((o) => o.visible && !keep.has(o) && (o.userData.kind || o === e3.root || o === e2?.root)), ...stObj!.roles.filter((r) => r !== role && r.g.visible).map((r) => r.g), ...stObj!.pieces.filter((q) => q.g !== stF && q.focus !== stF).map((q) => q.g)];   // 22-12-2026: la pieza que se enseña no se oculta a sí misma
      // de las personas, todo lo que estorbe (25-12-2026); de los muebles, lo que tape la cara o lo que enseña: el estrado se queda delante del juez, que golpea en él
      const spots = [look, ...(role ? [new THREE.Vector3(look.x, look.y + 0.38, look.z), new THREE.Box3().setFromObject(stF).getCenter(new THREE.Vector3())] : [])], folk = new Set<THREE.Object3D>([e3.root, ...(e2 ? [e2.root] : []), ...stObj!.roles.map((r) => r.g)]), ray = new THREE.Ray(), hit = new THREE.Vector3(), rc = new THREE.Raycaster();
      const solid = (o: THREE.Object3D, d: number) => { rc.ray.copy(ray); rc.near = 0; rc.far = d; rc.layers.enableAll(); return rc.intersectObject(o, true).some((q) => q.object.visible); };   // un mueble hueco (el estrado, una mesa) solo estorba si de verdad se cruza
      for (const o of cand) { const bx = new THREE.Box3().setFromObject(o); if (bx.isEmpty() || bx.max.x - bx.min.x > 6 || bx.max.z - bx.min.z > 6) continue; bx.expandByScalar(0.05);
        if (bx.containsPoint(c.position) || spots.some((q, n) => (folk.has(o) || spots.length === 1 || n === 1 || n === 2 && role?.def.hold !== "gavel") && ray.set(c.position, q.clone().sub(c.position).normalize()).intersectBox(bx, hit) && hit.distanceTo(c.position) < c.position.distanceTo(q) - 0.25 && (folk.has(o) || solid(o, c.position.distanceTo(q) - 0.25)))) { o.visible = false; stOcc.push(o); } }
      if (has("clean_frame")) {   // EL DETALLE, LIMPIO (27-12-2026, repaso de las 70): Earl partido por el borde junto al ataúd, media cara del camarero detrás de la pantalla, un foco o una palmera saliéndole de la cabeza a quien enseña algo
        const me = role ? headAt(c, role.g) : null, off = (o: THREE.Object3D) => { if (o.visible && !stuck(o)) { o.visible = false; stOcc.push(o); } }, top = (() => { let g: THREE.Object3D = stF; while (g.parent && g.parent !== stObj!.root && g.parent !== b.s) g = g.parent; return g; })(), over = role ? null : boxRect(solidBox(top), c), px = (u: number) => (1 + u) * W / 2;
        for (const o of [e3.root, ...(e2 ? [e2.root] : []), ...stObj!.roles.filter((r) => r !== role).map((r) => r.g), ...siteFolk(b.s)]) { if (!o.visible) continue; const h = headAt(c, o); if (!h) continue; const y1 = h.top + 1.05 * h.r * W, hid = over ? Math.max(0, Math.min(over[2], px(h.u + h.r)) - Math.max(over[0], px(h.u - h.r))) / (h.r * W) * Math.max(0, Math.min(over[3], y1) - Math.max(over[1], h.top)) / Math.max(1, y1 - h.top) : 0;
          if (Math.abs(h.u) + h.r > 0.99 || y1 > H - 40 || hid > 0.12 || me && Math.abs(h.u - me.u) < 0.8 * (h.r + me.r)) off(o); }
        if (me) { const x = px(me.u), w = me.r * W / 2; for (const o of [...stObj!.pieces.filter((q) => q.g !== top).map((q) => q.g), ...b.s.children.filter((q) => q.userData.kind && !q.userData.plane && !["building", "house", "seats", "person", "room", "crowd"].includes(String(q.userData.kind)))]) { if (!o.visible) continue; const B = solidBox(o); if (B.isEmpty() || B.max.x - B.min.x > 5 || B.max.z - B.min.z > 5) continue; const q = boxRect(B, c); if (q && q[0] < x + 0.8 * w && q[2] > x - 0.8 * w && q[1] < me.top - 24 && q[3] > me.top - 10 && q[2] - q[0] < 5 * w) off(o); } } }
    } else if (insert && focusO) {   // plano de detalle: la cámara se pone delante de la pantalla (cambia de composición de verdad)
      b.s.updateMatrixWorld(true); const p = focusO.getWorldPosition(new THREE.Vector3()), n = new THREE.Vector3(0, 0, 1).applyQuaternion(focusO.getWorldQuaternion(new THREE.Quaternion()));
      const plano = !!focusO.userData.plano, w = plano ? 1 : shotWidth(focusO, t - bt, bd, setAt), far = focusO.userData.dist ?? Math.max(1.6, w * 2.9), drawn = has("clean_frame");   // `plano`: la cámara está puesta a mano (cenital, a ras de suelo, por encima del hombro…): ni se recoloca ni se quita a nadie
      // en pantalla limpia se acerca sobre el dibujo (Body.flatPush)
      const front = (q: number, p: THREE.Vector3, n: THREE.Vector3, u: number) => { front0(q, p, n, u); if (focusO.userData.roll) { c.rotateZ(focusO.userData.roll as number); c.updateMatrixWorld(); } };   // `roll`: la cámara torcida
      const front0 = (q: number, p: THREE.Vector3, n: THREE.Vector3, u: number) => { c.position.copy(p).addScaledVector(n, plano ? (focusO.userData.dist as number | undefined) ?? far : far /* si la cámara se acerca durante el plano, al medir otro momento hay que medirlo desde donde estará: se medía todo desde el principio y al acabar de acercarse cortaba caras (30-12-2026) */).add(new THREE.Vector3(plano || drawn ? 0 : 0.08 * Math.sin(q * 0.9), plano ? 0 : 0.05, 0)); c.fov = (focusO.userData.fov as number | undefined) ?? 40; c.updateProjectionMatrix(); c.lookAt(p); c.updateMatrixWorld();
        if (focusO.userData.still) return; if (move) applyMove(c, move, u, bd, p.clone(), p.clone(), true, room); else if (drawn) { confine(c.position, room); c.lookAt(p); c.updateMatrixWorld(); flatPush(c, p, u, 9, 0.08, 0.035); } else { c.position.lerp(p, Math.min(0.14, 0.07 * Math.max(0, u))); c.position.x += 0.05 * Math.min(3, Math.max(0, u)) * (shot % 2 ? -1 : 1) * Math.min(1, c.position.distanceTo(p) / 3); confine(c.position, room); c.lookAt(p); c.updateMatrixWorld(); } };   // el plano de detalle era una foto fija (24-12-2026)
      e3.root.visible = false; if (e2) e2.root.visible = false;
      // a quién se mete en el cuadro se decide UNA vez por plano, al empezar, y qué letreros cuentan, con el sitio de cuando acaba (26-12-2026): uno que rozaba el subtítulo a mitad hacía que la cámara diera un salto de dos metros
      type Hold = { k: string; z: number; d8: number; d9: number; off: THREE.Object3D[]; r: number; up: number[] }; let H1 = b.s.userData.detailHold as Hold | undefined;
      if (!phoneSet && !plano && H1?.k !== shotKey) { const live = p.clone(), off: THREE.Object3D[] = [], stOcc = { push: (o: THREE.Object3D) => off.push(o) }, at = (u: number) => { setAt(u); focusO.getWorldPosition(p); front(t - bt + u, p, new THREE.Vector3(0, 0, 1).applyQuaternion(focusO.getWorldQuaternion(new THREE.Quaternion())), u); };
        at(0); const e = c.projectionMatrix.elements, e0 = [e[0], e[8], e[9]]; holdHeads(siteFolk(b.s));
        const near2 = siteFolk(b.s).filter((o) => o.getWorldPosition(SIGN_V).distanceTo(p) < 3.2); if (near2.length) {   // quien acompaña a lo que se enseña, con la cara entera (26-12-2026: los dos policías del cubo y los padres del niño, partidos por los bordes)
          const hw = Math.min(1.1, w / 2), us = [-hw, hw].map((dx) => SIGN_V.set(dx, 0, 0).applyQuaternion(c.quaternion).add(p).project(c).x); wholeFaces(c, null, near2.filter((o) => !within(focusO!, o)), [[Math.max(-0.9, Math.min(...us)), Math.min(0.9, Math.max(...us))]], 1.4); for (const o of cutFaces(c, near2.filter((q) => !within(focusO!, q)))) { o.visible = false; stOcc.push(o); } }
        if (drawn && insert === "actor") { const rig = siteFolk(b.s).find((o) => within(focusO!, o)), h = rig && headSpot(c, rig); if (h) actorUp(c, h);
          // lo escrito que se ve (un cartel, lo que piensa) y lo que lleva al lado: si alguno ya sale cortado, el plano se queda como está
          if (rig) { const box = (o: THREE.Object3D) => new THREE.Box3().setFromObject(o), reads = [...platesOf(b.s), ...b.s.children.filter((o) => o.visible && (o.userData.kind === "sign" || o.userData.placeSign || o.userData.poleSign || o.userData.near))].filter((o) => !within(o, rig)).map(box).filter((B) => { if (B.isEmpty()) return false; const u = B.getCenter(SIGN_V).project(c); return u.z < 1 && Math.abs(u.x) < 1.15 && Math.abs(u.y) < 1.15; });
            actorFill(c, [box(rig), ...near2.filter((o) => o !== rig && !off.includes(o)).map(box)], reads); } }   // sin titular arriba, la cara sube a su sitio (26-12-2026: el juez hablaba desde media pantalla para abajo, con una pared vacía encima)
        const z = e[0] / e0[0], d8 = e[8] - z * e0[1], d9 = e[9] - z * e0[2]; off.forEach((o) => { o.visible = true; });
        // qué letreros cuentan (los que se ven al acabar), cuánto se aleja y cuánto se sube para que queden por encima del subtítulo, mirado en cinco momentos del plano: la distancia, una para todo él; la subida pasa de una a otra sin saltos (si el letrero se mueve, la cámara lo acompaña)
        const V = new THREE.Vector3(), yOf = (m: THREE.Object3D) => { const h = (m.userData.plate ?? m.userData.page) as number; return [-h, h].map((dy) => { V.set(0, dy, 0).applyMatrix4(m.matrixWorld).project(c); return V.z > 1 || Math.abs(V.x) > 0.95 ? NaN : (1 - V.y) / 2 * H; }); };
        const look = (u: number, r: number) => { at(u * bd); e[0] *= z; e[5] *= z; e[8] = z * e[8] + d8; e[9] = z * e[9] + d9; c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); c.position.lerpVectors(p, c.position, r); c.updateMatrixWorld(); }; look(1, 1);
        const texts = noCaptions() || insert === "actor" ? [] : platesOf(b.s).filter((m) => { if (m.userData.bare) return false; const y = yOf(m); return m.getWorldPosition(SIGN_V).distanceTo(p) < 1.6 && !y.some(Number.isNaN) && Math.abs(y[0] - y[1]) >= 26 && Math.abs(y[0] + y[1] - H) < H; });   // ni las «Z» sueltas de quien duerme, ni lo que cae fuera de la pantalla: una carta salía un tercio más lejos por unas letras que no se veían
        const span = (): [number, number] | null => { const y = texts.flatMap(yOf).filter((q) => !Number.isNaN(q)); return y.length ? [Math.min(...y), Math.max(...y)] : null; }, band: [number, number] = [under(SIGN_BAND[1]), CAPTION_BAND[0] - 8], US = [0, 0.25, 0.5, 0.75, 1];
        const top = () => { let g: THREE.Object3D = focusO!; while (g.parent && g.parent !== b.s) g = g.parent; const B = new THREE.Box3().setFromObject(g); let y = H; for (const X of [B.min.x, B.max.x]) for (const Z of [B.min.z, B.max.z]) { V.set(X, B.max.y, Z).project(c); y = Math.min(y, (1 - V.y) / 2 * H); } return y; };
        const r = texts.length ? Math.max(...US.map((u) => { look(u, 1); return textsFar(span(), band); })) : 1, up = US.map((u) => { if (!texts.length) return 0; look(u, r); return -textsUp(span(), top(), band) / H * 2; });
        H1 = b.s.userData.detailHold = { k: shotKey, z, d8, d9, off, r, up }; setAt(bt); p.copy(live); }
      front(t, p, n, move ? btq : bt);
      if (plano && drawn) {   // la cámara puesta a mano, con dos cuidados que se deciden una vez por plano (y por corte de `cuts`): nadie con media cara por el borde y ningún rótulo delante de una boca (27-12-2026)
        type Hand = { k: string; q: Reframe | null; S: Slide[]; W?: WordFix[]; /** reflejos del cristal que caían sobre una cara */ G?: THREE.Object3D[]; wide?: Reframe | null; D?: [number, number] };   // `wide`, `D`: si la cámara se acerca, cómo se encuadra de lejos, y de qué distancia a cuál va
        const U = b.s.userData as { planoHold?: Hand }, live = VOICE.now, C = [0, ...((focusO.userData.cortes as (() => number[]) | undefined)?.() ?? []).filter((x) => x > 0 && x < bd).sort((x, y) => x - y), bd], piece = Math.max(0, C.findIndex((x, i) => i < C.length - 1 && bt < C[i + 1])), key = `${shotKey}|${piece}`;
        const T = [0, 1, 2, 3, 4, 5, 6].map((i) => C[piece] + 0.004 + (i / 6) * Math.max(0.02, C[piece + 1] - C[piece] - 0.012)), away = () => (focusO.userData.dist as number | undefined) ?? far, held1 = () => { const H = U.planoHold; if (H?.k === key) { slideAll(H.S, true); putWords(H.W, true); glare(H.G, true); reframe(c, H.D ? between2(H.wide ?? null, H.q, (H.D[0] - away()) / (H.D[0] - H.D[1])) : H.q); } };
        const at = (u: number) => { VOICE.now = live - bt + u; setAt(u); focusO.getWorldPosition(p); front(t - bt + u, p, n.set(0, 0, 1).applyQuaternion(focusO.getWorldQuaternion(new THREE.Quaternion())), move ? btq : u); held1(); }, back = () => at(bt);
        if (U.planoHold?.k === key) held1();
        else { slideAll(U.planoHold?.S, false); putWords(U.planoHold?.W, false); glare(U.planoHold?.G, false); U.planoHold = undefined; seatThem(b.s, T, at); const faces2 = () => { const F = everyone(b.s), top = new Set(siteFolk(b.s)), inside = F.filter((o) => !top.has(o)); return inside.length > 5 ? [...top] : [...top, ...inside]; };   // también las de dentro de una pieza (los de la cama, los del coche), si no son un público
          const D: number[] = [], all = move ? [] : T.map((u) => { at(u); D.push(away()); return momentOf(c, b.s, faces2()); }), loose = looseOf(b.s);
          const D0 = Math.max(...D), D1 = Math.min(...D), dolly = all.length > 0 && D0 > 1.06 * D1, M = dolly ? all.filter((_, i) => D[i] <= (D0 + D1) / 2) : all;   // si se acerca, manda lo de cerca, y lo de lejos lleva su propio encuadre (30-12-2026)
          const go = (k: number): { q: Reframe | null; S: Slide[] } | null => { const q = M.length ? handFaces(M, (id) => k * loose(id)) : null; if (!q?.moves.length) return { q, S: [] }; at(T[3]); const S = slidesOf(b.s, c, q.moves), folk = siteFolk(b.s);   // sin tapar a nadie ni ningún cartel, ni quedar detrás de algo (Sight.ts)
            return [T[1], T[3], T[5]].some((u) => { at(u); const v = sights(b.s, c, folk); slideAll(S, true); const bad = worse(v, sights(b.s, c, folk)); slideAll(S, false); return bad; }) ? null : { q, S }; };
          const { q, S } = go(1) ?? go(0.5) ?? go(0)!, half = (D0 + D1) / 2;
          if (dolly) { U.planoHold = { k: key, q: null, S }; const wide = handFaces(T.filter((_, i) => D[i] > half).map((u) => { at(u); return momentOf(c, b.s, faces2()); })); if (wide) how(`caras enteras, de lejos: abre ${(1 / wide.z).toFixed(2)}, corre ${wide.dx.toFixed(2)}`); U.planoHold = { k: key, q, S, wide, D: [D0, D1] };
            if (!q) { const H = U.planoHold, cuts = () => T.reduce((n, u) => { at(u); return n + faces2().filter((o) => { const h = headSpot(c, o); return !!h && Math.abs(h.u) - 0.62 * h.r < 1 && Math.abs(h.u) + 0.62 * h.r > 1; }).length; }, 0), n0 = cuts(); if (n0) { H.q = { z: (D1 / D0) * (wide?.z ?? 1), dx: wide?.dx ?? 0, dy: wide?.dy ?? 0, moves: [] }; if (cuts() < n0) how("caras enteras: no se acerca"); else H.q = q; } }   // de cerca no caben de ninguna manera: se queda como estaba de lejos (el amigo de la caja fuerte, media cara; 31-12-2026)
          } else U.planoHold = { k: key, q, S };
          // …y, sin titular ni rótulos, el conjunto sube y crece hasta la parte de la pantalla que se ve (Rise.ts): lo mismo en todo el plano, para que nadie que cupiera de lejos se quede fuera al acercarse
          if (clean && all.length && focusO.userData.rise !== false) { const H = U.planoHold, up = riseOf(T.map((u) => { at(u); return frameOf(c, b.s); })); if (up) { H.q = over(H.q, up); if (H.D) H.wide = over(H.wide ?? null, up); how(`sube ${up.dy.toFixed(2)}, crece ${up.z.toFixed(2)}`); } }
          if (q) how(`caras enteras: abre ${(1 / q.z).toFixed(2)}, corre ${q.dx.toFixed(2)}, junta ${S.length}`);
          // …y lo escrito, entero o fuera (Words.ts, 31-12-2026): las letras se corren por su tabla; lo del guion que no se puede correr, corriendo un poco el cuadro
          if (has("clean_frame") && !move && focusO.userData.letters !== false) { const H = U.planoHold!, Vy = (px: number) => 1 - px / 960, veils: [number, number, number, number][] = [...(noCaptions() ? [] : [[-0.8, 0.8, Vy(CAPTION_BAND[1] + 8), Vy(CAPTION_BAND[0] - 12)] as [number, number, number, number]]), ...(clean || titleRows < 1 ? [] : [[TITLE_BOX[0] / 540 - 1, TITLE_BOX[1] / 540 - 1, Vy(TITLE_BOX[3] - (titleRows < 2 ? 85 : 0)), Vy(TITLE_BOX[2])] as [number, number, number, number]])], ask = () => fitWords(b.s, c, T, at, faces2, veils); let w = ask();
            const own = w.left.filter((x) => (x.it.mine || !w.people) && pxOf(x.L) > 0.6 * w.big && onlyCut(x.it, x.L) /* el cuadro solo se mueve por lo que el plano ha venido a enseñar, no por un rótulo del fondo */); if (own.length) { const words = T.flatMap((u) => { at(u); return own.flatMap(({ it }) => { const a = [-1, 1].map((k) => new THREE.Vector3(k * it.hw, 0, 0).applyMatrix4(it.o.matrixWorld).project(c)); return a[0].z < 1 && Math.min(a[1].x, 1) - Math.max(a[0].x, -1) > 0.35 * (a[1].x - a[0].x) ? [[a[0].x, a[1].x] as [number, number]] : []; }); }), keep = T.flatMap((u) => { at(u); const m = momentOf(c, b.s, faces2()); return [...m.faces.map((f) => [f.u - f.r, f.u + f.r] as [number, number]), ...m.texts]; }), f = frameWords(words, keep, w.people > 0);
              if (f) { H.q = over(H.q, f); if (H.D) H.wide = over(H.wide ?? null, f); how(`cuadro por las letras: corre ${f.dx.toFixed(2)}, abre ${(1 / f.z).toFixed(2)}`); w = ask(); } }
            H.W = w.fix; }
          if (has("clean_frame") && U.planoHold) { U.planoHold.G = glareOn(b.s, c, T, at, faces2, headSpot); if (U.planoHold.G.length) how(`sin reflejos: ${U.planoHold.G.length}`); }
          back(); }
        chinsFree(b.s, c, () => siteFolk(b.s), noCaptions() ? 1870 : CAPTION_BAND[0] - 10, key, T, at, back);
        { const S = b.s.userData as { hojas?: { k: string; L: Layers } }; if (S.hojas?.k !== key) { S.hojas = { k: key, L: layersOf(b.s, c, () => siteFolk(b.s), [T[0], T[2], T[4], T[6]], at) }; back(); } sheets = S.hojas.L; }   // los que están tan juntos que se cortan, cada uno en su hoja (Layers.ts, 29-12-2026)
        VOICE.now = live; }
      if (H1 && !phoneSet && !plano) { const e = c.projectionMatrix.elements, q = Math.max(0, Math.min(3.999, (4 * bt) / Math.max(0.1, bd))), i = Math.floor(q), f = q - i; c.position.lerpVectors(p, c.position, H1.r); e[0] *= H1.z; e[5] *= H1.z; e[8] = H1.z * e[8] + H1.d8; e[9] = H1.z * e[9] + H1.d9 + H1.up[i] + (H1.up[i + 1] - H1.up[i]) * f * f * (3 - 2 * f);
        c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); c.updateMatrixWorld(); H1.off.forEach((o) => { if (o.visible) { o.visible = false; stOcc.push(o); } }); }
    } else if (move) {
      const look = new THREE.Vector3(0, 0, -1).applyQuaternion(c.quaternion).multiplyScalar(c.position.distanceTo(pivot ?? new THREE.Vector3(0, 1, 0))).add(c.position);
      faceBand = !!wide; faceSep = person2 && w1 && w2 ? Math.hypot(w1.X - w2.X, w1.Z - w2.Z) : 0;
      applyMove(c, move, btq, bd, pivot ?? look.clone(), look, false, room);
    }
    // Plano y contraplano en las conversaciones (21-12-2026, Luis: «ponte a probar eso»): con `says`, mientras el otro dice su frase la cámara
    // corta a un plano medio de él, un poco desde el lado de Earl (se le ve la cara y algo del hombro de Earl); cuando Earl contesta después,
    // el contraplano es suyo. El primer turno de Earl (antes de que hable el otro) sigue en el plano general. No con detalle, acción o POV.
    const talkFocus = turn && w1 && w2 && person2 && !insert && !stF && !stS && !hero?.pov ? (turn.who !== "main" && (second || turn.who === "secondary" || turn.who === who2) ? [w2, w1] : turn.who === "main" && turn.idx > 0 ? [w1, w2] : null) : null;
    if (talkFocus) { how("talkFocus");
      const [me, other] = talkFocus, head = new THREE.Vector3(me.X, 1.55, me.Z);
      // 24-12-2026 («la casa equivocada» en movimiento): abrazados, el plano de la abuela enseñaba media cabeza de Earl cortada por el borde.
      // Si se están tocando, el que habla no sale solo: el plano es de los dos, con las dos cabezas enteras.
      const sep = Math.hypot(pairEnd ? pairEnd[1] - pairEnd[0] : other.X - me.X, other.Z - me.Z), close = sep < TALK_CLOSE; if (close) head.set((me.X + other.X) / 2, 1.55, (me.Z + other.Z) / 2);
      const toCam = c.position.clone().sub(head).setY(0).normalize(), toOther = new THREE.Vector3(other.X - me.X, 0, other.Z - me.Z).normalize();
      const dir = toCam.addScaledVector(toOther, close ? 0 : 0.3).normalize(), fovT = camDef(b.name).fov * (has("tight_frame") ? 0.84 : 1);
      const far = close ? Math.max(3.3, (sep / 2 + FACE_HEAD_HALF + 0.12) / (Math.tan(fovT * Math.PI / 360) * 9 / 16)) : 3.3;
      // plano medio: cabeza y torso hasta el cinturón, con hueco arriba para el titular (las cabezas de dibujo miden ~0,6 m)
      c.position.copy(head).addScaledVector(dir, far); c.position.y = 1.5; confine(c.position, room);
      c.fov = camDef(b.name).fov * (has("tight_frame") ? 0.84 : 1);   // el movimiento del beat (vértigo, cara) ya no manda en este plano
      c.lookAt(head.x, TALK_LOOK_Y, head.z); c.updateProjectionMatrix(); c.updateMatrixWorld();   // 1,34 dejaba la frente debajo del titular (jefe y novia, vídeos del 22-12)
    }
    if (dropSet) { dropSet.g.visible = !!drop; if (drop) dropSet.step(drop.bt); }
    const cast = [hero?.pole && w1 && !insert ? { X: w1.X, Z: w1.Z - POLE_R } : w1, w2].flatMap(w => w ? [w] : []);
    if (crowd?.act === "lineup" && w1 && !insert && !stS && !move && has("clean_frame")) (crowd.members ?? []).flatMap((m) => (m?.root.visible ? [m.root.position] : [])).filter((q) => Math.abs(q.x - w1!.X) < LINEUP_DX + 0.1).forEach((q) => cast.push({ X: q.x, Z: q.z }));   // en la rueda, los dos de al lado también son del plano (27-12-2026)
    for (const l of [lieAt, lieAt2]) if (l && !insert) cast.push({ X: l.X - 0.78, Z: l.Z }, { X: l.X + 0.78, Z: l.Z });   // tumbado ocupa dos metros de ancho: entero en el cuadro (25-12-2026)
    if (!insert && has("clean_frame")) for (const [h, w, e] of [[hero, w1, e3], [mate, w2, e2]] as const) { const sp = h && w && e ? spillSpan(h) : null; if (sp) { const k = e!.root.scale.x; cast.push({ X: Math.min(w!.X - 0.14, w!.X + sp[0] * k + SPILL_AIR), Z: w!.Z }, { X: Math.max(w!.X + 0.14, w!.X + sp[1] * k - SPILL_AIR), Z: w!.Z }); } }   // quien se cae, con toda la caída dentro del cuadro desde el principio (28-12-2026)
    if (hero?.take === "soul" && hero.pose !== "lie" && !(hero.pose === "fall" && has("clean_frame")) && w1 && !insert) cast.push({ X: w1.X + soulSide(hero, w1, person2 ? w2 : null) * 1.15, Z: w1.Z - 0.26 });   // y su alma, que flota a su lado
    if (exOn && w1 && !insert) ex.forEach((q) => { if (q.root.visible) cast.push({ X: q.root.position.x, Z: q.root.position.z }); });   // las caricaturas de los lados, enteras
    if (pushAt && !insert) cast.push(pushAt);   // y lo que empuja, entero
    if (touched && !insert) cast.push(touched.at);   // a quien toca también entra en el cuadro   // farola: se encuadra la farola entera y la vuelta del cuerpo
    if (sides && hero?.sides && w1 && !hero.pov) [-1, 1].forEach((sd) => cast.push({ X: w1.X + sd * 0.8, Z: w1.Z }));   // los dos bandos entran en plano
    if (stS && stSlots) {   // encuadre de la acción: wide = toda la gente; two = el protagonista y su pareja (o el primer papel)
      const ids = Object.keys(stS.def.roles), two = stS.step.shot === "two", clean = has("clean_frame");
      const who = clean && stS.step.with ? stS.step.with : two ? [stSlots.partner ? "partner" : ids[0]] : ids, pick = who.map((i) => stSlots![i]); who.forEach((i) => stIn.add(i));
      if (clean && stS.step.shot !== "detail" && w1) for (const [i, half, tall] of stS.step.see ?? stS.def.see ?? []) { const q = stS.def.pieces[i], X = w1.X + stFit.sx * q[1], Z = w1.Z + stFit.fz * q[2], m = Math.max(0, half - 0.42); cast.push({ X: X - m, Z }, { X: X + m, Z }); if (tall) stLid = { X, Z, y: tall }; }   // el microondas del que va el chiste salía cortado por el borde
      pick.forEach((w) => { if (w && !cast.some((q) => Math.hypot(q.X - w.X, q.Z - w.Z) < 0.2)) cast.push(w); });
    }
    for (const actor of ex) if (actor.root.visible) {
      const {x, z} = actor.root.position;
      cast.push({X: x, Z: z});
    }
    setWideFrame(!!wide);
    if (!insert && !stF && !talkFocus && move !== "face" && move !== "prop" && (cutFix() || move !== "whip" || btq >= 0.25)) frameCast(c, cast, PERSON_M * (insert ? 1 : hero?.pole ? 1.5 : giantFrame(hero) * (vista ?? 1)));
    // EL ENCUADRE SE DECIDE CON LA CÁMARA QUIETA (26-12-2026, medido con el ensayo): la cámara del sitio se va moviendo despacio y, según por dónde iba, a mitad de plano cambiaba a quién metía o
    // cuánto abría: un salto de hasta 240 px, o alguien del borde que salía y entraba. Ahora se decide con la cámara del principio del plano y lo decidido vale hasta el corte; el vaivén sigue igual.
    const ends = pairEnd as [number, number] | null, placed = (end: boolean) => { if (!ends || !w1 || !w2 || !e2) return; const k = end ? 1 : -1; e3.root.position.x += k * (ends[0] - w1.X); e2.root.position.x += k * (ends[1] - w2.X); e3.root.updateMatrixWorld(true); e2.root.updateMatrixWorld(true); };
    const held = has("cel_look") && !insert && !stF && !talkFocus && !trav && !move && !hero?.pov && !hero?.pole && !lieAt && !lieAt2 && !bedOn && hero?.pose !== "fall" && launch !== "go" && cast.length > 0 ? holdStill(c, () => { poseCamera(c, camDef(b.name), t - bt, size ? fitPerson(b.name, size).dy : 0, shot, INDOOR.has(toonBase(b.name)) ? ROOMS[toonBase(b.name)] ?? ROOMS.toon_living : undefined); placed(true); frameCast(c, cast.map((q) => (q === w1 && ends ? { X: ends[0], Z: q.Z } : q === w2 && ends ? { X: ends[1], Z: q.Z } : q)), PERSON_M * giantFrame(hero) * (vista ?? 1)); }) : null;
    if (move === "prop" && !insert && !stF && !stS && !talkFocus && !heldEats && person && w1) { frameCast(c, w1 ? [w1] : cast, PERSON_M * giantFrame(hero) * (vista ?? 1)); if (!thingAndFace(c, THING_PTS, btq / Math.max(0.5, bd))) closeOn(c, e3.root, CLOSE_ONE); }
    if (bedOn && !insert && !stF && !stS && !talkFocus && move !== "prop" && !hero?.pov && !(w1 && w2 && person2) && !crowd && !exOn) bedShot(c, bedOn, camDef(b.name).fov, punch || move === "face", (q) => confine(q, room));   // en la cama: desde los pies y algo más arriba, con la cara y toda la colcha
    if ((lieAt ?? lieAt2) && !vista /* con `vista` manda el plano abierto: tumbado delante de la foto de familia (26-12-2026) */ && !insert && !stF && !stS && !talkFocus && move !== "prop" && !hero?.pov && !(lieAt && lieAt2) && (lieAt ? !(w2 && person2) : !w1) && !crowd && !exOn) { const on = lieAt?.y ? headOf(e3.root)?.parent : null; if (on) { on.updateWorldMatrix(true, false); lieAt!.X = on.getWorldPosition(SIGN_V).x; } /* encima de una cama, el centro es su cadera, no el punto de la cama */ lieShot(c, (lieAt ?? lieAt2)!, camDef(b.name).fov, punch || move === "face", (q) => confine(q, room)); }   // solo y en el suelo: la cámara baja hasta él y lo saca entero (o la cara, en el corte de cerca)
    if (hero?.pole && w1 && !insert && !stF) {   // farola: el giro llena el ancho del plano y queda por debajo del titular (24-12-2026: se veía pequeño, detrás de las letras y con medio plano de asfalto)
      const P = new THREE.Vector3(w1.X, 1.15, w1.Z - POLE_R), tv = Math.tan((c.fov * Math.PI) / 360), d = (2.9 * 16) / 9 / (2 * tv), dx = Math.max(-0.35, Math.min(0.35, (c.position.x - P.x) / Math.max(1, c.position.z - P.z)));
      c.position.set(P.x + dx * d, 2.5, P.z + d); c.lookAt(P.x, P.y + 0.09 * 2 * d * tv, P.z); c.updateProjectionMatrix(); c.updateMatrixWorld(); }
    if (hero?.scale && hero.scale < 0.75 && w1 && !person2 && !vista && !insert && !stF && !stS && cast.length === 1 && move !== "face" && !hero.up) followIn(c, cast[0], PERSON_M * hero.scale, SMALL_FILL, 2.5);   // el bajito, solo en plano, se enseña de cerca (26-12-2026); con `vista`, al lado de los demás
    if (trav?.toward && door !== "enter" && !insert && !stS && cast.length === 1 && move !== "face") followIn(c, cast[0], PERSON_M, 0.25 + 0.2 * Math.min(1, (trav.u ?? 1) * 1.15), 4);   // viene hacia la cámara: ya se le ve la cara al empezar y crece según llega
    if (door === "enter" && !insert && cast.length === 1 && move !== "face") followIn(c, cast[0], PERSON_M);   // quien entra por la puerta se ve de cerca
      if (!insert && !stF && giantK(hero) > 1 && cast[0]) { const f = new THREE.Vector3(cast[0].X, 0, cast[0].Z).project(c), d = Math.max(0, f.y + 0.56); c.projectionMatrix.elements[9] += d; c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); }   // gigante: los pies abajo, sin suelo vacío debajo   // en el plano del que habla no se abre para meter a los dos
    const plainShot = !insert && !stF && !stS && !talkFocus && !lieAt && !lieAt2 && !bedOn && !move && !hero?.pov && !vista && !hero?.pole && cast.length > 0 && cast.length <= 2;
    let onStar = false; const readsBeside = starsRead(stars); STAR_B.makeEmpty();
    const near1 = has("cel_look") && !punch && !again && cast.length === 1 && heady(named, !!(w1 ? hero : mate ?? person2)?.hat);   // la frase habla de su cara o de lo que lleva en la cabeza
    if (plainShot && (punch || again || near1)) {
      // de cerca de verdad (Framing.closeOn), si el plano es solo de ellos: sin grupo, sin nada nombrado en el sitio ni piezas con las que haga algo, y sin efectos que pidan sitio
      const calm = has("cel_look") && !wide && !crowd && !exOn && !smash && !ride && cast.length === 1 && !(w1 && w2 && person2 && e2), solo = w1 ? hero : mate ?? person2, soloRig = w1 ? e3.root : e2?.root, busy = HANDS_ON.has(POSE_ALIAS[String(solo?.pose)] ?? String(solo?.pose)), star = !busy && (punch || (again && !hisDoing(named ?? ""))) && calm && stars.length ? starFor(stars, named ?? "", { held: String(solo?.prop ?? ""), lone: !w1, whole: FULL_FIGURE.has(POSE_ALIAS[String(solo?.pose)] ?? String(solo?.pose)) }) : null;   // lo que pasa a su lado
      if (star && closeOnBox(c, STAR_B.copy(star.box).translate(star.obj.position))) { onStar = true; const h = soloRig && headAt(c, soloRig); if (h && (Math.abs(h.u) - 1) / h.r > -0.7) soloRig!.visible = false; }   // de él, o media cabeza por lo menos, o nada
      const stay = !onStar && again && !punch && calm && stars.length > 0 && (busy || starsTold(stars, named ?? "") || readsBeside);   // la segunda frase en el mismo sitio se cerraba sobre él y dejaba fuera lo que estaba diciendo: «THE MOON» sin luna, «SHE PUSHES YOUR CAR» sin coche (26-12-2026). Va a eso, y si lo hace él, plano abierto con los dos
      const told = !onStar && punch && calm && !busy && (readsBeside || (stars.length > 1 && starsTold(stars, named ?? ""))), mine1 = !onStar && !told && punch && calm && handy && !fxKind && !drop && !touched && solo && !(solo.take || solo.think || solo.sign || solo.scale || solo.belly || solo.path || fullBody(solo) || HANDS_ON.has(POSE_ALIAS[String(solo.pose)] ?? String(solo.pose)));   // él, con algo al lado que no está tocando: su cara, de medio cuerpo
      if (mine1 && soloRig && closeOn(c, soloRig, CLOSE_ONE)) onStar = true;
      if (!onStar) {
      const free = has("cel_look") && !stay && !wide && !crowd && !naming && (!handy || (!punch && (near1 || (again && known)))) && !fxKind && !smash && !drop && !ride && !touched && !exOn && ![hero, person2].some((q) => q && (q.take || q.think || q.sign || q.scale || q.belly || q.path || fullBody(q)));
      const pair = !!(w1 && w2 && person2 && e2), touching = pair && (hero!.gap !== undefined || (mate ?? person2)?.gap !== undefined), me = pair ? (reactor(hero?.mood, (mate ?? person2)?.mood, second, shot0) ? e2!.root : e3.root) : w1 ? e3.root : e2?.root;
      const z0 = !free || !me ? 0 : !pair ? (punch ? CLOSE_ONE : near1 ? 1.5 : AGAIN_ONE) : punch && !touching ? singleZoom(c, me, me === e3.root ? e2!.root : e3.root) : 0;
      const thing = cleanShot() && z0 && !pair ? reachOf(me).thing : undefined, z = thing ? zoomSeeing(c, me!, null, z0, undefined, undefined, { box: thing, must: me === e3.root && !!hero?.newProp }) : z0 && !pair && me === e3.root && heldObj && hero?.newProp ? zoomSeeing(c, me, heldObj, z0) : z0;   // lo que acaba de coger se tiene que ver
      const done = z ? closeOn(c, me!, z) : free && pair && (punch && again || closeOnTwo(c, e3.root, e2!.root, punch ? 1.45 : AGAIN_TWO));   // si ya venía de cerca y no cabe uno solo, el corte abre al plano general
      if (!done && punch && !told) punchIn(c, cast, PERSON_M * (hero?.scale && hero.scale < 0.75 ? hero.scale : giantFrame(hero))); } }   // corte de relleno = plano medio (con rótulos de franja también: lo decide InfoScene.bandOnly)
    const beside = () => { if (!w1) return; const q = starFor(stars, named ?? "", { held: String(hero?.prop ?? "") }) ?? (HANDS_ON.has(POSE_ALIAS[String(hero?.pose)] ?? String(hero?.pose)) && stars.length === 1 ? stars[0] : null), L = q ? [q] : stars.filter((s) => s.text || starsTold([s], named ?? "")); STAR_B.makeEmpty(); L.forEach((s) => STAR_B.union(STAR_ONE.copy(s.box).translate(s.obj.position))); if (L.length) fitBeside(c, w1, STAR_B); };
    const seeBeside = plainShot && !onStar && (!punch || readsBeside) && has("cel_look") && cast.length === 1 && !!w1 && stars.length > 0; if (seeBeside) beside();   // el plano general, con lo que nombra la frase (y los letreros) entero
    if (move === "face" && !insert && !stF && !stS && cast.length === 1) { const r = w1 ? e3.root : e2?.root; if (r?.visible) centerHead(c, r); }
    if (vista && vista < 1 && !insert && !stF && cast.length) punchIn(c, cast, 0.7, 1 / vista);   // algo bajito se enseña de cerca
    if (noCaptions() && !insert && !stF && !vista && !hero?.pole && !hero?.pov && move !== "prop" && cast.length && giantK(hero) <= 1) punchIn(c, cast, PERSON_M, NOCAP_K);   // sin subtítulos, el personaje ocupa el hueco de abajo
    const stTitled = !!stS && has("clean_frame") && !cleanShot() && !wide && titleRows > 0;   // con titular, la gente de la acción también crece: hasta debajo de las letras (la boda de portada eran muñecos de cuatro dedos)
    if ((cleanShot() || stTitled) && !insert && !stF && !hero?.pov && !hero?.pole && move !== "prop" && !onStar && !lieAt && !lieAt2 && !bedOn && launch !== "go" && cast.length) {   // pantalla limpia: el hueco del titular es del dibujo
      const castE = held && ends ? cast.map((q) => (q === w1 ? { X: ends[0], Z: q.Z } : q === w2 ? { X: ends[1], Z: q.Z } : q)) : cast;   // si se están acercando, con el sitio donde van a quedar
      const own: [number, number][] = [], edge = (B: THREE.Box3, far = stS ? 1.3 : 0.955) => { let u0 = 9, u1 = -9; for (let i = 0; i < 8; i++) { SIGN_V.set(i & 1 ? B.max.x : B.min.x, i & 2 ? B.max.y : B.min.y, i & 4 ? B.max.z : B.min.z).project(c); if (SIGN_V.z > 1) return; u0 = Math.min(u0, SIGN_V.x); u1 = Math.max(u1, SIGN_V.x); } if (u1 > -0.9 && u0 < 0.9) own.push([Math.max(-far, u0), Math.min(far, u1)]); };   // en una acción, también lo que ya se salía (el perrito en la mano estirada): el cuadro se corre o se abre un poco
      const mains = [w1 ? e3.root : null, w2 && person2 && e2 ? e2.root : null, ...(stS && stObj ? stObj.roles.filter((q) => stIn.has(q.id)).map((q) => q.g) : [])].filter((q): q is THREE.Object3D => !!q?.visible);
      if (!talkFocus && move !== "face") { const goes = held && ends && w1 ? ends[0] - w1.X : 0;   // lo que va a su lado va con él
        stars.forEach((q) => edge(STAR_ONE.copy(q.box).translate(SIGN_V.copy(q.obj.position).setX(q.obj.position.x + (q.obj.userData.nearX === undefined ? 0 : goes))))); castE.forEach((q) => { const u = SIGN_V.set(q.X, 1, q.Z).project(c).x, h = Math.abs(SIGN_V.set(q.X + 0.42, 1, q.Z).project(c).x - u); own.push([Math.max(-0.955, u - h), Math.min(0.955, u + h)]); }); for (const q of mains) { const r = reachOf(q); if (r.hands) edge(r.hands); if (r.thing) edge(r.thing); } if (tvObj?.visible) edge(STAR_ONE.setFromObject(tvObj), 1.4);   // y su tele, entera: lo que pone es el chiste («I LOS / MY TRU», 27-12-2026)
        const near3 = [...(stS ? [] : siteFolk(b.s)) /* en una acción mandan los suyos; el curioso que no quepa, no sale */, ...(crowd?.members ?? []).flatMap((m) => (m?.root.visible ? [m.root] : [])), ...ex.filter((q) => q.root.visible).map((q) => q.root)]; for (const o of near3) { const h = headAt(c, o); if (h && Math.abs(h.u) + h.r <= 0.99) own.push([h.u - h.r, h.u + h.r]); } }
      if (trav) { const me: [number, number][] = [], shoves = !!ride?.push && !!ride.g.visible && !!w1; if (shoves) STAR_B.setFromObject(ride!.g); if ((seeBeside || shoves) && !STAR_B.isEmpty()) { const n = own.length; edge(STAR_B, shoves ? 1.4 : undefined); if (own.length > n) { const q = own.pop()!; if (shoves || Math.abs(q[0]) < 0.951 && Math.abs(q[1]) < 0.951) { const at = (d: number) => SIGN_V.set(w1!.X + d, 1.2, w1!.Z).project(c).x; me.push(q, [at(-0.44), at(0.44)]); } } } if (has("clean_frame") && person?.pose === "fall" && person.path && w1) { const sp = spillSpan({ ...person, bt: 0, heading: trav.heading } as never)!, k = e3.root.scale.x, at = (d: number) => SIGN_V.set(w1!.X + d, 0.6, w1!.Z).project(c).x; me.push([at(sp[0] * k - 0.08), at(sp[1] * k + 0.08)]); }   /* y quien va a caerse, con sitio para caer: desde que corre, que el cuadro no salte al llegar */ own.length = 0; own.push(...me); }   // anda hacia lo que se nombra: el cuadro crece según se acerca, con los dos enteros
      openFrame(c, mains, castE, own, trav || move ? 1.2 : stS ? 1.7 : undefined, !!trav, 1920, stS && !trav && !move ? STAGE_FEET : 0, trav && !ride && w1 && !hero?.up ? WALK_TALL * giantK(hero) * (hero?.scale && hero.scale < 0.75 ? hero.scale : 1) : 0, stTitled ? TITLE_BOX[3] + 58 : undefined, stLid, stS || tvObj?.visible ? 0.86 : 1); }
    if (slide && !insert && !stF && !stS) { c.projectionMatrix.elements[8] -= slide; c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); }   // Tidy.stepIn: igual en todo el plano
    if (riding && !insert && !stF && !stS) rideFrame(c, ride!.hull!, ride!.g, Math.sign(Math.sin(trav!.heading)));
    // nadie con la cara partida por el borde (26-12-2026): el cuadro se arregla con la cámara quieta; si anda, si la cámara se mueve o si es una acción con su propio plano, no
    const folk = !insert && !stF && !stS && !move && !trav && !hero?.pov && !hero?.pole && !hero?.path ? siteFolk(b.s) : [], facing = move === "face" && !insert && !stF && !stS && !trav ? siteFolk(b.s) : folk, many = (has("clean_frame") ? facing.filter((o) => { const h = headAt(c, o); return !!h && Math.abs(h.u) - h.r < 1; }) /* los que caen en el cuadro, no los que hay en todo el jardín: con cinco repartidos por el sitio, el del borde se quedaba con media cabeza (27-12-2026) */ : facing).length >= 5 /* un corro: que siga por los lados es lo natural; solo se arregla lo que casi cabe y se quita lo que apenas asoma */, pairOn = !!(w1 && w2 && person2 && e2), holding = pairOn && (hero!.gap !== undefined || (mate ?? person2)?.gap !== undefined);
    if (folk.length || pairOn && !insert && !stF && !stS && !move && !trav && !talkFocus && !hero?.pov) { const rig = w1 ? e3.root : e2?.root ?? null, me = rig?.visible && cast.length ? rig : null, own: [number, number][] = [];
      if ((onStar || seeBeside) && !STAR_B.isEmpty()) { let u0 = 9, u1 = -9; for (let i = 0; i < 8; i++) { SIGN_V.set(i & 1 ? STAR_B.max.x : STAR_B.min.x, i & 2 ? STAR_B.max.y : STAR_B.min.y, i & 4 ? STAR_B.max.z : STAR_B.min.z).project(c); u0 = Math.min(u0, SIGN_V.x); u1 = Math.max(u1, SIGN_V.x); } if (u1 - u0 < 1.9) own.push([Math.max(-1, u0), Math.min(1, u1)]); }
      for (const o of creatures(b.s)) { const at = spotOf(o); if (!at) continue; const q = SIGN_V.set(at.x, 1, at.z).project(c), u = q.x, r = q.z < 1 ? Math.abs(SIGN_V.set(at.x + 0.3, 1, at.z).project(c).x - u) : 9; if (Math.abs(u) + r <= 1) own.push([u - r, u + r]); }   // el ganso o el perro que ya cabían no se quedan fuera por meter a otro
      if (has("clean_frame")) for (const [h, w, e] of [[hero, w1, e3], [mate, w2, e2]] as const) { const sp = h && w && e ? spillSpan(h) : null; if (!sp) continue; const k = e!.root.scale.x, at = (d: number) => SIGN_V.set(w!.X + d, 0.5, w!.Z).project(c).x, u0 = at(sp[0] * k), u1 = at(sp[1] * k); if (u0 > -1.1 && u1 < 1.1) own.push([Math.max(-1, u0), Math.min(1, u1)]); }   // la caída entera manda sobre el curioso del borde: por meterlo a él, al que se cae se le cortaba la gorra (28-12-2026)
      wholeFaces(c, me, [...folk, ...(pairOn && e2!.root.visible && me === e3.root ? [e2!.root] : [])], own, ...(many ? [1.12, 0.66] as const : [])); }
    if (!insert && w1 && w2 && person2 && e2) { if (outOfShot(c, w1)) e3.root.visible = false; if (outOfShot(c, w2)) e2.root.visible = false; }   // en el primer plano de uno, del otro asomaba una mano suelta por el borde (24-12-2026)
    const fallen = has("clean_frame") && hero && w1 && !insert && !stF && !stS && !hero.pov && !move && !vista && !(w2 && person2) && !crowd && !exOn && !drop ? spillClose(hero) : null, onFallen = (q: THREE.PerspectiveCamera, k: number) => { const s = e3.root.scale.x; closeOnFallen(q, { x0: w1!.X + fallen!.x0 * s, x1: w1!.X + fallen!.x1 * s, top: fallen!.top * s, Z: w1!.Z }, k); };   // el que se ha caído, solo en el plano: cuando se incorpora, la cámara se acerca
    if (facing.length) { let cc: THREE.PerspectiveCamera = c; if (hero && w1 && REACT_ZOOM.has(String(hero.take))) { cc = c.clone(); cc.position.lerp(new THREE.Vector3(w1.X, 1.55, w1.Z), 0.24); cc.updateMatrixWorld(); cc.projectionMatrix.copy(c.projectionMatrix); cc.projectionMatrixInverse.copy(c.projectionMatrixInverse); if (seeBeside && !STAR_B.isEmpty()) fitBeside(cc, w1, STAR_B); } else if (fallen) { cc = c.clone(); cc.updateMatrixWorld(); cc.projectionMatrix.copy(c.projectionMatrix); cc.projectionMatrixInverse.copy(c.projectionMatrixInverse); onFallen(cc, 1); }   // con la reacción, o cuando el caído se incorpora, el plano que cuenta es el de después del acercamiento
      for (const o of cutFaces(cc, facing, many ? 0.34 : undefined)) { o.visible = false; stOcc.push(o); } }
    if (pairOn && !holding && !insert && !stF && !stS && !talkFocus && !move && !trav && !hero?.pov && e2!.root.visible && e3.root.visible && cutFaces(c, [e2!.root], 0.6).length) e2!.root.visible = false;
    if (stS && stObj && !stF && !insert && has("clean_frame")) for (const o of cutFaces(c, [...siteFolk(b.s), ...stObj.roles.filter((q) => !stIn.has(q.id) && q.g.visible).map((q) => q.g)])) { o.visible = false; stOcc.push(o); }   // en las acciones, tampoco nadie con media cara
    if (has("clean_frame") && !insert && !stF && !move && !trav && !hero?.pov && !hero?.pole && !hero?.path) { const sit = b.s.children.filter((o) => o.visible && o.userData.kind === "seated" && !o.userData.near && !!headOf(o) && !stuck(o)); if (sit.length) for (const o of cutFaces(c, sit, sit.length >= 5 ? 0.34 : undefined)) { o.visible = false; stOcc.push(o); } }   // ni el que está sentado (27-12-2026, la pizzería: media cara comiéndose una hamburguesa)
    if (has("clean_frame") && !insert && !stF && !move && !trav && !hero?.pov && !hero?.pole && !hero?.path) {   // NI UNA CABEZA DETRÁS DE OTRA (27-12-2026, el banco: la cajera asomaba el moño por detrás de la clienta): de dos que se tapan más de media cara, el de atrás no sale. En un corro o en el público es lo natural
      const L = [w1 ? e3.root : null, w2 && person2 && e2 ? e2.root : null, ...(stS && stObj ? stObj.roles.map((q) => q.g) : []), ...siteFolk(b.s), ...b.s.children.filter((o) => o.visible && o.userData.kind === "seated" && !!headOf(o))].filter((o): o is THREE.Object3D => !!o?.visible), F = L.length > 9 ? [] : L.flatMap((o) => { const h = headAt(c, o); return h && Math.abs(h.u) < 1 ? [{ o, h, d: c.position.distanceTo(headOf(o)!.getWorldPosition(SIGN_V)) /* por la cabeza: el grupo de un `mascot` está siempre en el centro del sitio */ }] : []; }), own = new Set<THREE.Object3D | null | undefined>([e3.root, e2?.root, touched?.o]);
      for (const q of F) { if (own.has(q.o) || stuck(q.o)) continue; const beside = !!q.o.userData.near /* puesto a propósito al lado: solo si su cabeza le tapa la cara */, hid = F.some((p) => { if (p === q || !p.o.visible || p.d > q.d - 0.15) return false; const x = Math.min(p.h.u + p.h.r, q.h.u + q.h.r) - Math.max(p.h.u - p.h.r, q.h.u - q.h.r), y0 = p.h.top, y1 = p.h.top + 1.05 * p.h.r * W, a0 = q.h.top, a1 = q.h.top + 1.05 * q.h.r * W, y = Math.min(y1, a1) - Math.max(y0, a0); return !beside && x > 0.55 * 2 * q.h.r && y > 0.45 * (a1 - a0) || (p.o === e3.root || p.o === e2?.root) && p.d < q.d - 0.5 && covered(q.h, p.h) > (beside ? 0.35 : 0.22) /* los ojos del juez, saliéndole de la coronilla a Rocco al acercarse */; }); if (hid) { q.o.visible = false; stOcc.push(q.o); } } }
    if (held) { held(); placed(false); }   // vuelve la cámara de este fotograma, con el encuadre decidido
    if (!insert) { cheatToCamera(e3.root, c); if (e2) cheatToCamera(e2.root, c); if (w1 && w2 && person2 && e2 && !stS) headsApart(e3.root, e2.root); }   // la cara, hacia el público (23-12-2026)
    if (has("clean_frame") && !hero?.pov) for (const o of new Set([...(insert ? [] : [e3.root, ...(e2 ? [e2.root] : [])]), ...everyone(b.s)])) chinUp(o, c);   // y desde arriba, que se le vean los ojos por debajo de la visera (31-12-2026)
    if (!insert && !stF && !hero?.pov && !hero?.pole && move !== "prop" && !(onStar && !(w1 ? e3.root : e2?.root)?.visible)) keepHeadsBelowTitle(c, [person ? e3.root : null, person2 && e2 ? e2.root : null, ...(stS && stObj ? stObj.roles.map((r) => r.g) : [])], 1920, wide ? OVERLAY_SAFE_Y + (move === "face" ? FACE_BAND_LOW : 0) : lowTitle ? TITLE_CARD_SAFE_Y : undefined);   // nadie con la cabeza debajo del titular
    if (!insert && move === "prop" && heldEats && person) keepBrowsClear(c, e3.root);
    { const ar = b.s.userData.castArrow as THREE.Group | undefined; if (ar?.visible && ar.userData.flat) {   // la flecha tampoco se mete en el titular (25-12-2026): baja hasta que cabe, y si ya le taparía la cara, no sale
      ar.quaternion.copy(c.quaternion); const lim = (wide ? OVERLAY_BAND : titleRows < 1 ? cleanShot() ? 240 : 0 : TITLE_BOX[3] - (titleRows < 2 ? 85 : 0)) + 16, y0 = ar.position.y, yOf = (y: number) => (1 - SIGN_V.set(ar.position.x, y, ar.position.z).project(c).y) / 2 * H, top = yOf(y0 + ARROW_H), m = Math.max(1, yOf(y0) - yOf(y0 + 1)), down = Math.max(0, lim - top) / m;
      if (down > 0.34) ar.visible = false; else ar.position.y -= down; ar.updateMatrixWorld(true); } }
    // LETRERO DE PARED DETRÁS DEL TITULAR (23-12-2026, pendiente desde el 22-12): en 132 interiores el rótulo del sitio («THANKFUL»,
    // «COOKIE HQ», «FIRST BANK») queda justo en la franja del titular y asomaba cortado por debajo de las letras en casi todos los
    // planos. Cuando su centro cae en esa franja se quita; en los planos donde se ve entero (más abajo o de lado) se queda.
    const shownPiece = insert && b.focus ? (() => { let g: THREE.Object3D = b.focus!; while (g.parent && g.parent !== b.s) g = g.parent; return g; })() : null;   // lo que se enseña en el plano de detalle no se quita nunca (26-12-2026: a 1,1 s el calendario rozaba el titular y desaparecía entero)
    for (const o of b.s.children) if (o !== shownPiece && (o.userData.wallSign || o.userData.kind === "sign")) {   // letrero del sitio, carteles del decorado y cuadros
      SIGN_V.setFromMatrixPosition(o.matrixWorld); SIGN_V.y += (o.userData.signY as number) ?? 0;   // los que cuelgan de un pie llevan apuntada su altura
      const hh = (o.userData.signH ??= signHalf(o)) as number, q1 = SIGN_V2.copy(SIGN_V), q = SIGN_V.project(c), sx = (q.x + 1) / 2 * W, up = (1 - q1.setY(q1.y + hh).project(c).y) / 2 * H, dn = 2 * ((1 - q.y) / 2 * H) - up;
      // por su borde y no por su centro (24-12-2026): el que cabe entero debajo del titular se queda, y el que lo pisa se quita
      o.visible = cleanShot() || !(q.z > -1 && q.z < 1 && dn > SIGN_BAND[0] && up < (wide ? OVERLAY_BAND : (o.name === "cuadro" && !o.userData.words ? PICTURE_BAND : SIGN_BAND[1]) - (titleRows < 2 ? 85 : 0)) && sx > -SIGN_SIDE && sx < W + SIGN_SIDE);   // también el que asoma cortado por un lado
    }
    // PLACA DEBAJO DEL SUBTÍTULO (25-12-2026: «MUMBLES» escrito encima del «JUDGE» del estrado, «RACCOON» encima del «TRASH» del cubo). La placa se apaga lo que la pisa.
    // …y la que queda DETRÁS DEL TITULAR («ON ZAZA» encima del «PROFITS» de la pantalla de la sala de juntas), también: dos textos uno sobre otro no se leen. En el plano de
    // detalle no, ni la que el sitio pone a su lado a propósito (`near`: la báscula con sus libras).
    for (const m of platesOf(b.s)) {
      const h = m.userData.plate as number | undefined, mt = m.material as THREE.MeshToonMaterial; if (h === undefined || m.userData.bare) continue; /* una hoja entera no se apaga: se sube; y las letras sueltas (las «Z» del que duerme) no llevan placa: al pasar por detrás del titular se quedaban en un cuadrado negro (26-12-2026) */ SIGN_V.setFromMatrixPosition(m.matrixWorld); SIGN_V2.set(0, h, 0).applyMatrix4(m.matrixWorld).project(c); const q = SIGN_V.project(c);
      const cy = (1 - q.y) / 2 * H, hh = Math.abs((1 - SIGN_V2.y) / 2 * H - cy), inShot = q.z > -1 && q.z < 1 && hh > 14, qx = q.x, over = inShot && !noCaptions() && Math.abs(qx) < 0.95 ? Math.min(cy + hh, CAPTION_BAND[1]) - Math.max(cy - hh, CAPTION_BAND[0]) : -99;
      SIGN_V2.set((m.userData.sign as number) / 2, 0, 0).applyMatrix4(m.matrixWorld).project(c); const hw = Math.abs(SIGN_V2.x - qx) * W / 2, cx = (1 + qx) * W / 2, ox = Math.min(cx + hw, TITLE_BOX[1]) - Math.max(cx - hw, TITLE_BOX[0]), oy = Math.min(cy + hh, wide ? OVERLAY_BAND : titleRows < 1 ? 0 : TITLE_BOX[3] - (titleRows < 2 ? 85 : 0)) - Math.max(cy - hh, TITLE_BOX[2]);
      const loose = !insert || !within(m, focusO);   // en el plano de detalle, el texto que ES el detalle se queda; el que pasaba por allí («● REC» encima del timbre) no se queda a medias debajo del titular (25-12-2026)
      const behind = inShot && loose && ox > 0 && (ox > hw || ox > 360) && !nearPiece(m, b.s) ? (oy / (2 * hh) - (insert ? 0.06 : 0.3)) / 0.08 : 0, k = Math.max(0, Math.min(1, Math.max(over / Math.min(26, 0.6 * hh), behind)));
      if (!k && m.userData.dim === undefined) continue; m.userData.dim = k; mt.transparent = k > 0; mt.opacity = 1 - k; m.visible = k < 0.97 && !m.userData.fuera; if (k >= 0.5 && behind >= 0.5) { let top: THREE.Object3D = m; while (top.parent && top.parent !== b.s) top = top.parent; if (top !== m && top.userData.wallSign && top.visible) { top.visible = false; stOcc.push(top); } }   // el neón entero, no solo sus letras: detrás del titular quedaba un marco rosa vacío (27-12-2026)
      if (m.parent?.userData.tag) m.parent.visible = k < 0.5;   // una etiqueta colgada con el texto apagado era un papel en blanco: se va entera (26-12-2026, la barbacoa de 2009)
    }
    // Con la cámara puesta a mano, igual: «TO PARALLEL PARK» encima del «HELP» de la matrícula no se lee ni uno ni otro (27-12-2026). Solo si el subtítulo pisa más de la mitad: si se lee lo de arriba («DAD · 1987»), se queda.
    const over3 = titleRows > 0 && !cleanShot() ? [TITLE_BOX[2] - 10, TITLE_BOX[3] - (titleRows < 2 ? 85 : 0)] : null;   // …ni el número de la casa asomando por detrás del titular (1-1-2027)
    if (insert === "plano" && has("clean_frame") && (!noCaptions() || over3)) for (const m of inkedOf(b.s)) { const h = m.userData.letras as number, y = (v: number) => { SIGN_V.set(0, v, 0).applyMatrix4(m.matrixWorld).project(c); return SIGN_V.z > 1 || Math.abs(SIGN_V.x) > 0.8 ? NaN : (1 - SIGN_V.y) / 2 * H; }, a = y(h / 2), z = y(-h / 2), f = noCaptions() ? 0 : (Math.min(z, CAPTION_BAND[1]) - Math.max(a, CAPTION_BAND[0])) / Math.max(1, z - a), f3 = over3 ? (Math.min(z, over3[1]) - Math.max(a, over3[0])) / Math.max(1, z - a) : 0, k = Math.max(f > 0.42 ? Math.min(1, (f - 0.42) / 0.14) : 0, f3 > 0.2 ? Math.min(1, (f3 - 0.2) / 0.1) : 0);
      if (!k && m.userData.dim === undefined) continue; m.userData.dim = k; const mt = m.material as THREE.MeshBasicMaterial; mt.transparent = true; mt.opacity = 1 - k; }
    // GENTE CORTADA POR EL BORDE (23-12-2026, pendiente desde el 22-12; vídeo real del apagón: los vecinos de los lados salían con
    // media cara). Quien enseña menos de EDGE_MIN de su cuerpo por un lateral se quita en ese plano; el que cabe casi entero se queda.
    if (crowd?.members && !insert && crowd.act !== "sit_around" && crowd.act !== "lineup" && crowd.act !== "follow" && crowd.act !== "flee") {
      const right = SIGN_V2.set(1, 0, 0).applyQuaternion(c.quaternion);
      for (const m of crowd.members) { if (!m || !m.root.visible) continue;
        const q = SIGN_V.copy(m.root.position).setY(1.0); const x0 = q.clone().project(c), x1 = q.addScaledVector(right, EDGE_HALF_M).project(c);
        if (x0.z < -1 || x0.z > 1) continue;
        const hw = Math.abs(x1.x - x0.x), f = (1 + hw - Math.abs(x0.x)) / (2 * hw);
        if (f > 0 && f < EDGE_MIN) m.root.visible = false; }
    }
    PRE_CAM.copy(c, false); PRE_CAM.updateMatrixWorld();   // la cámara del plano, antes de su vaivén, sus temblores y sus acercamientos: con ella se coloca lo que es de todo el plano (lo de delante, lo del cielo)
    if (cleanShot() && !trav && !move && insert !== "plano") {
      const who = [...(insert ? [] : [w1 ? e3.root : null, w2 && person2 && e2 ? e2.root : null, ...(stS && stObj ? stObj.roles.map((q) => q.g) : []), ...(crowd?.members ?? []).map((m) => m?.root ?? null), ...ex.map((q) => q.root)]), ...siteFolk(b.s)].filter((q): q is THREE.Object3D => !!q?.visible);
      const heads = who.flatMap((o) => { const h = headAt(PRE_CAM, o); return h && h.top < Infinity && Math.abs(h.u) - h.r < 1 ? [{ u: h.u, r: h.r, v: 1 - (2 * h.top) / 1920, d: PRE_CAM.position.distanceTo(o.getWorldPosition(SIGN_V)) }] : []; });
      if (!insert) raiseScreens(b.s, PRE_CAM, heads);
      stOcc.push(...wholeSigns(b.s, PRE_CAM, shownPiece, named ?? "", heads, INDOOR.has(toonBase(name)), stS && stObj ? stObj.pieces.map((q) => q.g) : [], insert ? [] : platesOf(b.s))); if (!insert) lowStripe(b.s, PRE_CAM); }   // con la cámara puesta a mano, los carteles están donde tienen que estar
    // cámara en mano: tiembla un poco con el pánico, al huir y con los sustos (19-12-2026)
    const boomShake = fxKind === "boom" && bt > BOOM_AT && bt < BOOM_AT + 0.6 ? 0.08 * (1 - (bt - BOOM_AT) / 0.6) : 0;
    if (hero && !insert && !stF && (boomShake > 0 || fxKind === "zap" || ["panic", "run", "scream", "shiver"].includes(String(hero.pose)) || ["scared", "shock"].includes(String(hero.mood)))) {
      // 21-12-2026 (Luis: «falso movimiento»): con susto, grito o frío la cámara solo tiembla al empezar (0,7 s que se apagan); temblar todo el
      // beat con el personaje quieto parecía que se movía el suelo. Pánico, huir, rayo y explosión siguen temblando mientras duran.
      const keep = boomShake > 0 || fxKind === "zap" || ["panic", "run"].includes(String(hero.pose)), burst = keep ? 1 : Math.max(0, 1 - hero.bt / 0.7);
      const a = (0.016 + (fxKind === "zap" ? 0.012 : 0)) * burst + boomShake; c.position.x += a * (Math.sin(t * 13.1) + 0.5 * Math.sin(t * 27.3)); c.position.y += a * 0.7 * Math.sin(t * 17.7 + 1); c.rotateZ(0.004 * burst * Math.sin(t * 11)); c.updateMatrixWorld();
    }
    if (fallen) onFallen(c, fallen.k);
    if (hero && w1 && !insert && !stF && (!stS || has("cel_look")) && !hero.pov && !move && !trav && !fallen && hero.pose !== "walk" && hero.pose !== "run" && (has("cel_look") || !REACT_ZOOM.has(String(hero.take))))   // `trav`: al llegar, la cámara daba medio metro de golpe (26-12-2026)
      { const at = new THREE.Vector3(w2 && person2 ? (w1.X + w2.X) / 2 : w1.X, 1.5, w2 && person2 ? (w1.Z + w2.Z) / 2 : w1.Z); if (hero.pose === "climb") { /* él ya se mueve por el cuadro: acercándose le sacaba por la derecha */ } else if (has("clean_frame")) flatPush(c, at, hero.bt, bd); else liveCamera(c, at, hero.bt, shot); }
    // zoom de reacción (19-12-2026): con una reacción extrema la cámara se acerca de golpe a su cara y se queda ahí
    if (hero && w1 && !insert && !stF && !hero.pov && !(onStar && !STAR_B.isEmpty()) && REACT_ZOOM.has(String(hero.take))) {   // si el plano es de la cosa, no: la cámara se iba hacia donde estaría su cara y el cubo dorado salía cortado (26-12-2026)
      // con otro en el plano, se acerca solo hasta donde la cara del otro cabe entera (26-12-2026: al jefe y a la abuela les cortaba media cara)
      const eye = new THREE.Vector3(w1.X, 1.55, w1.Z); let most = 0.24;
      if (has("cel_look") && w2 && person2 && e2?.root.visible) { const from = c.position.clone(), fits = (q: number) => { c.position.lerpVectors(from, eye, q); c.updateMatrixWorld(); const h = headAt(c, e2.root); return !h || Math.abs(h.u) + h.r <= 1; }; placed(true); if (!fits(most)) { let lo = 0, hi = most; for (let i = 0; i < 7; i++) { const m = (lo + hi) / 2; if (fits(m)) lo = m; else hi = m; } most = lo; } placed(false); c.position.copy(from); c.updateMatrixWorld(); }
      const k = most * Math.min(1, hero.bt / 0.1); c.position.lerp(eye, k); c.updateMatrixWorld(); if (seeBeside) beside();
    }
    if (!insert && !stF && !hero?.pov) for (const q of [e3.root, e2?.root]) if (q?.visible) swayIn(c, q);   // borracho y pegado al borde: que al tambalearse no se le vaya media cara del cuadro (Tipsy.ts)
    // los signos, al final del todo: con la cámara que se acerca de golpe en una reacción, el corazón ya colocado se salía por el borde (26-12-2026)
    const others = w1 && !insert ? otherFaces(b.s, e3.root) : []; ema.fit(c, w1 ? new THREE.Vector3(w1.X, 1.5, w1.Z) : null, others, w1 ? headWorld(e3.root)?.x : undefined, has("clean_frame") && w1 && !insert ? platesOf(b.s).flatMap((o) => { if (!o.visible) return []; for (let q = o.parent; q; q = q.parent) if (!q.visible) return []; const r = rectOf(o, c); return r && r[2] - r[0] < 1000 && r[2] > 0 && r[0] < 1080 ? [[r[0] / 540 - 1, 1 - r[3] / 960, r[2] / 540 - 1, 1 - r[1] / 960] as [number, number, number, number]] : []; }) : []); (stream as { fit?: (c: THREE.Camera, f: THREE.Vector3[]) => void } | null)?.fit?.(c, others);
    if (w1 && !insert && hero && !hero.pov) { const hx = headWorld(e3.root); if (!e3.root.visible || (hx && Math.abs(SIGN_V.copy(hx).project(c).x) > 1.02)) { sweat.update(false, null, t); stream?.update(false, null, t); dizzy.update(false, null, t); } }   // de quien no sale en el plano no quedan sus gotas flotando en el borde (26-12-2026)
    pov.g.visible = false;
    if (hero?.pov && w1 && !insert && !stF) {   // POV: cámara en sus ojos mirando hacia el sitio; él no sale, sus brazos sí
      c.position.set(w1.X, 1.6, w1.Z); confine(c.position, room); c.fov = 66; c.updateProjectionMatrix();
      c.lookAt(w1.X + 0.15 * Math.sin(t * 0.6), 1.32 + 0.03 * Math.sin(t * 1.7), w1.Z - 5); c.updateMatrixWorld();
      e3.root.visible = false; pov.g.visible = true; pov.g.position.copy(c.position); pov.g.quaternion.copy(c.quaternion);
      const up = ["eat", "drink", "phone"].includes(String(hero.pose)) ? Math.min(1, hero.bt / 0.4) * (0.75 + 0.25 * Math.sin(t * 4.2)) : 0;
      const bob = hero.pose === "walk" || hero.pose === "run" ? Math.sin(t * (hero.pose === "run" ? 11 : 7)) : 0;
      pov.R.a.rotation.set(-1.05 - 0.35 * up + 0.08 * bob, 0, 0.16 + 0.3 * up); pov.L.a.rotation.set(-1.05 - 0.08 * bob + 0.05 * Math.sin(t * 2.3), 0, -0.16);
      Object.entries(pov.props).forEach(([kk, o]) => { o.visible = kk === hero!.prop; });
      pov.g.updateMatrixWorld(true); if (!has("cel_look")) ([[pov.L, -1], [pov.R, 1]] as const).forEach(([q, sd]) => { const ps = String(hero!.pose), to = sd > 0 && hero!.prop ? "grip" : ps === "point" && sd > 0 ? "point" : ["punch", "clench", "flex", "run"].includes(ps) ? "fist" : ["panic", "cheer", "scream", "recoil", "shrug", "wave"].includes(ps) ? "open" : "soft"; HANDS.get(q.palm)?.pose({ to }); });
      if (has("cel_look")) {   // brazos más de frente (25-12-2026): tan tumbados, de la mano solo se veía un muñón. Codo abajo y fuera, mano arriba y dentro, y cada gesto con su movimiento
        const ps = String(hero.pose), open2 = ["panic", "cheer", "scream", "recoil", "shrug", "wave"].includes(ps), hit = ps === "punch", V = new THREE.Vector3();
        ([[pov.L, -1], [pov.R, 1]] as const).forEach(([q, sd]) => { const own = sd > 0, u = own ? up : 0, b2 = sd * bob, jab = hit ? Math.max(0, Math.sin(t * 7 + (own ? 0 : Math.PI))) ** 2 : 0, pt = own && ps === "point" ? Math.min(1, hero!.bt / 0.25) : 0, sh = open2 ? 0.05 * Math.sin(t * 17 + sd) : 0, spare = has("clean_frame") && !own && !open2 && !hit && (!!hero!.prop || ps === "point") ? 0.5 : 0, stroll = has("clean_frame") && ps === "walk";   // la que no hace nada se va del cuadro: era un muñón colgando (27-12-2026); andando, los puños
          q.a.position.set(sd * (0.25 - 0.06 * u - 0.05 * pt - (open2 ? 0.09 : 0) + (stroll ? 0.05 : 0)), -0.62 - spare - (stroll ? 0.03 : 0) + 0.05 * b2 + 0.1 * u + (open2 ? 0.14 : 0) + 0.06 * pt + 0.006 * Math.sin(t * 2.1 + sd), -0.45 - 0.05 * b2 + 0.1 * u - 0.24 * jab - 0.1 * pt);
          q.a.rotation.set(-0.62 + 0.24 * u + (open2 ? 0.24 : 0) - 0.42 * jab - 0.12 * pt + 0.07 * b2, 0, sd * (open2 ? 0.0 : 0.22 + 0.16 * u - 0.1 * pt) + sh); q.a.updateWorldMatrix(true, true);
          V.set(open2 ? 0.1 * sd : pt ? -0.2 : -sd, pt ? -1 : -0.15, open2 ? -1 : -0.45).normalize().applyQuaternion(c.quaternion); HANDS.get(q.palm)?.pose({ to: own && hero!.prop ? "grip" : pt ? "point" : hit || stroll || ["clench", "flex", "run"].includes(ps) ? "fist" : open2 ? "open" : "soft", life: 0.05 * Math.sin(t * 2.3 + sd), palm: [V.x, V.y, V.z] }); });
      }
    }
    if (!room && b.s.userData.skyC) { poseCamera(SKY_CAM, camDef(b.name), 0, size ? fitPerson(b.name, size).dy : 0, shot, undefined); if (cast.length) frameCast(SKY_CAM, cast, PERSON_M); SKY_CAM.updateMatrixWorld(); }   // el sol y la luna, según el plano al empezar: no bailan con la cámara
    const own = !tod && lights !== "party" ? (b.s.userData.noche as "lamp" | "dark" | "sky" | undefined) : undefined, dark = !!room && (lights === "off" || own === "dark" || tod === "night" && b.s.userData.noche === "dark"), hour = dark || own ? "night" : tod === "day" ? undefined : tod, aim2 = insert && focusO ? focusO.getWorldPosition(new THREE.Vector3()) : null, castX = aim2 ? aim2.x : cast.length ? cast.reduce((q, w) => q + w.X, 0) / cast.length : 0, castZ = aim2 ? aim2.z + 0.6 : cast.length ? cast.reduce((q, w) => q + w.Z, 0) / cast.length : 0.8;   // `"lights": "off"`: a oscuras, solo la luna (25-12-2026)
    screenGlow(has("cel_look") && hour === "night" && (dark || !room) && !insert && person && !person2 && person.prop && (person.prop === "smartphone" || /^phone_(?!light|dead)/.test(person.prop)) && !["phone", "phone_loud", "phone_whisper", "throw"].includes(String(person.pose)) ? 0.96 + 0.04 * Math.sin(t * 9) : 0); if (has("clean_frame") && hour === "night" && !room) poolGlow(Math.max(MOONLIT, poolAt(nightLamps(b.s, dark, true), castX, castZ)));   // «scrolling at 3 AM»
    const haze = atm.update(b.s, weather, hour, !!room, c, t, SKY_CAM, dark, lapse ? Math.pow(1 - Math.min(1, Math.max(0, bt) / 1.9), 2.2) : 0);
    (b.s.userData.guest as ((c: THREE.PerspectiveCamera, t: number, sun?: THREE.Vector3 | null) => void) | undefined)?.(PRE_CAM, t, b.s.children.find((o) => o.name === "cielo")?.userData.sun as THREE.Vector3 | null | undefined);   // lo que cruza el cielo (SkyGuests.ts), ya con el sol en su sitio
    nightKey.update(b.s, hour === "night" && !insert && cast.length > 0, castX, castZ, c, !!room, dark);
    birds.update(!room && !insert && !weather && tod !== "night" && !NO_BIRDS.has(toonBase(b.name)), c, t);
    motes.update(c, t, !has("clean_frame") /* eran cuadraditos sueltos delante de todo (27-12-2026) */ && !insert && !weather && (MOTE_SETS.has(toonBase(b.name)) || lights === "party" || tod === "night" && !!room && !has("cel_look")));
    party.update(b.s, (lights === "party" || stS?.step.lights === "party") && !insert, t, w1?.X ?? 0, w1?.Z ?? 0, room ? room.ceil : 7, room ? room.hx : 6, c, !!room);
    const sb = !burst && stS?.step.burst && !stF ? { kind: stS.step.burst as Burst, bt: stS.sbt, seed: 7 } : burst;
    fx.update(sb && w1 && !insert ? sb.kind : null, sb?.bt ?? 0, w1?.X ?? 0, w1?.Z ?? 0, c, sb?.seed ?? 0, PERSON_M);
    // 21-12-2026: lo que la cámara tiene pegado o la envuelve (un árbol en un giro, una viga del ático con la grúa) no sale en este
    // fotograma (truco de rodaje): si no, el plano cercano lo corta y media pantalla se ve negra. Nunca paredes, suelos ni personajes.
    c.updateMatrixWorld(); if (!(insert && focusO?.userData.plano)) for (const o of camBlockers(b.s, c.position, [e3.root, pov.g, ...(e2 ? [e2.root] : [])])) if (o.visible) { o.visible = false; stOcc.push(o); }
    const stKey = stS ? `${shotKey}|${stS.step.n}` : shotKey, stageOpen = !stS || (stS.step.shot !== "detail" && has("clean_frame"));   // en una acción montada (el juicio, la boda), también en sus planos abiertos: cada paso, el suyo
    if (b.s.userData.fore && !insert && !stF && stageOpen && !move && !trav && cast.length && !hero?.pov && !hero?.pole && !hero?.path && !lieAt && !lieAt2 && !bedOn) placeFore(b.s, c, PRE_CAM, stKey, PRE_CAM.position.distanceTo(new THREE.Vector3(castX, 1, castZ)), () => {   // algo del sitio por delante, en la esquina de abajo que esté libre
      const R: Rect[] = [], add = (r: Rect | null, grow = 0, down = 0) => { if (r) R.push([r[0] - grow, r[1], r[2] + grow, r[3] + down]); };   // con aire: se mueven durante el plano
      if (w1 && e3.root.visible) add(standRect(w1.X, w1.Z, PRE_CAM, giantK(hero), ride ? 1 : 0.62), 40, 46); if (w2 && person2 && e2?.root.visible) add(standRect(w2.X, w2.Z, PRE_CAM), 40, 46);
      if (pushAt) add(standRect(pushAt.X, pushAt.Z, PRE_CAM), 20, 30); crowd?.members?.forEach((m) => { if (m?.root.visible) add(standRect(m.root.position.x, m.root.position.z, PRE_CAM, 1, 0.5), 10, 20); });
      if (stS && stObj) { stObj.roles.forEach((q) => { if (q.g.visible) add(standRect(q.g.position.x, q.g.position.z, PRE_CAM, 1, 0.55), 30, 40); }); stObj.pieces.forEach((q) => { if (q.g.visible) add(rectOf(q.g, PRE_CAM)); }); }
      b.s.children.forEach((o) => { if (!o.visible || o.userData.passing) return; const kind = String(o.userData.kind); if (["person", "mascot", "animal", "seated"].includes(kind)) { const at = spotOf(o); if (at) add(standRect(at.x, at.z, PRE_CAM, 1, kind === "animal" ? 0.8 : 0.5), 30, 30); } else if (["car", "vehicle"].includes(kind) || o.userData.near) add(rectOf(o, PRE_CAM)); });
      platesOf(b.s).forEach((o) => add(rectOf(o, PRE_CAM))); if (b.focus) add(rectOf(b.focus, PRE_CAM)); return R; });
    if (b.s.userData.upper && cleanShot() && room && !insert && !stF && stageOpen && !move && !trav && cast.length && !hero?.pov && !hero?.pole && !hero?.path && lights !== "party") {   // lo que cuelga del techo: solo sin titular, y si cabe entre cabezas, carteles y cuadros
      const from = PRE_CAM.position, fh = new THREE.Vector3(0, 0, -1).applyQuaternion(PRE_CAM.quaternion).setY(0).normalize(), deep = (x: number, z: number) => (x - from.x) * fh.x + (z - from.z) * fh.z, mid = deep(castX, castZ);
      placeUpper(b.s, PRE_CAM, stKey, { x: castX, z: castZ }, room, () => {
        const R: Rect[] = [], add = (r: Rect | null, grow = 0, over = 0) => { if (r && !(r[0] === 0 && r[1] === 0 && r[2] === 1080 && r[3] === 1920) /* lo que queda detrás de la cámara no estorba */) R.push([r[0] - grow, r[1] - over, r[2] + grow, r[3]]); };
        const stand = (x: number, z: number, tall = 1.84, half = 0.42) => add(boxRect(new THREE.Box3(new THREE.Vector3(x - half, 0, z), new THREE.Vector3(x + half, tall, z)), PRE_CAM));   // de los pies a la coronilla, esté como esté
        if (w1 && e3.root.visible) stand(w1.X, w1.Z, (ride ? 2.3 : 1.84) * giantK(hero), (ride ? 0.9 : 0.42) * giantK(hero)); if (w2 && person2 && e2?.root.visible) stand(w2.X, w2.Z, person2.ride ? 2.3 : 1.92, person2.ride ? 0.9 : 0.42);
        crowd?.members?.forEach((m) => { if (m?.root.visible) stand(m.root.position.x, m.root.position.z, 2.02 + m.root.position.y); });   // y el grupo: la maceta le salía de la cabeza al sargento de la mesa (27-12-2026)
        if (stS && stObj) { stObj.roles.forEach((q) => { if (q.g.visible) stand(q.g.position.x, q.g.position.z, 1.94 + q.g.position.y); }); stObj.pieces.forEach((q) => { if (q.g.visible) add(boxRect(solidBox(q.g), PRE_CAM), 6, 6); }); }
        b.s.children.forEach((o) => { const u = o.userData, kind = String(u.kind ?? ""); if (!o.visible || u.passing || u.fore || u.upper) return; if (["person", "mascot", "animal", "seated"].includes(kind)) { const at = spotOf(o); if (at) stand(at.x, at.z, 1.94); return; }
          const it = String(u.pieza ?? (kind || (u.air && o.name !== "lámpara" && o.name !== "plafón" && o.position.y > 2.2 ? "colgado" : ""))); if (u.wallSign || o.name === "reloj" || o.name === "cuadro") add(rectOf(o, PRE_CAM), 8, 8); else if (it && !u.plane && !u.decor && o.position.z > room.z0 - 0.1 && !["room", "rug", "litter"].includes(it) && (!FILL.test(it) || deep(o.position.x, o.position.z) < mid + 0.9)) add(boxRect(solidBox(o), PRE_CAM), 6, 6); });
        platesOf(b.s).forEach((o) => add(rectOf(o, PRE_CAM), 14, 14)); if (b.focus) add(rectOf(b.focus, PRE_CAM), 10, 10); return R; }); }
    if (has("clean_frame")) { lastArms(b.s); lastThings(b.s); }   // con todo ya colocado, los brazos de cada uno por fuera de él (Clear.ts, 28-12-2026) y lo que cae o llevan, sin atravesar a nadie (Things.ts, 29-12-2026)
    if (ENSAYO) {   // ensayo: se mide y no se dibuja (Ensayo.ts)
      const on: { n: string; root: THREE.Object3D; pose: string }[] = []; if (person && !insert && e3.root.visible) on.push({ n: NARRATOR, root: e3.root, pose: String(hero?.pose ?? person.pose) }); if (person2 && e2 && !insert && e2.root.visible) on.push({ n: String(who2 ?? "otro"), root: e2.root, pose: String(person2.pose) });
      if (insert === "plano") folkOf(b.s, on).forEach((q) => { const h = headSpot(c, q.root); if (h && h.r * 540 > 55 && Math.abs(h.u) < 1.25 && Math.abs(h.v) < 1.1) on.push({ ...q, n: `${q.n}#${b.s.children.indexOf(q.root)}`, pose: String(q.root.userData.pose ?? "") }); });   // con la cámara puesta a mano, los actores son piezas del sitio (27-12-2026: no se medía a ninguno)
      ensayar(Math.round(VOICE.now * 30), `${name}|${shot}`, b.s, c, on.map((q) => ({ ...q, head: headSpot(c, q.root) })), { bt: Math.round(bt * 1000) / 1000, m: move ?? null, k: b.focus?.userData.cut || undefined, i: !!insert, fx: fxKind ?? null, nom: Math.round(VOICE.now * 30) % 6 ? undefined : namedSeen(b.s, c, named ?? "", on.map((q) => q.root)), ...airOf(Math.round(VOICE.now * 30), `${name}|${shot}`, b.s, c, on, folkOf(b.s, on)), cara: Math.round(VOICE.now * 30) % 6 ? undefined : veiled(b.s, c, [...on, ...folkOf(b.s, on)]), fore: Math.round(VOICE.now * 30) % 3 ? undefined : foreHits(b.s, c, [...on, ...b.s.children.filter((o) => o.visible && ["person", "mascot", "animal"].includes(String(o.userData.kind))).map((o) => ({ n: String(o.userData.kind), root: o }))]) });
      stOcc.forEach((o) => { o.visible = true; }); return; }
    smears?.draw(c);
    if (sid) { const q = insert ? null : (person ? headSpot(c, e3.root) : null) ?? (person2 && e2 ? headSpot(c, e2.root) : null); setHead(sid, q ? { cv: ref.current, ...q } : null); }   // 25-12-2026: el círculo, la estrella y los golpes, centrados en su cara
    if (CAVITY) {
      const p = pRef.current ??= makePost(W * Qr(), H * Qr());
      if (p.studio) {
        const base = toonBase(b.name);
        setStudio(p.studio, c, base, room, haze ?? HORIZON[base] ?? 0xe2f3ff, insert && focusO ? [] : cast);
        if (has("clean_frame")) {   // fondo limpio: un óvalo bajo cada uno, y lo de detrás un tono más suave (ClayDepth)
          const u = p.studio, seen = new Set<THREE.Object3D>(), L: [number, number, number, number][] = [], put = (o: THREE.Object3D | null | undefined, half: number, y0?: number) => { if (!o || !o.visible || seen.has(o) || L.length >= SPOTS_N) return; seen.add(o); const q = o.getWorldPosition(new THREE.Vector3()), k = o.getWorldScale(new THREE.Vector3()).x, f = feetOf(o), g = y0 ?? (q.y > 0.3 ? q.y : 0); L.push(...longShade(o, [f?.x ?? q.x, g, f?.z ?? q.z, half * k * (f ? 1 - 0.45 * Math.min(1, Math.max(0, f.y - g - 0.04) / 0.9) : 1)])); };   // saltando, el óvalo se queda en el suelo y encoge; tendido, se alarga (Tidy.longShade)
          // quien no lleva piernas está metido en algo (la litera, el taxi, detrás de un mostrador): su óvalo salía suelto en el suelo (31-12-2026)
          function legless(o: THREE.Object3D): boolean { const had = o.userData.sinPiernas as boolean | undefined; if (had !== undefined) return had; let n = !!o.userData.noLegs; if (!n) o.traverse((q) => { if (q.userData.celActor && q.userData.noLegs) n = true; }); o.userData.sinPiernas = n; return n; }
          const riding = (q: { ride?: string } | null | undefined) => !!q?.ride && !ride?.push, down = (q: { pose?: unknown } | null | undefined) => !!q && LYING.has(aliasOf(String(q.pose)));
          if (!insert || insert === "actor") { if (w1 && (!lieAt && !down(hero) || lieAt && lieAt.y === undefined && down(hero)) && !bedOn) put(seat?.visible ? seat : e3.root, riding(person) ? 0.62 : 0.4, 0); if (w2 && person2 && (!lieAt2 && !down(person2) || lieAt2 && down(person2))) put(seat2?.visible ? seat2 : e2?.root, riding(person2) ? 0.62 : 0.4, 0); }
          (crowd?.members ?? []).forEach((m) => put(m?.root, 0.38)); ex.forEach((q) => put(q.root, 0.42)); if (stS && stObj) stObj.roles.forEach((q) => put(q.g, 0.38)); siteFolk(b.s).forEach((o) => { if (o.userData.kind !== "seated" && !legless(o)) put(o, 0.38); }); creatures(b.s).forEach((o) => put(o, 0.34));
          u.tidy.value = 1; u.spots.value.forEach((v, i) => (L[i] ? v.set(...L[i]) : v.set(0, 0, 0, 0))); { const e = c.matrixWorld.elements, n = Math.hypot(e[0], e[2]) || 1; u.spotAxis.value.set(e[0] / n, -e[2] / n); } const fiesta = lights === "party" || stS?.step.lights === "party", dim2 = hour === "night" || dark || fiesta; u.dusk.value = fiesta && !insert ? (room ? 0.56 : 0.32) : 0; u.calm.value.set(dim2 ? 0.12 : 0.2, dim2 ? 0 : 0.12); u.focusD.value = insert && aim2 ? c.position.distanceTo(aim2) + ((focusO?.userData.depth as number | undefined) ?? 1.2) /* `plano` con `depth`: hasta cuántos metros por detrás sigue siendo la historia (el petróleo, el dinosaurio) y no fondo */ : c.position.distanceTo(new THREE.Vector3(castX, 1, castZ)); }
        const pu = p.mat.uniforms; if (pu.camR) { (pu.camR.value as THREE.Matrix3).setFromMatrix4(c.matrixWorld); { const lit = room && !weather && lights !== "party" && (!hour || hour === "sunset" || hour === "night" && (dark || own === "lamp" || tod === "night")); setBeam(pu, lit ? ((b.s.userData.wallLight ??= wallLight(sameSpot(base, b.s.userData.desc).map(saysOf), TOWN.seed, room!.ceil, !!b.s.userData.glazed || sameSpot(base).some((q) => q.windows))) as WallLight) : null, !hour ? "day" : hour === "sunset" ? "sunset" : "moon"); } setNight(pu, hour === "night" && lights !== "party" ? { x: castX, z: castZ, dark, lamps: nightLamps(b.s, dark, !room), street: !room } : null); }
      }
      setLook((p.quad.material as THREE.ShaderMaterial).uniforms, c, { calm: opening,
        hero: stLook && hero ? { X: stLook.x, Z: stLook.z, pose: "stand", bt: 9, mood: "neutral" } : hero && w1 && !insert ? { X: w1.X, Z: w1.Z, pose: String(hero.pose), bt: hero.bt, mood: String(hero.mood), ...(hero.pose === "fall" && has("clean_frame") ? { hit: hero.spill === "faint" ? 99 : hitAt(hero) /* un desmayo es blando */, at: [w1.X + spillSpot(hero) * e3.root.scale.x, 0.25] as [number, number] } : {}) } : null,
        focus2: second && person2 && w2 && !insert && !stLook ? { X: w2.X, Z: w2.Z } : null, two: !!(person2 && w2 && !insert && !stLook),
        close: !insert && (move === "face" || !!hero?.pov || (stS ? stS.step.shot !== "wide" : false) || (size ?? 0) >= 0.4),
        evBt: fxKind === "boom" || smash ? bt : -1, evAt: fxKind === "boom" ? BOOM_AT + 0.05 : SMASH_AT,
        wx: !!weather, spot: !!spotlight, zap: fxKind === "zap", t,
        base: toonBase(b.name), indoor: !!room, tod: hour, party: lights === "party" || stS?.step.lights === "party", grade,
        stage: stS ? `${stS.def === STAGES.boss_fight ? "boss_fight" : stS.def === STAGES.powerup ? "powerup" : ""}:${stS.step.n}:${stS.sbt.toFixed(3)}` : "",
      });
      const asWas = onSheets(sheets, c);
      renderCavity(rRef.current, p, b.s, c);
      asWas();
    } else { c.layers.enable(OVER_INK); rRef.current.render(b.s, c); }
    stOcc.forEach((o) => { o.visible = true; });
    checkGl(rRef.current);
  });
  const blur = moveBlur(move, bt);
  return <canvas ref={ref} width={W * Qr()} height={H * Qr()} style={{ position: "absolute", inset: 0, width: W, height: H, opacity, filter: blur > 0.3 ? `blur(${blur.toFixed(1)}px)` : undefined }} />;
};

/** Pone la cámara como al empezar el plano (`pose`) para decidir el encuadre y devuelve cómo volver a la de este fotograma con lo decidido: el mismo acercamiento y el mismo corrimiento. */
function holdStill(c: THREE.PerspectiveCamera, pose: () => void): () => void {
  const p = c.position.clone(), q = c.quaternion.clone(), fov = c.fov, m = c.projectionMatrix.clone(); pose(); const e = c.projectionMatrix.elements, e0 = [e[0], e[8], e[9]];
  return () => { const z = e[0] / e0[0], d8 = e[8] - z * e0[1], d9 = e[9] - z * e0[2]; c.position.copy(p); c.quaternion.copy(q); c.fov = fov; c.projectionMatrix.copy(m); e[0] *= z; e[5] *= z; e[8] = z * e[8] + d8; e[9] = z * e[9] + d9; c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); c.updateMatrixWorld(); };
}

/** SITIO PARA LOS CODOS (26-12-2026, C-76, medido con el ensayo: en el restaurante la mesa quedaba justo a su espalda y los brazos de los dos se metían hasta 17 cm en el mantel en quince planos). El
 *  mueble de media altura que tienen pegado por detrás se aparta lo justo (como mucho 60 cm), con lo que lleva encima. Devuelve qué ha movido y cuánto, para volver a ponerlo en su sitio. */
export const ELBOW = { z: 0.5, x: 0.62, most: 0.6 }, STAYS = new Set(["person", "seated", "crowd", "animal", "mascot", "vehicle", "bed", "sofa", "sign", "building", "fence", "wall"]);
export function elbowRoom(s: THREE.Object3D, mains: { X: number; Z: number }[], keep: (o: THREE.Object3D) => boolean): [THREE.Object3D, number][] {
  const out: [THREE.Object3D, number][] = [], B = new THREE.Box3(), Q = new THREE.Box3(), C = new THREE.Vector3(); if (!mains.length) return out;
  for (const o of s.children) { const kind = String(o.userData.kind ?? ""); if (!kind || !o.visible || STAYS.has(kind) || o.userData.air || o.userData.near || o.userData.nearX !== undefined || o.userData.celActor || keep(o)) continue; B.setFromObject(o); B.getCenter(C);
    if (B.isEmpty() || B.max.x - B.min.x > 2.6 || B.max.z - B.min.z > 2.2 || B.max.y < 0.62 || B.min.y > 0.5) continue; let push = 0;
    for (const m of mains) if (B.max.x > m.X - ELBOW.x && B.min.x < m.X + ELBOW.x && C.z < m.Z - 0.2) push = Math.max(push, B.max.z - (m.Z - ELBOW.z));
    if (push < 0.02 || push > ELBOW.most) continue; const on = s.children.filter((q) => { if (q === o || !q.visible || STAYS.has(String(q.userData.kind ?? "")) || (q as THREE.Mesh).userData.merged) return false; Q.setFromObject(q); if (Q.isEmpty() || Q.min.y < 0.4 || Q.min.y > B.max.y + 0.12) return false; const c = Q.getCenter(new THREE.Vector3()); return c.x > B.min.x && c.x < B.max.x && c.z > B.min.z && c.z < B.max.z && Q.max.x - Q.min.x < B.max.x - B.min.x + 0.1; });
    for (const q of [o, ...on]) { q.position.z -= push; out.push([q, push]); } }
  return out;
}

/** A QUÉ DISTANCIA SE PONE LA CÁMARA EN UN PLANO DE DETALLE (26-12-2026, medido con el ensayo): iba según lo que mide la pieza EN ESE fotograma, y la cámara daba un tirón de casi dos metros
 *  cuando el oso levantaba la zarpa o se derretía el algodón. Ahora se mide una vez por plano, en cinco momentos (sale igual se dibuje el fotograma que se dibuje), y ya no se mueve. */
function shotWidth(o: THREE.Object3D, t0: number, d: number, at: (u: number) => void): number {
  const k = `${t0.toFixed(2)}|${d.toFixed(2)}`, had = o.userData.shotW as { k: string; w: number } | undefined; if (had?.k === k) return had.w; const bt = BEAT.bt, L: number[] = [];
  for (const u of [0, 0.25, 0.5, 0.75, 1]) { at(u * d); L.push(new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3()).x); }
  at(bt); L.sort((a, b) => a - b); const w = Math.max(L[2], 0.86 * L[4]); o.userData.shotW = { k, w }; return w;
}

/** Escenario completo en 3D (Luis, 12-12-2026: «lo que se genere tiene que ser completo… no vale con generar solo la parte que se ve»):
 *  desde cada plano y con cada movimiento de cámara (giros, grúa, vértigo, latigazo, zoom de choque) se lanzan rayos por todo el encuadre.
 *  Interior: todos tienen que chocar con algo (paredes, techo, suelo o, por la ventana, el patio y el cielo). Exterior: todo lo que mira
 *  por debajo del horizonte tiene que chocar con el suelo o con algo. Un rayo al vacío para la comprobación (y el render). */
const VOID_DONE = new Set<string>();
function voidCheck(name: string, b: Built) {
  const d = camDef(name), base = toonBase(name), indoor = INDOOR.has(base), room = indoor ? ROOMS[base] ?? ROOMS.toon_living : undefined;
  const f = fitPerson(name, 0.33), rc = new THREE.Raycaster(), targets: THREE.Object3D[] = [];
  b.s.traverse((o) => { if ((o as THREE.Mesh).isMesh && !(o as THREE.InstancedMesh).isInstancedMesh && !o.userData.glass && !o.userData.merged) targets.push(o); });   // piezas sueltas (rápido: cada una con su esfera); sin las matas de hierba   // sin las matas de hierba (miles de instancias): el suelo ya está debajo
  b.s.updateMatrixWorld(true);
  const covered = coverage(targets);
  // 21-12-2026: la cámara tampoco puede quedar metida en una pieza ni a menos de 12 cm (el plano cercano la corta y se ve su interior
  // en negro: la cabina del avión con «orbit» quedaba bajo los portaequipajes). Piezas y barras corridas (portaequipajes, mostradores), no paredes ni suelos.
  const solidOf = targets.map((o) => { const bx = new THREE.Box3().setFromObject(o), z = bx.getSize(new THREE.Vector3()); return !bx.isEmpty() && [z.x, z.y, z.z].filter((v) => v > 6).length < 2 && Math.min(z.x, z.y, z.z) > 0.08 ? bx : null; });   // paredes y suelos (2 lados grandes) no
  const isAncestor = (a: THREE.Object3D, o: THREE.Object3D) => { for (let p = o.parent; p; p = p.parent) if (p === a) return true; return false; };
  const moves: [string | null, number][] = [[null, 0], ["orbit", 0], ["orbit", 2], ["spin", 2], ["crane", 2], ["vertigo", 2], ["track", 0], ["whip", 0]];
  const c = PCAM;
  for (let shot = 0; shot < SHOTS.length; shot++) for (const [mv, u] of moves) for (const ins of b.focus ? [false, true] : [false]) {
    if (ins && mv && !["crash", "push"].includes(mv) && mv !== null) continue;
    for (const im of ins ? [null, "crash", "push"] : [mv]) {
      const w = personWorld(name, 0.36, 0.33, 2, shot), pivot = new THREE.Vector3(w.X, 1.0, w.Z); poseCamera(c, d, 2, f.dy, shot, room);   // personWorld mueve PCAM: antes, no después
      if (ins && b.focus) {
        const p = b.focus.getWorldPosition(new THREE.Vector3()), n = new THREE.Vector3(0, 0, 1).applyQuaternion(b.focus.getWorldQuaternion(new THREE.Quaternion()));
        const wd = new THREE.Box3().setFromObject(b.focus).getSize(new THREE.Vector3()).x; c.position.copy(p).addScaledVector(n, Math.max(1.6, wd * 2.9)); c.fov = 40; c.updateProjectionMatrix(); c.lookAt(p); c.updateMatrixWorld();
        if (im) applyMove(c, im, im === "crash" ? 0 : 2, 2, p.clone(), p.clone(), true, room); else { confine(c.position, room); c.lookAt(p); c.updateMatrixWorld(); }
      } else if (im) { const look = new THREE.Vector3(0, 0, -1).applyQuaternion(c.quaternion).multiplyScalar(c.position.distanceTo(pivot)).add(c.position); applyMove(c, im, u, 2, pivot, look, false, room); }
      c.updateMatrixWorld(); c.updateProjectionMatrix();
      if (!ins) { const hidden = camBlockers(b.s, c.position), shown = targets.filter((o, i) => solidOf[i] && !hidden.some((h) => h === o || isAncestor(h, o)));
        const hitBox = shown.map((o) => solidOf[targets.indexOf(o)]!).find((bx) => bx.clone().expandByScalar(0.12).containsPoint(c.position));
        if (hitBox) throw new Error(`${name}: con la cámara ${mv ?? "fija"} (plano ${shot}) la cámara queda dentro o pegada a una pieza en ${hitBox.getCenter(new THREE.Vector3()).toArray().map((v) => v.toFixed(1)).join(", ")}: se vería su interior en negro`); }
      for (const nx of [-0.97, -0.35, 0.35, 0.97]) for (const ny of [-0.97, -0.45, 0.1, 0.55, 0.97]) {
        rc.setFromCamera(new THREE.Vector2(nx, ny), c); rc.far = indoor ? 320 : 800; rc.layers.enableAll();
        if (!indoor && rc.ray.direction.y > -0.03) continue;
        if (!covered(rc))
          throw new Error(`${name}: escenario incompleto — por el ${nx < -0.3 ? "lado izquierdo" : nx > 0.3 ? "lado derecho" : "centro"} ${ny > 0.3 ? "de arriba" : ny < -0.3 ? "de abajo" : ""} del encuadre se ve el vacío (plano ${shot}, ${ins ? "detalle " : ""}${im ?? "sin movimiento"}, cámara ${c.position.toArray().map((v) => v.toFixed(1)).join(", ")})`);
      }
    }
  }
}
/** Comprobación sin navegador de todos los escenarios (tools/check_sets.mjs, test_world_rules.py): construye cada uno y deja que
 *  camera() aplique las normas (flotar, tamaño real, delante del personaje, calzada, objetos que se atraviesan en 40 s). */
export function checkAllSets(only?: string[]): { name: string; error: string }[] {
  return TOON_SETS.filter((n) => !only || only.includes(n)).map((name) => {
    try {
      const b = SETS[name]();
      const twin = has("clean_frame") ? sameHeight(b.s).find(([a]) => a > 0.25) : undefined; if (twin) throw new Error(`${name}: dos suelos a la misma altura, que parpadean (${twin[0].toFixed(1)} m²: ${twin[1]}); separa uno 3 mm`);
      // el personaje tampoco pisa la calzada, esté donde esté (fx), en cualquier plano y momento
      const roads: THREE.Box3[] = []; b.s.traverse((o) => { if (o.userData.road) roads.push(new THREE.Box3().setFromObject(o)); });
      for (const size of [undefined, 0.33]) for (let fx = 0; fx <= 1.001; fx += 0.1) for (let shot = 0; shot < SHOTS.length; shot++) for (let t = 0; t <= 20; t += 2.5) {
        const w = personWorld(name, fx, size, t, shot), r = roads.find((q) => w.X + 0.3 > q.min.x && w.X - 0.3 < q.max.x && w.Z + 0.2 > q.min.z && w.Z - 0.2 < q.max.z);
        if (r) throw new Error(`${name}: el personaje pisa la calzada (fx ${fx.toFixed(1)}, plano ${shot}, x ${w.X.toFixed(1)}, z ${w.Z.toFixed(1)})`);
        const f = size ? fitPerson(name, size) : { Z: camDef(name).stand, dy: 0 }; poseCamera(PCAM, camDef(name), t, f.dy, shot);
        const feet = toScreen(new THREE.Vector3(w.X, 0, w.Z)), head = toScreen(new THREE.Vector3(w.X, PERSON_M, w.Z)), half = 0.25 * (feet.y - head.y);
        if (feet.x - half < -5 || feet.x + half > W + 5) throw new Error(`${name}: el personaje se sale del encuadre (fx ${fx.toFixed(1)}, plano ${shot}, t ${t} s, x en pantalla ${feet.x.toFixed(0)})`);
      }
      // Mantener el margen para los brazos y el tercio incluso al inicio del barrido.
      const checks: [string, number][] = [["track", 0], ["track", 1], ["track", 2]];
      if (cutFix()) checks.push(["whip", 0], ["whip", .10], ["whip", SWEEP]);
      for (const fx of [0.25, 0.75]) for (let shot = 0; shot < SHOTS.length; shot++) for (const [motion, t] of checks) {
        const w = personWorld(name, fx, 0.33, t, shot);
        poseCamera(PCAM, camDef(name), t, fitPerson(name, 0.33).dy, shot);
        const pivot = new THREE.Vector3(w.X, 1, w.Z);
        const look = PCAM.getWorldDirection(new THREE.Vector3()).multiplyScalar(PCAM.position.distanceTo(pivot)).add(PCAM.position);
        applyMove(PCAM, motion, t, 2, pivot, look, false, ROOMS[toonBase(name)]);
        frameCast(PCAM, [w], PERSON_M);
        const feet = toScreen(new THREE.Vector3(w.X, 0, w.Z)), head = toScreen(new THREE.Vector3(w.X, PERSON_M, w.Z));
        if (feet.y - head.y > H / 3 * (has("tight_frame") ? BIG : 1) + 0.5 || Math.abs(head.x - W / 2) > 0.266 * W)   // plano lleno (22-12-2026): ≈ 0,40 del alto
          throw new Error(`${name}: ${motion} recorta o agranda al personaje (plano ${shot})`);
      }
      // pareja (cast: secondary): Earl a la izquierda y el secundario a la derecha, separados, los dos enteros en pantalla y fuera de la calzada
      if (!NO_PAIR.has(toonBase(name))) for (let shot = 0; shot < SHOTS.length; shot++) for (let t = 0; t <= 20; t += 5) {
        const [a, c] = pairWorld(name, 0.3, 0.72, 0.33, t, shot);
        if (Math.hypot(c.X - a.X, c.Z - a.Z) < PAIR_GAP * 0.8) throw new Error(`${name}: los dos personajes se pisan (plano ${shot}, t ${t} s)`);
        poseCamera(PCAM, camDef(name), t, fitPerson(name, 0.33).dy, shot);
        for (const w of [a, c]) {
          const feet = toScreen(new THREE.Vector3(w.X, 0, w.Z)), head = toScreen(new THREE.Vector3(w.X, PERSON_M, w.Z)), half = 0.25 * (feet.y - head.y);
          if (feet.x - half < -5 || feet.x + half > W + 5) throw new Error(`${name}: con los dos personajes, uno se sale del encuadre (plano ${shot}, t ${t} s, x en pantalla ${feet.x.toFixed(0)})`);
          if (roads.some((q) => w.X + 0.3 > q.min.x && w.X - 0.3 < q.max.x && w.Z + 0.2 > q.min.z && w.Z - 0.2 < q.max.z)) throw new Error(`${name}: con los dos personajes, uno pisa la calzada (plano ${shot})`);
        }
      }
      { const loose = has("clean_frame") ? nobodyHolds(b) : ""; if (loose) throw new Error(`${name}: ${loose}`); }
      if (!VOID_DONE.has(toonBase(name))) { VOID_DONE.add(toonBase(name)); voidCheck(name, b); }   // una vez por sitio: las variantes solo añaden piezas
      return { name, error: "" };
    } catch (e) { return { name, error: String((e as Error).message) }; }
  });
}
/** Solo para pruebas en Node (tools/foot_skate.mjs): construir un personaje y posarlo sin navegador. */
export const __rigTest = { setActor, stageActor, signSide, rimLight, extrasLook, buildCaricature, POSES: Object.keys(RIG), buildFamily3D, buildGary3D, buildRocco3D, Kit, buildEarl3D, makePost, renderCavity, setStudio, setLook, OUTSET, SETS, camDef, fitPerson, personWorld, poseCamera, pairWorld, frameCast, punchIn, RACCOON_FAMILY, buildCast2, ROOMS, shotFor: shotPick, backdrop, fullShot, faceless, crowdView, crowdFolk, crowdKind, crowdMaker, buildCrowd };
