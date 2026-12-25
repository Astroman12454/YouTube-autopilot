/** Contrato de props del motor de corte transversal. Lo genera cutaway/engine (Python); ver cutaway/EPISODE_FORMAT.md. */

export type Pt = [number, number];                 // coordenadas normalizadas del mundo (0–1 en ancho y alto)

export type Material = "rock" | "rock_tan" | "earth" | "sand" | "snow" | "ice" | "concrete" | "metal" | "wood" | "grass" | "seabed"
  | "mud" | "coal" | "asphalt" | "brick" | "gravel" | "ash" | "jungle" | "clay";

export type Sky = "day" | "dusk" | "night" | "storm" | "overcast" | "none" | "space" | "dawn" | "inferno";

export interface Shape { material: Material | string; points: Pt[]; opacity?: number; outline?: boolean }

export interface Tunnel { points: Pt[]; width?: number; material?: Material; smooth?: boolean }

export interface Animated<T> { from: T; to: T; ease?: "linear" | "in" | "out" | "inOut" }

export interface ActorSpec {
  character: string;                       // id en characters
  pose: string;                            // stand, walk, run, crawl, swim, dive, climb, sit, kneel, lie, float, fall, wave, huddle, struggle, hang, point, carry
  at?: Pt;                                 // punto fijo (contacto con el suelo o centro si flota)
  path?: Pt[];                             // o recorrido
  progress?: [number, number];             // tramo del recorrido durante la escena (0–1)
  facing?: "left" | "right" | "auto";
  scale?: number;                          // 1 = adulto ~210 px en mundo de 1080 de ancho
  rotate?: number;                         // giro extra del cuerpo (grados)
  label?: boolean | string;                // rótulo encima
  lamp?: boolean;                          // linterna de casco
  tank?: boolean;                          // botella de buceo
  bubbles?: boolean;
  speed?: number;                          // ciclos de animación por segundo (andar, nadar…)
  appear?: number;                         // segundo de la escena en que aparece
  say?: { text: string; at: number; dur?: number }[];
  mood?: "neutral" | "fear" | "shock" | "pain" | "relief" | "determined";   // expresión de la cara (estilo cartoon)
  emote?: { type: "alarm" | "question" | "fear" | "cold" | "hot" | "idea" | "sad" | "relief"; at: number; dur?: number }[];   // reacciones sobre la cabeza   // bocadillos (s desde el inicio de la escena)
  crowd?: number;                          // multitud: repite el actor n veces (≤ 40)
  spread?: number;                         // separación entre personas de la multitud (fracción del ancho, 0,045 por defecto)
  stagger?: number;                        // segundos de retraso entre cada aparición de la multitud
  on_tunnel?: number;                      // recorre el suelo del túnel n (si no hay path/at)
  snap?: boolean;                          // pegar al suelo/ladera (por defecto sí si la pose apoya en el suelo)
  idle?: boolean;                          // false: quieto del todo (sin respiración ni miradas)
  in?: number;                             // va DENTRO del vehículo n (bote, balsa): se mueve con él y la borda le tapa la mitad de abajo
  seat?: number;                           // con in: desplazamiento respecto al centro del vehículo (fracción del ancho del mundo)
}

