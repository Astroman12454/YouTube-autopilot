"""EL LOTE DEL DÍA (24-12-2026: «prefiero que los hagas todos de una y los programes todos de una»; con las voces dentro desde el 28-12-2026).
Los guiones se dejan revisados la víspera en `episodes/_lote.json` (`date`, `launched`, `items: [{episode, slot, sha, key}]`). A las 09:01 de Madrid, con el cupo nuevo, `lanzar-lote.yml`:
  espera   si al lote de hoy (o al de mañana) le falta alguna voz buena, espera a las 09:01, por relevos si falta mucho (GitHub arranca sus horarios hasta ocho horas tarde: no se cuenta con ellos)
  voces    graba de una vez las que faltan, encima del commit aprobado (un personaje que sale en tres vídeos, una sola toma), con la clave que le toca a cada vídeo
  guarda   las deja en una rama `lote/<día>` cuyo padre es ese commit y apunta el commit nuevo en el lote: lo que otra sesión haya subido a main después no toca los gráficos aprobados
  plan     qué se lanza, vídeo a vídeo: lo que no está programado ni en marcha y aún llega a su hora (como mucho tres veces; `veces` en el lote)
           Un vídeo con `"espera": true` no se lanza (Luis quiere ver antes la vista previa): se graba su voz y nada más; al dar el sí se quita y se vuelve a lanzar el flujo
Varios días de una vez (1-1-2027): `date` es el día en que se PRODUCE (la hora de salida es la del día de cada vídeo) y `"despues": [{lote}, …]`, los de los días siguientes; al pasar el día sube el primero.
Solo librería estándar: `espera` y `plan` corren en una máquina recién encendida.   python -m cutaway.engine.lote espera|voces [clave]|guarda|plan"""
from __future__ import annotations

import json
import os
import re
import shutil
import subprocess
import sys
import time
from datetime import datetime, timedelta, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parents[2]
MADRID = ZoneInfo("Europe/Madrid")
VOICE_AT = (9, 1)            # el cupo de la voz buena se renueva a las 09:00
MAX_WAIT = 5.6 * 3600        # un trabajo de GitHub dura como mucho seis horas
WORK = Path(os.environ.get("LOTE_WORK", "/tmp/lote"))
LAST_CALL = timedelta(minutes=50)


def now_() -> datetime:
    return datetime.now(MADRID)


def day(now: datetime) -> str:
    return os.environ.get("LOTE_FECHA") or now.date().isoformat()


def load(root: Path = ROOT) -> dict:
    f = root / "episodes" / "_lote.json"
    return turn(json.loads(f.read_text(encoding="utf-8"))) if f.exists() else {}


def turn(L: dict) -> dict:
    """El lote que toca: cuando el de arriba ya es de un día pasado, sube el primero de `despues`. El cupo de la voz no da para hacer dos días de vídeos en una mañana."""
    hoy = now_().date().isoformat()
    while L.get("despues") and str(L.get("date") or "") < hoy:
        L = {**L["despues"][0], "despues": L["despues"][1:]}
    return L


def due(it: dict, date: str) -> datetime:
    """La hora de salida, la del día del vídeo: un lote puede hacer hoy los de mañana. Las 00:00 son la medianoche que cierra ese día."""
    own = rid(it)[:10]; date = max(date, own) if re.fullmatch(r"\d{4}-\d\d-\d\d", own) else date
    h, m = map(int, it["slot"].split(":")); d = datetime.strptime(date, "%Y-%m-%d").replace(hour=h, minute=m, tzinfo=MADRID)
    return d + timedelta(days=1 if h < 6 else 0)


def rid(it: dict) -> str:
    return Path(it["episode"]).stem


def done(root: Path = ROOT) -> set[str]:
    f = root / "episodes" / "_produced.json"
    return {e.get("id") for e in json.loads(f.read_text(encoding="utf-8")).get("episodes", []) if e.get("status") in ("scheduled", "published")} if f.exists() else set()


def good_model(root: Path = ROOT) -> str:
    return re.search(r"^\s+model:\s*(gemini-\S*tts)", (root / "video_engine" / "config.yaml").read_text(encoding="utf-8"), re.M).group(1)


def has_good_voice(it: dict, root: Path = ROOT) -> bool:
    d = root / "episodes" / "voz"; meta = d / f"{rid(it)}.json"
    return meta.exists() and (d / f"{rid(it)}.wav").exists() and json.loads(meta.read_text(encoding="utf-8")).get("engine") == good_model(root)


def mute(L: dict, root: Path = ROOT) -> list[dict]:
    """Lo del lote que está sin programar y sin voz buena."""
    ok = done(root); return [it for it in L.get("items") or [] if rid(it) not in ok and it.get("sha") and not has_good_voice(it, root)]


