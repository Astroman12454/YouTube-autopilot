"""QUÉ SABE HACER YA EL MOTOR, para quien escribe un guion (24-12-2026). Hay más de mil cosas hechas —gestos, objetos, vehículos, reacciones, montones,
piezas y sitios— repartidas por varios archivos, y quien escribe solo usa las que recuerda. Aquí se buscan por la palabra que dice la frase:

    python3 -m cutaway.engine.catalogo                    → todo, por apartados
    python3 -m cutaway.engine.catalogo chimney cookies    → solo lo que tiene que ver con esas palabras

Se lee del propio motor cada vez: no hay lista que se quede vieja. `validate` lo usa para decir qué pieza hay cuando algo se narra y no se ve.
"""
from __future__ import annotations

import json
import re
import sys
from functools import lru_cache
from pathlib import Path

SRC = Path(__file__).resolve().parents[1] / "render" / "src"

RIDE_IS = {"car": "conduce su descapotable (con un sitio que se mueva detrás: `scroller`)", "cart": "carrito de la compra", "scooter": "patinete", "bumper": "coche de choque", "golf": "carrito de golf", "truck": "encima de una camioneta (pickup)",
           "bar": "de pie en la barra", "table": "encima de una mesa", "chimney": "atascado en una chimenea hasta la cintura", "jetski": "moto de agua", "trashcan": "metido en un cubo de basura", "clothes": "con toda la ropa puesta, casi redondo", "clothes_big": "con toda la ropa puesta: una bola", "clothes_belt": "la bola de ropa, de pie en la cinta de maletas", "clothes_car": "la bola de ropa embutida en un descapotable (quien conduce, pieza `actor` con near 1.12 e y 0.3)",
           "push_cart": "empuja el carro de la compra, lleno, por el asa (con `pose: walk|run` anda con él)", "push_mower": "corta el césped empujando el cortacésped (mow the lawn)", "push_stroller": "empuja el cochecito, con el bebé asomando",
           "push_barrow": "empuja la carretilla con tierra, la pala y una flor", "push_dolly": "empuja la carretilla de mudanza con tres cajas", "push_bin": "saca el cubo de basura de ruedas (trash can to the curb)"}
TAKE_IS = {"fire_ears": "orejas en llamas (algo picante)", "eyes_pop": "ojos que se salen", "jaw_drop": "mandíbula al suelo", "steam": "humo por las orejas", "heart_eyes": "ojos de corazón", "money_eyes": "ojos de dólar", "flat": "aplastado",
           "soul": "se le sale el alma", "bighead": "cabeza gigante", "frozen": "congelado", "burnt": "chamuscado", "float": "se lo llevan los globos", "angel": "ángel", "devil": "demonio", "tiny": "diminuto", "grow": "gigante"}
# fumado, borracho y de resaca (buzz.py, Tipsy.ts; 28-12-2026)
STATE_IS = (("drunk", "drunk_tipsy_hammered_wasted_plastered", "nariz y mofletes colorados, un ojo a media asta, se tambalea con los pies en el suelo, anda y corre torcido y le da el hipo en las pausas. Sale solo si la frase lo dice («you're so drunk»)"),
            ("stoned", "stoned_high_zaza_edible_gummies", "ojos rojos y enormes que se le cierran, sonrisa de bobo con la lengua fuera; el susto le llega tarde. Sale solo con «on zaza», «high», «edibles»…"),
            ("hungover", "hungover_hangover", "ojeras moradas, todo a media asta. Sale solo con «hangover» o si iba borracho y la frase dice «you wake up»"), ("sober", "sober", "se le ha pasado"))
# palabras del guion que son esa cosa con otro nombre
SAME = {"trash": "trashcan", "garbage": "trashcan", "dumpster": "trashcan", "bin": "trashcan", "pickup": "truck", "jet": "jetski", "sofa": "couch", "couch": "sofa", "present": "gift", "gift": "present", "beer": "can",
        "fridge": "refrigerator", "refrigerator": "fridge", "tv": "television", "television": "tv", "money": "cash", "cash": "money", "cop": "police", "police": "cop", "dollar": "cash", "bucks": "cash", "phone": "smartphone",
        "pancake": "waffle", "soda": "can", "clothes": "laundry", "sock": "laundry", "doughnut": "donut", "tree": "xmas", "gym": "treadmill", "oven": "stove", "stove": "kitchen", "suitcase": "suitcases", "explosion": "boom",
        "explode": "boom", "fart": "stink", "smell": "stink", "stinks": "stink", "lightning": "zap", "electrocuted": "zap", "firework": "fireworks", "sleep": "zzz", "snore": "zzz", "stuck": "chimney", "crowned": "crown", "king": "crown",
        "package": "parcel", "delivery": "parcel", "mail": "letter", "envelope": "letter", "bill": "receipt", "invoice": "receipt", "key": "car", "flower": "bouquet", "rose": "bouquet", "computer": "laptop", "pan": "frying", "skillet": "frying",
        "weight": "dumbbell", "kleenex": "tissue", "resolution": "list", "stuffed": "teddy", "toast": "champagne", "horn": "party", "noisemaker": "party", "citation": "ticket",
        "coat": "jacket", "hoodie": "jacket", "puffer": "jacket", "timer": "stopwatch", "pills": "pill", "medicine": "pill", "aspirin": "pill", "fever": "thermometer", "savings": "piggy", "gas": "nozzle", "goldfish": "fishbowl", "lottery": "scratch", "discount": "coupon", "mop": "bucket"}


