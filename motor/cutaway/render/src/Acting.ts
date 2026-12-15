/** La cadera no se desplaza. Recupera la altura máxima sin superarla en el rebote. */
export function squash(bt: number, pose: string, mood: string) {
  if (bt < 0 || bt >= 0.6 || !["panic", "cheer", "recoil"].includes(pose) && !["shock", "scared"].includes(mood)) return 0;
  const phase = bt / 0.6;
  return 0.15 * (1 - phase) ** 2 * Math.sin(2 * Math.PI * phase) ** 2;
}

/** En la propia textura de la cara. Sigue el giro de la cabeza y no añade mallas. */
export function expression(c: CanvasRenderingContext2D, mood: string, t: number) {
  c.save();
  c.lineWidth = 5;
  c.lineCap = "round";
  if (mood === "angry") {
    c.strokeStyle = "#ff4034";
    c.translate(185, 42);
    c.scale(1 + 0.1 * Math.sin(t * 14), 1 + 0.1 * Math.sin(t * 14));
    for (let i = 0; i < 4; i++) {
      c.rotate(Math.PI / 2);
      c.beginPath(); c.moveTo(4, 16); c.quadraticCurveTo(3, 3, 16, 4); c.stroke();
    }
  } else if (mood === "scared" || mood === "shock") {
    c.translate(205, 103 + 42 * ((t * 1.7) % 1));
    c.fillStyle = "#5cdfff"; c.strokeStyle = "#17589d"; c.lineWidth = 3;
    c.beginPath(); c.moveTo(0, -17); c.bezierCurveTo(29, 21, -25, 21, 0, -17); c.fill(); c.stroke();
    c.fillStyle = "white"; c.beginPath(); c.arc(3, 1, 3, 0, Math.PI * 2); c.fill();
  } else if (mood === "happy" || mood === "smug") {
    c.fillStyle = "rgba(255,87,98,0.8)";
    for (const x of [65, 191]) {
      c.beginPath(); c.ellipse(x, 151, 20, 10, 0, 0, Math.PI * 2); c.fill();
    }
  }
  c.restore();
}
