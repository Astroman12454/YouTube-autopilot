"""Análisis diario SIN Claude (19-12-2026, Luis: «hacer más que el resto»; la tarea con Claude dejó de correr el 14-12 por el límite de uso).

Lo lanza GitHub tras las cifras de la mañana (`metrics-daily.yml`; ORYNAX `motor-metrics.yml`). Lee `episodes/_performance.json` y
`episodes/_produced.json` y escribe `analisis/AAAA-MM-DD.md`: alertas (caídas o subidas por red frente a la semana anterior), tabla de
los vídeos de los últimos días, mejor y peor, salud de la producción (rechazos del QA agrupados por motivo, fallos de publicación) y el
informe de experimentos. Solo cifras y reglas fijas: nada de IA, nada de red.

    python -m cutaway.engine.daily_report [--root .] [--date AAAA-MM-DD] [--print-summary]
"""
from __future__ import annotations

import argparse
import json
import re
import statistics
import subprocess
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

NETS = ("youtube", "instagram", "tiktok")
NAME = {"youtube": "YouTube", "instagram": "Instagram", "tiktok": "TikTok"}
MIN_AGE_H = 20          # cifras de vídeos más jóvenes no valen (Buffer refresca una vez al día)
MIN_N = 3             # vídeos medidos que hacen falta en cada ventana para comparar
DROP, RISE = 0.6, 1.5   # alerta si la mediana reciente cae por debajo del 60 % o sube por encima del 150 % de la anterior
REASONS = [("titulares encimados", r"on top of each other|overlap"), ("texto cortado", r"cut off"),
           ("imagen no cuadra con el guion", r"contradict|does not match|doesn't match"), ("objeto flotando", r"float"),
           ("QA movimiento", r"cambio de composici|tramo quieto"), ("QA duración", r"duraci[oó]n"),
           ("render falló / sin manifest", r"sin manifest|render fall"), ("límite de uso", r"USAGE_LIMIT|límite de uso")]


def _ts(s) -> datetime | None:
    if not s:
        return None
    s = str(s).replace("Z", "+00:00")
    for fmt in (None, "%Y-%m-%dT%H:%M%z", "%Y-%m-%dT%H:%M"):
        try:
            d = datetime.fromisoformat(s) if fmt is None else datetime.strptime(s, fmt)
            return d if d.tzinfo else d.replace(tzinfo=timezone.utc)
        except ValueError:
            continue
    return None


def _date_of(eid: str) -> datetime | None:
    m = re.match(r"(\d{4}-\d{2}-\d{2})", eid)
    return datetime.fromisoformat(m.group(1)).replace(tzinfo=timezone.utc) if m else None


def _short(eid: str) -> str:
    return re.sub(r"^\d{4}-\d{2}-\d{2}-|-01-en$", "", eid).replace("-", " ")


def _items(d) -> list[dict]:
    if isinstance(d, dict):
        d = d.get("videos") if "videos" in d else d.get("episodes", d)
    if isinstance(d, dict):
        return [dict(id=k, **v) for k, v in d.items() if isinstance(v, dict)]
    return [x for x in (d or []) if isinstance(x, dict)]


def _stat(v: dict, net: str, key: str):
    """Cifra de una red, o None si no vale: medida antes de que el vídeo tuviera 20 h (Buffer refresca una vez al día) o un
    0 de una red donde el vídeo no consta publicado (sin enlace)."""
    st = (v.get("stats") or {}).get(net) or {}
    x = st.get(key)
    if not isinstance(x, (int, float)):
        return None
    pub, at = _ts(v.get("published_at")), _ts(st.get("data_at"))
    if pub and at and at - pub < timedelta(hours=MIN_AGE_H):
        return None
    if x == 0 and not (v.get("links") or {}).get(net):
        return None
    return x


def _med(xs):
    xs = [x for x in xs if x is not None]
    return statistics.median(xs) if xs else None


def _fmt(x, pct=False):
    if x is None:
        return "—"
    if pct:
        return f"{x:.0f} %"
    return f"{x:,.0f}".replace(",", ".")