export interface VehicleSpec {
  type: "airliner" | "small_plane" | "jet" | "helicopter" | "ship" | "liner" | "steamer" | "boat" | "lifeboat" | "submarine" | "train" | "car" | "truck" | "rocket"
    | "jumbo" | "trijet" | "tanker_plane" | "bomber" | "cargo_ship" | "ferry" | "cruise" | "tanker" | "sailing_ship" | "raft" | "oil_rig"
    | "freight_train" | "high_speed_train" | "bus" | "drill_rig" | "spacecraft" | "satellite" | "capsule" | "missile" | "warship";
  open?: number | [number, number];        // ferry: visera abierta (0–1); apollo: bahía 4 reventada. [a, b] = se abre de a a b segundos
  blur?: boolean | number;                 // desenfoque de movimiento (por defecto sí; número = intensidad, false = sin)
  when?: [number, number];                 // segundos de la escena en que ocurre la animación de x/y/tilt/path (por defecto toda)
  ease?: "linear" | "inOut" | "out" | "in";
  path?: Pt[];                             // recorrido curvo; el morro sigue la trayectoria (orient: false lo evita)
  orient?: boolean;
  wobble?: number;                         // turbulencia / mar gruesa (0–3)
  bob?: boolean;                           // cabeceo suave sobre las olas
  appear?: number;                         // segundo en que aparece
  trail?: boolean | "smoke";               // estela (blanca o de humo) que sigue la trayectoria real
  break?: { at?: number; start?: number; angle?: number; drift?: number; drop?: number; duration?: number };   // se parte en dos (at: −0,5…0,5 del largo)
  hole?: { x?: number; y?: number; r?: number; start?: number; roof?: boolean; top?: number };   // boquete (x: −0,5…0,5 del largo; y, r en px); roof: se arranca el techo hasta el borde y (top = techo del vehículo, −46 en aviones)
  flood?: { from?: number; to?: number; start?: number; end?: number; level?: [number, number]; bulkheads?: number; color?: string };   // inundación interior en corte (from/to: −0,5…0,5 del largo; level: fracción del casco llena, de→a)
  x: number | [number, number];
  y: number | [number, number];
  scale?: number;
  tilt?: number | [number, number];        // grados (positivo = morro abajo)
  facing?: "left" | "right";
  smoke?: boolean; fire?: boolean; lights?: boolean;
  color?: string;
  label?: string;
  sink?: boolean;                          // se recorta con el nivel del agua
}

export interface PropSpec {
  type: string;   // nombres válidos en cutaway/spec.json (props)
  at?: Pt; to?: Pt; scale?: number; rotate?: number; color?: string; label?: string;
  fall?: [number, number];                 // cae de y→y (normalizado) durante la escena
  snap?: boolean;                          // apoyar en el suelo/ladera bajo x (por defecto sí)
  under?: boolean;                         // se dibuja detrás del agua (puente o restos hundidos)
  anim?: { start?: number; end?: number; dx?: number; dy?: number; rotate?: number; scale?: number; opacity?: number; ease?: "linear" | "inOut" | "out" | "in" };   // desplazar, volcar, hundir, desvanecer
  swing?: number;                          // balanceo en grados (péndulo)
  appear?: number;
  src?: string; size?: number; loop?: boolean; speed?: number;   // lottie: archivo en public/lottie/, tamaño en px, bucle, velocidad
}

export interface FxSpec {
  type: "rain" | "snow" | "dust" | "smoke" | "fire" | "bubbles" | "sparks" | "flash" | "shake" | "fog" | "lightning" | "spotlight" | "darkness" | "waves" | "rising_water" | "explosion" | "debris"
    | "oil_slick" | "gas_cloud" | "steam" | "radiation" | "embers" | "splash" | "leak" | "sonar" | "tsunami" | "contrail" | "crack" | "decompression" | "mudflow" | "glow"
    | "sandstorm" | "alarm" | "ash" | "heat" | "blizzard" | "underwater" | "pulse" | "flicker" | "blackout";
  at?: Pt; radius?: number; intensity?: number; start?: number; end?: number;
  count?: number; size?: number; burst?: boolean; material?: string;   // solo "debris" (física real)
  color?: string; dir?: number; to?: Pt;                               // gas_cloud, leak, contrail, tsunami, mudflow…
}

export interface Callout { text: string; at?: Pt; side?: "left" | "right" | "up" | "down"; color?: string; start?: number;
  end?: number;   // se desvanece en ese segundo
  target?: string;   // "vehicle:N" | "actor:N" | "prop:N" | "fx:N": la flecha sigue al objetivo y desaparece con él (fx: en su end)
  offset?: Pt }   // desplazamiento del ancla respecto al objetivo (fracción del mundo)

export interface Camera { from?: { x: number; y: number; zoom: number }; to?: { x: number; y: number; zoom: number }; follow?: string; ease?: "linear" | "inOut" | "out" | "in"; shake?: number;
  keys?: { t: number; x: number; y: number; zoom: number }[];
  roll?: number | [number, number]; spin?: number;
  auto?: boolean;   // director automático (por defecto sí): plano nuevo cada `shot` s; false = cámara exacta del episodio
  shot?: number }   // roll: inclinación de cámara (grados); spin: giro continuo (grados/s)

