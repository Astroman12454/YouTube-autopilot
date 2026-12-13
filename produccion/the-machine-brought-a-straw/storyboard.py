"""Render the planned script and shot references as a self-contained HTML storyboard."""
from __future__ import annotations

import base64
import html
import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).parent
TIMES = (0, 15, 30, 45)


def read_plan():
    data = json.loads((HERE / "episode.json").read_text())
    fps = data["fps"]
    shots = data["shots"]
    assert fps == 30 and 25 * fps <= len(shots) * 60 <= 35 * fps
    assert len(shots) - 1 >= 14 and 60 / fps <= 2.2
    assert data["climax_frame"] == 0 and data["risk_frame"] <= 150
    assert 60 * len(shots) - 90 <= data["payoff_frame"] < 60 * len(shots)
    assert data["question_end"] - data["question_start"] >= 45
    assert shots[-1]["dialogue"] == data["question"] and not re.search(r"\bor\b", data["question"], re.I)
    assert len({shot["set"] for shot in shots}) == len(data["sets"]) == 2
    for i, shot in enumerate(shots):
        rate = len(re.findall(r"[\w]+(?:'[\w]+)?", shot["dialogue"])) / 2
        if not 2.7 <= rate <= 3.3:
            raise ValueError(f"Plano {i + 1}: {rate} palabras/s fuera de rango")
        if shot["cam"] in ("crash", "push") and shot["actor"]:
            raise ValueError(f"Plano {i + 1}: el acercamiento rápido requiere un detalle sin Margo")
    return data


def write_script(plan, directory):
    lines = [f"# {plan['title']}", "",
             "Margo intenta comprar la última botella del quiosco. La máquina tiene otros planes.",
             "",
             "Formato previsto: 1080 × 1920, 30 fps, 30 segundos, locución inglesa continua. 90 palabras previstas, a 3,0 palabras/s.",
             "",
             "| Plano | Entrada–salida | Decorado y cámara | Diálogo (EN) | Qué se ve y se oye |",
             "|---:|:---:|---|---|---|"]
    for i, shot in enumerate(plan["shots"]):
        lines.append(f"| {i + 1:02} | {i*2:02}–{(i+1)*2:02} s | {shot['set']} · {shot['cam']} | "
                     f"{shot['dialogue']} | {shot['action']} {shot['sfx']} |")
    lines += ["", "## Decorados nuevos", "", *[f"- **{key}**. {description}" for key, description in plan["sets"].items()]]
    (directory / "guion-y-planos.md").write_text("\n".join(lines) + "\n", encoding="utf-8")