def wait_s(L: dict, now: datetime, missing: int) -> float | None:
    """Segundos que faltan para grabar; 0 = ya (o es su día y no falta ninguna voz); None = no hay lote para hoy ni para mañana."""
    if not L.get("items") or not L.get("date"):
        return None
    if os.environ.get("LOTE_FECHA"):
        return 0.0 if L["date"] == day(now) else None
    at = datetime.strptime(L["date"], "%Y-%m-%d").replace(hour=VOICE_AT[0], minute=VOICE_AT[1], tzinfo=MADRID); left = (at - now).total_seconds()
    if L["date"] < day(now) or left > 26 * 3600 or (not missing and L["date"] != day(now)):
        return None
    return max(0.0, left) if missing else 0.0


def put(**kv) -> None:
    line = "".join(f"{k}={v}\n" for k, v in kv.items()); print(line, end="", flush=True)
    if os.environ.get("GITHUB_OUTPUT"):
        with open(os.environ["GITHUB_OUTPUT"], "a", encoding="utf-8") as f:
            f.write(line)


def git(*a: str, cwd: Path = ROOT, check: bool = True) -> str:
    r = subprocess.run(["git", *a], cwd=cwd, capture_output=True, text=True)
    if check and r.returncode:
        raise RuntimeError(f"git {' '.join(a)}: {r.stderr.strip()[:300]}")
    return r.stdout.strip()


def tree(sha: str) -> Path:
    """El commit aprobado, en su carpeta (en ORYNAX, dentro, la de `motor/`)."""
    top = WORK / sha[:12]
    if not top.exists():
        WORK.mkdir(parents=True, exist_ok=True)
        if subprocess.run(["git", "cat-file", "-e", f"{sha}^{{commit}}"], cwd=ROOT, capture_output=True).returncode:
            git("fetch", "-q", "--depth", "1", "origin", sha)
        git("worktree", "add", "-q", "--detach", str(top), sha)
    return top / git("rev-parse", "--show-prefix").strip("/") if git("rev-parse", "--show-prefix") else top


def record(key: str) -> int:
    """Graba las voces que faltan de esa clave. Las de reserva se apartan y vuelven si la buena tampoco sale ahora."""
    by: dict[str, list[dict]] = {}
    for it in mute(load()):
        if (it.get("key") or "") == key:
            by.setdefault(it["sha"], []).append(it)
    for sha, G in by.items():
        w = tree(sha); voz = w / "episodes" / "voz"; voz.mkdir(exist_ok=True); old = WORK / "viejas" / sha[:12]; old.mkdir(parents=True, exist_ok=True)
        files = [voz / f"{rid(it)}{x}" for it in G for x in (".wav", ".json", ".words.json")]
        for f in files:
            if f.exists():
                shutil.move(str(f), old / f.name)
        print(f"{len(G)} vídeos con la clave «{key or 'de siempre'}»: {', '.join(rid(it)[11:-6] for it in G)}", flush=True)
        subprocess.run([sys.executable, "-m", "cutaway.engine.voz", *[it["episode"] for it in sorted(G, key=lambda q: due(q, load()["date"]))]], cwd=w)
        for it in G:
            if not has_good_voice(it, w):
                for x in (".wav", ".json", ".words.json"):
                    if (old / f"{rid(it)}{x}").exists():
                        shutil.copyfile(old / f"{rid(it)}{x}", voz / f"{rid(it)}{x}")
    return 0


def keep() -> int:
    """Las voces nuevas, en un commit encima del aprobado, y ese commit en el lote. También en main, por si hay que repetir un render."""
    L = load(); n = 0
    for sha in sorted({it["sha"] for it in mute(L)}):
        if not (WORK / sha[:12]).exists():
            continue
        w = tree(sha); got = [it for it in mute(L) if it["sha"] == sha and has_good_voice(it, w)]
        if not got:
            continue
        for it in got:
            for x in (".wav", ".json", ".words.json"):
                f = w / "episodes" / "voz" / f"{rid(it)}{x}"
                if f.exists():
                    git("add", str(f), cwd=w); (ROOT / "episodes" / "voz").mkdir(exist_ok=True); shutil.copyfile(f, ROOT / "episodes" / "voz" / f.name)
        git("-c", "user.name=mayday-bot", "-c", "user.email=actions@users.noreply.github.com", "commit", "-qm", f"Voces del lote {L['date']}", cwd=w); new = git("rev-parse", "HEAD", cwd=w)
        git("push", "-q", "-f", "origin", f"HEAD:refs/heads/lote/{L['date']}-{sha[:7]}", cwd=w)
        pend = {rid(it) for it in mute(L, w)} | {rid(it) for it in got}
        for it in L["items"]:
            if it["sha"] == sha and rid(it) in pend:
                it["sha"] = new
        n += len(got)
    (ROOT / "episodes" / "_lote.json").write_text(json.dumps(L, indent=1) + "\n", encoding="utf-8"); print(f"{n} voces buenas guardadas"); return 0


