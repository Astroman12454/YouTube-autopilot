/** CAÍDAS Y RESBALONES (28-12-2026, Luis: «hay que mejorar las caídas y los resbalones y eso»).
 *  Había una sola caída para todo: el cuerpo giraba tieso alrededor de los pies, como un tablón, y se quedaba pataleando de lado; el que se desmayaba se iba de espaldas hacia el fondo y quedaba hecho un bulto; y en los planos
 *  puestos a mano el resbalón era un muñeco inclinado. Ahora cada caída es la suya, dibujada por fotogramas clave a 30 por segundo, como la haría un animador:
 *   - `slip`   resbalón: corre en el sitio, los pies se le van, se queda un instante en el aire mirando al público y se da con la espalda; las piernas llegan después, y la cabeza la última. Se sienta y se frota la nuca.
 *   - `trip`   tropezón: el pie se le engancha, da tres zancadas de molinillo, se tira en plancha, aterriza de cara, las piernas le pasan por encima y caen. Levanta la cara.
 *   - `plank`  de plano: tieso como una tabla, cada vez más deprisa, rebota y se queda.
 *   - `faint`  desmayo: la mano a la frente, se bambolea, le fallan las rodillas y se derrumba; la mano se queda en la frente y cae sola.
 *   - `blast`  sale despedido hacia atrás (un golpe, una puerta, una explosión): se dobla por la mitad, vuela, cae de culo, rueda sobre los hombros y se desploma.
 *   - `splat`  cae de lo alto: agitando brazos y piernas, se aplasta contra el suelo, rebota y se queda.
 *   - `tumble` va dando vueltas hecho una bola (escaleras, una cuesta) y se deshace al parar.
 *   - `slide`  resbala por el suelo de espaldas, los pies por delante; con `path` o con `to`, se va de lado a lado.
 *   - `close`  casi se cae: molinillos, sobre un pie, y se salva.
 *  El cuerpo NUNCA atraviesa el suelo ni flota: en cada fotograma se busca su punto más bajo (tronco, cabeza, rodillas y zapatos de ESE personaje) y se apoya ahí; lo que se dibuja a mano es cuánto despega.
 *  Todo es función pura del tiempo. Los segundos de cada golpe son los mismos en engine/spills.py: el sonido, la sacudida de la cámara, el polvo y las estrellas van con ellos. */
import * as THREE from "three";
import type { BodyParts } from "./Body";
import { armShot, at, handTo, palmTo } from "./Gestures";
import { HANDS as LIMB_HANDS, pinHand, type Grip } from "./Limbs";
import { has } from "./upgrades";

export type SpillKind = "slip" | "trip" | "plank" | "faint" | "blast" | "splat" | "tumble" | "slide" | "close";
/** Con qué nombres se piden (`pose`): el guion puede escribir cualquiera; `fall` es la que diga la frase (engine/spills.py) y, si no dice nada, un resbalón. */
export const SPILL_POSE: Record<string, SpillKind> = { fall: "slip", slip: "slip", trip: "trip", faceplant: "plank", faint: "faint", knocked: "blast", splat: "splat", tumble: "tumble", slide: "slide", almost_fall: "close" };
type Ease = "i" | "o" | "l" | "c";
type Ch = [f: number, v: number, e?: Ease][];
type Chans = Partial<Record<"tilt" | "roll" | "x" | "y" | "z" | "h" | "tx" | "ty" | "tz" | "hx" | "hy" | "hz" | "nh" | "nk" | "nz" | "fh" | "fk" | "fz" | "na" | "no" | "ne" | "fa" | "fo" | "fe" | "sq", Ch>>;
/** Una mano puesta en un sitio: `at` el suelo (medidas del personaje, desde sus pies; x hacia donde van los pies) o `head` (medidas de la cabeza); `k` cuánto va (0 el brazo suelto … 1 ahí). */
type Hold = { k: Ch; to: [number, number, number]; /** la x, contada desde su cadera */ rel?: boolean; on?: "head"; pole?: [number, number, number]; grip?: Grip; rub?: number };
type Move = { c: Chans; hit: number; hits: [f: number, k: number][]; end: number; span: [number, number]; /** dónde pega (m, hacia los pies +): ahí van la grieta, la onda y el polvo */ spot: number; /** cuándo se le va de las manos lo que lleva */ drop: number; /** en qué fotograma empieza si abre el vídeo: la portada, en lo mejor */ cover: number;
  /** la gorra que se despega de la cabeza (0–1) */ hat?: Ch; near?: Hold[]; far?: Hold[]; loop?: (f: number, v: Record<string, number>) => void };
