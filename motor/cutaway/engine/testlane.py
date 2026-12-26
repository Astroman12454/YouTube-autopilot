"""Carril de prueba (Luis, 14-12-2026): vídeos de PRUEBA solo en Instagram y TikTok, sin Claude, para probar ideas, formatos y estilos
nuevos («somos muy repetitivos así nunca vamos a dar con la tecla»). Las ideas que mejor funcionen las rehace Claude bien para YouTube.

- Horario (encargo de Luis, 14-12-2026): 13:00, 15:00 y 17:00 de Madrid en los dos canales (channel.json → humor.test_slots).
  Los crons de GitHub llegan tarde: cada hueco se empieza a producir hasta 2 h 50 min antes; si aun así llega tarde, sale en
  cuanto esté (solo esa prueba), hasta 1 h 40 min después de su hora.
- GUION (Luis, 21-12-2026: «a partir de ahora los guiones los generas tú; las IAs gratis no hacen buenos guiones»): los escribe
  CLAUDE. Su tarea diaria deja los guiones en episodes/cola/<AAAA-MM-DD>-<slug>.json ({"episode": {...}, "release": {...}}) y cada
  hueco coge el más antiguo (cola). Si el vídeo se rechaza, se coge el siguiente de la cola (por eso Claude deja uno de reserva).
  Sin guion de Claude NO hay prueba (se avisa): las IAs gratuitas ya no escriben guiones (TEST_WRITER; lo de abajo solo queda
  para un canal que ponga humor.test_writer = "free").
- Idea (solo con test_writer "free"): una premisa o un borrador de la sala de guionistas de la nave (guiones/propuestos/<canal>/) que no se haya usado; si no
  queda ninguna, la IA propone una. Guion con las IAs gratuitas de nave/bots/ia.py (cadena Gemini, Groq…), con los escenarios YA
  construidos y un experimento en modo exploración. El validador del motor lo filtra; hasta 7 intentos con los errores por ronda y
  4 rondas por hueco.
- Calidad: el MISMO render y QA técnico de siempre; además una revisión visual de la hoja de contacto con Gemini. Si algo falla,
  no se publica y se avisa a Luis (mejor perder una prueba que subir algo roto).
- Buffer: el plan gratis admite 10 publicaciones programadas a la vez (humor.buffer_limit). Una prueba (2 posts) solo se programa si
  quedan libres sus 2 + 3 de reserva para un vídeo de verdad; si no, espera a que salga algo.
- Registro: "prueba": true en el episodio, en _produced.json y en _performance.json, para compararlas aparte.

Uso:
  python -m cutaway.engine.testlane slots [AAAA-MM-DD]     horario de pruebas de ese día (hora de Madrid)
  python -m cutaway.engine.testlane due                    ¿toca producir ahora? (hueco en la ventana y sin producir)
  python -m cutaway.engine.testlane write <ISO del slot>   saca de la cola el guion de Claude y deja el episodio y su ficha (episodes/, lane "test")
  python -m cutaway.engine.testlane queue                  guiones de Claude en cola
  python -m cutaway.engine.testlane next                   siguiente hueco de hoy sin episodio (cadena: se renderiza ya y sale a su hora)
  python -m cutaway.engine.testlane queue-check <archivo> [--out <episodio.json>]   los mismos filtros que pasará al salir de la cola
  python -m cutaway.engine.testlane review <id> <contact.jpg>  revisión visual (sale 1 si hay algo roto)
  python -m cutaway.engine.testlane gate <id> <manifest> <contact.jpg> <ISO del slot>  QA + revisión + sitio en Buffer + modo
"""
from __future__ import annotations

import argparse
import importlib.util
import json
import os
import re
import sys
import time as _time
import urllib.request
from datetime import date, datetime, time, timedelta, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parents[2]
SERIE_DIR: Path | None = None   # ideas/serie del canal (las pruebas lo cambian)
EP_DIR = ROOT / "episodes"
STATE = EP_DIR / "_testlane.json"
MADRID = ZoneInfo("Europe/Madrid")
TEST_SLOTS = ["13:00", "15:00", "17:00"]   # encargo de Luis (14-12-2026), igual en los dos canales
LEAD = timedelta(minutes=170)              # se empieza hasta 2 h 50 min antes (los crons de GitHub llegan con retraso)
LATE = timedelta(minutes=100)              # si llega tarde, se sigue intentando y sale en cuanto esté
MAX_TRIES = 7                              # intentos de la IA por ronda (con los errores del validador)
MAX_ROUNDS = 4                             # rondas de guion por hueco antes de rendirse y avisar
MAX_RENDERS = 3                            # vídeos por hueco: el primero + 2 arreglos automáticos (Luis: «que se arregle solo»)
RETRY_NEEDS = timedelta(minutes=40)        # un arreglo (guion + render + revisión) necesita ~40 min antes de que caduque el hueco
BUFFER_LIMIT = 10                          # Buffer gratis: publicaciones programadas a la vez
BUFFER_RESERVE = 3                         # sitio que se deja libre para un vídeo de verdad (3 redes)
IDEA_DIRS = ["mayday-atlas-humor"]         # canal sin humor.ideas_dirs: las de Earl
TEST_WRITER = "claude"                     # Luis, 21-12-2026: los guiones los escribe Claude; "free" = IAs gratuitas (ya no se usa)
LAST_CALL = timedelta(minutes=75)          # sin guion en la cola no se da el hueco por perdido hasta 75 min antes de su hora
NO_SCRIPT = "no hay guion de Claude en la cola (episodes/cola/)"


def channel() -> dict:
    return json.loads((ROOT / "channel.json").read_text(encoding="utf-8"))


def _at(d: date, hhmm: str) -> datetime:
    h, m = (int(x) for x in hhmm.split(":"))
    t = datetime.combine(d, time(h, m), tzinfo=MADRID)
    return t + timedelta(days=1) if h < 6 else t   # 00:00 = medianoche siguiente


def main_slots(d: date, ch: dict | None = None) -> list[datetime]:
    """Salidas de los vídeos de verdad del canal (channel.json → humor.slots)."""
    return [_at(d, s) for s in ((ch or channel()).get("humor") or {}).get("slots") or []]


def slots(d: date, ch: dict | None = None) -> list[datetime]:
    """Huecos de prueba del día d (channel.json → humor.test_slots; por defecto 13:00, 15:00 y 17:00 de Madrid)."""
    return [_at(d, s) for s in ((ch or channel()).get("humor") or {}).get("test_slots") or TEST_SLOTS]


def writer(ch: dict | None = None) -> str:
    """Quién escribe los guiones de prueba: "claude" (norma de Luis desde el 21-12-2026) o "free" (IAs gratuitas)."""
    try:
        return ((ch or channel()).get("humor") or {}).get("test_writer") or TEST_WRITER
    except (OSError, ValueError):
        return TEST_WRITER


def queue_dir() -> Path:
    """episodes/cola/: guiones de prueba de Claude esperando hueco (un archivo por guion: {"episode": {...}, "release": {...}})."""
    return EP_DIR / "cola"


def queue() -> list[Path]:
    """Guiones de Claude en cola, el más antiguo primero (el nombre empieza por la fecha en que se escribió)."""
    return sorted(queue_dir().glob("*.json")) if queue_dir().is_dir() else []