def build(root: Path, today: datetime) -> tuple[str, str]:
    perf = _items(json.loads((root / "episodes" / "_performance.json").read_text(encoding="utf-8")))
    prod = _items(json.loads((root / "episodes" / "_produced.json").read_text(encoding="utf-8")))
    aged = []
    for v in perf:
        t = _ts(v.get("published_at")) or _date_of(v["id"])
        if t and today - t >= timedelta(hours=MIN_AGE_H):
            aged.append((t, v))
    aged.sort(key=lambda x: x[0])
    recent = [v for t, v in aged if today - t <= timedelta(days=3)]
    before = [v for t, v in aged if timedelta(days=3) < today - t <= timedelta(days=10)]
    alerts, lines = [], []
    for net in NETS:
        ra, rb = [_stat(v, net, "views") for v in recent], [_stat(v, net, "views") for v in before]
        # 19-12-2026: con 1–2 vídeos medidos no hay alerta (un re-subido de hoy daba «YouTube 88 frente a 1.057»)
        a = _med(ra) if sum(x is not None for x in ra) >= MIN_N else None
        b = _med(rb) if sum(x is not None for x in rb) >= MIN_N else None
        qa, qb = [_stat(v, net, "avg_view_pct") for v in recent], [_stat(v, net, "avg_view_pct") for v in before]
        pa = _med(qa) if sum(x is not None for x in qa) >= MIN_N else None
        pb = _med(qb) if sum(x is not None for x in qb) >= MIN_N else None
        lines.append(f"| {NAME[net]} | {_fmt(a)} | {_fmt(b)} | {_fmt(pa, True)} | {_fmt(pb, True)} |")
        if a is not None and b:
            r = a / b
            if r < DROP:
                alerts.append(f"🔴 {NAME[net]}: visitas medianas {_fmt(a)} frente a {_fmt(b)} la semana anterior ({r:.0%}).")
            elif r > RISE:
                alerts.append(f"🟢 {NAME[net]}: visitas medianas {_fmt(a)} frente a {_fmt(b)} ({r:.0%}). Repetir lo de estos días.")
        if pa is not None and pb and pa < pb * 0.75:
            alerts.append(f"🟠 {NAME[net]}: % visto {pa:.0f} % frente a {pb:.0f} %: el principio engancha menos.")
    # puntuación: cada red frente a su mediana de 10 días (1 = normal)
    pool = [v for t, v in aged if today - t <= timedelta(days=10)]
    base = {n: _med(_stat(v, n, "views") for v in pool) for n in NETS}

    def score(v):
        rs = [_stat(v, n, "views") / base[n] for n in NETS if base[n] and _stat(v, n, "views") is not None]
        return sum(rs) / len(rs) if rs else None
    rows = []
    for v in sorted(recent, key=lambda v: -(score(v) or 0)):
        s = score(v)
        cells = [f"{_fmt(_stat(v, n, 'views'))} · {_fmt(_stat(v, n, 'avg_view_pct'), True)}" for n in NETS]
        rows.append(f"| {_short(v['id'])}{' (prueba)' if v.get('prueba') else ''} | {'—' if s is None else f'{s:.2f}'} | " + " | ".join(cells) + " |")
    scored = [(score(v), v) for v in recent if score(v) is not None]
    if scored:
        best = max(scored, key=lambda x: x[0]); worst = min(scored, key=lambda x: x[0])
        if best[0] >= 1.5:
            alerts.append(f"⭐ Destaca «{_short(best[1]['id'])}» ({best[0]:.2f}): candidato a rehacer para YouTube o repetir su fórmula.")
        if worst[0] < 0.5:
            alerts.append(f"🔎 Flojo «{_short(worst[1]['id'])}» ({worst[0]:.2f}): hacer autopsia (primer segundo, título, tema).")
    # recreaciones de virales (Luis, 20-12-2026): ¿copiar la construcción de un viral rinde más que lo normal?
    vir_rows, vir, norm = [], [], []
    for t, v in aged:
        if today - t > timedelta(days=14) or v.get("prueba"):
            continue
        try:
            ref = json.loads((root / "episodes" / f"{v['id']}.json").read_text(encoding="utf-8")).get("viral_ref")
        except (OSError, ValueError):
            ref = None
        sc = score(v)
        if sc is None:
            continue
        (vir if ref else norm).append(sc)
        if ref:
            vir_rows.append(f"| {_short(v['id'])} | {sc:.2f} | {Path(str(ref)).stem[11:]} |")
    if len(vir) >= 3 and len(norm) >= 3:
        r = _med(vir) / (_med(norm) or 1)
        if r >= 1.2:
            alerts.append(f"🟢 Las recreaciones de virales rinden {r:.0%} de lo normal ({len(vir)} vídeos): seguir copiando estructuras.")
        elif r <= 0.8:
            alerts.append(f"🟠 Las recreaciones de virales rinden {r:.0%} de lo normal ({len(vir)} vídeos): no compensan.")
    # salud de la producción: últimas 48 h por id
    since = today - timedelta(days=2)
    last = [e for e in prod if (_date_of(e.get("id", "")) or datetime.min.replace(tzinfo=timezone.utc)) >= since.replace(hour=0, minute=0)]
    count = {}
    for e in last:
        count[e.get("status", "?")] = count.get(e.get("status", "?"), 0) + 1
    why = {}
    for e in last:
        if e.get("status") in ("not_published", "publish_failed", "rendered"):
            note = e.get("note") or ""
            hit = next((k for k, rx in REASONS if re.search(rx, note, re.I)), "otro")
            why.setdefault(hit, []).append(_short(e["id"]))
    fails = [e for e in last if e.get("status") == "publish_failed"]
    if fails:
        alerts.append(f"🔴 Fallo de publicación: {', '.join(_short(e['id']) for e in fails)}.")
    rej = sum(len(v) for v in why.values())
    if rej >= 3:
        top = max(why.items(), key=lambda kv: len(kv[1]))
        alerts.append(f"🟠 {rej} vídeos sin salir en 48 h; el motivo más repetido: {top[0]} ({len(top[1])}).")
    exp = ""
    try:
        exp = subprocess.run([sys.executable, "-m", "cutaway.engine.experiments", "report"], cwd=root, capture_output=True,
                             text=True, timeout=120).stdout.strip()
    except Exception as err:  # noqa: BLE001
        exp = f"(sin informe de experimentos: {err})"
    day = today.strftime("%d-%m-%Y")
    md = [f"# Análisis diario · {day}", "", "_Hecho por GitHub sin IA (`cutaway/engine/daily_report.py`) con las cifras de la mañana._", "",
          "## Alertas", ""] + ([f"- {a}" for a in alerts] or ["- Nada fuera de lo normal."]) + [
          "", "## Por red (medianas; vídeos con ≥ 20 h)", "", "| Red | Visitas últimos 3 días | Visitas 3–10 días antes | % visto últimos 3 días | % visto antes |",
          "|---|---|---|---|---|"] + lines + [
          "", "## Vídeos de los últimos 3 días (puntos: 1 = normal del canal)", "",
          "| Vídeo | Puntos | YouTube vis · % | Instagram vis · % | TikTok vis · % |", "|---|---|---|---|---|"] + (rows or ["| — | | | | |"]) + [
          "", "## Recreaciones de virales (14 días)", "",
          f"Mediana de puntos: recreaciones {f'{_med(vir):.2f}' if vir else '—'} ({len(vir)}) · resto {f'{_med(norm):.2f}' if norm else '—'} ({len(norm)})", "",
          "| Vídeo | Puntos | Referencia |", "|---|---|---|"] + (vir_rows or ["| — | | |"]) + [
          "", "## Producción (48 h)", "", "- " + (" · ".join(f"{k}: {n}" for k, n in sorted(count.items())) or "sin vídeos")] + [
          f"- Sin salir por **{k}**: {', '.join(v)}" for k, v in sorted(why.items(), key=lambda kv: -len(kv[1]))] + [
          "", "## Experimentos", "", "```", exp[-6000:], "```", ""]
    summary = " | ".join(alerts[:4]) or "Nada fuera de lo normal."
    return "\n".join(md), summary