def _one(w: str) -> str:
    return w[:-3] + "y" if len(w) > 4 and w.endswith("ies") else w[:-2] if len(w) > 4 and re.search(r"(?:s|x|ch|sh)es$", w) else w[:-1] if len(w) > 3 and w.endswith("s") and not w.endswith("ss") else w


def words(text: str) -> set[str]:
    return {_one(w) for w in re.findall(r"[a-z]{2,}", str(text).lower().replace("_", " "))}


@lru_cache(maxsize=1)
def pieces() -> dict[str, list[str]]:
    """Piezas de los sitios (KitSets.PROPS) y las opciones que entiende cada una."""
    src = (SRC / "KitSets.ts").read_text(encoding="utf-8")
    body = src[src.index("export const PROPS"):]
    found = list(re.finditer(r"^  ([a-z][a-z0-9_]*)\(A, k, x, z, ry, o\)", body, re.M))
    return {m.group(1): sorted(set(re.findall(r"\bo\.([a-zA-Z][a-zA-Z0-9]*)\b", body[m.end():(found[i + 1].start() if i + 1 < len(found) else m.end() + 4000)])) - {"near"})
            for i, m in enumerate(found) if m.group(1) != "gift_note"}   # nombre viejo de `paper`


@lru_cache(maxsize=1)
def hand_props() -> list[str]:
    src = (SRC / "Toon3D.tsx").read_text(encoding="utf-8")
    m = re.search(r"export const COMMON_PROPS = \[(.*?)\]", src, re.S)
    return re.findall(r'"([a-z0-9_]+)"', m.group(1)) if m else []


@lru_cache(maxsize=1)
def any_hand_prop() -> frozenset[str]:
    """Todo lo que alguien puede llevar en la mano: lo común y lo propio de cada uno (la cerveza de Earl, el plato de Rocco, el silbato de Gary, la corona)."""
    src = (SRC / "Toon3D.tsx").read_text(encoding="utf-8"); own = {w for m in re.findall(r"asThings\(\{([^}]*)\}\)", src) for w in re.findall(r"\w+", m)}
    same = re.search(r"SAME_PROP[^=]*= \{(.*?)\}", (SRC / "Body.ts").read_text(encoding="utf-8"), re.S); own |= set(re.findall(r"(\w+): \"", same.group(1))) if same else set()   # los otros nombres de cada uno («package», «mail»)
    return frozenset({*hand_props(), *own, *re.findall(r'prop === "([a-z0-9_]+)"', src), "powerbank", "none"})


# Lo que se hace con cada herramienta (Tools.ts, 26-12-2026)
USE_IS = {"broom": "sweep sweeping broom", "vacuum": "vacuuming the carpet", "snow_shovel": "shovel shoveling snow", "spade": "dig digging hole shovel dirt", "baseball_bat": "swing bat home run", "golf_club": "golf swing tee off", "leaf_blower": "leaf blowing leaves",
          "drill": "drill drilling hole", "dumbbell": "lift weights dumbbell curl", "watering_can": "water watering plants", "sponge": "scrub scrubbing clean wipe window", "plunger": "plunge unclog toilet", "wrench": "fix repair wrench bolt",
          "tv_remote": "change channel remote click", "hand_fan": "fan fanning heat", "fishing_rod": "fishing reel rod", "umbrella": "umbrella rain hold", "toothbrush": "brush teeth", "laptop": "type typing laptop google",
          "controller": "play video games controller gaming"}