/** Fotogramas de cada golpe (el primero, el gordo) y hasta dónde ocupa el plano (m, hacia los pies +). = engine/spills.py */
export const SPILLS: Record<SpillKind, Move> = {
  slip: { spot: -0.35, drop: 2, cover: 9, hat: [[1, 0], [5, 0.35, "o"], [9, 0.5], [14, 0.95, "i"], [15.5, 0, "l"], [18, 0.9, "o"], [21, 0, "i"]], hit: 15, hits: [[15, 1], [21, 0.45]], end: 27, span: [-1.6, 1.1], c: {
    tilt: [[0, -6], [2, 4], [5, 42, "l"], [8, 76, "o"], [12, 87], [15, 96, "i"], [18, 90], [21, 93], [24, 91]], roll: [[0, 26], [4, 48], [9, 58]],
    x: [[0, 0], [3, 0.05], [8, 0.13], [12, 0.15], [15, 0.15], [18, 0.2, "o"], [24, 0.23, "o"]], y: [[0, 0], [1, 0.72], [5, 0.88, "o"], [9, 1.02, "o"], [12, 1.0], [15, 0, "i"]], h: [[15, 0], [17, 0.1, "o"], [20, 0, "i"], [21.5, 0.025, "o"], [23, 0, "i"]],
    nh: [[0, -8], [2, 42], [5, 92, "o"], [9, 66], [12, 56], [15, 84, "i"], [17, 106, "o"], [21, 8, "i"], [22.6, 20, "o"], [24, 7, "i"]], nk: [[0, 10], [2, 8], [5, 4], [9, 30], [12, 40], [15, 14], [17, 4], [21, 12], [24, 20]], nz: [[0, 4], [9, 16], [21, 14]],
    fh: [[0, 12], [2, 16], [5, 58, "o"], [9, 96], [12, 80], [15, 70], [17, 88, "o"], [20, 26, "i"], [22, 5, "i"], [23.4, 13, "o"], [25, 4, "i"]], fk: [[0, 16], [3, 30], [6, 12], [9, 20], [12, 64], [15, 30], [17, 12], [21, 22], [25, 12]], fz: [[0, 4], [9, 20], [21, 16]],
    tx: [[0, 14], [2, -4], [5, -16], [9, 2], [12, 12], [15, -4, "i"], [17, 18, "o"], [20, 0, "i"]], hx: [[0, 0], [3, 20], [6, 26], [10, 4], [12, 0], [15, -24, "i"], [17, 30, "o"], [20, -10, "i"], [22, 5], [24, 0]], hy: [[0, 10], [6, 22], [10, 46], [24, 50]],
    na: [[0, 24], [2, 70], [5, 150, "o"], [9, 172], [12, 128], [15, 96, "i"], [17, 124, "o"], [20, 30, "i"], [24, 18]], no: [[0, 20], [5, 46], [9, 34], [15, 52], [20, 74, "i"], [24, 70]], ne: [[0, 30], [5, 12], [12, 26], [15, 10], [18, 34], [21, 12]],
    fa: [[0, -10], [2, 40], [5, 112, "o"], [9, 150], [12, 164], [15, 120, "i"], [17, 140, "o"], [20, 160, "i"], [24, 168]], fo: [[0, 26], [5, 58], [12, 40], [20, 26]], fe: [[0, 24], [5, 10], [12, 30], [18, 40], [21, 16]], sq: [[14, 0], [15, 1, "l"], [17, 0.35], [19, -0.3], [22, 0]] },
    near: [{ k: [[16, 0], [20, 1, "i"]], to: [0.06, 0.08, 0.6], pole: [0.6, 0.2, -0.6] }], far: [{ k: [[17, 0], [21, 1, "i"]], to: [-1.25, 0.08, 0.02], pole: [0.8, 0.4, 0.4] }] },
  trip: { spot: 1.15, drop: 3, cover: 14, hat: [[12, 0], [16, 0.5, "o"], [20.5, 0.7], [21.5, 0, "l"], [24, 0.7, "o"], [28, 0, "i"]], hit: 21, hits: [[21, 1], [32, 0.5]], end: 38, span: [-0.55, 2.45], c: {
    tilt: [[0, -4], [3, -13, "o"], [6, -20], [9, -27], [12, -36], [15, -58, "i"], [18, -87], [21, -95, "i"], [24, -108, "o"], [28, -104], [32, -89, "i"], [33.5, -92, "o"], [36, -90]], roll: [[0, 46], [6, 60]],
    x: [[0, 0], [3, 0.06], [6, 0.16], [9, 0.27], [12, 0.38], [15, 0.5, "l"], [18, 0.6, "l"], [21, 0.68, "l"], [28, 0.82, "o"]], y: [[0, 0], [12.5, 0], [13, 0.7], [16, 0.82, "o"], [18, 0.66], [21, 0, "i"]], h: [[4, 0], [5.5, 0.05, "o"], [7, 0, "i"], [8.5, 0.05, "o"], [10, 0, "i"], [21, 0]],
    nh: [[0, -18], [3, -32], [5, -10], [7, 64, "o"], [10, 20], [12, -22], [15, -10], [18, 4], [21, -6], [24, -34, "o"], [28, -42], [32, 0, "i"], [34, -8, "o"], [37, -2]], nk: [[0, 20], [3, 48], [5, 84], [7, 50], [10, 10], [12, 28], [15, 34], [18, 16], [21, 36], [24, 98, "o"], [28, 112], [32, 12, "i"], [34, 30, "o"], [37, 8]], nz: [[12, 4], [18, 14], [37, 12]],
    fh: [[0, 28], [3, 48], [6, 0], [9, -26], [11, 72], [13, 28], [16, -10], [19, 2], [22, -10], [25, -28, "o"], [29, -36], [33, 2, "i"], [35, -6, "o"], [38, 0]], fk: [[0, 14], [3, 20], [6, 16], [9, 70], [11, 60], [13, 18], [16, 46], [19, 18], [22, 46], [25, 86, "o"], [29, 96], [33, 14, "i"], [35, 26, "o"], [38, 10]], fz: [[12, 4], [18, 18], [38, 14]],
    tx: [[0, 12], [4, 22], [9, 28], [13, 10], [16, -12], [19, -18], [21, -14, "i"], [23, 6, "o"], [28, -10], [32, 0]], hx: [[0, -4], [6, -16], [12, -22], [18, -36], [20, -38], [22, 4, "i"], [24, -4], [30, 4], [34, 0]], hy: [[0, 26], [12, 34], [20, 30], [23, 56]],
    na: [[0, 30], [3, 100, "l"], [6, 190, "l"], [9, 290, "l"], [12, 400, "l"], [15, 470], [18, 486], [21, 470]], no: [[0, 26], [6, 40], [12, 46], [16, 16]], ne: [[0, 30], [6, 12], [15, 18], [18, 4], [21, 26]],
    fa: [[0, -30], [3, -100, "l"], [6, -170, "l"], [9, -262, "l"], [12, -340, "l"], [15, -232], [18, -186], [21, -196]], fo: [[0, 26], [6, 42], [12, 50], [16, 20]], fe: [[0, 30], [6, 12], [15, 24], [18, 6], [21, 26]], sq: [[20, 0], [21, 1, "l"], [23, 0.3], [25, -0.2], [28, 0]] },
    near: [{ k: [[19, 0], [21, 1, "i"], [25, 1], [31, 0]], to: [1.72, 0.08, 0.6], pole: [0.8, 0.5, -0.3] }, { k: [[25, 0], [32, 1, "i"]], to: [0.98, 0.08, 0.56], pole: [0.8, 0.3, -0.6] }], far: [{ k: [[19, 0], [21, 1, "i"]], to: [2.2, 0.08, -0.12], pole: [0.8, 0.5, 0] }] },
  plank: { spot: 1.15, drop: 18, cover: 17, hat: [[16, 0], [19.5, 0.6, "i"], [20.5, 0, "l"], [23, 1, "o"], [26, 0, "i"]], hit: 20, hits: [[20, 1], [25, 0.5]], end: 30, span: [-0.45, 2.35], c: {
    tilt: [[0, 0], [6, 6], [10, 1], [20, -92, "c"], [22.5, -81, "o"], [25, -92, "i"], [26.5, -88, "o"], [28, -91, "i"]], roll: [[0, 14], [10, 30], [20, 52]], x: [[0, 0], [6, -0.02], [10, 0], [14, 0.05], [17, 0.27], [20, 0.72, "l"], [28, 0.72]], y: [[0, 0]], h: [[0, 0]],
    nh: [[0, 0]], nk: [[0, 0]], fh: [[0, 0]], fk: [[0, 0]], nz: [[0, 2]], fz: [[0, 2]], tx: [[0, 0], [6, -3], [12, 0], [20, 0], [22, -5, "o"], [26, 0]], hx: [[0, 0], [6, -6], [12, 0], [20, 0], [22, -12, "o"], [25, 4, "i"], [28, 0]], hy: [[0, 6], [20, 16], [24, 40], [30, 52]],
    na: [[0, 2]], no: [[0, 5]], ne: [[0, 2]], fa: [[0, 2]], fo: [[0, 5]], fe: [[0, 2]], sq: [[19, 0], [20, 1, "l"], [22, 0.2], [24, -0.2], [27, 0]] } },
  faint: { spot: -0.45, drop: 19, cover: 14, hat: [[22, 0], [26, 0.5, "i"], [27.5, 0, "l"], [30, 0.6, "o"], [33, 0, "i"]], hit: 27, hits: [[21, 0.3], [27, 1], [46, 0.25]], end: 50, span: [-1.8, 0.66], c: {
    tilt: [[0, 0], [6, -4], [11, 9], [16, 15], [20, 24], [24, 52, "i"], [27, 92, "i"], [29, 85, "o"], [32, 91, "i"]], roll: [[0, 8], [14, 30], [27, 52]], x: [[0, 0], [8, 0.03], [14, -0.04], [20, 0.02], [27, -0.1], [33, -0.1]], y: [[0, 0]], h: [[27, 0], [29, 0.05, "o"], [31.5, 0, "i"]],
    nh: [[0, 0], [13, 4], [18, 50], [22, 76], [27, 44], [33, 14], [36, 18]], nk: [[0, 4], [13, 10], [18, 88], [22, 118], [27, 78], [33, 40]], nz: [[14, 2], [22, 14]], fh: [[0, 0], [14, 0], [19, 40], [22, 62], [27, 30], [34, 4]], fk: [[0, 4], [14, 8], [19, 80], [22, 110], [27, 60], [34, 12]], fz: [[14, 2], [22, 18]],
    tx: [[0, 0], [6, -10], [12, -14], [18, 8], [22, 14], [27, -6], [30, 6, "o"], [33, 0]], tz: [[0, 0], [6, -5], [11, 7], [16, -4], [20, 0]], hx: [[0, 0], [6, -16], [14, -24], [20, -10], [24, -26], [27, -14], [29, 14, "o"], [32, -4], [35, 0]], hy: [[0, 10], [12, 0], [24, 30], [33, 50]], hz: [[0, 0], [6, 9], [12, -12], [18, 8], [24, 0]],
    na: [[0, 4], [14, 0], [20, 20], [24, 70], [27, 60], [31, 24, "i"]], no: [[0, 10], [14, 14], [24, 46], [31, 72]], ne: [[0, 10], [24, 14], [31, 10]], fa: [[0, 40], [6, 120], [40, 120], [46, 60, "i"]], fo: [[0, 14], [46, 40]], fe: [[0, 60], [6, 110], [40, 100], [46, 30]], sq: [[26, 0], [27, 0.8, "l"], [29, 0.2], [32, 0]] },
    near: [{ k: [[27, 0], [31, 1, "i"]], to: [-0.28, 0.08, 0.6], pole: [0.6, 0.2, -0.6] }], far: [{ k: [[1, 0], [7, 1], [39, 1], [45, 0, "i"]], to: [-0.1, 0.4, 0.3], on: "head", pole: [1, 0.5, 0.1], grip: "soft" }, { k: [[40, 0], [46, 1, "i"]], to: [-1.0, 0.08, 0.5], pole: [0.8, 0.6, 0.4] }] },
  blast: { spot: -0.8, drop: 0, cover: 8, hat: [[0, 0], [4, 1, "o"], [9, 0.8], [12.5, 0, "i"], [15, 0.5, "o"], [18, 0, "i"]], hit: 13, hits: [[13, 1], [24, 0.5]], end: 32, span: [-2.25, 0.9], c: {
    tilt: [[0, 0], [2, 8, "l"], [6, 40], [10, 74], [13, 92, "i"], [18, 132, "o"], [24, 90, "i"], [26, 95, "o"], [28, 91]], roll: [[0, 30], [4, 56]], x: [[0, 0], [2, -0.12, "l"], [6, -0.36, "l"], [10, -0.55, "l"], [13, -0.66, "l"], [24, -0.54]], y: [[0, 0], [1, 0.74], [5, 0.96, "o"], [8, 0.94], [13, 0, "i"]], h: [[13, 0], [15, 0.05, "o"], [17, 0, "i"]],
    nh: [[0, 0], [2, 56, "l"], [8, 78], [13, 66], [18, 128, "o"], [24, 10, "i"], [25.6, 22, "o"], [28, 8, "i"]], nk: [[0, 4], [2, 10], [8, 4], [13, 16], [18, 34], [24, 12], [28, 20]], nz: [[2, 10], [24, 14]], fh: [[0, 0], [2, 40, "l"], [8, 92], [13, 78], [19, 116, "o"], [25, 6, "i"], [26.6, 16, "o"], [29, 5, "i"]], fk: [[0, 4], [2, 18], [8, 10], [13, 34], [19, 60], [25, 16], [29, 10]], fz: [[2, 12], [24, 18]],
    tx: [[0, 0], [2, 30, "l"], [8, 40], [13, 18], [18, 34], [24, 0, "i"]], hx: [[0, 0], [2, 34, "l"], [8, 20], [13, -10, "i"], [16, 34, "o"], [22, 20], [25, -12, "i"], [28, 0]], hy: [[0, 10], [8, 40], [24, 50]],
    na: [[0, 10], [2, 70, "l"], [8, 96], [13, 110], [18, 60], [24, 26, "i"], [28, 18]], no: [[0, 14], [8, 30], [18, 50], [24, 72]], ne: [[0, 10], [2, 4], [13, 20], [24, 12]], fa: [[0, 10], [2, 84, "l"], [8, 108], [13, 130], [18, 150], [24, 166]], fo: [[0, 14], [8, 34], [24, 26]], fe: [[0, 10], [2, 4], [13, 16], [24, 16]], sq: [[12, 0], [13, 1, "l"], [15, 0.2], [18, 0]] },
    near: [{ k: [[20, 0], [24, 1, "i"]], to: [-0.7, 0.08, 0.6], pole: [0.6, 0.2, -0.6] }], far: [{ k: [[21, 0], [25, 1, "i"]], to: [-1.84, 0.08, 0.02], pole: [0.8, 0.4, 0.4] }] },
  splat: { spot: 0.2, drop: 10, cover: 7, hat: [[0, 1], [10.4, 1], [11.4, 0, "l"], [15, 1, "o"], [21, 0.2, "i"], [23, 0]], hit: 11, hits: [[11, 1], [21, 0.45]], end: 26, span: [-1.0, 1.6], c: {
    tilt: [[0, -58], [6, -80], [11, -92, "i"], [15, -84, "o"], [21, -92, "i"], [23, -90]], roll: [[0, 34], [11, 50]], x: [[0, -0.2]], y: [[0, 3.6], [11, 0, "i"]], h: [[11, 0], [16, 0.34, "o"], [21, 0, "i"], [22.5, 0.05, "o"], [24, 0, "i"]],
    nh: [[0, 10], [11, -4], [15, 24, "o"], [21, -4, "i"], [23, 6, "o"], [25, 0, "i"]], nk: [[0, 40], [11, 6, "i"], [15, 50, "o"], [21, 8, "i"], [25, 6]], nz: [[0, 14], [11, 30]], fh: [[0, -20], [11, -4], [15, 14, "o"], [22, -4, "i"], [25, 0]], fk: [[0, 60], [11, 6, "i"], [16, 40, "o"], [22, 8, "i"]], fz: [[0, 14], [11, 32]],
    tx: [[0, -16], [11, -2, "i"], [15, -18, "o"], [21, 0, "i"]], hx: [[0, -30], [9, -34], [11, 6, "i"], [15, -26, "o"], [21, 6, "i"], [24, 0]], hy: [[0, 40], [11, 44], [24, 54]], na: [[0, 100], [11, 118], [15, 52], [21, 118]], no: [[0, 46], [11, 60]], ne: [[0, 20]], fa: [[0, 140], [11, 150], [15, 74], [21, 150]], fo: [[0, 40], [11, 50]], fe: [[0, 24]], sq: [[10, 0], [11, 1.7, "l"], [14, 0.4], [17, -0.4], [20, 0], [21, 0.6, "l"], [24, 0]] },
    near: [{ k: [[9, 0], [11, 1], [14, 0], [19, 0], [21, 1, "i"]], to: [0.62, 0.08, 0.66], pole: [0.8, 0.5, -0.3] }], far: [{ k: [[9, 0], [11, 1], [14, 0], [19, 0], [22, 1, "i"]], to: [1.02, 0.08, -0.12], pole: [0.8, 0.5, 0] }],
    loop: (f, v) => { if (f > 11) return; const w = f * 1.5; v.nh += 34 * Math.sin(w); v.fh -= 34 * Math.sin(w); v.nk += 24 * Math.cos(w); v.fk -= 24 * Math.cos(w); v.na += 40 * Math.sin(w * 1.1 + 1); v.fa += 40 * Math.sin(w * 1.1 + 3.4); } },
  tumble: { spot: 0.4, drop: 2, cover: 12, hat: [[0, 0]], hit: 7, hits: [[7, 0.6], [15, 0.6], [23, 0.6], [32, 0.8]], end: 38, span: [-1.62, 1.5], c: {
    tilt: [[0, -6], [4, -44, "i"], [24, -560, "l"], [30, -616, "o"], [33, -630]], roll: [[0, 50], [6, 72], [26, 70], [34, 58]], x: [[0, -0.5], [4, -0.36], [24, 0.3, "l"], [32, 0.44, "o"]], y: [[0, 0]], h: [[4, 0], [5.5, 0.08, "o"], [7, 0, "i"], [11, 0.12, "o"], [15, 0, "i"], [19, 0.1, "o"], [23, 0, "i"]],
    nh: [[0, 10], [5, 116], [25, 118], [30, 60], [32, 104, "o"], [36, 8, "i"], [38, 7]], nk: [[0, 20], [5, 126], [25, 124], [30, 40], [34, 12], [38, 20]], nz: [[0, 4], [32, 14]], fh: [[0, -10], [5, 108], [25, 112], [31, 80], [33, 92, "o"], [37, 5, "i"], [39, 4]], fk: [[0, 20], [5, 118], [25, 118], [31, 30], [35, 20], [39, 12]], fz: [[0, 4], [32, 16]],
    tx: [[0, 16], [5, 44], [25, 42], [32, 10], [36, 0]], hx: [[0, 10], [5, 34], [25, 30], [32, -14, "i"], [34, 20, "o"], [37, 0, "i"]], hy: [[0, 20], [26, 24], [34, 50]], na: [[0, 60], [5, 66], [25, 66], [31, 130], [36, 18]], no: [[0, 14], [5, 8], [25, 8], [31, 50], [36, 70]], ne: [[0, 40], [5, 78], [25, 74], [31, 14]], fa: [[0, 60], [5, 60], [25, 60], [31, 140], [36, 168]], fo: [[0, 14], [5, 8], [25, 8], [31, 40], [36, 26]], fe: [[0, 40], [5, 84], [25, 80], [31, 16]] },
    near: [{ k: [[33, 0], [36, 1, "i"]], to: [0.24, 0.08, 0.6], pole: [0.6, 0.2, -0.6] }], far: [{ k: [[33, 0], [37, 1, "i"]], to: [-1.0, 0.08, 0.02], pole: [0.8, 0.4, 0.4] }] },
  slide: { spot: 0, drop: 999, cover: 4, hit: 0, hits: [], end: 0, span: [-1.4, 0.84], c: {
    tilt: [[0, 82]], roll: [[0, 56]], x: [[0, 0.1]], y: [[0, 0]], h: [[0, 0]], nh: [[0, 34]], nk: [[0, 16]], nz: [[0, 14]], fh: [[0, 58]], fk: [[0, 28]], fz: [[0, 18]], tx: [[0, 20]], hx: [[0, 14]], hy: [[0, 48]], na: [[0, 128]], no: [[0, 40]], ne: [[0, 22]], fa: [[0, 146]], fo: [[0, 36]], fe: [[0, 20]] },
    loop: (f, v) => { const w = f * 0.62; v.tilt += 2.5 * Math.sin(w * 0.7); v.nh += 16 * Math.sin(w); v.fh -= 16 * Math.sin(w); v.nk += 14 * Math.max(0, Math.cos(w)); v.fk += 14 * Math.max(0, -Math.cos(w)); v.na += 26 * Math.sin(w * 1.3); v.fa += 26 * Math.sin(w * 1.3 + 2); v.hx += 4 * Math.sin(w * 0.9); } },
  close: { spot: 0, drop: 999, cover: 8, hat: [[2, 0], [6, 0.4, "o"], [12, 0, "i"]], hit: 99, hits: [], end: 36, span: [-1.3, 1.25], c: {
    tilt: [[0, -4], [3, 12], [7, 30, "o"], [11, 26], [15, -18], [19, -22], [23, 10], [27, 0], [30, -2], [33, 0]], roll: [[0, 30], [24, 26], [32, 8]], x: [[0, 0]], y: [[0, 0]], h: [[0, 0]], nh: [[0, 0], [4, 58, "o"], [10, 74], [14, -10], [19, -46, "o"], [23, 10], [27, 26], [31, 4]], nk: [[0, 6], [4, 10], [10, 20], [14, 30], [19, 60], [23, 20], [27, 44], [31, 8]], nz: [[0, 4], [27, 12]],
    fh: [[0, 0], [6, -16], [11, -14], [16, 12], [20, 14], [24, 0], [27, 26], [31, 2]], fk: [[0, 6], [6, 18], [11, 26], [16, 16], [20, 20], [27, 44], [31, 6]], fz: [[0, 4], [27, 12]], tx: [[0, 10], [5, -18], [10, -8], [16, 26], [20, 20], [24, -4], [27, 16], [31, -4]], hx: [[0, 0], [6, 18], [11, 12], [17, -20], [24, 0], [27, 8], [31, -4]], hy: [[0, 16], [32, 8]],
    na: [[0, 20], [8, 210, "l"], [16, 420, "l"], [23, 600], [28, 446], [32, 440]], no: [[0, 26], [8, 46], [20, 46], [28, 62], [32, 58]], ne: [[0, 20], [28, 30], [32, 14]], fa: [[0, -20], [8, 150, "l"], [16, 340, "l"], [23, 540], [28, 446], [32, 440]], fo: [[0, 26], [8, 46], [20, 46], [28, 62], [32, 58]], fe: [[0, 20], [28, 30], [32, 14]] } },
};
const FPS = 30, D = Math.PI / 180, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), sm = (u: number) => { const v = Math.min(1, Math.max(0, u)); return v * v * (3 - 2 * v); };
function chan(c: Ch | undefined, f: number, d = 0): number {
  if (!c) return d; if (f <= c[0][0]) return c[0][1];
  for (let i = 1; i < c.length; i++) if (f <= c[i][0]) { const [a, va] = c[i - 1], [b, vb, e] = c[i], u = (f - a) / (b - a); return va + (vb - va) * (e === "i" ? u * u : e === "o" ? 1 - (1 - u) ** 2 : e === "l" ? u : e === "c" ? u * u * u : u * u * (3 - 2 * u)); }
  return c[c.length - 1][1];
}

