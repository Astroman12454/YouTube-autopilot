"""Ilustraciones IA por escena (estilo fijo del canal) con control de gasto.

Cada escena de reconstrucción recibe una ilustración vertical generada por un modelo de imagen de Gemini con una
guía de estilo fija y la descripción concreta de la escena (época, lugar, objetos, qué pasa). La primera imagen se
usa como referencia de estilo para las siguientes, para que todo el vídeo parezca del mismo ilustrador.
El motor la anima después (movimiento de cámara, luz, grano, etalonaje).

Gasto: solo se ejecuta con un presupuesto explícito (IMAGE_BUDGET_USD > 0, que el workflow solo pasa con
confirm_paid=SI). Cada imagen se reserva en el presupuesto antes de pedirla; si no alcanza, esa escena vuelve al
dibujo vectorial. Nunca lanza excepciones.
"""
from __future__ import annotations

import base64
import json
import os
import urllib.error
import urllib.request
from pathlib import Path

from .budget import Budget, BudgetExceeded

# Precio conservador por imagen ~1K (las tarifas publicadas van de ~0,04 a ~0,07 $); se reserva el máximo.
COST_PER_IMAGE = 0.07
MODELS = ["gemini-3.1-flash-image", "gemini-3.1-flash-image-preview", "gemini-2.5-flash-image"]

STYLE = (
    "Vertical 9:16 illustration for a true-crime documentary short. Consistent house style: graphic-novel / "
    "noir comic illustration, confident ink linework, flat cel shading with deep black shadows, limited muted "
    "cinematic palette with one warm light source, strong chiaroscuro, atmospheric haze and film grain, "
    "historically accurate period details, composed like a film still with clear depth (foreground, midground, "
    "background) and empty space in the upper third. "
    "Rules: no text, no letters, no numbers, no logos, no watermarks, no gore, no blood, no weapons being used, "
    "no dead bodies, no identifiable real faces: people are anonymous, seen from behind, in silhouette, in shadow "
    "or with faces hidden by light, hats or distance. Not photorealistic."
)


def scene_prompt(sb: dict, scene: dict, sentence: str) -> str:
    case = sb.get("case") or {}
    vp = (scene.get("visual_prompt") or "").replace("Illustrated 2D vector artwork, vertical frame, muted ink-and-paper palette. ", "")
    people = []
    for f in (scene.get("staging") or {}).get("figures", []):
        c = next((c for c in sb.get("cast", []) if c.get("cast_id") == f.get("cast_id")), {})
        rep = c.get("representation", "generic_figure")
        people.append("an anonymous silhouette" if rep == "silhouette" else (c.get("visual_description") or "an anonymous person"))
    who = f" People in the scene: {', '.join(people)}." if people else " No people in the scene unless implied by the description."
    return (f"{STYLE}\n\nCase: {case.get('title', '')} — {case.get('jurisdiction', '')}, {case.get('event_date', '')}.\n"
            f"The narrator says: \"{sentence}\"\nScene to illustrate: {vp}{who}")


def _call(model: str, key: str, prompt: str, ref_png: bytes | None) -> bytes:
    parts = [{"text": prompt}]
    if ref_png:
        parts.append({"text": "Match exactly the illustration style, palette, line weight and lighting of this reference image "
                              "(do not copy its content):"})
        parts.append({"inlineData": {"mimeType": "image/png", "data": base64.b64encode(ref_png).decode()}})
    body = {"contents": [{"role": "user", "parts": parts}],
            "generationConfig": {"responseModalities": ["IMAGE"], "imageConfig": {"aspectRatio": "9:16"}}}
    req = urllib.request.Request(
        f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",
        data=json.dumps(body).encode(), method="POST",
        headers={"x-goog-api-key": key, "Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=180) as resp:
        data = json.load(resp)
    for p in data["candidates"][0]["content"]["parts"]:
        inline = p.get("inlineData") or p.get("inline_data")
        if inline and inline.get("data"):
            return base64.b64decode(inline["data"])
    raise RuntimeError("respuesta sin imagen")


def generate(sb: dict, out_dir: Path, budget_usd: float, log=None, max_images: int = 14) -> tuple[dict, dict]:
    """Devuelve ({scene_id: ruta_png}, info). Sin presupuesto o sin clave → {} (dibujo vectorial)."""
    info = {"enabled": False, "images": 0, "spent_usd": 0.0, "notes": []}
    key = os.environ.get("GEMINI_API_KEY", "").strip()
    if budget_usd <= 0 or not key:
        info["notes"].append("sin presupuesto de imágenes o sin clave → dibujo vectorial")
        return {}, info
    info["enabled"] = True
    budget = Budget(budget_usd)
    out_dir.mkdir(parents=True, exist_ok=True)
    segs = {g.get("scene_id"): g.get("text", "") for g in (sb.get("narration") or {}).get("segments", [])}
    result, ref, model_ok = {}, None, None
    targets = [s for s in sb.get("scenes", []) if s.get("shot_type", "reconstruction_3d") == "reconstruction_3d"][:max_images]
    for sc in targets:
        sid = sc["scene_id"]
        try:
            budget.reserve(COST_PER_IMAGE, f"imagen {sid}")
        except BudgetExceeded as err:
            info["notes"].append(str(err))
            break
        prompt = scene_prompt(sb, sc, segs.get(sid, ""))
        png = None
        for m in ([model_ok] if model_ok else MODELS):
            try:
                png = _call(m, key, prompt, ref)
                model_ok = m
                break
            except urllib.error.HTTPError as err:
                info["notes"].append(f"{sid}: {m} → HTTP {err.code}")
                if err.code in (400, 401, 403):
                    continue
            except Exception as err:  # noqa: BLE001
                info["notes"].append(f"{sid}: {m} → {type(err).__name__}")
        if png is None:
            budget.spent = round(budget.spent - COST_PER_IMAGE, 4)   # no se cobró nada
            continue
        path = out_dir / f"{sid}.png"
        path.write_bytes(png)
        result[sid] = path
        if ref is None:
            ref = png
    info.update({"images": len(result), "spent_usd": round(len(result) * COST_PER_IMAGE, 2), "model": model_ok,
                 "cost_per_image_assumed": COST_PER_IMAGE})
    if log:
        log.log("image_scenes", **{k: v for k, v in info.items() if k != "notes"})
    return result, info