def since(L: dict) -> str:
    """Desde cuándo se miran las producciones ya lanzadas. `launched` puede ser un texto («a mano»): entonces, desde que empezó el día."""
    m = re.match(r"\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d)?", str(L.get("launched") or ""))
    return (m.group(0) if m and m.group(1) else m.group(0) + ":00") + "Z" if m else f"{L.get('date')}T00:00:00Z"


def plan() -> int:
    repo = os.environ["REPO"]; flow = "motor-auto-produce.yml" if ROOT.name == "motor" else "auto-produce.yml"; put(flujo=flow)
    api = lambda path, *h: subprocess.run(["gh", "api", path, *h], capture_output=True, text=True)  # noqa: E731

    def ready(i: str, sha: str) -> bool:   # 25-12-2026: el render de este mismo commit ya está hecho y con el QA superado (falló al programarlo)
        try:
            m = json.loads(api(f"repos/{repo}/contents/cutaway_out/{i}/manifest.json?ref=renders", "-H", "Accept: application/vnd.github.raw").stdout)
            return m.get("commit") == sha and bool((m.get("qa") or {}).get("passed"))
        except ValueError:
            return False
    now, L = now_(), load(); todo: list[dict] = []
    if L.get("date") != day(now) or os.environ.get("LOTE_SOLO_VOCES") == "si":
        print("no hay nada que lanzar hoy" if L.get("date") != day(now) else "solo las voces"); put(n=0); return 0
    runs = json.loads(api(f"repos/{repo}/actions/workflows/{flow}/runs?per_page=50&created=%3E%3D{since(L)}").stdout or "{}").get("workflow_runs", []) if L.get("launched") else []
    live = [str(r.get("display_title") or "") for r in runs if r["status"] != "completed"]
    if any("episodes/" not in t for t in live):   # sin nombre no se sabe de quién es
        print("aún hay producciones en marcha"); put(n=0); return 0
    ok = done()   # 25-12-2026: lo apuntado como programado tampoco se repite, aunque se perdiera su published.json
    for it in L["items"]:
        i, left, n = rid(it), due(it, L["date"]) - now, it.get("veces", 0)
        if not it.get("sha"):
            print(i, "sin commit aprobado"); continue
        if it.get("espera"):   # 27-12-2026 (Luis: «no los mandes a render hasta que yo vea las previews»): la voz se graba, el render no se lanza
            print(i, "espera el visto bueno de Luis"); continue
        if any(f"{i}.json" in t for t in live):
            print(i, "en marcha"); continue
        if i in ok or api(f"repos/{repo}/contents/cutaway_out/{i}/published.json?ref=renders").returncode == 0:
            print(i, "programado"); continue
        if n and left > timedelta(minutes=8) and ready(i, it["sha"]):
            todo.append({**it, "solo": "si"}); print(i, "ya está hecho: solo se programa"); continue
        if n > 2 or left < LAST_CALL:
            print(i, "no se relanza"); continue
        it["veces"] = n + 1; todo.append(it)
    L["launched"] = L.get("launched") or datetime.now(timezone.utc).isoformat(timespec="seconds")
    todo.sort(key=lambda it: due(it, L["date"]))
    (ROOT / "episodes" / "_lote.json").write_text(json.dumps(L, indent=1) + "\n", encoding="utf-8"); Path("/tmp/todo.json").write_text(json.dumps(todo), encoding="utf-8")
    put(n=len(todo)); print("a lanzar:", [t["episode"] for t in todo]); return 0


def main(argv: list[str]) -> int:
    cmd = argv[0] if argv else ""
    if cmd == "espera":
        now, L = now_(), load(); m = len(mute(L)); s = wait_s(L, now, m)
        if s is None:
            print("no hay lote para hoy, ni voces que grabar mañana"); put(hoy="no", voces=0, relevo="no"); return 0
        if s:
            print(f"faltan {m} voces: espero {min(s, MAX_WAIT) / 60:.0f} de {s / 60:.0f} min hasta las 09:01", flush=True); time.sleep(min(s, MAX_WAIT))
        if s > MAX_WAIT:   # un trabajo no dura tanto: esta pasada se acaba y deja otra esperando
            put(hoy="no", voces=0, relevo="si"); return 0
        put(hoy="si", voces=m, relevo="no"); return 0
    if cmd == "voces":
        return record(argv[1] if len(argv) > 1 else "")
    if cmd == "guarda":
        return keep()
    if cmd == "plan":
        return plan()
    print(__doc__); return 2


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