// ------------------------------------------------------------------ cuándo
/** El nombre de la caída (`slip`, `faint`…) pasa a `pose: "fall"` con su clase: el resto del motor solo conoce `fall`. */
export const asSpill = <P extends { pose?: string; spill?: string }>(p: P): P => (has("clean_frame") && p.pose && p.pose !== "fall" && p.pose in SPILL_POSE ? { ...p, pose: "fall", spill: SPILL_POSE[p.pose] } : p);
export type SpillWho = { pose?: string; spill?: string; /** con qué se resbala o tropieza (SlipThings.ts), y dónde está si llega corriendo (en el mundo) */ thing?: string; thingAt?: [number, number]; /** hacia dónde le quedan los pies, a mano: 1 derecha, −1 izquierda */ side?: number; /** cuánto se corre de lado mientras cae para no salirse del cuadro, y hacia la cámara para no caer encima de otro (m) */ dx?: number; dz?: number; /** lo que lleva en la mano: con algo encima no se incorpora */ prop?: string; take?: string; /** se está levantando para pasar a otro gesto: cuánto hace (s) */ rise?: number; /** cuánto está girado respecto a la pantalla (rad): en un plano puesto a mano se cae igual atravesado en ella */ yaw?: number; bt: number; bd?: number; path?: unknown; heading?: number; pair?: number; fx?: number; mood?: string; cover?: boolean; from?: string };
type Who = SpillWho;
export const spillKind = (p: { pose?: string; spill?: string }): SpillKind | undefined => (p.pose && p.pose in SPILL_POSE ? (p.pose === "fall" && p.spill && p.spill in SPILLS ? p.spill as SpillKind : SPILL_POSE[p.pose]) : undefined);
/** Fotogramas que corre en el sitio antes de que se le vayan los pies: solo si el plano da para verlo; ni en la portada ni si ya venía corriendo. = engine/spills.pre */
export const SCRAMBLE = [[1.9, 14], [1.5, 8]] as const;
/** Lo que se pisa de golpe: la cáscara, el jabón, el juguete. Ahí no hay carrerita. = engine/spills.SUDDEN */
const SUDDEN = new Set(["banana", "soap", "toy"]);
export const preOf = (p: Who, kind = spillKind(p)): number => (kind !== "slip" || p.path || p.cover || p.bd === undefined || SUDDEN.has(p.thing ?? "") ? 0 : SCRAMBLE.find(([s]) => p.bd! >= s)?.[1] ?? 0);
/** EN UN PLANO CORTO, MÁS DEPRISA: el golpe tiene que verse (a los dos tercios como tarde), que el desmayo de un plano de 0,9 s se cortaba con él todavía de pie. = engine/spills.haste */
const HASTE = 1.7, BY: Partial<Record<SpillKind, number>> = { tumble: 24 };
export const hasteOf = (p: Who, k = spillKind(p)): number => (!k || p.cover || p.bd === undefined || !SPILLS[k].hits.length ? 1 : Math.min(HASTE, Math.max(1, (BY[k] ?? SPILLS[k].hit) / (p.bd * FPS * 0.6))));
/** El fotograma de la caída en el que va (0: se le van los pies), y el segundo del gesto en el que cae cada fotograma. */
const frameOf = (p: Who, k: SpillKind) => p.bt * FPS * hasteOf(p, k) - preOf(p, k), secOf = (p: Who, k: SpillKind, f: number) => (preOf(p, k) + f) / FPS / hasteOf(p, k);
export const spillFrame = (p: Who): number => { const k = spillKind(p); return k ? frameOf(p, k) : 0; };
/** Quien se tumba a mitad de un plano se tira al suelo, y da con él a los tantos segundos (Gestures.WHOLE.lie). = engine/foley.PLOP_AT */
export const PLOP_AT = 0.2;
/** El segundo del golpe gordo (y todos, con su fuerza). */
export const hitsOf = (p: Who): [number, number][] => { const k = spillKind(p); return k ? SPILLS[k].hits.map(([f, w]) => [secOf(p, k, f), w]) : []; };
export const hitAt = (p: Who): number => { const h = hitsOf(p).sort((a, b) => b[1] - a[1])[0]; return h ? h[0] : 99; };
/** Cuánto hace del último golpe (s) y con qué fuerza; antes del primero, nada. */
export const lastThud = (p: Who): { since: number; k: number } | null => { let out: { since: number; k: number } | null = null; for (const [s, k] of hitsOf(p)) if (p.bt >= s) out = { since: p.bt - s, k }; return out; };
/** Cuándo se le va de las manos lo que lleva (s); con las que no suelta nada, nunca. */
export const spillDrop = (p: Who): number => { const k = spillKind(p); return k ? secOf(p, k, SPILLS[k].drop) : 0; };
/** Con cuánto adelanto entra el gesto si abre el vídeo (s). = engine/spills.COVER */
export const coverLead = (p: { pose?: string; spill?: string }): number | undefined => { const k = spillKind(p); return k && SPILLS[k].cover / FPS; };
/** Dónde pega, a los lados de sus pies (medidas del personaje). */
export const spillSpot = (p: Who): number => { const k = spillKind(p); return k ? spillSide(p) * SPILLS[k].spot + (p.dx ?? 0) : 0; };
/** Cuánto se le despega la gorra (0–1). */
export const capOff = (p: Who): number => { const k = spillKind(p); return k ? chan(SPILLS[k].hat, frameOf(p, k)) : 0; };
/** Desde cuándo se levanta (fotogramas de la caída): solo si queda plano para verlo. */
const RISE = 12, riseOf = (p: Who, kind: SpillKind): number => { const M = SPILLS[kind], left = p.bd === undefined ? 99 : p.bd * FPS * hasteOf(p, kind) - preOf(p, kind) - M.end; return kind === "slide" || kind === "close" || left < 16 || p.prop || p.take === "soul" /* se le ha ido el alma */ ? 1e9 : M.end + (kind === "trip" || kind === "plank" || kind === "splat" ? 6 : 4) + Math.round(Math.min(12, Math.max(0, (left - 40) / 3))); };
/** Las que caen hacia delante: el cuerpo entero se va hacia el lado, y no hacia atrás. */
const FORTH = new Set<SpillKind>(["trip", "plank", "splat"]);
/** Hacia dónde van los pies (o, cayendo hacia delante, el cuerpo entero): 1 a la derecha. Con otro al lado, cae hacia fuera y no encima de él; cerca de un borde, hacia el centro; si venía corriendo, hacia donde corría. */
export const spillSide = (p: Who): number => { const k = spillKind(p), forth = !!k && FORTH.has(k); return p.side ? Math.sign(p.side) : p.heading !== undefined && Math.abs(Math.sin(p.heading)) > 0.3 ? Math.sign(Math.sin(p.heading)) : p.pair !== undefined ? (Math.sign(p.pair) || 1) * (forth ? -1 : 1) : forth ? ((p.fx ?? 0.5) < 0.5 ? 1 : -1) : (p.fx ?? 0.5) > 0.5 ? 1 : -1; };
/** Ya en el suelo y repuesto, si queda plano: qué trozo ocupa (m desde sus pies: de lado a lado y de alto) y cuánto va ya la cámara hacia él (0–1; `whole`: al final). */
export function spillClose(p: Who): { x0: number; x1: number; top: number; k: number } | null {
  const kind = spillKind(p); if (!kind || p.bd === undefined || p.pair !== undefined) return null; const G = riseOf(p, kind); if (G > 1e8 || p.bd * FPS * hasteOf(p, kind) - preOf(p, kind) - G < 30) return null;
  const s = spillSide(p), hip = chan(SPILLS[kind].c.x, 99), down = kind === "trip" || kind === "plank" || kind === "splat", [a, b] = down ? [hip - 0.95, hip + 1.6] : [hip - 0.85, hip + 0.8], dx = p.dx ?? 0;
  return { x0: (s > 0 ? a : -b) + dx, x1: (s > 0 ? b : -a) + dx, top: down ? 1.45 : 2.05, k: sm((frameOf(p, kind) - G - 2) / 15) };
}
/** Lo que el encuadre ya deja de aire a los lados de cada marca (m): la coronilla y las suelas pueden llegar más al borde que un brazo abierto. */
export const SPILL_AIR = 0.35;
/** Con otro al lado, además se separa de él mientras cae (m). */
const apart = (p: Who, k: SpillKind) => (p.pair !== undefined && !FORTH.has(k) ? -0.4 * spillSide(p) : 0);
/** Cómo acaba en el suelo: de qué lado le quedan los pies y dónde la cadera (m desde donde estaba de pie, hacia la derecha), para seguir ahí tumbado (Lying.ts). */
export const spillRest = (p: Who): { feet: number; hip: number } | null => { const k = spillKind(p); if (!k) return null; const s = spillSide(p); return { feet: FORTH.has(k) ? -s : s, hip: s * chan(SPILLS[k].c.x, 99) + (p.dx ?? 0) + apart(p, k) }; };
/** Lo que ocupa a los lados (m desde sus pies), para el encuadre. */
export const spillSpan = (p: Who): [number, number] | null => { const k = spillKind(p); if (!k) return null; const s = spillSide(p), [a, b] = SPILLS[k].span, o = apart(p, k); return s > 0 ? [a + o, b + o] : [o - b, o - a]; };
/** Para caer DENTRO del cuadro (planos puestos a mano): hacia qué lado y cuánto se corre, con sitio de `lo` a `hi` (m, medidas del personaje). */
export function spillFit(p: Who, lo: number, hi: number): { side: number; dx: number } {
  const k = spillKind(p); if (!k) return { side: 1, dx: 0 }; const [a, b] = SPILLS[k].span, need = (s: number) => { const [x, y] = s > 0 ? [a, b] : [-b, -a]; return y - x > hi - lo ? (lo + hi - x - y) / 2 : x < lo ? lo - x : y > hi ? hi - y : 0; };
  const own = p.side ?? (p.pair !== undefined || p.heading !== undefined ? spillSide(p) : undefined), side = own ?? (Math.abs(need(-1)) <= Math.abs(need(1)) + 0.05 ? -1 : 1); return { side, dx: need(side) };
}

