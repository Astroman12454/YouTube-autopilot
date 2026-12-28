#!/usr/bin/env python3
"""Producción automática después del guion (Luis, 14-12-2026: «que GitHub asuma más trabajo» sin perder calidad).

Claude (o el bot que escriba el guion) deja el episodio aprobado en main — con la hoja de planos aprobada y el preflight
superado, igual que antes — y lanza `auto-produce.yml` con el episodio y la hora de salida. A partir de ahí todo es
GitHub, sin IA: el MISMO render (cutaway-render.yml), el MISMO control de calidad, la MISMA publicación
(mayday-publish.yml) y luego este script para:

  slot    minutos hasta la salida (hora de Madrid) → modo later/now
  gate    lee manifest.json del render: si el QA no pasó, NO se publica nada
  record  apunta en episodes/_produced.json lo programado (status "scheduled")
  confirm después de la hora, mira en Buffer si salió y pasa el episodio a "published" con los enlaces
  notify  avisa a Luis (ntfy y/o Telegram si están los secretos; si no, solo el resumen de Actions)
"""
from __future__ import annotations

import argparse
import json
import os
import re
import sys
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

MADRID = ZoneInfo("Europe/Madrid")
ROOT = Path(__file__).resolve().parents[1]
PRODUCED = ROOT / "episodes" / "_produced.json"