def write_preview(plan, directory):
    from PIL import Image, ImageDraw

    shots = []
    for i, shot in enumerate(plan["shots"]):
        images = []
        for f in TIMES:
            path = directory / f"p{i+1:02}-{f:02}.jpg"
            with Image.open(path) as frame:
                if frame.width * 16 != frame.height * 9:
                    raise ValueError(f"{path.name}: el plano no es vertical 9:16")
                g = frame.convert("L").resize((64, 128))
                hist = g.histogram()
                if sum(hist[:22]) >= 0.97 * sum(hist):
                    raise ValueError(f"{path.name}: fotograma casi negro")
            images.append(base64.b64encode(path.read_bytes()).decode())
        shots.append({**shot, "images": images})

    tile_w, tile_h, gap = 160, 284, 12
    sheet = Image.new("RGB", (5 * tile_w + 6 * gap, 3 * (tile_h + 24) + 60), "#191d25")
    draw = ImageDraw.Draw(sheet)
    draw.text((gap, 12), plan["title"].upper() + "  /  MARGO", fill="#ffe36a")
    for i, shot in enumerate(shots):
        x, y = gap + i % 5 * (tile_w + gap), 42 + i // 5 * (tile_h + 24)
        with Image.open(directory / f"p{i+1:02}-30.jpg") as frame:
            sheet.paste(frame.resize((tile_w, tile_h), Image.Resampling.LANCZOS), (x, y))
        draw.text((x, y+tile_h+3), f"{i+1:02} · {shot['title']}", fill="#f4ede0")
    sheet.save(directory / "hoja-de-contacto.jpg", quality=91)
    payload = json.dumps(shots, ensure_ascii=False).replace("<", "\\u003c")
    title = html.escape(plan["title"])
    view = r"""<!doctype html>
<html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>@@TITLE@@</title>
<style>
*{box-sizing:border-box} body{margin:0;background:#191d25;color:#f4ede0;font:17px system-ui,sans-serif}main{max-width:980px;margin:auto;padding:28px 20px 50px} h1{font-size:clamp(35px,8vw,72px);line-height:1;margin:0 0 24px;color:#ffe36a}
.layout{display:grid;grid-template-columns:minmax(0,320px) minmax(0,1fr);gap:24px;align-items:start}
figure{margin:0;position:relative;overflow:hidden;border-radius:12px;background:#222}img{width:100%;display:block;aspect-ratio:9/16}.overlay{position:absolute;left:4%;right:14%;margin:0;font:900 clamp(14px,3vw,27px) system-ui;text-align:center;paint-order:stroke fill;-webkit-text-stroke:4px #151319}#label{top:15%;color:#ffe14d}#words{bottom:19%;color:white;font-size:clamp(13px,3vw,24px)}strong{color:#ffe14d}
section{padding:14px 0} .meta{font-size:14px;color:#c7c5c6}#line{font-size:clamp(22px,5vw,41px);font-weight:750;margin:22px 0}
button{background:#313849;color:#fff4d4;border:1px solid #52566b;border-radius:6px;padding:8px 11px;font:inherit;cursor:pointer}button:focus-visible,button[aria-pressed=true]{outline:2px solid #ffe14d}
nav{display:flex;flex-wrap:wrap;gap:6px;margin-top:18px}
@media(max-width:600px){.layout{grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:12px} main{padding:16px 12px}.meta{font-size:12px}#line{margin:12px 0}}
</style>
<main><h1>@@TITLE@@</h1>
<div class="layout"><figure><img id="image" alt=""><p class="overlay" id="label"></p><p class="overlay" id="words"></p></figure>
<section><div class="meta" id="meta"></div><p id="line" lang="en"></p><p id="action"></p><p id="sfx"></p>
<button id="play" type="button">Reproducir la previs</button>
<nav id="shots" aria-label="Elegir plano"></nav>
<p class="meta">Previs 3D de 30 segundos sin locución. El resaltado usa los tiempos del guion.</p>
</section></div></main>
<script>
const shots = @@PAYLOAD@@;
const $ = id => document.getElementById(id);
let time=0, base=0, running=false;
function setFrame(){
  const shot=Math.min(shots.length-1,Math.floor(time/2)), tick=time-2*shot;
  const data=shots[shot], img=data.images[Math.min(3,Math.floor(tick*2))];
  if ($('image').dataset.frame !== shot+':'+Math.floor(tick*2)) {
    $('image').src='data:image/jpeg;base64,'+img;
    $('image').dataset.frame=shot+':'+Math.floor(tick*2);
  }
  $('image').alt=data.action;
  $('label').textContent=shot===shots.length-1 ? '' : data.title;
  const tokens=data.dialogue.split(/\s+/), active=Math.min(tokens.length-1,Math.floor(tick/2*tokens.length));
  const isQuestion=shot===shots.length-1, start=isQuestion?0:3*Math.floor(active/3);
  $('words').replaceChildren(...tokens.slice(start,start+(isQuestion?6:3)).flatMap((word,j)=>{
    const node=document.createElement(start+j===active?'strong':'span'); node.textContent=word.toUpperCase();
    return [node, document.createTextNode(' ')];
  }));
  $('meta').textContent='Plano '+String(shot+1).padStart(2,'0')+' · '+(shot*2)+'–'+(shot*2+2)+' s · '+data.cam;
  $('line').textContent=data.dialogue;
  $('action').textContent=data.action;
  $('sfx').textContent=data.sfx;
  [...$('shots').children].forEach((button,j)=>button.setAttribute('aria-pressed',j===shot));
}
function update(now){
  if (!running) return;
  time=Math.min(29.999,(now-base)/1000);
  setFrame();
  if (time>=29.999) stop(); else requestAnimationFrame(update);
}
function stop(){running=false;$('play').textContent='Reproducir la previs';}
$('play').onclick=()=>{
  if (running) {stop(); return;}
  if (time>=29.999) time=0;
  base=performance.now()-1000*time;running=true;$('play').textContent='Pausar';requestAnimationFrame(update);
};
shots.forEach((_,i)=>{const b=document.createElement('button');b.textContent=String(i+1).padStart(2,'0');
  b.onclick=()=>{stop();time=i*2;setFrame();};$('shots').append(b);});
setFrame();
</script></html>"""
    (directory / "paralelo-guion-planos.html").write_text(view.replace("@@TITLE@@", title).replace("@@PAYLOAD@@", payload), encoding="utf-8")


if __name__ == "__main__":
    directory = Path(sys.argv[1])
    directory.mkdir(parents=True, exist_ok=True)
    plan = read_plan()
    write_script(plan, directory)
    if "--script-only" not in sys.argv:
        write_preview(plan, directory)