def _state() -> dict:
    try:
        return json.loads(STATE.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {"rounds": {}}


def _save_state(st: dict) -> None:
    cut = (datetime.now(MADRID) - timedelta(days=7)).isoformat()
    # Se guarda una semana contada desde el hueco más reciente apuntado, no solo desde el reloj (23-12-2026): las pruebas del motor
    # usan huecos fijos del 15-12 y desde el 22-12 la limpieza los borraba al guardarlos, así que fallaban solas y `launch_render.sh`
    # (pytest -x) se paraba en ellas. En producción el hueco más reciente es el de hoy y no cambia nada.
    keys = [k for key in ("rounds", "fails", "pubfails") for k in st.get(key, {}) if re.match(r"\d{4}-\d{2}-\d{2}", str(k))]
    if keys:
        try:
            cut = min(cut, (date.fromisoformat(max(keys)[:10]) - timedelta(days=7)).isoformat())
        except ValueError:
            pass
    for key in ("rounds", "fails", "pubfails"):
        st[key] = {k: v for k, v in st.get(key, {}).items() if k >= cut[:10]}
    STATE.write_text(json.dumps(st, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")


def failed_episodes() -> set[str]:
    return {x["episode"] for v in _state().get("fails", {}).values() for x in v}


def produced_slots() -> set[str]:
    """Huecos que ya tienen un episodio de prueba vivo (los rechazados por el QA no cuentan: se arreglan y se repiten)."""
    done, bad = set(), failed_episodes()
    for f in EP_DIR.glob("20*.json"):
        if f.stem in bad:
            continue
        try:
            e = json.loads(f.read_text(encoding="utf-8"))
        except ValueError:
            continue
        if e.get("lane") == "test" and e.get("test_slot"):
            done.add(e["test_slot"])
    return done


def due(now: datetime | None = None) -> datetime | None:
    """El hueco de prueba que hay que producir ahora: su hora está entre 1 h 40 min atrás y 2 h 50 min adelante, aún no tiene
    episodio y no se ha rendido (MAX_ROUNDS). El más antiguo primero: el que va tarde sale antes."""
    now = (now or datetime.now(timezone.utc)).astimezone(MADRID)
    st = _state()
    done, rounds, fails = produced_slots(), st.get("rounds", {}), st.get("fails", {})
    claude, waiting = writer() == "claude", bool(queue())
    for d in (now.date() - timedelta(days=1), now.date()):
        for s in slots(d):
            k = s.isoformat()
            if -LATE <= s - now <= LEAD and k not in done and rounds.get(k, 0) < MAX_ROUNDS and len(fails.get(k, [])) < MAX_RENDERS:
                if claude and not waiting and s - now > LAST_CALL:
                    continue   # Claude aún no ha dejado el guion: se espera (solo se avisa si falta poco y sigue sin haberlo)
                return s
    return None


def next_slot(now: datetime | None = None) -> datetime | None:
    """Cadena del día (Luis, 21-12-2026: «que lo cree todo y lo publique a las horas que hagan falta»): con guiones de Claude en la
    cola, el siguiente hueco de HOY que aún no tiene episodio, sin esperar a la ventana de 2 h 50 min: se renderiza ya y Buffer lo
    publica a su hora. Así las pruebas no dependen del reloj de GitHub ni de una tarea de Claude cada hora. None si no queda nada."""
    now = (now or datetime.now(timezone.utc)).astimezone(MADRID)
    if writer() != "claude" or not queue():
        return None
    st = _state()
    done, rounds, fails = produced_slots(), st.get("rounds", {}), st.get("fails", {})
    for s in slots(now.date()):
        k = s.isoformat()
        if s - now >= -LATE and k not in done and rounds.get(k, 0) < MAX_ROUNDS and len(fails.get(k, [])) < MAX_RENDERS:
            return s
    return None


def timing(slot: datetime, now: datetime | None = None) -> tuple[int, str]:
    """Minutos de espera para Buffer y modo: a su hora (later) o, si ya no da tiempo, en cuanto esté (now)."""
    now = (now or datetime.now(timezone.utc)).astimezone(MADRID)
    mins = int((slot - now).total_seconds() // 60) - 2
    return (mins, "later") if mins >= 10 else (0, "now")


def main_voice_ok(today: date | None = None) -> bool:
    """Las pruebas no pueden quitar cuota de voz a los vídeos de verdad: si hoy algún vídeo de verdad salió con la voz de
    reserva (Kokoro), el carril de prueba se para hasta mañana. (Las pruebas renderizan solo con Gemini: sin voz de reserva.)"""
    today = today or datetime.now(MADRID).date()
    try:
        prod = json.loads((EP_DIR / "_produced.json").read_text(encoding="utf-8"))["episodes"]
    except (OSError, ValueError, KeyError):
        return True
    for e in prod:
        if e.get("id", "")[:10] == today.isoformat() and e.get("lane") != "test" and "kokoro" in json.dumps(e).lower():
            return False
    return True


# ------------------------------------------------------------------ idea de partida (nave)
def nave_dir() -> Path | None:
    d = Path(os.environ.get("NAVE_DIR") or (ROOT / "nave_src"))
    return d if (d / "guiones" / "propuestos").is_dir() else None


_STOP = set("what if the a an you your of to in on and is was for with at by it his her he she they earl rocco buddy too being got gets became becomes into from that this like just then when who him them its are were has had have".split())


def _words(t: str) -> set[str]:
    return {w[:4] for w in re.findall(r"[a-z0-9]+", (t or "").lower()) if w not in _STOP and len(w) > 2}   # raíz corta: fined/fines


def _used() -> tuple[set[str], list[set[str]]]:
    """Ideas ya producidas en este canal: por clave (pruebas) y por palabras del caso/título (vídeos de verdad)."""
    keys, words = set(), []
    for f in EP_DIR.glob("20*.json"):
        try:
            e = json.loads(f.read_text(encoding="utf-8"))
        except ValueError:
            continue
        if (e.get("idea") or {}).get("key"):
            keys.add(e["idea"]["key"])
        words.append(_words(" ".join(str(e.get(k) or "") for k in ("case", "title", "hook"))))
    return keys, words


def _taken(title: str, words: list[set[str]]) -> bool:
    w = _words(title)
    return bool(w) and any(len(w & x) / len(w) >= 0.5 for x in words)


def _focus() -> dict:
    from . import experiments
    return experiments.focus("test")


def pick_idea(ch: dict | None = None) -> dict | None:
    """La idea más reciente sin usar de la nave: primero los borradores de la sala de guionistas (guion completo), luego las
    premisas del bot de ideas. Nunca una que ya usó Claude (usado_por) o este canal. None si no queda ninguna."""
    nd = nave_dir()
    if not nd:
        return None
    ch = ch or channel()
    keys, words = _used()
    def premises(base: Path, sub: str, files: list[Path]) -> dict | None:
        for f in files:
            try:
                d = json.loads(f.read_text(encoding="utf-8"))
            except ValueError:
                continue
            for i, idea in enumerate(d.get("ideas") or [] if isinstance(d, dict) else d):
                key = f"{sub}/{f.name}#{i}"
                title = idea.get("title") or ""
                if idea.get("usado_por") or idea.get("ready") is False or key in keys or _taken(title, words):
                    continue   # ready: false → espera a que el motor tenga sus escenarios nuevos (sets_nuevos)
                out = {"key": key, "title": title, "premise": idea.get("premise") or "", "cold_open": idea.get("cold_open") or "",
                       "beats": idea.get("beats") or []}
                if idea.get("sets"):
                    out["sets"] = idea["sets"]
                return out
        return None

    # Serie que pide Luis (19-12-2026: «haz más vídeos de este estilo»): ideas/serie/*.json del canal van antes que todo
    serie = SERIE_DIR or ROOT / "ideas" / "serie"
    if serie.is_dir():
        got = premises(serie, "serie", sorted(serie.glob("*.json"), reverse=True))
        if got:
            return got
    # Temas del día de EE. UU. (19-12-2026, mejora 8): las premisas de hoy y de ayer van antes que todo lo demás
    from .trends import recent
    for f in recent(ROOT):
        got = premises(f.parent, "tendencias", [f])
        if got:
            return got
    dirs = (ch.get("humor") or {}).get("ideas_dirs") or IDEA_DIRS
    for sub in dirs:
        base = nd / "guiones" / "propuestos" / sub
        # Ideas del formato fijado por Luis (foco-<opción>.json, p. ej. foco-us_satire.json) van antes que todo lo demás
        foc = [base / f"foco-{o}.json" for o in _focus().values()]
        got = premises(base, sub, [f for f in foc if f.exists()])
        if got:
            return got
    for sub in dirs:
        base = nd / "guiones" / "propuestos" / sub
        for f in sorted((base / "borradores").glob("*/*.json"), key=lambda x: (x.parent.name, x.name), reverse=True):
            try:
                b = json.loads(f.read_text(encoding="utf-8"))
            except ValueError:
                continue
            ep = b.get("episode") or {}
            key = f"{sub}/borradores/{f.parent.name}/{f.name}"
            title = b.get("title") or ep.get("title") or ep.get("case") or f.stem
            if b.get("usado_por") or key in keys or _taken(title, words):
                continue
            lines = [str(sc.get("narration") or "") for sc in ep.get("scenes") or []]
            return {"key": key, "title": title, "premise": b.get("premise") or ep.get("case") or "",
                    "script": [x for x in lines if x][:20]}
        got = premises(base, sub, sorted(base.glob("20*.json"), reverse=True))
        if got:
            return got
    return None


def ask(prompt: str, timeout: int = 400) -> tuple[str, str, dict]:
    """IAs gratuitas de la nave (nave/bots/ia.py, encargo de Luis); sin la nave, su copia en el motor (free_ai)."""
    nd = nave_dir()
    f = nd / "bots" / "ia.py" if nd else None
    if f and f.exists():
        spec = importlib.util.spec_from_file_location("nave_ia", f)
        mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)
        return mod.preguntar(prompt, timeout=timeout)
    from . import free_ai
    return free_ai.preguntar(prompt, timeout=timeout)


# ------------------------------------------------------------------ guion con IA gratuita
def _recent(n: int, lane: str | None = None) -> list[dict]:
    out = []
    for f in sorted(EP_DIR.glob("20*.json"), reverse=True):
        try:
            e = json.loads(f.read_text(encoding="utf-8"))
        except ValueError:
            continue
        if e.get("format") == "humor" and (lane is None or (e.get("lane") or "main") == lane):
            out.append(e)
        if len(out) == n:
            break
    return out


def _toon_backgrounds() -> list[str]:
    spec = json.loads((ROOT / "cutaway" / "spec.json").read_text(encoding="utf-8"))
    return [b for b in spec["info_backgrounds"] if b.startswith("toon_")]


def _kit_places() -> dict[str, str]:
    """Sitios del kit de escenarios (render/src/kit_places.json): nombre → qué es, para que la IA elija el que encaja con cada frase."""
    try:
        d = json.loads((ROOT / "cutaway" / "render" / "src" / "kit_places.json").read_text(encoding="utf-8"))
        return {f"toon_{x['name']}": x["desc"] for x in d["places"]}
    except (OSError, ValueError, KeyError):
        return {}


def _sets_text() -> str:
    kit = _kit_places()
    other = [b for b in _toon_backgrounds() if b not in kit]
    return ("ESCENARIOS GENÉRICOS (sitios 3D completos)\n" + "\n".join(f"- {k}: {v}" for k, v in kit.items())
            + "\nESCENARIOS DE OTROS VÍDEOS (solo si encajan sus carteles y su gag específico) " + ", ".join(other))


def _humor_doc() -> str:
    """Secciones del humor de EPISODE_FORMAT.md (las mismas que lee Claude)."""
    txt = (ROOT / "cutaway" / "EPISODE_FORMAT.md").read_text(encoding="utf-8")
    keep, out = False, []
    for line in txt.splitlines():
        if line.startswith("### "):
            keep = any(k in line for k in ("Experimentos del humor", "Personaje secundario", "Cámara dinámica en el humor 3D"))
        if keep:
            out.append(line)
    return "\n".join(out)[:20000]


def _comedy_guide(exp: dict) -> str:
    """Ejemplos de mecanismo originales. Las piezas concretas las manda el plan."""
    guide = """Antes de escribir, piensa en la acción absurda que se entiende mirando solo el primer fotograma.
El personaje actúa de pie. Comprueba en cada frase que la pose, el decorado y el objeto permiten representar
literalmente la acción. Si pide esconderse bajo una mesa y no hay esa pose, cambia la frase para mostrar una reacción
visible ante el objeto que causa el problema. No inventes muebles, poses, carteles ni movimientos del motor.
Elige un detalle reconocible de EE. UU. (tienda, ciudad, precio o costumbre). Deja que cause el primer problema.
Cada intento de arreglarlo causa otro peor. Si puedes permutar dos giros, conecta sus consecuencias.
Termina cada frase en la palabra que cambia el sentido. Evita preámbulos, moralejas y pedir seguidores.
Haz el ridículo tú. Trata por igual a los dos bandos. Nada de política, religión, razas, esclavitud ni víctimas reales.
Marcas solo por nombre, logos de parodia, jamás cara ni voz de famosos. No añadas personajes sin aprobar."""
    if exp.get("format") == "spiral":
        guide += """
ESPIRAL de unos 22 s si la duración lo admite. Tras el arranque, 4–5 consecuencias distintas, una por frase.
Salta en el tiempo, deja que un grupo te adopte, exagera una consecuencia física imposible y remata en un lugar
real cercano recuperando el objeto inicial. Cambiar solo el día o la cifra no cuenta. Ejemplo de progresión,
sin copiarlo literalmente. "Your Costco sample has a waiting list. By Sunday the line adopts you.
They elect you mayor. Your stomach starts collecting rent. Your zip code is now aisle six.
You make it home to Tacoma. Your front door wants a membership." """
    elif exp.get("format") == "pov_paranoia":
        guide += """
POV PARANOIA. Una misión ridícula y mínima, 2–3 espacios como máximo. Al menos cuatro cambios de situación
tras el arranque. Un testigo parece espía, dudas de un objeto, ensayas una frase, te enfrentas a quien cobra y
fallas físicamente. Ejemplo de ritmo. "One bottle. Act normal. Grandma blinks. That's a signal.
You rehearse: just water. The cashier says hi. You say: you too. You apologize to the door."
Corta en cada sospecha, cada 4–5 palabras (~1,3 s). Respeta las opciones de cámara, marco, HUD y subtítulos."""
    elif exp.get("format") == "eight_beats":
        guide += """
OCHO TIEMPOS. Cada escena lleva "step" (de 1 a 8, en orden; una escena puede llevar dos seguidos, [5, 6]).
1 locura que en el fondo es lista · 2 lo que está en juego, con cifra o plazo · 3 alguien duda, en plano · 4 un rival
que parece más listo y va ganando · 5 escalada, dos cosas seguidas · 6 desastre de golpe · 7 «Wait… what?» con una
comparación de andar por casa · 8 vuelta al principio, con otro sentido. Ejemplo de ritmo, sin copiarlo.
"You put wheels on your couch. Rent is due in an hour. Your landlord laughs. Your neighbor has a real truck.
The couch passes him. A cop gives it a parking spot. Then the hill starts. Wait... it has a seat, wheels and a ticket?
It's a car. You built a car. So you put wheels on the fridge." """
    return guide


def pick_viral(slot: datetime) -> tuple[str, dict] | None:
    """Recrear virales en las pruebas (Luis, 20-12-2026: «vamos a intentar recrear vídeos virales para que aprendas a hacerlos»):
    una de cada dos pruebas copia la construcción de una ficha de ideas/virales/ que ningún episodio haya usado aún (primero las
    de la semana). Devuelve (ruta relativa de la ficha .md, datos) o None."""
    try:   # la 1.ª y la 3.ª prueba del día recrean, la 2.ª no (Earl 14:00 y 18:00)
        idx = [x.strftime("%H:%M") for x in slots(slot.date())].index(slot.strftime("%H:%M"))
    except (ValueError, Exception):   # noqa: BLE001
        idx = slot.hour
    if idx % 2:
        return None
    root = Path(__file__).resolve().parents[2]
    vdir = root / "ideas" / "virales"
    if not vdir.is_dir():
        return None
    used = set()
    for f in EP_DIR.glob("*.json"):
        try:
            r = json.loads(f.read_text(encoding="utf-8")).get("viral_ref")
        except (OSError, ValueError, AttributeError):
            continue
        if r:
            used.add(Path(str(r)).stem)
    cands = sorted(vdir.glob("*.json"), key=lambda p: ("semana" not in p.name, p.name), reverse=False)
    for j in cands:
        if j.stem in used or not (vdir / f"{j.stem}.md").exists():
            continue
        try:
            d = json.loads(j.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            continue
        if d.get("shots"):
            return f"ideas/virales/{j.stem}.md", d
    return None


def _viral_txt(ref: str, d: dict) -> str:
    keep = {k: d.get(k) for k in ("title", "duration_s", "hook", "structure", "pacing", "recipe")}
    keep["shots"] = [{k: s.get(k) for k in ("t0", "t1", "shot", "camera", "action", "words")} for s in (d.get("shots") or [])[:40]]
    return (f"RECREA LA CONSTRUCCIÓN DE ESTE VÍDEO VIRAL (ficha {ref}): misma duración (±10 %), mismo número de planos con sus tiempos "
            "(un beat por plano), mismo tipo de plano y cámara, mismo gancho en los 3 primeros segundos, misma escalada, giro y final, mismas "
            "palabras por segundo. NO copies su historia, frases, chistes, personajes ni nombres: historia NUESTRA de sátira de EE. UU. "
            f"Pon \"viral_ref\": \"{ref}\" en el episodio y en experiment «recreación de …».\n" + json.dumps(keep, ensure_ascii=False))


def build_prompt(slot: datetime, plan: dict, errors: list[str] | None = None, prev: str | None = None,
                 idea: dict | None = None, *, fixing: bool = False, viral: tuple[str, dict] | None = None) -> str:
    from . import experiments, release_rules, validate
    ch = channel()
    hum = ch.get("humor") or {}
    narrator = hum.get("narrator", "").title()
    bank = experiments.bank()
    exp = plan["exp"]
    how = {d: bank[d]["options"][o].get("how", "") for d, o in exp.items() if d in bank and o in bank[d]["options"]}
    # Nombres en ejemplos antiguos del banco. No cambiar identificadores del JSON.
    instructions = json.dumps(how, ensure_ascii=False) + "\n" + _humor_doc()
    for name in validate.NARRATORS:
        instructions = instructions.replace(name.title(), narrator)
    recent = _recent(25)
    example = next((e for e in recent if e.get("lane", "main") == "main"), {})
    release = EP_DIR / "releases" / (example.get("episode_id", "") + ".json")
    eid = f"{slot.date().isoformat()}-<slug>-01-en"
    prev_set = release_rules.previous_set(eid.replace("<slug>", "zzz"), "test")
    hs = "B" if prev_set == "A" else "A"
    tags = " ".join(release_rules.hashtag_sets().get(hs, []))
    idea_txt = "Elige una idea inédita que encaje con el plan."
    if fixing:
        idea_txt = "Conserva la idea y el guion rechazado que figuran al final, salvo los fallos indicados."
    elif idea:
        idea_txt = ("Usa esta idea de la nave. Conserva la premisa, traduce cold_open en un gesto visible y prueba primero "
                    "sus sets si aparecen en la lista. Adapta los beats al plan. " + json.dumps(idea, ensure_ascii=False))
    if viral and not fixing:
        idea_txt += "\n" + _viral_txt(*viral)
    base = f"""Escribe un Short cómico de prueba para TikTok e Instagram de «{ch.get('brand')}» en inglés de EE. UU.
El único protagonista es {narrator}. Usa el slot de protagonista del ejemplo con look "3d".
{"Puedes usar extras aprobados." if hum.get("caricatures_approved") else "No uses extras."}

PLAN OBLIGATORIO {json.dumps(exp)}
{instructions}

GUION
{_comedy_guide(exp)}
En caso de conflicto con documentación o ejemplos mandan opening, pov, length y ending del plan.
Solo pregunta en la primera frase si opening=absurd_question. Nunca cierres con una pregunta de dos opciones.
Incluye el remate antes de la pregunta abierta o el cliffhanger, si el plan los pide.
{idea_txt}
Evita repetir ideas recientes al crear una nueva. {json.dumps([e.get("case") or e.get("title") for e in recent], ensure_ascii=False)}

IMAGEN
Desde el fotograma 0, protagonista en plena acción absurda y titular head de 2–4 palabras legible sin sonido.
Primer beat sin insert ni whip. graphic de tipo mascot con pose activa (run, point, cheer) y mood expresivo
(shock, scared, angry). Arranque hablado de 4–8 palabras. Cada escena con transition "auto" (el motor elige la transición según el movimiento: barrido, zoom, giro, franjas, glitch, iris, impacto).
Cada beat cambia la composición al pronunciar una palabra clave ("on" literal y en orden desde el segundo beat).
Cámara: deja la cámara QUIETA (beat sin "cam") en la mitad de los beats, sobre todo donde el personaje ya hace algo grande (corre,
cae, baila, stage, drop, take); usa "cam" solo en los beats que la necesitan y nunca en más del 60 % (los virales la dejan fija la mitad).
Poses del personaje (pose del gráfico mascota): {", ".join(POSES_3D)}; elige la que haga literalmente lo que dice la frase (llama → phone,
paga → give, firma → write, se desmaya/duerme → lie, se esconde → hide, abraza → hug, besa → kiss, grita → scream, tiene frío → shiver,
roba → grab, tira de algo → pull, come → eat, saluda militar → salute, presume → flex, aplaude → clap, de puntillas → sneak, aprueba → thumbs_up,
choca los cinco → high_five, da la mano → handshake, cuchichea → whisper, empuja → shove, palmadita → pat, le sacude → shake: estos seis, y abrazar, besar,
pegar, dar, quitar y tirar, necesitan al otro personaje en el mismo beat (o un personaje puesto en el sitio): se giran el uno hacia el otro y se tocan de verdad,
se prepara para salir corriendo → ready y en el beat siguiente run). El `mood` cambia cómo anda, corre, se sienta y grita: ponlo siempre. Perro y gato
(`who: dog|cat`): run, walk, sit, plead (pide), wave (da la pata), cheer (botes), eat, lie.
Busca antes de escribir: `python3 -m cutaway.engine.catalogo <palabras de la frase>` lista todo lo que el motor ya sabe enseñar y cómo se pide. Si dices una
cantidad enorme (forty waffles, a million cookies), el sitio lleva la montaña: pieza `heap`. Si hay una nota, un tique, una carta, una multa o una lista que leer,
el sitio lleva `["paper", 0, 1, 0, {{"of": "note|receipt|letter|fine|list", "text": ["WE NEED", "*TO TALK", "- MOM"]}}]` y el beat `"insert": "paper"`: se ve en sus manos.
Recursos de dibujos (úsalos cuando encajen, como mucho 1–2 de cada por vídeo): en un beat `"freeze": "YEP. THAT'S ME."` (imagen congelada con
rótulo y flecha, para el giro); en la mascota `"pov": true` (plano en primera persona: «you grab…», «you eat…»), `"sides": {{"left": "EGO",
"right": "WALLET", "talk": "left"}}` (dos bandos discutiendo sobre sus hombros), `"glance": "left|right|up|down|cam"`; y `"grade": "party|boss|power|sad|night|sunset|warm|cool"`
en el beat para cambiar el color del momento. Más: mascota `"take": "eyes_pop|jaw_drop|steam|heart_eyes|money_eyes|flat"` (reacción
extrema), `"ride": "cart|scooter|bumper|golf"`, `"sign": "TEXT"`; beat `"slowmo": true`, `"smash": "vase|tv|cake|plate|piggy|lamp"`, `"tv": "TEXT"`,
`"panels": 2` o 3 (viñetas de cómic), `"texts": [{{"from": "MOM", "msg": "WHERE ARE YOU"}}]` (notificaciones del móvil),
`"phone": {{"screen": "chat", "text": "MOM", "msgs": ["WHERE ARE YOU", ">5 MIN AWAY"]}}` (su mano con el móvil, de cerca y vivo: los mensajes llegan uno a uno, los suyos con «>»; también
`screen: call` —suena, `text` quién llama—, `text` —una o dos palabras grandes, `bg`—, `dead` —se queda sin batería— y `flash` —linterna—) y `"fx": "fireworks"`;
pose `throw` para lanzar el `prop` (lanza → throw). Además `"fx": "boom|zap|hearts|notes|zzz|cash"`, `"spotlight": true`,
`"lines": "speed|focus"` en el beat; en la mascota `"think": "TEXT"` y `take` `soul`/`bighead`/`frozen`/`burnt`/`float`/`angel`/`devil`. Y en el beat `"fx": "clones"`,
`"crack_screen": true`, `"tbc": true` (final congelado TO BE CONTINUED), `"dream": true` y `"grade": "oldfilm"` (flashback).
También `"news": "HEADLINE"`, `"achievement": "TEXT"`, `"receipt": [["ITEM", "$9"], ["TOTAL", "$84"]]`, `"travel": ["VEGAS", "OHIO"]` y take `tiny`. Sombrero en la mascota: `"hat": "cowboy|chef|party|helmet|grad|sunglasses"`. Rótulos en el beat: `"stamp": "DENIED"`, `"rating": {{"stars": 1, "text": "WORST NAP EVER"}}`, `"chat": ["W EARL", "bro is cooked"]`, `"loading": "BRAIN"`. También `"poll": {{"q": "SHOULD EARL?", "a": ["YES", "NO"], "win": 0}}`, `"chart": "up|down|crash"`, `"vs": ["EGO", "WALLET"]`, `"timecard": "THURSDAY 3:12 AM"`. Y `"call": "MOM"`, `"typing": "MOM"`, `"gps": "RECALCULATING"`, `"calendar": ["MON", "TUE", "WED"]`. Como mucho 2 rótulos por beat.
Unas 6 palabras por beat como máximo. Usa solo escenarios 3D toon_* que muestren lo dicho. Prohibido mezclar objetos
2D o sentarse sin asiento 3D. Reserva insert, crash y push para un cartel o pantalla del escenario que encaje.
ESCENARIO = LO QUE SE DICE (la revisión visual rechaza si no cuadra): antes de elegir cada bg lee su descripción y comprueba que
muestra el sitio y las cosas de la frase (el espacio, un caballo, un barco…). Si ningún escenario lo muestra, cambia la frase por algo
que sí se vea; nunca pongas un sitio cualquiera (una gasolinera para «year 3000», una granja sin caballo para «his horse»).
Un recuadro de escaneo (hud) solo apunta a algo que esté en el escenario. Sin cam "dutch" en exteriores con edificios
(inclinados parecen flotar).
{_sets_text()}
{_stages_text()}

MUESTRA DE ESTRUCTURA DEL CANAL (ignora su historia, plan y pausas)
{json.dumps(example, ensure_ascii=False)}
{release.read_text(encoding="utf-8") if release.is_file() else "{}"}

ENTREGA
Escribe episode_id "{eid}" (sustituye <slug>), lane "test", test_slot "{slot.isoformat()}", format "humor".
experiment de 8–140 caracteres con la novedad que pruebas. Sin datos reales, framing true, sin claim_ids.
Ficha con hashtag_set "{hs}", etiquetas {tags} en las tres redes. Si incluyes yt_hook, event y people figuran en el título.
Responde solo con el JSON completo {{"episode": {{...}}, "release": {{...}}}}."""
    if errors:
        base += ("\n\nCorrige únicamente los errores indicados y devuelve el JSON completo.\n- " + "\n- ".join(errors[:40]))
        base += f"\n\nRespuesta anterior\n{(prev or '')[:40000]}"
    return base


def _parse(txt: str) -> dict:
    m = re.search(r"\{.*\}", txt, re.S)
    if not m:
        raise ValueError("la respuesta no trae JSON")
    return json.loads(m.group(0))



def _short_ai_errors(txt: str) -> str:
    """«gemini: HTTP 429: {…json…} || groq: …» → «gemini: HTTP 429 · groq: …» (15-12-2026: el JSON tapaba al resto de IAs)."""
    txt = re.sub(r"\{.*?(?=\s\||$)", "", txt, flags=re.S)
    return re.sub(r"\s+", " ", txt.replace(" || ", " · ")).strip()


def _ai_busy(txt: str) -> bool:
    """¿Merece otra ronda enseguida? Sí si alguna IA estaba saturada o cortó (503/500/timeout); no si todo es cuota (429):
    reintentar a los 90 s solo quema rondas (Earl 18:00 del 15-12-2026 perdió las 4 en 6 min por cuota)."""
    t = txt.lower()
    return bool(re.search(r"http 50\d|overload|high demand|timed? ?out|unavailable|connection", t))

def autofix(ep: dict, rel: dict) -> None:
    """Arreglos mecánicos que no tocan el guion: el conjunto de hashtags que toca y la frase del experimento."""
    from . import release_rules
    # El plan fija una única mejora, incluso cuando el modelo copia un ejemplo de otro experimento.
    upgrade = (ep.get("exp") or {}).get("upgrade")
    if upgrade:
        ep["upgrades"] = [] if upgrade == "none" else [upgrade]
    sets = release_rules.hashtag_sets()
    prev = release_rules.previous_set(ep.get("episode_id", "x"), "test")
    hs = "B" if prev == "A" else "A"
    other = {t.lower() for k, v in sets.items() if k != hs for t in v}
    rel["hashtag_set"] = hs
    for net in ("instagram", "tiktok", "youtube"):
        t = (rel.get(net) or {}).get("text")
        if not isinstance(t, str):
            continue
        t = re.sub(r"#\w+", lambda m: "" if m.group(0).lower() in other else m.group(0), t)
        miss = [h for h in sets.get(hs, []) if h.lower() not in t.lower()]
        rel[net]["text"] = re.sub(r"[ \t]{2,}", " ", t).rstrip() + ((" " + " ".join(miss)) if miss else "")
    from .validate import kit_indoor
    for sc in ep.get("scenes") or []:   # crash/push sin insert acercaría la cámara al personaje: se cambia por un giro (no toca el guion)
        vis = sc.get("visual") or {}
        for b in vis.get("beats") or []:
            if b.get("cam") in ("crash", "push") and not b.get("insert"):
                b["cam"] = "orbit"
            # 19-12-2026 (granero «flotando»): la cámara inclinada en un exterior del kit hace que los edificios parezcan en el aire.
            # Antes solo lo pedía el prompt; ahora se cambia por un giro (interiores y sitios hechos a mano, como estaban).
            if b.get("cam") == "dutch" and kit_indoor(str(b.get("bg") or vis.get("bg") or "")) is False:
                b["cam"] = "orbit"
    # Campos que dicta el plan y no tocan el guion (15-12-2026: la ronda de las 13:00 falló 7 veces por «exp.pace build»):
    # ritmo por escena, música, subtítulos, marco y como mucho 1 de cada 3 primeros planos.
    xp = ep.get("exp") or {}; scs = ep.get("scenes") or []
    if xp.get("pace") == "fast":
        for sc in scs: sc["pace"] = "fast"
    elif xp.get("pace") == "build" and len(scs) >= 2:
        for i, sc in enumerate(scs):
            if i < len(scs) // 2: sc.pop("pace", None)
            else: sc["pace"] = "fast"
    if xp.get("music"): ep["music"] = xp["music"]
    if xp.get("captions"): ep["captions_style"] = xp["captions"]
    if xp.get("frame") == "rec": ep["frame"] = "rec"
    elif xp.get("frame") == "none": ep.pop("frame", None)
    beats = [b for sc in scs for b in (sc.get("visual") or {}).get("beats") or []]
    for b in beats:   # titular repetido («WHAT IF / WHAT IF», «UNPAID CHEESE / CHEESE», prueba de las 13:00 del 15-12): fuera la 2.ª línea
        h, hi = set(re.findall(r"[a-z0-9']+", str(b.get("head", "")).lower())), re.findall(r"[a-z0-9']+", str(b.get("hi", "")).lower())
        if hi and set(hi) <= h:
            b.pop("hi", None); b.pop("hi_tone", None)
    faces = [b for b in beats if b.get("cam") == "face"]
    for b in (faces if xp.get("camera") == "normal" else faces[max(1, len(beats) // 3):]):
        b["cam"] = "orbit"
    # 15-12-2026 (Rocco 17:00): la IA metió caricaturas sin el visto bueno del canal y se pasó de la banda de palabras.
    from .validate import _caricatures_ok
    if not _caricatures_ok():   # sin aprobación del canal, fuera los extras (solo decoran: no tocan el guion)
        for b in beats:
            b.pop("extras", None)
    if xp.get("length"):   # la duración se apunta por lo que de verdad tiene el guion (se mide lo publicado, no lo planeado)
        from . import experiments
        n = len(" ".join(str(sc.get("narration", "")) for sc in scs).split())
        opts = (experiments.bank().get("length") or {}).get("options") or {}
        lo, hi = (opts.get(xp["length"]) or {}).get("words") or (0, 10**6)
        if not lo <= n <= hi:
            fit = [k for k, o in opts.items() if o.get("words") and o["words"][0] <= n <= o["words"][1]
                   and o.get("ready", True) and not o.get("retired")]
            if fit:
                xp["length"] = fit[0]
    x = str(ep.get("experiment") or "").strip()
    if len(x) > 140:
        ep["experiment"] = x[:137].rstrip() + "…"


from .validate import POSES_3D  # noqa: E402


def _stages_text() -> str:
    """Acciones narradas (19-12-2026): lo que la frase cuenta se monta en 3D con su gente y sus planos."""
    from .validate import STAGES
    rows = "\n".join(f"- {k}: {d['desc']} (pasos: {', '.join(x['n'] for x in d['steps'])})" for k, d in STAGES.items())
    return ("LO QUE SE NARRA SE VE: si una frase cuenta una de estas acciones, el beat de esa frase lleva \"stage\": \"<acción>\" "
            "(o \"<acción>:<paso>\"; un beat por paso = cambio de plano: general, de cerca al objeto, a la pareja). El motor pone la gente, "
            "su ropa, sus objetos y los gestos; el protagonista quieto en ese beat (sin walk/run/path). Con \"stage_partner\": \"nacho_cop\" "
            "una pieza del kit hace de pareja (casarse con un nacho). El validador rechaza la frase si la acción no se ve.\n" + rows)


def check(ep: dict, rel: dict) -> list[str]:
    """Los mismos filtros que pasa un episodio de Claude: validador, experimento y ficha de publicación."""
    from . import release_rules, validate
    errs = list(validate.validate(ep))   # incluye experiments.check (el experimento se cumple)
    if ep.get("lane") != "test":
        errs.append('falta "lane": "test"')
    if ep.get("format") != "humor":
        errs.append('format debe ser "humor"')
    try:
        errs += release_rules.check(ep.get("episode_id", "x"), rel, ep)   # incluye experiments.check_release
    except Exception as e:   # noqa: BLE001
        errs.append(f"ficha: {e}")
    return errs


def fail(slot: datetime, episode: str, why: str, now: datetime | None = None) -> dict:
    """Una prueba rechazada (render, QA, revisión visual o Buffer). Decide el arreglo automático, sin Luis:
    - Buffer falló pero el vídeo está bien → se reintenta solo la publicación (como mucho 2 veces);
    - el vídeo no pasó → la IA corrige ESE guion con los fallos concretos y se vuelve a renderizar (MAX_RENDERS por hueco);
    - no queda tiempo o intentos → se da por perdida (solo entonces se avisa a Luis)."""
    now = (now or datetime.now(timezone.utc)).astimezone(MADRID)
    st, k = _state(), slot.isoformat()
    time_left = slot + LATE - now >= RETRY_NEEDS
    w = why.lower()
    if "buffer" in w and ("no la programó" in w or "no se pudo contar" in w):
        n = st.setdefault("pubfails", {}).get(k, 0) + 1
        st["pubfails"][k] = n
        _save_state(st)
        if n <= 2 and slot + LATE > now:
            return {"action": "republish", "giveup": False}
        return {"action": "none", "giveup": True}
    if "lleno" in w or "falta el secreto" in w:   # sin sitio hasta que caducó o falta configuración: rehacer no lo arregla
        return {"action": "none", "giveup": True}
    lst = st.setdefault("fails", {}).setdefault(k, [])
    if not any(x["episode"] == episode for x in lst):
        lst.append({"episode": episode, "why": why[:600]})
    _save_state(st)
    if writer() == "claude" and not queue():
        return {"action": "none", "giveup": True}   # sin guion de reserva de Claude no hay con qué repetir el hueco
    if len(lst) < MAX_RENDERS and time_left:
        return {"action": "rewrite", "giveup": False}
    return {"action": "none", "giveup": True}


def _last_fail(slot: datetime) -> dict | None:
    lst = _state().get("fails", {}).get(slot.isoformat()) or []
    for x in reversed(lst):
        f = EP_DIR / f"{x['episode']}.json"
        if f.exists():
            return {**x, "n": len(lst), "ep": json.loads(f.read_text(encoding="utf-8")),
                    "rel": json.loads((EP_DIR / "releases" / f"{x['episode']}.json").read_text(encoding="utf-8"))
                    if (EP_DIR / "releases" / f"{x['episode']}.json").exists() else {}}
    return None


def fix_prompt(slot: datetime, plan: dict, fx: dict, errors: list[str] | None = None, prev: str | None = None) -> str:
    base = build_prompt(slot, plan, fixing=True)
    base += ("\n\nTHIS SLOT ALREADY HAS AN EPISODE THAT WAS RENDERED BUT REJECTED by the quality check. Do NOT write a new idea: fix THIS "
             "episode so the problems below cannot happen again, and keep everything that was fine (idea, jokes, structure). Typical fixes: "
             "fewer/shorter on-screen words so texts never overlap (one headline at a time), headlines that stay inside the frame, every "
             "scene showing exactly what its sentence says (right set, the character present), simpler camera moves where the frame broke, "
             "no objects that could float or cut through others. Keep the same \"exp\".\n"
             f"PROBLEMS FOUND: {fx['why']}\n\nREJECTED EPISODE: {json.dumps({'episode': fx['ep'], 'release': fx['rel']}, ensure_ascii=False)[:40000]}")
    if errors:
        base += ("\n\nYOUR PREVIOUS ANSWER FAILED THE VALIDATOR. Change ONLY what these errors mention:\n- " + "\n- ".join(errors[:40])
                 + f"\n\nPrevious answer:\n{(prev or '')[:40000]}")
    return base


def _prepare(out: dict, slot: datetime) -> tuple[dict, dict, list[str]]:
    """Un guion de la cola listo para su hueco: campos del carril, arreglos mecánicos (hashtags que tocan, normas de cámara) y los
    mismos filtros que cualquier episodio. El experimento ("exp") es el que eligió Claude al escribirlo."""
    ep, rel = out["episode"], out["release"]
    if not isinstance(ep, dict) or not isinstance(rel, dict) or not isinstance(ep.get("scenes"), list):
        raise ValueError("se esperan episode, release y una lista de escenas")
    ep["lane"], ep["test_slot"], ep["prueba"] = "test", slot.isoformat(), True
    if not str(ep.get("written_by") or "").startswith("claude"):
        ep["written_by"] = "claude"
    eid = str(ep.get("episode_id") or "")
    if re.fullmatch(r"20\d\d-\d\d-\d\d-[a-z0-9-]+-01-en", eid):   # el id lleva el día en que sale, no el día en que se escribió
        eid = slot.date().isoformat() + eid[10:]
    n = 2
    while not re.fullmatch(r"20\d\d-\d\d-\d\d-[a-z0-9-]+-01-en", eid) or (EP_DIR / f"{eid}.json").exists():
        base = re.sub(r"(-\d+)?-01-en$", "", eid) if re.fullmatch(r"20\d\d-\d\d-\d\d-[a-z0-9-]+-01-en", eid) else f"{slot.date().isoformat()}-test-{slot.strftime('%H%M')}"
        eid = f"{base}-{n}-01-en"; n += 1
    ep["episode_id"] = eid
    autofix(ep, rel)
    return ep, rel, check(ep, rel)


def take_queued(slot: datetime, fx: dict | None = None) -> Path | None:
    """El guion de Claude más antiguo de la cola pasa a ser el episodio de este hueco. Uno que ya no pasa los filtros (el motor
    cambió desde que se escribió) se aparta a cola/rechazados/ con sus errores y se prueba el siguiente. None si no queda ninguno."""
    for f in queue():
        try:
            ep, rel, errors = _prepare(json.loads(f.read_text(encoding="utf-8")), slot)
        except (ValueError, KeyError, TypeError, AttributeError, IndexError) as e:
            ep, rel, errors = {}, {}, [f"JSON no válido: {e}"]
        if errors:
            print(f"cola: {f.name} no pasa los filtros ({len(errors)} errores)", *errors[:8], sep="\n  ")
            bad = queue_dir() / "rechazados"
            bad.mkdir(parents=True, exist_ok=True)
            f.rename(bad / f.name)
            (bad / f"{f.stem}.errores.txt").write_text("\n".join(errors[:60]) + "\n", encoding="utf-8")
            continue
        if fx:
            ep["replaces"] = fx["episode"]   # el vídeo anterior de este hueco se rechazó: sale otro guion de Claude
        p = EP_DIR / f"{ep['episode_id']}.json"
        p.write_text(json.dumps(ep, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
        (EP_DIR / "releases").mkdir(exist_ok=True)
        (EP_DIR / "releases" / f"{ep['episode_id']}.json").write_text(json.dumps(rel, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
        f.unlink()
        print(f"cola: {f.name} → {p.name} (guion de Claude; quedan {len(queue())} en cola)")
        return p
    return None


def write(slot: datetime) -> Path:
    if writer() == "claude":   # Luis, 21-12-2026: los guiones los escribe Claude; las IAs gratuitas ya no
        p = take_queued(slot, _last_fail(slot))
        if p:
            return p
        raise SystemExit(NO_SCRIPT)
    from . import experiments
    plan = experiments.plan(seed=slot.isoformat(), lane="test")
    B = experiments.bank()
    if "fact" in plan["exp"] and "none" in B.get("fact", {}).get("options", {}):
        plan["exp"]["fact"] = "none"   # sin Claude nadie comprueba la fuente: las pruebas no afirman datos reales
    fx = _last_fail(slot)
    if fx:   # arreglo automático del vídeo rechazado: mismo plan e idea, la IA corrige los fallos concretos
        plan["exp"] = {**plan["exp"], **(fx["ep"].get("exp") or {})}
        idea = fx["ep"].get("idea")
        print(f"arreglo {fx['n']}/{MAX_RENDERS - 1} de {fx['episode']}: {fx['why'][:300]}")
    else:
        idea = pick_idea()
        print("idea:", (idea or {}).get("key") or "la elige la IA", (idea or {}).get("title") or "")
    viral = None if fx else pick_viral(slot)
    if viral:
        print("recrea el viral:", viral[0])
    errors, prev, log = None, None, []
    for i in range(MAX_TRIES):
        try:
            txt, model, _ = ask(fix_prompt(slot, plan, fx, errors, prev) if fx else build_prompt(slot, plan, errors, prev, idea, viral=viral), timeout=400)
        except RuntimeError as e:   # todas las IAs sin cuota: se reintenta en el siguiente cron
            raise SystemExit(f"IAs gratuitas sin respuesta: {e}")
        prev = txt
        try:
            out = _parse(txt)
            ep, rel = out["episode"], out["release"]
            if not isinstance(ep, dict) or not isinstance(rel, dict) or not isinstance(ep.get("scenes"), list):
                raise ValueError("se esperan episode, release y una lista de escenas")
            ep["lane"], ep["test_slot"], ep["exp"] = "test", slot.isoformat(), {**(ep.get("exp") or {}), **plan["exp"]}   # manda el plan
            ep["written_by"] = model
            ep["prueba"] = True   # Luis: se comparan aparte de los vídeos de verdad
            if idea:
                ep["idea"] = {"key": idea["key"], "title": idea["title"]}
            if viral:
                ep["viral_ref"] = viral[0]   # manda la ficha elegida (y el validador mide palabras y planos frente a ella)
            if fx:
                ep["fixes"] = fx["episode"]   # arreglo automático de este episodio rechazado
            autofix(ep, rel)
            errors = check(ep, rel)
        except (ValueError, KeyError, TypeError, AttributeError, IndexError) as e:
            errors = [f"JSON no válido: {e}"]
        log.append(f"intento {i + 1} ({model}): {len(errors)} errores")
        print(log[-1], *errors[:8], sep="\n  ")
        if not errors:
            eid = ep["episode_id"]
            if fx:   # nuevo id: el render del rechazado se conserva en la rama renders
                eid = re.sub(r"(-r\d+)?-01-en$", "", fx["episode"]) + f"-r{fx['n'] + 1}-01-en"
            if not re.fullmatch(r"20\d\d-\d\d-\d\d-[a-z0-9-]+-01-en", eid) or (EP_DIR / f"{eid}.json").exists():
                eid = f"{slot.date().isoformat()}-test-{slot.strftime('%H%M')}-{len(list(EP_DIR.glob(slot.date().isoformat() + '-test-*')))}-01-en"
            ep["episode_id"] = eid
            p = EP_DIR / f"{eid}.json"
            p.write_text(json.dumps(ep, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
            (EP_DIR / "releases" / f"{eid}.json").write_text(json.dumps(rel, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
            return p
    raise SystemExit("La IA no consiguió un episodio válido en %d intentos: %s" % (MAX_TRIES, "; ".join(log)))


# ------------------------------------------------------------------ revisión visual
REVIEW = """You are the visual QA of a cartoon comedy Short before it is published. The image is the contact sheet (frames over time).
Script, scene by scene: {script}
Answer ONLY JSON {{"ok": true|false, "problems": ["..."]}}. ok=false ONLY for things a viewer would see as broken:
- broken or missing 3D: black or empty areas, holes in walls or floor, big objects floating in the air or passing through walls/each other;
- the main character missing from a frame where the script needs him;
- two OVERLAY captions/headlines drawn on top of EACH OTHER so they cannot be read, or an overlay caption cut off by the frame edge;
- a place that clearly contradicts its sentence (e.g. a beach when the sentence is in an office).
- the MAIN EVENT of a scene clearly missing: a ceremony or encounter that needs people or a place that are not there at all (e.g. "you get
  married" with no priest/partner/altar, "cops arrest you" with no police, "the judge" with no judge). Only the main event, not every verb;
  never for slang or figurative wording ("ate the door" = crashed into it); never when the character and the main object or place of the
  sentence are on screen (a cartoon shorthand of the action is fine).
NOT problems (never fail for these): the big headline at the top sitting over signs, screens or objects of the 3D set (that is the normal
style); headlines and captions are short summaries, so they do not repeat every word of the script; a caption mid-animation (fading or
sliding in); stylized cartoon arms, hands and legs; minor style taste. (Earlier checks of 14-12-2026 failed good videos for these.)"""


def review(ep_id: str, contact: Path) -> tuple[bool, list[str]]:
    from . import free_ai
    ep = json.loads((EP_DIR / f"{ep_id}.json").read_text(encoding="utf-8"))
    script = [(s.get("id"), s.get("narration")) for s in ep.get("scenes") or []]
    txt, model, _ = free_ai.preguntar(REVIEW.format(script=json.dumps(script, ensure_ascii=False)), imagenes=[contact.read_bytes()], timeout=200)
    r = _parse(txt)
    problems = r.get("problems")
    if type(r.get("ok")) is not bool or not isinstance(problems, list) or not all(isinstance(x, str) for x in problems):
        raise ValueError("respuesta visual incompleta o sin veredicto booleano")
    return r["ok"] and not problems, problems + [f"(revisado por {model})"]


# ------------------------------------------------------------------ Buffer: sitio libre (plan gratis)
def _buffer(query: str, key: str) -> dict:
    req = urllib.request.Request("https://api.buffer.com", data=json.dumps({"query": query}).encode(), method="POST",
                                 headers={"Authorization": "Bearer " + key, "Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=30) as r:
        out = json.load(r)
    if out.get("errors"):
        raise RuntimeError("Buffer: " + "; ".join(str(e.get("message")) for e in out["errors"]))
    return out.get("data") or {}


def buffer_scheduled(key: str) -> int:
    """Publicaciones programadas ahora mismo en el Buffer del canal (todas sus organizaciones). Solo lectura."""
    n = 0
    orgs = (_buffer("query { account { organizations { id } } }", key).get("account") or {}).get("organizations")
    if not isinstance(orgs, list) or not orgs:
        raise ValueError("Buffer no devolvió las organizaciones")
    for org in orgs:
        q = ('query { posts(input: { organizationId: %s, filter: { status: [scheduled] } }%s) '
             '{ edges { node { id } } } }')
        try:
            data = _buffer(q % (json.dumps(str(org["id"])), ", first: 100"), key)
        except RuntimeError:   # por si la API no acepta «first»: la página por defecto basta para saber si hay sitio
            data = _buffer(q % (json.dumps(str(org["id"])), ""), key)
        edges = (data.get("posts") or {}).get("edges")
        if not isinstance(edges, list):
            raise ValueError("Buffer no devolvió las publicaciones programadas")
        n += len(edges)
    return n


def registry_scheduled(now: datetime | None = None) -> int:
    """Publicaciones de Buffer que siguen pendientes de salir, contadas desde NUESTRO registro (`_produced.json`), sin preguntar a Buffer
    (21-12-2026, Luis: «Buffer solo para subir los vídeos»: cada cuenta de cada pasada gastaba cupo de la API y lo agotó).
    Cuenta una por red (YouTube directo no ocupa sitio en Buffer) de cada episodio «scheduled» cuya hora aún no llegó."""
    now = (now or datetime.now(timezone.utc)).astimezone(timezone.utc)
    prod = json.loads((EP_DIR / "_produced.json").read_text(encoding="utf-8")).get("episodes") or []
    n = 0
    for e in prod:
        pub = e.get("published") if isinstance(e.get("published"), dict) else {}
        if e.get("status") != "scheduled" or not pub.get("networks"):
            continue
        due = pub.get("due_at") or e.get("scheduled_at")
        try:
            t = datetime.fromisoformat(str(due).replace("Z", "+00:00"))
        except ValueError:
            continue
        if t.tzinfo is None:
            t = t.replace(tzinfo=MADRID)
        if t.astimezone(timezone.utc) < now:
            continue   # su hora ya pasó: ya no ocupa sitio
        n += sum(1 for net in pub["networks"] if not (net == "youtube" and pub.get("youtube_via") == "direct"))
    return n


def wait_room(slot: datetime, need: int = 2, key: str | None = None, poll: int = 300) -> tuple[bool, str]:
    """Espera (como mucho hasta que el hueco caduque) a que el Buffer gratis tenga sitio para la prueba y la reserva."""
    key = (key or os.environ.get("BUFFER_API_KEY", "")).strip()   # el secreto puede traer un salto de línea al final
    limit = int(((channel().get("humor") or {}).get("buffer_limit")) or BUFFER_LIMIT)
    if not key:
        return False, "falta el secreto BUFFER_API_KEY"
    while True:
        try:
            n = registry_scheduled()
        except Exception as e:   # noqa: BLE001  (sin poder contar no se programa: el límite manda)
            return False, f"no se pudo contar lo programado: {e}"
        if n + need + BUFFER_RESERVE <= limit:
            return True, f"Buffer: {n} programadas + {need} de la prueba (límite {limit}, reserva {BUFFER_RESERVE})"
        if datetime.now(MADRID) + timedelta(seconds=poll) > slot + LATE:
            return False, f"Buffer lleno ({n} programadas de {limit}) hasta que caducó el hueco"
        print(f"Buffer: {n} programadas; espero sitio…", flush=True)
        _time.sleep(poll)


def _auto_produce():
    spec = importlib.util.spec_from_file_location("auto_produce", ROOT / "publisher" / "auto_produce.py")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def gate(ep_id: str, manifest: Path, contact: Path, slot: datetime) -> dict:
    """QA técnico de siempre → revisión visual → sitio en Buffer → minutos y modo. Cualquier fallo: no se publica."""
    m = json.loads(manifest.read_text()) if manifest.exists() and manifest.stat().st_size else {}
    ok, msg = _auto_produce().gate(m)
    if not ok:
        return {"ok": False, "msg": msg}
    if not contact.exists() or not contact.stat().st_size:
        return {"ok": False, "msg": "falta la hoja de contacto: sin revisión visual no se publica"}
    try:
        vok, probs = review(ep_id, contact)
    except Exception as e:   # noqa: BLE001
        return {"ok": False, "msg": f"revisión visual sin respuesta: {e}"}
    if not vok:
        return {"ok": False, "msg": "revisión visual: " + " · ".join(probs)}
    rok, rmsg = wait_room(slot)
    if not rok:
        return {"ok": False, "msg": rmsg}
    mins, mode = timing(slot)
    return {"ok": True, "msg": f"{msg}; revisión visual OK; {rmsg}", "minutes": mins, "mode": mode}


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser()
    sub = ap.add_subparsers(dest="cmd", required=True)
    s = sub.add_parser("slots"); s.add_argument("day", nargs="?")
    sub.add_parser("due")
    sub.add_parser("idea")
    w = sub.add_parser("write"); w.add_argument("slot")
    sub.add_parser("queue")
    sub.add_parser("next")
    qc = sub.add_parser("queue-check"); qc.add_argument("file"); qc.add_argument("--out")
    r = sub.add_parser("review"); r.add_argument("episode"); r.add_argument("contact")
    fl = sub.add_parser("fail"); fl.add_argument("slot"); fl.add_argument("episode"); fl.add_argument("why")
    g = sub.add_parser("gate"); g.add_argument("episode"); g.add_argument("manifest"); g.add_argument("contact"); g.add_argument("slot")
    a = ap.parse_args(argv)
    out = os.environ.get("GITHUB_OUTPUT")

    def put(**kv):
        line = "".join(f"{k}={str(v).replace(chr(10), ' ')}\n" for k, v in kv.items())
        print(line, end="")
        if out:
            with open(out, "a") as f:
                f.write(line)

    if a.cmd == "slots":
        d = date.fromisoformat(a.day) if a.day else datetime.now(MADRID).date()
        print("pruebas:", ", ".join(f"{x:%H:%M}" for x in slots(d)), "| de verdad:", ", ".join(f"{x:%H:%M}" for x in main_slots(d)))
    elif a.cmd == "due":
        s_ = due() if main_voice_ok() else None
        put(slot=s_.isoformat() if s_ else "", hhmm=f"{s_:%H:%M}" if s_ else "")
    elif a.cmd == "idea":
        print(json.dumps(pick_idea(), ensure_ascii=False, indent=1))
    elif a.cmd == "write":
        slot = datetime.fromisoformat(a.slot)
        if writer() == "claude" and slot.isoformat() in produced_slots():
            # el reloj de GitHub y la tarea que lanza las pruebas pueden pedir el mismo hueco dos veces: no se gasta otro guion de la cola
            print("este hueco ya tiene su episodio de prueba: no se saca otro guion de la cola")
            put(episode="", failed="false", giveup="false", msg="", busy="false")
            return 0
        try:
            p = write(slot)
        except SystemExit as e:   # ronda fallida: se apunta y el siguiente cron lo reintenta (hasta MAX_ROUNDS)
            st = _state()
            n = st.setdefault("rounds", {}).get(slot.isoformat(), 0) + 1
            if str(e.code) == NO_SCRIPT:
                n = MAX_ROUNDS   # repetir no escribe ningún guion: se avisa una vez y el hueco no se vuelve a intentar solo
            st["rounds"][slot.isoformat()] = n
            _save_state(st)
            why = _short_ai_errors(str(e.code))
            put(episode="", failed="true", giveup=str(n >= MAX_ROUNDS).lower(), msg=f"ronda {n}/{MAX_ROUNDS}: {why[:400]}",
                busy=str(_ai_busy(str(e.code))).lower())
            return 0
        put(episode=p.relative_to(ROOT).as_posix(), failed="false", giveup="false", msg="")
    elif a.cmd == "next":
        s_ = next_slot() if main_voice_ok() else None
        put(slot=s_.isoformat() if s_ else "", hhmm=f"{s_:%H:%M}" if s_ else "")
    elif a.cmd == "queue":
        q = queue()
        print(f"{len(q)} guiones de Claude en cola" + (":" if q else ""), *[f"  {f.name}" for f in q], sep="\n")
        put(queued=len(q))
    elif a.cmd == "queue-check":
        d = datetime.now(MADRID).date()
        nxt = next((s_ for s_ in slots(d) + slots(d + timedelta(days=1)) if s_ > datetime.now(MADRID)), slots(d + timedelta(days=1))[0])
        try:
            ep, rel, errs = _prepare(json.loads(Path(a.file).read_text(encoding="utf-8")), nxt)
        except (OSError, ValueError, KeyError, TypeError, AttributeError, IndexError) as e:
            ep, errs = {}, [f"JSON no válido: {e}"]
        print("guion de cola:", "OK" if not errs else f"{len(errs)} errores", *errs[:40], sep="\n  ")
        if a.out and ep:
            Path(a.out).write_text(json.dumps(ep, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
        return 1 if errs else 0
    elif a.cmd == "review":
        ok, probs = review(a.episode, Path(a.contact))
        print("revisión visual:", "OK" if ok else "NO", *probs, sep="\n  ")
        put(ok=str(ok).lower(), msg=" · ".join(probs)[:400])
        return 0 if ok else 1
    elif a.cmd == "fail":
        r_ = fail(datetime.fromisoformat(a.slot), a.episode, a.why)
        put(action=r_["action"], giveup=str(r_["giveup"]).lower())
    elif a.cmd == "gate":
        res = gate(a.episode, Path(a.manifest), Path(a.contact), datetime.fromisoformat(a.slot))
        print("puerta:", "OK" if res["ok"] else "NO", res["msg"])
        put(ok=str(res["ok"]).lower(), msg=res["msg"][:500], minutes=res.get("minutes", 0), mode=res.get("mode", ""))
    return 0


if __name__ == "__main__":
    sys.exit(main())