export interface Hud { label: string; from: number; to: number; unit?: string; decimals?: number; pos?: "tl" | "tr" | "bl" | "br";
  format?: "number" | "clock"; when?: [number, number]; alert?: boolean }   // clock: segundos → m:ss; alert: parpadea en rojo

export interface WorldVisual {
  kind: "world";
  aspect?: number;                         // alto/ancho del mundo (1.78 = una pantalla; 3.5 = cueva profunda)
  sky?: Sky;
  ground?: { y: number; material: Material | string; profile?: Pt[] };     // superficie (perfil opcional)
  water?: { y: number | [number, number]; color?: string; inTunnelsOnly?: boolean; depth_fog?: boolean; x?: [number, number];
    box?: [number, number, number, number] };   // box: solo dentro de ese rectángulo (compartimento, bodega, pozo) [x0,y0,x1,y1]
  transition?: "fade" | "cut" | "whip" | "zoom" | "flash" | "slide";
  life?: boolean;                          // vida automática (pájaros, motas, primer plano con paralaje); false la quita   // x: solo entre esas x (un sifón)
  seabed?: { y: number; material?: Material };
  shapes?: Shape[];
  tunnels?: Tunnel[];
  supports?: boolean;                      // entibado de mina en los túneles
  building?: { x: number; y: number; w: number; floors: number; tilt?: number | [number, number]; damage?: number[]; collapse?: [number, number] };
  mountain?: { points: Pt[]; snowline?: number };
  vehicles?: VehicleSpec[];
  actors?: ActorSpec[];
  props?: PropSpec[];
  fx?: FxSpec[];
  callouts?: Callout[];
  camera?: Camera;
  hud?: Hud[];
  tint?: string;                           // gradación de color global
}

export interface MapVisual {
  kind: "map";
  bbox?: [number, number, number, number]; // lon0, lat0, lon1, lat1
  center?: [number, number]; zoom?: number;
  highlight?: string[];                    // nombres de países (Natural Earth)
  points?: { lon: number; lat: number; label?: string; pulse?: boolean; color?: string }[];
  route?: { coords: [number, number][]; color?: string; dashed?: boolean; vehicle?: VehicleSpec["type"] };
  title?: string;
  zoom_in?: boolean;                       // por defecto la cámara llega desde una vista amplia
}

export interface CardVisual {
  kind: "card";
  style: "stat" | "timeline" | "list" | "text" | "compare";
  title?: string;
  value?: number | string; unit?: string; from?: number; decimals?: number;
  items?: { label: string; value?: string }[];
  background?: Material | string;
}

export type InfoTone = "white" | "yellow" | "red" | "ice" | "green" | "grey";
export type InfoBg = "navy" | "slate" | "night" | "dark" | "ice" | "dusk" | "fog" | "paper" | "storm";
/** Gráfico del estilo infografía (InfoScene.tsx). Campos según `type`; ver EPISODE_FORMAT.md. */
export interface InfoGraphic { type: "vehicle" | "map" | "icons" | "counter" | "versus" | "timeline" | "section" | "chapter" | "radar" | "bars" | "clock" | "calendar" | "cards" | "chart" | "descent" | "scale_stack" | "thermo" | "burst" | "flow" | "lens" | "cockpit" | "globe" | "photo" | "mascot" | "shark" | "cross" | "gull" | "fire_river" | "rocket"; [k: string]: unknown }
export interface InfoBeat {
  hiFrame?: number; // fotograma local de la cifra, calculado por timeline
  extras?: string[];
  on?: string;                             // palabra(s) de la narración que disparan el beat (la resuelve timeline.py)
  at?: number;                             // segundos desde el inicio de la escena (los rellena timeline.py)
  tag?: string; pre?: string; head?: string; hi?: string; tone?: InfoTone; hi_tone?: InfoTone;
  sub?: string; note?: string; note_tone?: InfoTone;
  graphic?: InfoGraphic | InfoGraphic[] | null;   // undefined = hereda el anterior; null = sin gráfico
  bg?: InfoBg; ground?: boolean; flash?: boolean; shake?: boolean;
  pop?: "?" | "!" | "?!";                  // signo que salta sobre la escena
}
export interface InfoVisual { shots?: { at: number; k: number; beat: number; extra: boolean }[]; reveal?: boolean; kind: "info"; bg?: InfoBg; ground?: boolean; tag?: string; beats: InfoBeat[]; transition?: string }