@lru_cache(maxsize=1)
def entries() -> list[tuple[str, str, str]]:
    """(apartado, nombre, cómo se pide)."""
    from . import validate as V
    out: list[tuple[str, str, str]] = []
    duo = set(re.findall(r"^  ([a-z_]+): \{ yaw:", (SRC / "Gestures.ts").read_text(encoding="utf-8"), re.M))
    out += [("Gestos (`pose` de la mascota)" if p not in duo else "Gestos a dos (con el otro personaje, o con alguien del sitio)", p, f'"pose": "{p}"') for p in V.POSES_3D]
    out += [("Usar lo que lleva (`\"pose\": \"use\"` con su `prop`)", w.replace(" ", "_"), f'"pose": "use", "prop": "{p}"') for p, w in USE_IS.items()]
    out += [("En la mano (`prop`)", p, f'"prop": "{p}"') for p in hand_props()]
    out += [("El móvil de cerca, vivo (`phone` en el beat)", n, f'"phone": {h}') for n, h in (
        ("phone_text_messages_chat", '{"screen": "chat", "text": "MOM", "msgs": ["WHERE ARE YOU", ">5 MIN AWAY"]} — uno a uno; los suyos con «>»'), ("phone_call", '{"screen": "call", "text": "BOSS"} — suena'),
        ("phone_screen_notification", '{"screen": "text", "text": "LOW BALANCE", "bg": "#e23b30"}'), ("phone_dead_battery", '{"screen": "dead"}'), ("phone_flashlight", '{"screen": "flash"}'))]
    out += [("Cómo va (`state` en la mascota o en la pieza `actor`; dura hasta que la historia diga otra cosa)", n, f'"state": "{k}" — {w}') for k, n, w in STATE_IS]
    out += [("Metido o subido (`ride`)", r, f'"ride": "{r}" — {RIDE_IS.get(r, "")}') for r in V.RIDES]
    out += [("Reacciones de dibujos (`take`)", t, f'"take": "{t}" — {TAKE_IS.get(t, "")}') for t in V.TAKES]
    out += [("Sombreros (`hat`)", h, f'"hat": "{h}"') for h in V.HATS]
    out += [("Efectos del plano (`fx`)", f, f'"fx": "{f}"') for f in V.FX]
    out += [("Caen del cielo (`drop`)", d, f'"drop": "{d}"') for d in sorted(V.DROPS)] + [("Se rompe (`smash`)", d, f'"smash": "{d}"') for d in V.SMASHES]
    out += [("La gente de alrededor (`crowd`, con `:n`)", c, f'"crowd": "{c}:6"') for c in V.CROWD_ACTS] + [("Tiempo (`weather`)", w, f'"weather": "{w}"') for w in sorted(V.WEATHERS)]
    out += [("Escenas montadas (`stage`, con `:paso`)", k, f'"stage": "{k}"' + (f' — pasos: {", ".join(str(s.get("n")) for s in st["steps"])}' if st.get("steps") else "")) for k, st in V.STAGES.items()]
    heaps = re.findall(r"^  ([a-z_]+): \{ size:", (SRC / "Heaps.ts").read_text(encoding="utf-8"), re.M)
    out += [("Montañas de algo (pieza `heap`)", h, f'["heap", x, z, 0, {{"of": "{h}", "w": 4, "h": 3}}]') for h in heaps]
    out += [("Papeles que se leen (pieza `paper`; de cerca con `\"insert\": \"paper\"` en el beat)", says.replace(" ", "_"), f'["paper", 0, 1, 0, {{"of": "{k}", "text": ["WE NEED", "*TO TALK", "- MOM"]}}] en el sitio + "insert": "paper" en el beat')
            for k, says in V.PAPER_IS.items()]
    out += [("Piezas de los sitios (en `props` de kit_places.json)", k, f'["{k}", x, z, giro{", {" + ", ".join(o) + "}" if o else ""}]') for k, o in pieces().items()]
    try:
        out += [("Sitios (`bg`)", "toon_" + str(p["name"]), f'{p.get("desc", "")}') for p in json.loads((SRC / "kit_places.json").read_text(encoding="utf-8"))["places"]]
    except (OSError, ValueError, KeyError):
        pass
    return out


def find(text: str, sites: bool = True) -> list[tuple[str, str, str]]:
    """Lo que el motor ya tiene que ver con esas palabras: por su nombre (y los sitios, también por su descripción)."""
    ws = words(text)
    ws |= {SAME[w] for w in ws if w in SAME}
    ws -= {"in", "on", "of", "the", "and", "you", "your", "with", "for", "to", "it", "he", "she"}
    out = []
    for sec, name, how in entries():
        site = sec.startswith("Sitios")
        if site and not sites:
            continue
        tk = {_one(w) for w in name.replace("toon_", "").split("_")} | ({name.replace("toon_", "")} if site else set()) | (words(how) if site else set())
        if ws & tk or (site and any(w in name for w in ws if len(w) > 4)):
            out.append((sec, name, how))
    return out


def main(argv: list[str]) -> int:
    rows = find(" ".join(argv)) if argv else entries()
    if not rows:
        print("El motor no tiene nada con ese nombre: hay que construirlo (pieza en KitSets.ts, objeto de mano en HandProps.ts, gesto en Gestures.ts).")
        return 0
    last = ""
    for sec, name, how in rows:
        if sec != last:
            print(f"\n## {sec}")
            last = sec
        print(f"- {name}: {how}" if sec.startswith("Sitios") else f"- {how}")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