def slot_minutes(slot: str, now: datetime | None = None, episode: str = "") -> tuple[int, str, datetime]:
    """Minutos hasta la próxima salida HH:MM (Madrid) menos 2, y el modo. «00:00» es la medianoche siguiente.
    Con menos de 10 minutos de margen: modo now. Una salida que ya pasó hace poco (≤ 30 min) también sale ya.
    Con `episode`, el día es el que lleva en el nombre (28-12-2026: hechos la víspera por la tarde, el de las 18:00 habría salido ese mismo día)."""
    now = (now or datetime.now(timezone.utc)).astimezone(MADRID)
    h, m = (int(x) for x in slot.split(":"))
    due = now.replace(hour=h, minute=m, second=0, microsecond=0)
    if due < now - timedelta(minutes=30):
        due += timedelta(days=1)
    day = re.match(r"\d{4}-\d\d-\d\d", Path(episode).name) if episode else None
    if day:
        d = datetime.strptime(day.group(0), "%Y-%m-%d"); own = d.replace(hour=h, minute=m, tzinfo=MADRID) + timedelta(days=1 if h < 6 else 0)
        if own > due:
            due = own
    mins = int((due - now).total_seconds() // 60) - 2
    return (max(0, mins), "now" if mins < 10 else "later", due)


def gate(manifest: dict) -> tuple[bool, str]:
    qa = manifest.get("qa") or {}
    if not qa.get("passed"):
        return False, "QA NO superado: " + "; ".join(map(str, qa.get("problems") or ["sin manifest"]))[:500]
    return True, f"QA superado ({qa.get('duration_s')} s, {qa.get('lufs')} LUFS)"


def _load() -> dict:
    return json.loads(PRODUCED.read_text(encoding="utf-8"))


def _save(d: dict) -> None:
    PRODUCED.write_text(json.dumps(d, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def _entry(d: dict, ep_id: str) -> dict:
    for e in d["episodes"]:
        if e.get("id") == ep_id:
            return e
    e = {"id": ep_id, "pillar": "comedy", "style": "infographic"}
    d["episodes"].append(e)
    return e


def record(ep_id: str, manifest: dict, published: dict, slot: str, render_run: str, publish_run: str, mode: str) -> dict:
    d = _load()
    e = _entry(d, ep_id)
    qa = manifest.get("qa") or {}
    posts = published.get("posts") or {}
    e.update({
        "status": "scheduled",
        "render_run": int(render_run) if str(render_run).isdigit() else render_run,
        "render": {"qa": "passed" if qa.get("passed") else "failed", "duration_s": qa.get("duration_s"), "voice": manifest.get("voice_engine"),
                   "audio_sync_on_beat_pct": (manifest.get("audio_sync") or {}).get("on_beat_pct")},
        "scheduled_at": slot_minutes(slot, episode=ep_id)[2].strftime("%Y-%m-%dT%H:%M%z") if mode == "later" else published.get("due_at"),
        "published": {"mode": mode, "networks": sorted(posts), "youtube_via": (posts.get("youtube") or {}).get("via"),
                      "due_at": published.get("due_at"), "publish_run": int(publish_run) if str(publish_run).isdigit() else publish_run},
        "note": f"Producción automática (GitHub) {slot}. " + gate(manifest)[1]
                + "; redes: " + ", ".join(f"{n} {'ok' if p.get('ok') else 'FALLO'} ({p.get('via')})" for n, p in posts.items()),
    })
    epf = ROOT / "episodes" / f"{ep_id}.json"
    try:
        if json.loads(epf.read_text(encoding="utf-8")).get("lane") == "test":
            e["lane"] = "test"
            e["prueba"] = True   # Luis (14-12-2026): las pruebas se comparan aparte
    except (OSError, ValueError):
        pass
    _save(d)
    ch = published.get("buffer_channels")
    if isinstance(ch, dict) and ch:   # ids de los canales de Buffer: se guardan una vez (publisher/buffer_check.cached_channel_ids)
        f = ROOT / "episodes" / "_buffer_channels.json"
        f.write_text(json.dumps(ch, indent=1) + "\n", encoding="utf-8")
    return e


CONFIRM_TRIES = 3   # 21-12-2026: antes se preguntaba a Buffer cada 30 min durante 2 días por cada episodio que no acababa de salir


def pending_networks(ep_id: str) -> list[str]:
    """Redes de este episodio que aún no están confirmadas (así no se vuelve a preguntar por las que ya salieron)."""
    e = next((x for x in _load()["episodes"] if x.get("id") == ep_id), {}) or {}
    pub = e.get("published") if isinstance(e.get("published"), dict) else {}
    sc = pub.get("status_check") or {}
    return [n for n in (pub.get("networks") or []) if str(sc.get(n) or "").lower() not in ("sent", "direct")]


def confirm(ep_id: str, statuses: dict[str, dict]) -> tuple[bool, dict]:
    """statuses: red → respuesta de Buffer (status, externalLink). Pasa a "published" solo si todas salieron."""
    d = _load()
    e = _entry(d, ep_id)
    links = {n: s.get("externalLink") for n, s in statuses.items() if s.get("externalLink")}
    if not isinstance(e.get("published"), dict):
        e["published"] = {}
    sc = dict(e["published"].get("status_check") or {})
    sc.update({n: s.get("status") or s.get("via") for n, s in statuses.items()})
    e["published"]["status_check"] = sc
    e["published"]["confirm_tries"] = int(e["published"].get("confirm_tries") or 0) + 1
    need = e["published"].get("networks") or list(sc)   # todas las redes del episodio, no solo las que se preguntaron esta vez
    sent = bool(sc) and all(str(sc.get(n) or "").lower() in ("sent", "direct") for n in need)
    if links:
        e["published"]["links"] = {**(e["published"].get("links") or {}), **links}   # 28-12-2026: al confirmar solo YouTube se perdían los enlaces de Instagram y TikTok
    failed = [n for n, s in statuses.items() if (s.get("status") or "").lower() in ("error", "failed") or s.get("query_error")]
    if sent and statuses:
        e["status"] = "published"; e["published"].pop("failed", None)
    elif failed:
        e["status"] = "publish_failed"   # deja de comprobarse; el aviso lo da el flujo una sola vez
        e["published"]["failed"] = {n: (statuses[n].get("error") or {}).get("message") or statuses[n].get("query_error") for n in failed}
    _save(d)
    return sent, e


def due_unconfirmed(now: datetime | None = None) -> list[str]:
    """Episodios programados cuya hora de salida pasó hace ≥ 10 min y aún no están confirmados (máx. 2 días)."""
    now = now or datetime.now(timezone.utc)
    out = []
    for e in _load()["episodes"]:
        pub = e.get("published")
        due = pub.get("due_at") if isinstance(pub, dict) else None   # entradas antiguas: "published" era texto
        due = due or e.get("scheduled_at")   # 19-12-2026: entradas escritas a mano sin due_at no se confirmaban nunca
        if e.get("status") != "scheduled" or not due:
            continue
        if isinstance(pub, dict) and int(pub.get("confirm_tries") or 0) >= CONFIRM_TRIES:
            continue   # ya se preguntó 3 veces: no se sigue gastando cupo de Buffer; se revisa a mano
        t = datetime.fromisoformat(due.replace("Z", "+00:00"))
        if timedelta(minutes=10) <= now - t <= timedelta(days=2):
            out.append(e["id"])
    return out


def notify(title: str, text: str, url: str = "") -> list[str]:
    """Aviso al móvil sin IA. ntfy (secreto NTFY_TOPIC) y/o Telegram (TELEGRAM_BOT_TOKEN + TELEGRAM_CHAT_ID). Sin secretos: nada."""
    done = []
    try:
        brand = json.loads((ROOT / "channel.json").read_text(encoding="utf-8")).get("brand") or ""
    except (OSError, ValueError):
        brand = ""
    title = f"{brand}: {title}" if brand and not title.startswith(brand) else title
    topic = (os.environ.get("NTFY_TOPIC") or "").strip()
    if topic:
        req = urllib.request.Request(f"https://ntfy.sh/{topic}", data=text.encode(), method="POST",
                                     headers={"Title": title.encode("utf-8").decode("latin-1", "ignore"), **({"Click": url} if url else {})})
        urllib.request.urlopen(req, timeout=20).read()
        done.append("ntfy")
    tok, chat = (os.environ.get("TELEGRAM_BOT_TOKEN") or "").strip(), (os.environ.get("TELEGRAM_CHAT_ID") or "").strip()
    if tok and chat:
        body = json.dumps({"chat_id": chat, "text": f"{title}\n{text}" + (f"\n{url}" if url else "")}).encode()
        urllib.request.urlopen(urllib.request.Request(f"https://api.telegram.org/bot{tok}/sendMessage", data=body,
                                                      headers={"Content-Type": "application/json"}), timeout=20).read()
        done.append("telegram")
    if not done:
        # Sin ntfy ni Telegram (20-12-2026: el fallo del QA de Earl 19:00 no le llegó a Luis): aviso como «issue» del repo, que
        # GitHub manda al móvil a quien sigue el repo. Solo el id del vídeo y el enlace: el repo de Earl es público.
        repo = (os.environ.get("GITHUB_REPOSITORY") or "").strip()
        gh = (os.environ.get("GH_TOKEN") or os.environ.get("GH_TOKEN_AVISO") or "").strip()
        if repo and gh:
            try:
                body = json.dumps({"title": title[:120], "body": text + (f"\n\n{url}" if url else ""), "labels": ["aviso"]}).encode()
                urllib.request.urlopen(urllib.request.Request(f"https://api.github.com/repos/{repo}/issues", data=body, method="POST",
                                       headers={"Authorization": f"Bearer {gh}", "Accept": "application/vnd.github+json"}), timeout=20).read()
                done.append("issue")
            except Exception as ex:   # el aviso nunca tumba el flujo
                print(f"aviso por issue no enviado: {ex}")
    return done


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser()
    sub = ap.add_subparsers(dest="cmd", required=True)
    s = sub.add_parser("slot"); s.add_argument("slot"); s.add_argument("--episode", default="")
    g = sub.add_parser("gate"); g.add_argument("manifest")
    r = sub.add_parser("record")
    for a in ("episode", "manifest", "published", "slot", "render_run", "publish_run", "mode"):
        r.add_argument("--" + a.replace("_", "-"), dest=a, required=True)
    c = sub.add_parser("confirm"); c.add_argument("episode"); c.add_argument("statuses", help="json red → estado de Buffer")
    sub.add_parser("due")
    pn = sub.add_parser("pending"); pn.add_argument("episode")
    n = sub.add_parser("notify"); n.add_argument("title"); n.add_argument("text"); n.add_argument("--url", default="")
    a = ap.parse_args(argv)
    out = os.environ.get("GITHUB_OUTPUT")

    def put(**kv):
        line = "".join(f"{k}={v}\n" for k, v in kv.items())
        print(line, end="")
        if out:
            with open(out, "a") as f:
                f.write(line)

    if a.cmd == "slot":
        mins, mode, due = slot_minutes(a.slot, episode=a.episode)
        put(minutes=mins, mode=mode, due=due.isoformat())
    elif a.cmd == "gate":
        p = Path(a.manifest)
        ok, msg = gate(json.loads(p.read_text()) if p.exists() else {})
        put(ok=str(ok).lower(), msg=msg.replace("\n", " "))
    elif a.cmd == "record":
        e = record(Path(a.episode).stem, json.loads(Path(a.manifest).read_text()), json.loads(Path(a.published).read_text()),
                   a.slot, a.render_run, a.publish_run, a.mode)
        print(json.dumps(e, ensure_ascii=False)[:400])
    elif a.cmd == "confirm":
        sent, e = confirm(a.episode, json.loads(Path(a.statuses).read_text()))
        tries = int((e.get("published") or {}).get("confirm_tries") or 0)
        put(sent=str(sent).lower(), failed=str(e.get("status") == "publish_failed").lower(),
            gaveup=str(not sent and e.get("status") == "scheduled" and tries >= CONFIRM_TRIES).lower())
    elif a.cmd == "pending":
        put(nets=" ".join(pending_networks(a.episode)))
    elif a.cmd == "due":
        put(list=" ".join(due_unconfirmed()))
    elif a.cmd == "notify":
        print("avisos:", notify(a.title, a.text, a.url) or "ninguno (faltan secretos NTFY_TOPIC o TELEGRAM_*)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
