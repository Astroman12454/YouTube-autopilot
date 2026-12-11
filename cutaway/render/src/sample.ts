import { CaptionWord, EpisodeProps, SceneProps, Visual } from "./types";

/** Episodio de muestra (vista previa en Studio y prueba visual de cada tipo de escena). */
const FPS = 30;
const words = (text: string, start: number, frames: number): CaptionWord[] => {
  const ws = text.split(" "); const per = frames / ws.length;
  return ws.map((w, i) => ({ w, s: Math.round(start + i * per), e: Math.round(start + (i + 1) * per) }));
};
const scenes: [string, number, string, Visual][] = [
  ["cave", 5, "A boy was crawling through a narrow cave passage when the water started rising.", {
    kind: "world", aspect: 1.78, sky: "day", ground: { y: 0.12, material: "rock" },
    tunnels: [{ points: [[-0.05, 0.42], [0.3, 0.45], [0.55, 0.6], [0.75, 0.58], [1.05, 0.7]], width: 120 }],
    water: { y: [0.75, 0.6], inTunnelsOnly: true },
    actors: [{ character: "boy", pose: "crawl", on_tunnel: 0, progress: [0.2, 0.5], label: true, lamp: true },
      { character: "diver", pose: "crawl", on_tunnel: 0, progress: [0.05, 0.3] }],
    props: [{ type: "pine", at: [0.2, 0.12] }, { type: "pine", at: [0.7, 0.12], scale: 1.3 }],
    camera: { from: { x: 0.35, y: 0.45, zoom: 1.6 }, to: { x: 0.45, y: 0.5, zoom: 1.4 } }, hud: [{ label: "Depth", from: 0, to: 120, unit: "FT" }],
  }],
  ["sea", 5, "The liner was already sinking when the first lifeboats reached the water.", {
    kind: "world", sky: "night", water: { y: 0.5 }, seabed: { y: 0.95 },
    vehicles: [{ type: "liner", x: 0.55, y: [0.47, 0.53], tilt: [4, 14], scale: 0.9 }, { type: "lifeboat", x: [0.15, 0.05], y: 0.5, scale: 0.8 }],
    actors: [{ character: "diver", pose: "swim", path: [[0.3, 0.62], [0.2, 0.55]], label: "SURVIVOR" }],
    fx: [{ type: "smoke", at: [0.6, 0.42] }], camera: { from: { x: 0.5, y: 0.5, zoom: 1.0 }, to: { x: 0.45, y: 0.5, zoom: 1.2 } },
  }],
  ["air", 5, "At thirty five thousand feet the left engine caught fire.", {
    kind: "world", sky: "dusk", vehicles: [{ type: "airliner", x: [0.25, 0.75], y: [0.42, 0.5], tilt: [0, 8], smoke: true, fire: true, scale: 1 }],
    fx: [{ type: "shake", intensity: 0.5 }], hud: [{ label: "Altitude", from: 35000, to: 28000, unit: "FT" }],
  }],
  ["mountain", 5, "Three climbers were caught by the storm just below the summit.", {
    kind: "world", sky: "storm", mountain: { points: [[-0.1, 0.9], [0.3, 0.45], [0.55, 0.22], [0.8, 0.5], [1.1, 0.85]], snowline: 0.55 },
    actors: [{ character: "boy", pose: "climb", path: [[0.33, 0.47], [0.43, 0.36]], facing: "right" }, { character: "diver", pose: "huddle", at: [0.6, 0.29] }],
    props: [{ type: "tent", at: [0.66, 0.335], scale: 0.8 }], fx: [{ type: "snow", intensity: 1.4 }, { type: "fog", intensity: 0.6 }],
    camera: { from: { x: 0.45, y: 0.38, zoom: 1.5 }, to: { x: 0.5, y: 0.34, zoom: 1.7 } },
  }],
  ["map", 4, "The flight left Bangkok and never reached Sydney.", {
    kind: "map", bbox: [95, -40, 160, 20], points: [{ lon: 100.5, lat: 13.75, label: "Bangkok" }, { lon: 151.2, lat: -33.87, label: "Sydney" }],
    route: { coords: [[100.5, 13.75], [151.2, -33.87]], vehicle: "airliner" }, highlight: ["Thailand", "Australia"],
  }],
  ["stat", 3, "Rescuers needed eighteen days.", { kind: "card", style: "stat", title: "Days trapped", value: 18, unit: "DAYS" }],
  ["mine", 5, "Deep in the mine the tunnel collapsed behind them.", {
    kind: "world", sky: "overcast", ground: { y: 0.18, material: "earth" }, supports: true,
    tunnels: [{ points: [[-0.05, 0.6], [0.4, 0.62], [0.7, 0.58], [1.05, 0.6]], width: 150, material: "earth" }],
    actors: [{ character: "boy", pose: "walk", on_tunnel: 0, progress: [0.2, 0.45], lamp: true }, { character: "diver", pose: "kneel", on_tunnel: 0, progress: [0.6, 0.6] }],
    props: [{ type: "rubble", at: [0.78, 0.635], scale: 1.4 }], fx: [{ type: "dust", at: [0.75, 0.58] }, { type: "shake", intensity: 1, start: 1, end: 2.2 }],
    camera: { from: { x: 0.45, y: 0.6, zoom: 1.7 }, to: { x: 0.5, y: 0.6, zoom: 1.5 } },
  }],
  ["timeline", 4, "Here is how the rescue unfolded.", { kind: "card", style: "timeline", title: "The rescue", items: [{ value: "June 23", label: "Team enters the cave" }, { value: "July 2", label: "Divers find them alive" }, { value: "July 10", label: "Last boy is out" }] }],
  ["building", 5, "Within seconds the upper floors gave way.", {
    kind: "world", sky: "day", ground: { y: 0.82, material: "concrete" }, building: { x: 0.5, y: 0.82, w: 0.6, floors: 8, damage: [5], collapse: [1.5, 4] },
    actors: [{ character: "boy", pose: "run", path: [[0.85, 0.82], [1.05, 0.82]] }], fx: [{ type: "dust", at: [0.5, 0.78] }],
  }],
];
let cursor = 0;
const built: SceneProps[] = scenes.map(([id, sec, text, visual]) => {
  const frames = sec * FPS; const s: SceneProps = { id, start: cursor, frames, visual, words: words(text, cursor + 6, frames - 12) }; cursor += frames; return s;
});

export const SAMPLE: EpisodeProps = {
  fps: FPS, width: 1080, height: 1920, total_frames: cursor, captions: true,
  title: { text: "Test cave rescue", part: 1 },
  characters: { boy: { id: "boy", label: "Peter", color: "#2f6bff" }, diver: { id: "diver", label: "Diver", color: "#ffcc1a", style: "neon" } },
  scenes: built,
};
