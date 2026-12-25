import * as THREE from "three";

type Room = { z0: number; z1: number; hx: number; ceil: number; plane?: boolean; home?: boolean };

/** La iluminación principal representa una caja de luz del estudio dentro de la
 * habitación. El techo sigue siendo visible desde cualquier ángulo, pero no
 * puede eclipsar esa luz y borrar las sombras de las personas y los muebles. */
export function roomKey(scene: THREE.Scene, ceiling: THREE.Mesh, room: Room) {
  ceiling.castShadow = false;
  const key = scene.children.find(o => o instanceof THREE.DirectionalLight && o.castShadow);
  if (!(key instanceof THREE.DirectionalLight)) return;
  // Ajusta la precisión del mapa existente al volumen de la sala. Conserva el
  // mapa completo en pabellones grandes y la dirección de cada decorado.
  const extent = Math.min(22, Math.ceil(Math.hypot(room.hx, Math.max(-room.z0, room.z1), room.ceil)));
  const cam = key.shadow.camera;
  cam.left = cam.bottom = -extent;
  cam.right = cam.top = extent;
  cam.updateProjectionMatrix();
  key.shadow.normalBias = 0.012;
  key.shadow.bias = -0.00022;
  // 24-12-2026: aquí se bajaba la luz de TODOS los interiores (principal ×0,83, ambiente ×0,79 y ×0,72) para que las paredes claras no se
  // quemaran. Desde que cada superficie tiene su tope de luz (`softExposure`), eso solo dejaba las paredes blancas en gris cemento y los
  // colores apagados: fuera. La sala va con la luz con la que está hecha.
}

/** TECHO DE CASA (25-12-2026). El salón, el cuarto del bebé y la cocina tenían techo de oficina: placas con juntas y fluorescentes. En una casa es liso, con una moldura
 *  alrededor, y cuelga una lámpara de plafón con su aro de latón y su roseta. Devuelve dónde van las lámparas. */
export function homeCeiling(surface: THREE.Mesh, r: Room, color: number): { x: number; z: number }[] {
  const base = new THREE.Color(color).lerp(new THREE.Color(0xfbf4e6), 0.35), lamps: { x: number; z: number }[] = []; for (let z = r.z0 + 2.6; z < r.z1 - 1.5; z += 4.2) lamps.push({ x: 0, z });
  const cv = document.createElement("canvas"), w = r.hx * 2 + 0.3, h = r.z1 - r.z0 + 0.3, mid = (r.z0 + r.z1) / 2; cv.width = 512; cv.height = Math.min(1024, Math.round((512 * h) / w)); const c = cv.getContext("2d")!, K = cv.width / w;
  c.fillStyle = `#${base.getHexString()}`; c.fillRect(0, 0, cv.width, cv.height); const at = (x: number, z: number): [number, number] => [(x + w / 2) * K, (mid + h / 2 - z) * K], edge = `#${base.clone().multiplyScalar(0.8).getHexString()}`, soft = `#${base.clone().multiplyScalar(0.92).getHexString()}`;
  c.strokeStyle = edge; c.lineWidth = 0.05 * K; c.strokeRect(0.62 * K, 0.62 * K, cv.width - 1.24 * K, cv.height - 1.24 * K); c.strokeStyle = soft; c.lineWidth = 0.09 * K; c.strokeRect(0.78 * K, 0.78 * K, cv.width - 1.56 * K, cv.height - 1.56 * K);
  for (const l of lamps) { const [X, Y] = at(l.x, l.z); [[0.66, soft], [0.58, `#${base.getHexString()}`], [0.44, edge], [0.39, `#${base.clone().lerp(new THREE.Color(0xfff0c8), 0.6).getHexString()}`]].forEach(([q, col]) => { c.fillStyle = col as string; c.beginPath(); c.arc(X, Y, (q as number) * K, 0, 6.2832); c.fill(); }); }   // roseta
  const pos = surface.geometry.getAttribute("position"), uv = surface.geometry.getAttribute("uv"); for (let i = 0; i < pos.count; i++) uv.setXY(i, 0.5 + pos.getX(i) / w, 0.5 + pos.getZ(i) / h);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; surface.material = new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.16, roughness: 0.95 }); return lamps;
}
/** La misma lista gobierna las luminarias físicas y la luz que rebota
 * alrededor de cada una. La cara superior queda en contacto con el techo. */
export function lightGrid(r: Room) {
  const lamps = [];
  for (let z = r.z0 + 2; z < r.z1 - 1; z += 3.5) {
    for (const x of [-r.hx / 2, r.hx / 2]) lamps.push({ x, z, y: r.ceil - 0.025 });
  }
  return lamps;
}

/** Revestimiento continuo en metros, sin capas que parpadeen en perspectiva.
 * Se pinta una vez al construir la sala. El difusor y el rebote comparten
 * material y por tanto no añaden focos ni otra pasada de sombras. */
export function panelCeiling(surface: THREE.Mesh, r: Room, color: number) {
  const cv = document.createElement("canvas");
  const w = r.hx * 2 + 0.3, h = r.z1 - r.z0 + 0.3, mid = (r.z0 + r.z1) / 2;
  cv.width = 768; cv.height = Math.min(1536, Math.round(768 * h / w));
  const c = cv.getContext("2d")!;
  c.setTransform(cv.width / w, 0, 0, -cv.height / h, cv.width / 2, cv.height / 2);
  c.fillStyle = "#" + new THREE.Color(color).getHexString();
  c.fillRect(-w / 2, -h / 2, w, h);
  const wood = (color >> 16) > (color & 255) * 1.15;
  const dx = wood ? 0.24 : 1.2;
  for (let x = -Math.ceil(w / dx / 2) * dx; x < w / 2; x += dx) {
    c.fillStyle = "rgba(18,19,34,.34)";
    c.fillRect(x, -h / 2, 0.025, h);
    c.fillStyle = "rgba(255,244,227,.18)";
    c.fillRect(x + 0.025, -h / 2, 0.014, h);
  }
  for (let z = r.z0 + 0.25; z < r.z1; z += wood ? 3.5 : 1.75) {
    c.fillStyle = "rgba(18,19,34,.32)";
    c.fillRect(-w / 2, z - mid, w, wood ? 0.1 : 0.026);
  }
  for (const {x,z} of lightGrid(r)) {
    c.save();
    c.translate(x, z - mid);
    c.scale(1.7, 1);
    // El control físico de Node usa un lienzo simulado sin gradientes.
    const glow = c.createRadialGradient(0,0,0.12,0,0,1.05);
    if (glow) {
      glow.addColorStop(0, "rgba(255,245,209,.96)");
      glow.addColorStop(0.39, "rgba(255,237,192,.35)");
      glow.addColorStop(1, "rgba(255,230,186,0)");
      c.fillStyle = glow;
      c.fillRect(-1.05, -1.05, 2.1, 2.1);
    }
    c.restore();
  }
  const pos = surface.geometry.getAttribute("position"), uv = surface.geometry.getAttribute("uv");
  for (let i = 0; i < pos.count; i++) uv.setXY(i, 0.5 + pos.getX(i) / w, 0.5 + pos.getZ(i) / h);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  surface.material = new THREE.MeshStandardMaterial({map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.18, roughness: 0.92});
  return new THREE.MeshBasicMaterial({color: 0xfff9df});
}