// ------------------------------------------------------------------ el suelo
type Sup = { o: THREE.Object3D; p: Float32Array };
const SUP = new WeakMap<THREE.Object3D, Sup[]>(), DIRS = (() => { const L: THREE.Vector3[] = []; for (let i = 0; i < 46; i++) { const y = 1 - (2 * i + 1) / 46, r = Math.sqrt(1 - y * y), a = i * 2.39996; L.push(V(r * Math.cos(a), y, r * Math.sin(a))); } return L; })();
/** Los puntos que sobresalen del tronco, de la cadera y de la cabeza de este personaje (una vez): con ellos se apoya en el suelo, sea quien sea. */
function supports(q: BodyParts): Sup[] {
  const hit = SUP.get(q.body); if (hit) return hit; const out: Sup[] = [], arms = [q.LA?.sh, q.RA?.sh], legs = [q.L.hip, q.R.hip];
  for (const o of [q.body, q.torso, q.head]) {
    o.updateWorldMatrix(true, true); const inv = o.matrixWorld.clone().invert(), M = new THREE.Matrix4(), v = V(), best = DIRS.map(() => ({ d: -1e9, p: V() })); let n = 0;
    const walk = (c: THREE.Object3D) => { if (!c.visible || c.userData.air || c.userData.limb || c.userData.skirt || (o !== q.torso && c === q.torso) || (o !== q.head && c === q.head) || arms.includes(c as never) || legs.includes(c as never) || c.userData.jig === "hat" || (c as THREE.Sprite).isSprite) return;
      const g = (c as THREE.Mesh).isMesh ? (c as THREE.Mesh).geometry as THREE.BufferGeometry : null, a = g?.attributes.position; if (a) { M.multiplyMatrices(inv, c.matrixWorld); const st = Math.max(1, Math.floor(a.count / 220)); for (let i = 0; i < a.count; i += st) { v.fromBufferAttribute(a, i).applyMatrix4(M); if (!Number.isFinite(v.x)) continue; n++; DIRS.forEach((d, j) => { const s = v.dot(d); if (s > best[j].d) { best[j].d = s; best[j].p.copy(v); } }); } }
      c.children.forEach(walk); };
    o.children.forEach(walk); if (n) { const p = new Float32Array(best.length * 3); best.forEach((b, i) => b.p.toArray(p, i * 3)); out.push({ o, p }); }
  }
  SUP.set(q.body, out); return out;
}
const W4 = new THREE.Matrix4(), PT = V();
/** Matriz de `o` en medidas del personaje (desde su raíz). */
const inRoot = (o: THREE.Object3D, root: THREE.Object3D, M: THREE.Matrix4) => { o.updateMatrix(); M.copy(o.matrix); for (let q = o.parent; q && q !== root; q = q.parent) { q.updateMatrix(); M.premultiply(q.matrix); } return M; };
/** La altura de su punto más bajo (m sobre el suelo, medidas del personaje). */
export function lowest(q: BodyParts): number {
  const root = q.body.parent ?? q.body; let y = 1e9;
  for (const s of supports(q)) { const e = inRoot(s.o, root, W4).elements; for (let i = 0; i < s.p.length; i += 3) y = Math.min(y, e[1] * s.p[i] + e[5] * s.p[i + 1] + e[9] * s.p[i + 2] + e[13]); }
  for (const g of [q.L, q.R]) { const S = g.hip.position.y + g.knee.position.y, a = (g.knee.userData.ang as number | undefined) ?? 0, ay = -S * 2 / 3, c = Math.cos(a), n = Math.sin(a), e = inRoot(g.knee, root, W4).elements, at1 = (x: number, py: number, z: number, r: number) => { y = Math.min(y, e[1] * x + e[5] * py + e[9] * z + e[13] - r); };
    at1(0, 0, 0, 0.09); for (const [dy, z] of [[-S / 3, -0.09], [-S / 3, 0.2], [0.03, -0.1]] as const) at1(0, ay + dy * c - z * n, dy * n + z * c, 0.004); }
  return y;
}