/** Estilo «investigación» (InvScene.tsx + Inv3D.tsx, 1-12-2026). Ver EPISODE_FORMAT.md («Tercer estilo»). */
export type InvScreen =
  | { type: "transcript"; title?: string; lines: { time?: string; who: string; text: string }[]; after?: string }
  | { type: "news"; paper?: string; date?: string; headline: string; body?: string }
  | { type: "report"; agency: string; title: string; lines: string[]; hl?: number[] }
  | { type: "file"; title: string; fields: { k: string; v: string }[]; stamp?: string; icon?: "plane" | "ship" | "train" | "person" };
export interface InvBeat {
  on?: string; at?: number;
  head?: string; hi?: string; tone?: "white" | "red" | "yellow" | "ice" | "grey"; hi_tone?: "white" | "red" | "yellow" | "ice" | "grey";
  date?: { big: string; small?: string };
  screen?: InvScreen | null;               // undefined = hereda la anterior; null = vuelve al decorado
  flash?: boolean;
}
export interface InvVisual { kind: "inv"; set: string;   // escenario base (lista completa en cutaway/engine/locations.py)
  shots?: { at: number; k: number; loc?: import("./invkit").LocVar; view?: string }[];
  plan?: { set: string; on?: string; view?: string }[];   // plan de planos (lo rellena cutaway/engine/shots.py)
  level?: [number, number]; air?: boolean; breach?: boolean; capsule?: boolean; landing?: boolean; rescue?: boolean; sky?: "night" | "dusk" | "day" | "storm";
  cam?: "push" | "orbit" | "drift" | "still"; alert?: boolean; lost?: number; beats: InvBeat[]; transition?: string }

export type Visual = WorldVisual | MapVisual | CardVisual | InfoVisual | InvVisual;

export interface CaptionWord { w: string; s: number; e: number }   // frames absolutos del episodio

export interface SceneProps { id: string; start: number; frames: number; visual: Visual; words: CaptionWord[] }

export interface Character { id: string; label?: string; color: string; style?: "solid" | "neon" | "mannequin" | "bean" | "cartoon" | "stick"; outline?: string;
  gear?: "none" | "helmet" | "hardhat" | "cap" | "hair" | "long_hair" | "mask" | "hood" | "astronaut" | "gas_mask" | "headset" | "sailor" | "beanie" | "military";
  age?: "child" | "teen" | "adult";
  glasses?: boolean;                                                  // gafas de sol (además del gorro)
  skin?: "light" | "medium" | "tan" | "dark";                         // solo rasgos documentados
  pants?: string }                                   // tamaño: niño 0,68 · adolescente 0,82 · adulto 1

export interface EpisodeProps extends Record<string, unknown> {
  upgrades?: string[];
  voiceLevel?: number[]; /** forma de la boca en cada fotograma (lips.track) */ mouth?: string; /** palabras con fuerza: [segundo, 0–1] */ accents?: [number, number][];
  fps: number; width: number; height: number; total_frames: number;
  title?: { text: string; part?: number; seconds?: number };
  captions: boolean;
  characters: Record<string, Character>;
  scenes: SceneProps[];
  watermark?: string;
  motionBlur?: boolean;
  header?: { text: string; label?: string };
  hookHeader?: { text: string; hi?: string } | null;
  captionsStyle?: "chunk" | "word" | "karaoke";
  countdown?: boolean;
  captionsPosition?: "bottom" | "top";
  loop?: boolean;                            // final que se funde con el primer fotograma          // subtítulos por bloques (defecto) o una palabra cada vez   // cabecera fija de serie (InfoScene/Episode)
}
