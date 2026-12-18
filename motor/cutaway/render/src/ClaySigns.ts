import * as THREE from "three";

type Layout = "enamel" | "brass" | "marquee";
type Ink = [string, string, string];

/** El vano llega hasta 2,40 m. La placa conserva su anclaje y necesita pared
 * detrás de toda su cara, incluidos 5 cm de margen al borde de cada ventana. */
export function signWidth(width: number, x: number, y: number, windows: number[]) {
  if (y - .3 >= 2.45 || y + .3 <= 1.05) return width;
  for (const cx of windows) width = Math.min(width, 2 * (Math.abs(cx - x) - .8));
  if (width < .6) throw new Error("El rótulo invade una ventana. Revisa signX y signY.");
  return width;
}

export function signLayout(props: readonly (readonly [string, ...unknown[]])[]): Layout {
  const has = (types: string[]) => props.some(([kind]) => types.includes(kind));
  if (has(["arcade", "slot_machine", "mic_stand", "disco_ball", "stage"])) return "marquee";
  if (has(["teller", "elevator", "podium", "statue", "revolving_door"])) return "brass";
  return "enamel";
}

const luminance = (c: THREE.Color) => .2126 * c.r + .7152 * c.g + .0722 * c.b;
export function contrast(a: THREE.Color, b: THREE.Color) {
  const lo = luminance(a), hi = luminance(b);
  return (Math.max(hi, lo) + .05) / (Math.min(hi, lo) + .05);
}

/** Conserva los dos colores si se distinguen. En otro caso el original queda
 * en el filete y se corrige la tinta o el fondo, antes de añadir la luz 3D. */
export function signPalette(bg: string, fg: string) {
  const field = new THREE.Color(bg), ink = new THREE.Color(fg);
  if (contrast(field, ink) < 5) {
    if (luminance(field) > .34) ink.setHex(0x151825);
    else {
      ink.setHex(0xfffcf2);
      const dark = new THREE.Color(0x11182a);
      while (contrast(field, ink) < 5) field.lerp(dark, .1);
    }
  }
  return {field, ink};
}

function print(sign: Ink, width: number, layout: Layout) {
  const [text, bg, fg] = sign, {field, ink} = signPalette(bg, fg);
  const cv = document.createElement("canvas");
  cv.width = Math.round(width * 320); cv.height = 192;
  const c = cv.getContext("2d")!, w = cv.width;
  const paper = "#" + field.getHexString(), letters = "#" + ink.getHexString();
  const trim = layout === "brass" ? "#ffd78a" : layout === "marquee" ? "#fff2bc" : fg;
  c.fillStyle = "#191d29"; c.fillRect(0, 0, w, 192);
  c.fillStyle = trim; c.fillRect(5, 5, w-10, 178);
  c.fillStyle = paper; c.fillRect(9, 10, w-18, 168);
  c.fillStyle = "rgba(255,255,255,.26)"; c.fillRect(10, 10, w-20, 7);
  c.fillStyle = "rgba(22,16,30,.24)"; c.fillRect(10, 164, w-20, 14);
  const dot = (x: number, y: number, r: number, fill: string) => {
    c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
  };
  if (layout === "marquee") {
    const n = Math.max(3, Math.round(w / 53));
    for (let i=0; i<n; i++) for (const y of [15, 174]) {
      const x = w * (i + .5) / n;
      dot(x, y, 13, "rgba(255,211,91,.38)"); dot(x, y, 6, "#fffce7");
    }
  } else if (layout === "brass") {
    c.fillStyle = trim;
    for (const y of [22, 161]) c.fillRect(30, y, w-60, 3);
    for (const x of [25, w-25]) {
      c.beginPath(); c.moveTo(x, 71); c.lineTo(x+10, 93);
      c.lineTo(x, 115); c.lineTo(x-10, 93); c.fill();
    }
  } else {
    for (const x of [24, w-24]) for (const y of [32, 154]) {
      dot(x,y,7,"#232636"); dot(x,y-2,5,"#f0ebdd");
    }
  }
  // Las mayúsculas ocupan la altura útil. Los nombres largos se ajustan
  // primero por tamaño y después por ancho, manteniendo el texto completo.
  c.font = "900 152px Montserrat, Arial";
  c.textAlign = "center"; c.textBaseline = "alphabetic";
  const room = w - 84;
  const size = Math.max(100, Math.min(152, 152 * room / Math.max(1,c.measureText(text).width)));
  c.font = `900 ${size}px Montserrat, Arial`;
  const m = c.measureText(text);
  const y = 93 + ((m.actualBoundingBoxAscent ?? size*.72) - (m.actualBoundingBoxDescent ?? 0)) / 2;
  c.fillStyle = "rgba(6,7,18,.45)"; c.fillText(text, w/2, y+5, room);
  c.fillStyle = letters; c.fillText(text, w/2, y, room);
  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

/** Placa de 1 cm con esquinas y bisel. Su cara delantera conserva la posición
 * original del foco. El dorso toca la pared en z0 + 0,15 m. */
export function shopSign(sign: Ink, width: number, layout: Layout) {
  const shape = new THREE.Shape();
  const x = width/2 - .012, y = .3 - .012, r = layout === "marquee" ? .105 : .051;
  shape.moveTo(-x+r, -y); shape.lineTo(x-r, -y); shape.quadraticCurveTo(x,-y,x,-y+r);
  shape.lineTo(x,y-r); shape.quadraticCurveTo(x,y,x-r,y); shape.lineTo(-x+r,y);
  shape.quadraticCurveTo(-x,y,-x,y-r); shape.lineTo(-x,-y+r); shape.quadraticCurveTo(-x,-y,-x+r,-y);
  const geo = new THREE.ExtrudeGeometry(shape, {depth:.004, curveSegments:5, bevelSegments:1,
    bevelThickness:.003, bevelSize:.012});
  geo.translate(0,0,-.007);
  const {uv,position} = geo.attributes;
  for(let i=0;i<uv.count;i++) uv.setXY(i, .5+position.getX(i)/width, .5+position.getY(i)/.6);
  const map = print(sign,width,layout);
  const material = new THREE.MeshStandardMaterial({map, roughness:.64, emissive:0xffffff,
    emissiveMap:map, emissiveIntensity:layout === "marquee" ? .50 : .26});
  return new THREE.Mesh(geo,material);
}