def main(argv=None) -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--root", default=".")
    ap.add_argument("--date")
    ap.add_argument("--print-summary", action="store_true")
    a = ap.parse_args(argv)
    root = Path(a.root).resolve()
    today = datetime.fromisoformat(a.date).replace(hour=8, tzinfo=timezone.utc) if a.date else datetime.now(timezone.utc)
    md, summary = build(root, today)
    try:   # retención segundo a segundo (19-12-2026, mejora 4): dónde se fue la gente en los vídeos medidos hoy
        perf = json.loads((root / "episodes" / "_performance.json").read_text(encoding="utf-8"))
        rl = [f"- {v['id']}: se van sobre todo en el s{d['t']} (−{round(d['loss'] * 100)} %), escena {d.get('scene')}: «{d.get('line')}»"
              for v in perf.get("videos", []) if (v.get("retention") or {}).get("at") == f"{today:%Y-%m-%d}" for d in v["retention"]["drops"][:1]]
        md += "\n## Dónde se va la gente (YouTube)\n" + ("\n".join(rl) if rl else "- sin curvas nuevas (o falta el permiso de analíticas)") + "\n"
    except Exception as err:   # noqa: BLE001
        md += f"\n(retención: {err})\n"
    try:   # horas por red (19-12-2026, mejora 10)
        from . import best_hours
        best_hours.ROOT = root
        hl = best_hours.apply(root / "channel.json")
        md += "\n## Horas por red\n" + "\n".join(f"- {x}" for x in hl) + "\n"
        if any("se publica" in x for x in hl):
            summary += " · " + "; ".join(x for x in hl if "se publica" in x)
    except Exception as err:   # noqa: BLE001 — el informe sale igual
        md += f"\n(horas por red: {err})\n"
    out = root / "analisis" / f"{today:%Y-%m-%d}.md"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(md, encoding="utf-8")
    print(out)
    if a.print_summary:
        print("RESUMEN:", summary)
    return 0


if __name__ == "__main__":
    sys.exit(main())