// ------------------------------------------------------------------ el cuerpo
const QY = new THREE.Quaternion(), QZ = new THREE.Quaternion(), AX = V(0, 1, 0), AZ = V(0, 0, 1), hipY = (q: BodyParts) => q.L.hip.position.y || 0.72;
const NAMES = ["tilt", "roll", "x", "y", "z", "h", "tx", "ty", "tz", "hx", "hy", "hz", "nh", "nk", "nz", "fh", "fk", "fz", "na", "no", "ne", "fa", "fo", "fe", "sq"] as const;
type Vals = Record<(typeof NAMES)[number], number>;
/** Corre en el sitio: los pies patinan, el cuerpo se va adelante y atrás y los brazos hacen el molinillo. `f`: fotogramas. */
function scramble(f: number): Vals {
  const v = Object.fromEntries(NAMES.map((n) => [n, 0])) as Vals, c = f * 1.32, on = sm((f + 1) / 3); v.tilt = (-9 + 13 * Math.sin(f * 0.62)) * on; v.roll = 26 + 14 * on;
  v.nh = (14 + 46 * Math.sin(c)) * on; v.fh = (14 - 46 * Math.sin(c)) * on; v.nk = (30 + 46 * Math.max(0, Math.cos(c))) * on; v.fk = (30 + 46 * Math.max(0, -Math.cos(c))) * on; v.tx = (14 - 16 * Math.sin(f * 0.62)) * on; v.hx = 4 - 6 * Math.sin(f * 0.62); v.hy = 16;
  v.na = 24 - 27 * f; v.fa = 200 - 27 * f; v.no = 26 + 20 * on; v.fo = 26 + 20 * on; v.ne = v.fe = 18; v.x = 0.02 * Math.sin(c * 2); return v;
}
const mixV = (a: Vals, b: Vals, k: number) => { if (k <= 0) return a; const o = { ...a }; for (const n of NAMES) o[n] = a[n] + (b[n] - a[n]) * k; return o; };
/** Cómo queda cuando se incorpora. `u` 0…1: del suelo a sentado (o a levantar la cara). Cada ánimo, a su manera: contento abre los brazos («¡tachán!»), enfadado aporrea el suelo, triste no se levanta. */
const GLAD = new Set(["happy", "love"]), MAD = new Set(["angry", "evil", "disgust"]), FLAT = new Set(["sad", "cry", "bored"]);
function rest(kind: SpillKind, v: Vals, f: number, G: number, mood: string, t: number): { v: Vals; hold: number; /** cuánto ha soltado el suelo */ off: number; how: "chin" | "head" | "tada" | "pound" | "flat" } {
  const g = f - G, down = v.tilt % 360 < 0 && (kind === "trip" || kind === "plank" || kind === "splat"), sway = Math.sin(t * 2.3), k = (a: number, b: number) => sm((g - a) / (b - a)); if (g <= 0) return { v, hold: 0, off: 0, how: "flat" };
  if (FLAT.has(mood)) { v = { ...v, hx: v.hx + 3 * sway, tx: v.tx + 2.5 * Math.sin(t * 2.1) }; return { v, hold: 0, off: 0, how: "flat" }; }   // se queda ahí tirado, mirando al techo
  const mad = MAD.has(mood), glad = GLAD.has(mood);
  if (down) {   // de bruces: levanta la cara, la barbilla en la mano, y mira al público con los pies en alto
    const e = k(0, 9); v = { ...v, hx: v.hx + (-34 + 3 * sway) * e, tx: v.tx - 15 * e, hy: v.hy - 8 * e, nk: v.nk + ((glad ? 88 : 60) + 14 * Math.sin(t * 5)) * k(6, 16), fk: v.fk + (glad ? 60 - 14 * Math.sin(t * 5) : 10) * k(6, 16), hz: v.hz + 5 * sway * e }; return { v, hold: e, off: e, how: mad ? "pound" : "chin" };
  }
  // se sienta: encoge la barriga, se impulsa con una mano y se queda con las piernas estiradas
  const turns = Math.round((v.tilt - 90) / 360) * 360, e = k(0, 11), a = k(1, 6) * (1 - k(6, 12)), tilt = v.tilt + (turns + 11 - v.tilt) * e; const lift = 90 - (tilt - turns), up = k(9, 15), bob = glad ? Math.abs(Math.sin(t * 5)) : 0;
  const s: Vals = { ...v, tilt: tilt + 1.6 * sway * e, x: v.x - 0.32 * e, roll: 60, nh: Math.max(0, lift + 3), nk: 10, fh: Math.max(0, lift + 24 * e), fk: 10 + 42 * e, nz: 12, fz: 16, tx: 9 * e + 26 * a - (glad ? 10 + 5 * bob : 0) * up, hx: 22 * a - 3 * e + 2 * sway * e, hy: v.hy - 6 * e, hz: (4 + 5 * sway) * e, h: 0, y: 0, sq: 0 };
  if (glad) { const w = 6 * Math.sin(t * 5); Object.assign(s, { na: v.na + (138 + w - v.na) * k(6, 13), no: v.no + (46 - v.no) * k(6, 13), ne: v.ne + (14 - v.ne) * k(6, 13), fa: v.fa + (142 - w - v.fa) * k(6, 13), fo: v.fo + (50 - v.fo) * k(6, 13), fe: v.fe + (14 - v.fe) * k(6, 13) }); }
  return { v: mixV(v, s, k(0, 3)), hold: glad ? 0 : k(3, 11), off: glad ? k(4, 10) : k(3, 11), how: glad ? "tada" : mad ? "pound" : "head" };
}
const armOf = (q: BodyParts, sd: number, near: boolean) => ((near ? sd > 0 : sd < 0) ? { A: q.LA, s: -1 } : { A: q.RA, s: 1 }), legOf = (q: BodyParts, sd: number, near: boolean) => ((near ? sd > 0 : sd < 0) ? { g: q.L, s: -1 } : { g: q.R, s: 1 });
const grip = (A: BodyParts["LA"], g: Grip) => { const h = A?.el.children.find((c) => LIMB_HANDS.has(c)); if (h) pinHand(h, { to: g }); };
/** Coloca el cuerpo entero en el fotograma `f` de la caída (sin manos puestas en su sitio). */
let TURN = 0; const AT = { x: 0, z: 0, hip: 0 };   // lo que se ha corrido (con otro al lado, o para no salirse del cuadro) y dónde tiene la cadera
const QF = new THREE.Quaternion();
function put(q: BodyParts, v: Vals, sd: number) {
  const { body, torso, head } = q, H = hipY(q); QZ.setFromAxisAngle(AZ, sd * v.tilt * D); QY.setFromAxisAngle(AX, sd * v.roll * D); QF.setFromAxisAngle(AX, TURN); body.quaternion.copy(QZ).multiply(QY).premultiply(QF);
  const c = Math.cos(v.roll * D), n = Math.sin(v.roll * D), s = v.sq; body.scale.set(1 - 0.13 * s * c * c, 1 + 0.07 * s, 1 - 0.13 * s * n * n);
  torso.rotation.set(v.tx * D, -sd * v.ty * D, sd * v.tz * D); head.rotation.set(v.hx * D, -sd * v.hy * D, sd * v.hz * D);
  for (const [near, h, k, z] of [[true, v.nh, v.nk, v.nz], [false, v.fh, v.fk, v.fz]] as const) { const { g, s: S } = legOf(q, sd, near); g.hip.rotation.set(-h * D, 0, S * z * D); g.knee.rotation.set(k * D, 0, 0); (g.knee.userData.flat as ((a: number) => void) | undefined)?.(Math.max(-0.5, Math.min(0.12, -(k - h) * 0.12 * D))); }
  for (const [near, a, o, e] of [[true, v.na, v.no, v.ne], [false, v.fa, v.fo, v.fe]] as const) { const { A, s: S } = armOf(q, sd, near); if (A?.sh) { A.sh.rotation.set(-a * D, 0, S * o * D); A.el.rotation.set(-e * D, 0, 0); } }
  PT.set(0, H, 0).multiply(body.scale).applyQuaternion(body.quaternion); body.position.set(sd * v.x, v.y, v.z).applyQuaternion(QF).sub(PT); const low = lowest(q); if (v.y <= 0.02 || low < v.h) body.position.y += v.h - low;
}
/** `to` en medidas del personaje desde sus pies → medidas del tronco. */
/** Hacia arriba (en la pantalla), en medidas del tronco: por ahí van los codos cuando la mano está en el suelo; hacia abajo se metían en él. */
const skyward = (q: BodyParts, s: number) => { inRoot(q.torso, q.body.parent ?? q.body, W4); const e = W4.elements, u = V(e[1], e[5], e[9]).normalize(); return V(u.x * s + 0.35, u.y, u.z); };
/** La mano, tendida en el suelo: la palma hacia abajo y la muñeca doblada lo que haga falta (siguiendo al antebrazo, los dedos se metían un palmo en el suelo). */
function onGround(q: BodyParts, A: BodyParts["LA"], to: Grip) {
  if (!A?.sh) return; inRoot(q.torso, q.body.parent ?? q.body, W4); const e = W4.elements, d = V(-e[1], -e[5], -e[9]).normalize(), a = armShot(A as never), fd = a.hand.clone().sub(a.elbow).normalize(), f = fd.clone().addScaledVector(d, -fd.dot(d)); if (f.lengthSq() < 0.01) f.copy(V(0, 1, 0)).addScaledVector(d, -d.y); f.normalize();
  const pp = d.clone().addScaledVector(fd, -d.dot(fd)).normalize(); palmTo(q, A as never, to, d.clone(), 1, to === "fist" ? 0 : Math.max(-1.3, Math.min(1.3, Math.atan2(f.dot(pp), f.dot(fd)))));
}
const floorPt = (q: BodyParts, x: number, y: number, z: number) => { inRoot(q.torso, q.body.parent ?? q.body, W4); return V(x, y, z).applyMatrix4(W4.invert()); };
const flatPt = (q: BodyParts, x: number, y: number, z: number) => { const p = V(x, y, z).applyQuaternion(QF); return floorPt(q, p.x, p.y, p.z); };
function reach(q: BodyParts, h: Hold, k: number, sd: number, near: boolean, t: number) {
  const { A, s } = armOf(q, sd, near); if (!A?.sh || k <= 0.001) return; const [x, y, z] = h.to, r = h.rub ?? 0, to = h.on === "head" ? at(q, sd * x + r * 0.05 * Math.sin(t * 9), y + r * 0.03 * Math.cos(t * 9), z) : flatPt(q, sd * (x + (h.rel ? AT.hip : 0)) + AT.x, y, z + AT.z), P = h.pole ?? [0.8, 0.2, -0.3];
  handTo(A as never, to, s, k, h.on === "head" ? V(P[0], P[1], P[2]) : skyward(q, s)); if (k > 0.5) { if (h.on === "head") grip(A, h.grip ?? "flat"); else onGround(q, A, h.grip ?? "flat"); }
}
/** Ninguna mano por debajo del suelo: si el brazo suelto la mete, sube hasta apoyarse. */
function handsUp(q: BodyParts) {
  const root = q.body.parent ?? q.body; for (const [A, s] of [[q.LA, -1], [q.RA, 1]] as const) { if (!A?.sh) continue; const h = A.el.children.find((c) => c.userData.handRig) ?? A.el, p = PT.set(0, h === A.el ? -0.3 : 0, 0).applyMatrix4(inRoot(h, root, W4)); if (p.y >= 0.08) continue; handTo(A as never, floorPt(q, p.x, 0.08, p.z), s, 1, skyward(q, s)); onGround(q, A, "flat"); }
}
const REST_NEAR: Hold = { k: [], to: [-0.2, 0.5, -0.08], on: "head", pole: [1, 0.35, -0.2], grip: "soft", rub: 1 }, REST_FAR: Hold = { k: [], to: [-0.57, 0.08, -0.16], rel: true, pole: [0.7, 0.2, -0.7] }, CHIN: Hold = { k: [], to: [0.02, 0.0, 0.3], on: "head", pole: [0.5, -1, 0.3], grip: "soft" };
/** Ponerse de pie: antes de estirarse pasa por cuclillas, con los pies debajo (se levantaba tieso, como un vampiro del ataúd). `RISE_S`: lo que tarda en ponerse en cuclillas (Body.blended espera). */
export const RISE_S = 0.17;
const squat = (v: Vals): Vals => ({ ...v, tilt: v.tilt - (((v.tilt % 360) + 540) % 360 - 180), roll: 12, x: 0, y: 0, z: 0, h: 0, tx: 30, ty: 0, tz: 0, hx: -20, hy: 0, hz: 0, nh: 112, nk: 118, nz: 12, fh: 104, fk: 112, fz: 12, na: 52, no: 26, ne: 30, fa: 44, fo: 26, fe: 30, sq: 0 });
/** Un puñetazo al suelo cada medio segundo: sube despacio y cae a plomo. */
const pound = (t: number) => { const c = (t * 2.2) % 1; return c < 0.55 ? sm(c / 0.55) : c < 0.72 ? 1 - ((c - 0.55) / 0.17) ** 2 : 0; };
type HH = { p: Who & { mood?: string }; q: BodyParts; t: number; bt: number; mood: string };
/** La caída entera, en su segundo. Devuelve `true` (el cuerpo es suyo: Gestures.WHOLE). */
export function spill(h: HH, kind = spillKind(h.p)!): boolean {
  const { p, q, t, bt, mood } = h, M = SPILLS[kind], P = preOf(p, kind), sd = spillSide(p), f = frameOf(p, kind), G = riseOf(p, kind); let v: Vals, k = 0, off = 0, how = "flat";
  const drawn = (g: number) => Object.fromEntries(NAMES.map((n) => [n, chan(M.c[n], g)])) as Vals;
  if (f < 0) v = scramble(f + P); else { v = drawn(f); M.loop?.(f, v); ({ v, hold: k, off, how } = rest(kind, v, f, G, mood, t)); }
  if (P && f > -2 && f < 3) { const a = scramble(f + P), b = drawn(Math.max(0, f)), near1 = (x: number, y: number) => x + ((((y - x) % 360) + 540) % 360) - 180; v = mixV(a, { ...b, na: near1(a.na, b.na), fa: near1(a.fa, b.fa) }, sm((f + 2) / 5)); }   // los pies se le van a media zancada: entre una cosa y otra se quedaba un instante de pie, firme
  if (kind === "slip" && p.heading !== undefined && f < 9) v.roll += (76 - v.roll) * (1 - sm(f / 9));   // venía corriendo, de perfil
  if (kind === "close" && f > 40) { const e = sm((f - 40) / 8), w = Math.sin(t * 2.4); v.tx += (5 + 2 * w) * e; v.hz += 4 * w * e; v.na += (368 - v.na) * e; v.no += (12 - v.no) * e; v.ne += (24 - v.ne) * e; v.fa += (366 - v.fa) * e; v.fo += (12 - v.fo) * e; v.fe += (18 - v.fe) * e; }   // se ha salvado: se seca la frente y respira
  else if (f > M.end && off < 1) { v.tx += 1.2 * Math.sin(t * 2.1) * (1 - off); v.hz += 2.4 * Math.sin(t * 1.7) * (1 - off); if (how === "flat") v.fk += 26 * Math.max(0, Math.sin(t * 1.3)) ** 24; }   // respira, y una pierna da un tic
  { const e = sm(f / 10), by = p.pair !== undefined; AT.hip = v.x; AT.x = e * ((p.dx ?? 0) + apart(p, kind)); AT.z = (p.dz ?? (by ? 0.5 : 0)) * e; v.x += sd * AT.x; v.z += AT.z; }   // con otro al lado: por delante de él y hacia fuera
  TURN = p.yaw ?? 0; Object.assign((q.body.parent ?? q.body).userData, { spillYaw: TURN, spillZ: AT.z });
  const up = p.rise === undefined ? 0 : sm((p.rise + 1 / 60) / RISE_S); if (up > 0) { v = mixV(v, squat(v), up); off = Math.max(off, sm(up * 1.6)); k *= 1 - sm(up * 1.6); }
  put(q, v, sd); const air = f >= 0 && f < 12 && kind !== "plank" && kind !== "faint";
  for (const near of [true, false]) { const L = ((near ? M.near : M.far) ?? []).map((o) => [o, f < 0 ? 0 : chan(o.k, f)] as const).filter(([, w]) => w > 0.001); L.forEach(([o, w]) => reach(q, o, w * (1 - off), sd, near, t)); }
  if (kind === "close" && f > 34) { const w = sm((f - 34) / 7) * (1 - sm((f - 53) / 9)), u = sm((f - 41) / 11); reach(q, { k: [], to: [0.16 - 0.52 * u, 0.55 - 0.03 * u, 0.4 - 0.16 * u], on: "head", pole: [1, 0.3, 0.1], grip: "flat" }, w, sd, true, t); }
  if (k > 0) { const hit = pound(t); if (how === "pound") reach(q, { k: [], to: [v.tilt % 360 < 0 ? 1.05 : 0.2, 0.06 + 0.72 * hit, 0.62], rel: true, pole: [0.8, 0.6, -0.5], grip: "fist" }, k, sd, true, t); else reach(q, how === "chin" ? CHIN : REST_NEAR, k, sd, true, t); if (how !== "chin" && v.tilt % 360 > 0) reach(q, REST_FAR, k, sd, false, t); }
  if (air) for (const A of [q.LA, q.RA]) grip(A, "open"); handsUp(q); ((q.body.parent ?? q.body).userData.onFloor as (() => void) | undefined)?.(); return true;
}
/** En qué momento va: antes de caer, en el aire, justo en el golpe, atontado y ya repuesto. */
export type SpillPhase = "before" | "air" | "hit" | "dazed" | "after";
export function spillPhase(p: Who): SpillPhase | null {
  const k = spillKind(p); if (!k) return null; if (k === "slide") return "air"; if (k === "close") return p.bt < 1.05 ? "air" : "after";
  const u = p.bt - hitAt(p), G = secOf(p, k, riseOf(p, k)); return u < -0.034 ? (frameOf(p, k) < 0 ? "before" : "air") : u < 0.3 ? "hit" : p.bt < Math.min(G, hitAt(p) + 1.6) ? "dazed" : "after";
}
/** Los ojos de cada momento: como platos en el aire, apretados en el golpe, en espiral mientras le dan vueltas las estrellas. Al desmayarse, cerrados desde que se le va la cabeza; el que cae de plano ya venía frito. */
export function spillEyes(p: Who): { shut?: 0 | 1 | 2 | 3; wide?: number; swirl?: boolean } | null {
  const k = spillKind(p), ph = spillPhase(p); if (!k || !ph) return null;
  if (k === "faint") return ph === "after" ? null : frameOf(p, k) > 9 ? { shut: ph === "hit" ? 1 : 3 } : { wide: 0.5 };
  if (k === "plank" && (ph === "air" || ph === "before")) return frameOf(p, k) > 6 ? { shut: 3 } : null;
  return ph === "hit" ? { shut: 1 } : ph === "dazed" ? { swirl: true } : ph === "after" ? (k === "close" && p.bt < 2.3 ? { shut: 3 } : null) : { wide: 0.7 };
}
/** …y la boca: el grito mientras cae, los dientes apretados en el golpe y un quejido después. `null`: la que toque al hablar. */
export function spillMouth(p: Who): number | null {
  const k = spillKind(p), ph = spillPhase(p); if (!k || !ph) return null; const s = Math.abs(Math.sin(p.bt * 8.5));
  if (k === "faint" || k === "plank") return ph === "hit" || ph === "dazed" ? 0.16 + 0.05 * s : ph === "after" ? null : 0.28;
  return ph === "air" || ph === "before" ? 0.86 + 0.1 * s : ph === "hit" ? 0.05 : ph === "dazed" ? 0.24 + 0.12 * s : null;
}
