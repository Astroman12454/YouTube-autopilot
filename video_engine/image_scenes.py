"""Ilustraciones IA por escena (dirección artística adaptable) con control de gasto.

Cada escena de reconstrucción recibe una ilustración vertical generada por un modelo de imagen de Gemini con una
guía de calidad y la dirección artística del episodio, junto a la descripción concreta de la escena (época, lugar, objetos, qué pasa). La primera imagen se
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
    "Premium cinematic 2D illustration for a historical mystery short, vertical 9:16. "
    "Art direction follows the supplied episode and scene, not a mandatory monochrome house style. "
    "Rich painterly backgrounds, strong staging, cinematic light and shadow, clear silhouettes in action, "
    "hand-drawn or graphic-novel character design as appropriate. "
    "People may have expressive, stylized faces, readable eyes and hands, natural poses and acting; "
    "do not require faceless shadows, back views or stick-figure anatomy. "
    "Historical figures are interpretive illustrated reconstructions, not photographic or archival likenesses. "
    "Period-accurate dress, props and architecture. "
    "No text, logos, watermarks, gore, fabricated evidence or photorealistic impersonation. "
)


NO_TEXT = "Absolutely no lettering anywhere: no titles, captions, signs, headlines or inscriptions on buildings."


def scene_prompt(sb: dict, scene: dict, sentence: str) -> str:
    case = sb.get("case") or {}
    vp = (scene.get("visual_prompt") or "").replace("Illustrated 2D vector artwork, vertical frame, muted ink-and-paper palette. ", "")
    people = []
    for f in (scene.get("staging") or {}).get("figures", []):
        c = next((c for c in sb.get("cast", []) if c.get("cast_id") == f.get("cast_id")), {})
        rep = c.get("representation", "generic_figure")
        people.append("an anonymous silhouette" if rep == "silhouette" else (c.get("visual_description") or "an anonymous person"))
    who = f" People in the scene: {', '.join(people)}." if people else " No people in the scene unless implied by the description."
    # el título del caso NO va en el prompt: el modelo lo escribía en la imagen con letras deformes
    return (f"{STYLE}\n\nPlace and date: {case.get('jurisdiction', '')}, {case.get('event_date', '')}.\n"
            f"The narrator says: \"{sentence}\"\nScene to illustrate: {vp}{who}{brief_text(sb, scene)}\n{NO_TEXT}")


def brief_text(sb: dict, scene: dict) -> str:
    """Ficha del director visual (era, luz, paleta, objetos clave y prohibidos, anclas del episodio) en el prompt."""
    b = (scene.get("staging") or {}).get("brief") or {}
    anchors = (sb.get("style") or {}).get("episode_anchors") or {}
    parts = []
    if b.get("era") or b.get("location_type"):
        parts.append(f"Setting: {b.get('location_type', '')} ({b.get('era', '')}).")
    if b.get("historical_cues"):
        parts.append("Period cues to show: " + ", ".join(b["historical_cues"]) + ".")
    if b.get("key_props"):
        parts.append("Key props: " + ", ".join(b["key_props"]) + ".")
    if b.get("framing"):
        parts.append(f"Framing: {b['framing']}.")
    if b.get("lighting_setup"):
        parts.append(f"Lighting: {b['lighting_setup']}.")
    if b.get("palette_hint"):
        parts.append(f"Palette: {b['palette_hint']}.")
    if b.get("density"):
        parts.append({"low": "Sparse, uncluttered frame with one strong subject.",
                      "medium": "Moderate detail: one key subject and a few meaningful supporting props.",
                      "high": "Rich, layered detail that stays readable."}[b["density"]])
    if anchors.get("continuity_anchors"):
        parts.append("Episode continuity: " + ", ".join(anchors["continuity_anchors"]) + ".")
    if b.get("forbidden_props"):
        parts.append("Do not show: " + ", ".join(b["forbidden_props"]) + ".")
    return ("\n" + " ".join(parts)) if parts else ""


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


CF_MODEL = "@cf/black-forest-labs/flux-2-klein-4b"
CF_MAX_PROMPT = 1600   # margen bajo el límite del modelo; lo que sobra se recorta de la ficha, nunca del estilo


def cf_prompt(sb: dict, scene: dict, sentence: str) -> str:
    p = scene_prompt(sb, scene, sentence)
    if len(p) <= CF_MAX_PROMPT:
        return p
    base = scene_prompt({**sb, "style": {}}, {**scene, "staging": {k: v for k, v in (scene.get("staging") or {}).items()
                                                                    if k != "brief"}}, sentence)
    extra = brief_text(sb, scene)
    return (base + extra[: max(0, CF_MAX_PROMPT - len(base))]).rsplit(".", 1)[0] + "." if len(base) < CF_MAX_PROMPT \
        else base[:CF_MAX_PROMPT]


def compact_prompt(sb: dict, scene: dict) -> str:
    """Reintento: solo estilo + lo que se ve, sin nombres reales, narración ni título del caso."""
    vp = (scene.get("visual_prompt") or "").replace("Illustrated 2D vector artwork, vertical frame, muted ink-and-paper palette. ", "")
    b = (scene.get("staging") or {}).get("brief") or {}
    cues = ", ".join(b.get("historical_cues", [])[:3])
    return (f"{STYLE}\n\nScene: {vp}" + (f" Period details: {cues}." if cues else "")
            + " Expressive, historically grounded stylized 2D people; no fake archival likenesses. " + NO_TEXT)[:CF_MAX_PROMPT]


def _small_ref(png: bytes) -> bytes:
    """Cloudflare exige imágenes de referencia menores de 512×512: se reduce con ffmpeg."""
    import subprocess
    import tempfile
    with tempfile.TemporaryDirectory() as d:
        a, b = Path(d) / "a.png", Path(d) / "b.png"
        a.write_bytes(png)
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", str(a), "-vf", "scale=280:-2", str(b)], check=True, timeout=60)
        return b.read_bytes()


def _call_cf(account: str, token: str, prompt: str, ref_png: bytes | None) -> bytes:
    """FLUX.2 [klein] 4B en Cloudflare Workers AI (cupo gratuito diario; en el plan Free nunca cobra)."""
    import uuid
    boundary = uuid.uuid4().hex
    fields = [("prompt", prompt + (" Match the illustration style of input image 0 (style only, not its content)." if ref_png else "")),
              ("width", "864"), ("height", "1536")]
    body = b""
    for k, v in fields:
        body += f"--{boundary}\r\nContent-Disposition: form-data; name=\"{k}\"\r\n\r\n{v}\r\n".encode()
    if ref_png:
        body += (f"--{boundary}\r\nContent-Disposition: form-data; name=\"input_image_0\"; filename=\"ref.png\"\r\n"
                 f"Content-Type: image/png\r\n\r\n").encode() + _small_ref(ref_png) + b"\r\n"
    body += f"--{boundary}--\r\n".encode()
    req = urllib.request.Request(f"https://api.cloudflare.com/client/v4/accounts/{account}/ai/run/{CF_MODEL}",
                                 data=body, method="POST",
                                 headers={"Authorization": f"Bearer {token}", "Content-Type": f"multipart/form-data; boundary={boundary}"})
    with urllib.request.urlopen(req, timeout=180) as resp:
        raw = resp.read()
        ctype = resp.headers.get("Content-Type", "")
    if ctype.startswith("image/"):
        return raw
    data = json.loads(raw)
    res = data.get("result", data)
    img = res.get("image") if isinstance(res, dict) else None
    if not img:
        raise RuntimeError(f"respuesta sin imagen: {str(data)[:200]}")
    return base64.b64decode(img)


def generate(sb: dict, out_dir: Path, budget_usd: float, log=None, max_images: int = 14) -> tuple[dict, dict]:
    """Devuelve ({scene_id: ruta_png}, info). Orden: Cloudflare (gratis) → Gemini (con presupuesto) → vectorial."""
    info = {"enabled": False, "images": 0, "spent_usd": 0.0, "notes": []}
    cf_acc, cf_tok = os.environ.get("CLOUDFLARE_ACCOUNT_ID", "").strip(), os.environ.get("CLOUDFLARE_API_TOKEN", "").strip()
    if cf_acc and cf_tok:
        return _generate_cf(sb, out_dir, cf_acc, cf_tok, info, log, max_images)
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


def _generate_cf(sb, out_dir, acc, tok, info, log, max_images):
    info.update({"enabled": True, "provider": "cloudflare", "model": CF_MODEL, "spent_usd": 0.0})
    out_dir.mkdir(parents=True, exist_ok=True)
    segs = {g.get("scene_id"): g.get("text", "") for g in (sb.get("narration") or {}).get("segments", [])}
    result = {}
    targets = [s for s in sb.get("scenes", []) if s.get("shot_type", "reconstruction_3d") == "reconstruction_3d"][:max_images]
    for sc in targets:
        sid = sc["scene_id"]
        png = None
        # Sin imagen de referencia: con FLUX.2 klein la referencia arrastra el CONTENIDO (una oficina salía como
        # el bar de la escena anterior). La coherencia de estilo viene del texto (STYLE + anclas del episodio).
        # 1.º intento: prompt completo (recortado al límite); 2.º, prompt compacto sin nombres ni narración
        # (el filtro de contenido o la longitud pueden rechazar el primero con HTTP 400).
        for attempt in range(2):
            prompt = cf_prompt(sb, sc, segs.get(sid, "")) if attempt == 0 else compact_prompt(sb, sc)
            try:
                png = _call_cf(acc, tok, prompt, None)
                if attempt:
                    info["notes"].append(f"{sid}: imagen con prompt compacto")
                break
            except urllib.error.HTTPError as err:
                detail = ""
                try:
                    detail = err.read().decode("utf-8", "replace")[:160]
                except Exception:  # noqa: BLE001
                    pass
                info["notes"].append(f"{sid}: Cloudflare HTTP {err.code} {detail}".strip())
                if err.code in (401, 403, 429):
                    break
            except Exception as err:  # noqa: BLE001
                info["notes"].append(f"{sid}: Cloudflare {type(err).__name__}: {str(err)[:120]}")
        if png is None:
            continue
        path = out_dir / f"{sid}.png"
        path.write_bytes(png)
        result[sid] = path
    info["images"] = len(result)
    if log:
        log.log("image_scenes", provider="cloudflare", images=len(result))
    return result, info
