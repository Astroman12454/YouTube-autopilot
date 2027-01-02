"""CADA SITIO SUENA A LO QUE ES (25-12-2026, Luis: «mejorar la parte de audio, música, sonidos y todo eso»). Hasta hoy todos los sitios de los vídeos de humor —el salón, la
oficina, el supermercado— llevaban el mismo fondo: viento. Aquí cada uno lleva su ambiente (murmullo de gente, tráfico, pájaros, nevera, teclados…) y, de vez en cuando, algo
suyo: un teléfono, una taza, un coche que pasa, una tos. Sale solo del nombre y la descripción del sitio, de la hora y del tiempo; nadie tiene que pedirlo.
Muy por debajo de la voz: se nota cuando falta. `"ambience": false` en el episodio o en el beat lo calla. El eco de cada sitio (tercer dato de `R`) lo usa la voz de los personajes (mixdown.py)."""
from __future__ import annotations

import functools
import json
import re
import subprocess
from pathlib import Path

import numpy as np

SR = 48000
DIR = Path(__file__).resolve().parent.parent / "sfx_lib" / "amb"
PLACES = Path(__file__).resolve().parent.parent / "render" / "src" / "kit_places.json"

# Volumen de cada capa: media (RMS) en dB de los bucles, medida en lo que da el altavoz de un móvil (de 300 Hz para arriba), y pico de lo suelto; con la voz a −16 LUFS.
# Juzgado a ciegas por el oído de Gemini (oido.py --places, --loose): un fondo que solo es ruido suave se oye como el mar o un avión. Lo que dice dónde estás son las COSAS: por eso los lechos van bajos y lo
# suelto, a menudo. «~» detrás del nombre = lejos (sin brillo y con eco).
R = {   # tipo: (capas seguidas, cosas sueltas [(sonidos, cada cuánto mín-máx, pico)], eco)
    "space": ([("hum", -46)], [(("blip",), 1.6, 3.2, -30)], "none"),
    "plane": ([("plane", -37)], [(("chime",), 6, 12, -28), (("cough1", "cough2"), 7, 14, -32), (("baby2~",), 11, 20, -34)], "none"),
    "car": ([("car", -43)], [(("honk3~", "moto~"), 6, 13, -36)], "none"),
    "subway": ([("metro", -41), ("wallafar", -46)], [(("train3", "metropass"), 7, 12, -28), (("chime",), 6, 12, -31)], "hard"),
    "station": ([("platform", -46), ("walla", -43)], [(("chime",), 6, 12, -27), (("train3", "train"), 9, 16, -27), (("walk1",), 5, 10, -33)], "hall"),
    "club": ([("walla", -39)], [(("laugh1~", "laugh3~", "clap~", "laugh2~"), 3, 7, -30), (("glass1", "glass2"), 2.4, 6, -33)], "hard"),
    "concert": ([("wallabig", -36)], [(("clap", "cheer~"), 5, 10, -29)], "slap"),
    "stadium": ([("wallabig", -36)], [(("clap", "cheer~"), 5, 10, -29)], "slap"),
    "casino": ([("walla", -41)], [(("slots",), 1.4, 3.2, -28), (("chips1", "chips2", "chips3", "shuffle", "dice"), 1.6, 3.8, -29), (("coins",), 5, 10, -30)], "small"),
    "arcade": ([("walla", -44)], [(("arcade",), 1.0, 2.6, -29)], "small"),
    "eatery": ([("wallabar", -37)], [(("plate1", "glass1", "plate2", "plate3", "glass2", "pot1"), 0.9, 2.4, -27), (("laugh1~", "laugh3~"), 8, 15, -34), (("pour",), 9, 16, -31)], "small"),
    "kitchen": ([("fridge", -52), ("tick", -41)], [(("pot1", "plate2", "glass3", "pot2"), 4, 9, -34), (("drops",), 8, 15, -34), (("dog2~", "moto~"), 9, 17, -40)], "small"),
    "office": ([("wallafar", -48)], [(("typing1", "typing2", "typing3"), 0.9, 2.4, -28), (("ring~",), 5, 11, -33), (("flip1", "flip2", "bookput", "shut1~"), 2.6, 6, -32)], "small"),
    "waiting": ([("walla", -44)], [(("ding",), 4, 8, -28), (("cough1", "cough2"), 5, 10, -30), (("flip1", "flip3", "typing2", "bookput"), 2.5, 6, -31), (("baby2~",), 13, 24, -36), (("ring~",), 9, 16, -33)], "hall"),
    "school": ([("wallakids", -45)], [(("flip1", "flip2", "bookput", "flip3"), 1.8, 4.4, -31), (("cough1", "cough2"), 6, 12, -31), (("walk2~",), 8, 15, -33)], "small"),
    "hospital": ([("wallafar", -50)], [(("monitor",), 1.0, 1.0, -34), (("chime",), 9, 16, -31), (("walk1~", "flip2", "cough2"), 4, 9, -33)], "hall"),
    "court": ([("wallafar", -46)], [(("cough1", "cough2"), 3.5, 7, -28), (("flip1", "flip2", "bookput"), 2.6, 6, -31), (("walk2~",), 9, 17, -33)], "hall"),
    "church": ([("wallafar", -54)], [(("cough1", "cough2"), 4, 8, -28), (("walk2",), 6, 12, -32), (("bell2~", "bell3~", "bell4~"), 7, 13, -31)], "church"),
    "hall": ([("walla", -46)], [(("cough2", "cough1"), 7, 13, -31), (("walk2", "walk1"), 4, 9, -32)], "hall"),
    "gym": ([("wallafar", -50)], [(("iron1", "iron2", "iron3"), 1.4, 3.2, -26), (("breath1", "breath2"), 3, 6.5, -32), (("run1",), 4, 9, -32)], "hard"),
    "laundry": ([("washer", -37)], [(("drops~",), 8, 15, -36)], "tile"),
    "store": ([("walla", -43), ("shop", -48)], [(("beep", "beep", "beep"), 1.8, 4.6, -31), (("chime",), 9, 16, -30), (("cough2", "baby2~"), 10, 18, -34), (("walk1",), 5, 10, -34)], "hall"),
    "airport": ([("wallabig", -42)], [(("chime",), 5, 10, -26), (("cough1", "baby2~"), 8, 14, -33), (("walk1",), 4, 8, -32)], "hall"),
    "jail": ([("room", -56)], [(("iron2~", "latch", "shut2~", "iron1~"), 2.4, 5.5, -29), (("walk1",), 5, 10, -31), (("drops~",), 6, 12, -33)], "hard"),
    "workshop": ([("room", -58)], [(("iron3", "tin1", "iron2~"), 1.8, 4.6, -31), (("saw1", "saw2"), 6, 11, -32)], "hard"),
    "site": ([("eng1", -45)], [(("iron3", "iron3", "tin1", "iron2"), 0.8, 2.2, -28), (("saw1~", "saw2~"), 7, 13, -32), (("backup",), 8, 14, -34)], "none"),
    "beach": ([("sea2", -38), ("wallakids", -52)], [(("gull",), 2.5, 6, -29)], "none"),
    "ship": ([("sea3", -42), ("wallafar", -48)], [(("shiphorn",), 8, 16, -28), (("gull",), 4, 9, -31)], "none"),
    "lake": ([("lake", -41), ("birds2", -48)], [], "none"),
    "swamp": ([("frogs", -38)], [], "none"),
    "kennel": ([("room", -56)], [(("dog1", "dog5~", "dog2~", "dog6~", "dog4"), 1.3, 3.2, -31), (("latch", "shut2~"), 7, 13, -34)], "hard"),   # 26-12-2026: la perrera sonaba a salón de casa
    "snow": ([("alpine", -44)], [], "none"),
    "desert": ([("canyon", -44)], [], "none"),
    "farm": ([("pasture", -47)], [(("cow1", "hen2", "roost1", "cow2", "hen1", "sheep", "roost2"), 2.2, 5.4, -29)], "none"),
    "forest": ([("birds3", -42), ("birds2", -46)], [], "none"),
    "cave": ([("room", -56)], [(("drops",), 4.2, 6, -29)], "cave"),
    "kids": ([("wallakids", -38), ("birds2", -48)], [(("laugh1~", "dog1~"), 5, 11, -34)], "none"),
    "park": ([("birds3", -44), ("wallakids", -50)], [(("dog1~", "dog6~", "dog4~"), 6, 12, -34)], "none"),
    "fair": ([("wallabar", -39), ("wallakids", -43)], [(("laugh1~", "clap~", "laugh2~", "cheer~"), 3, 7, -30)], "none"),
    "highway": ([("cruise", -46)], [(("moto", "moto", "pass2"), 0.9, 2.2, -26), (("honk3~", "truckhorn~"), 5, 10, -31)], "none"),
    "city": ([("eng1", -48), ("wallafar", -46)], [(("moto",), 2.0, 4.4, -30), (("honk3~", "honk2~", "horn~"), 3.4, 8, -31), (("walk1",), 4, 9, -34), (("sir1~", "sir2~"), 14, 26, -36), (("dog4~",), 12, 22, -38)], "none"),
    "suburb": ([("birds2", -45)], [(("dog1~", "dog5~", "dog2~"), 5, 11, -34), (("moto~",), 8, 16, -35)], "none"),
    "airfield": ([("eng1", -52)], [(("airpl1", "jet"), 4, 8, -25)], "none"),
    "roof": ([("roof", -44)], [(("honk3~", "sir1~", "honk2~"), 5, 11, -36)], "none"),
    "bathroom": ([("room", -58)], [(("drops",), 4.4, 7, -30)], "tile"),
    "studio": ([("wallafar", -46)], [(("cough2",), 8, 14, -33), (("flip1", "flip2"), 6, 12, -33)], "small"),
    "home": ([("room", -57), ("tick", -37)], [(("dog2~", "moto~", "dog5~"), 6, 12, -38)], "none"),
    "room": ([("room", -56)], [], "small"),
}
NIGHT = {   # lo mismo de noche: se va la gente y salen los grillos
    "suburb": ([("crickets", -40)], [(("dog1~", "dog5~", "dog2~"), 6, 12, -34)]), "park": ([("crickets", -39)], [(("dog6~",), 9, 16, -36)]), "forest": ([("crickets", -39)], []), "farm": ([("crickets", -40)], [(("cow1", "dog4~"), 8, 15, -36)]),
    "lake": ([("lake", -41), ("frogs", -43)], []), "city": ([("eng1", -50)], [(("moto", "moto~"), 2.6, 6, -31), (("honk3~", "horn~"), 6, 13, -34), (("sir1~", "sir2~"), 9, 18, -35), (("dog4~",), 8, 15, -36)]), "roof": ([("roof", -44)], [(("dog2~", "sir2~", "honk3~"), 6, 12, -37)]),
    "desert": ([("crickets", -43)], []), "home": ([("crickets", -54), ("tick", -36)], [(("dog2~", "dog5~"), 8, 15, -39)]), "kitchen": ([("fridge", -50), ("crickets", -55), ("tick", -39)], [(("drops",), 6, 12, -33)]), "kids": ([("crickets", -40)], []),
}
IN = [("kennel", r"\bkennels?\b|(animal|dog|pet) shelter|the shelter\b|dog pound"), ("home", r"living ?room|bed ?room|dining room|\bthe den\b|nursery"), ("space", r"spaceship|spacecraft|space station|mission control"), ("plane", r"(air)?plane (cabin|aisle|interior)|cabin of (the|a) plane|airplane|inside the plane|jet cabin"), ("car", r"inside (the|his|her|your|a) ((city|school|party|tour) )?(car|cab|taxi|truck|van|bus|limo)|back ?seat|(car|bus|van|truck) interior|limousine"),
      ("subway", r"subway|metro\b"), ("station", r"train station|bus station|bus terminal"), ("club", r"night ?club|disco\b|dance floor|\bdj\b|\brave\b|club bathroom|bouncer"), ("concert", r"concert|festival|backstage"), ("stadium", r"\barena\b|stadium|basketball|hockey|ice rink|bowling|wrestling"),
      ("casino", r"casino|slot machine"), ("arcade", r"arcade|gamer|streamer|video ?game"), ("court", r"court ?room|\bjudge\b|\bjury\b|\btrial\b"), ("church", r"church|chapel|\baltar\b|funeral|cathedral|\bpews\b"),
      ("hospital", r"hospital|clinic|\ber\b|doctor|dentist|dental|nurse|x-ray|surgery|\bvet\b|orthodont|blood"), ("school", r"class ?room|school|lecture|library|daycare|spelling|art room"), ("gym", r"\bgym\b|crossfit|fitness|locker ?room|boxing|yoga"), ("laundry", r"laundr|dryer|washing machine"),
      ("jail", r"\bjail\b|prison|\bcell\b(?! phone)|police station|precinct|interrogation|line-?up"), ("airport", r"airport|\bterminal\b|boarding|baggage|check-in|\btsa\b|departures"),
      ("eatery", r"restaurant|diner\b|caf[eé]\b|coffee|pizz(eria|a parlor|a place|a shop)|buffet|steak ?house|\bbar\b|\bpub\b|saloon|food court|fast.?food|burger|taco|waffle|bakery|donut|hibachi|bistro|cafeteria|brunch|tavern|ice cream|deli\b"),
      ("waiting", r"waiting room|\bdmv\b|\bbank\b|post office|city hall|tax office|returns? (desk|counter)|customer service|front desk|reception|teller|counter with a number"), ("store", r"supermarket|grocer|\bstore\b|aisle|\bshop\b|\bmall\b|checkout|warehouse|\bmart\b|register|pawn|boutique|showroom|pharmacy|market"),
      ("hall", r"museum|gallery|theat(er|re)|cinema|auditorium|ballroom|\bgala\b|convention|lobby|wedding|reception hall|banquet|hotel(?! room)|stage\b|hallway of"), ("studio", r"studio|talk show|game show|\btv set\b|podcast|newsroom|news desk|broadcast"),
      ("office", r"office|cubicle|board ?room|startup|call center|\bhr\b|meeting|accounting|desks?\b.*(computer|monitor)|job interview|conference|laborator|\blab\b|server"), ("workshop", r"garage|workshop|auto ?shop|factory|hardware|mechanic|storage"), ("cave", r"\bcave\b|tunnel|sewer|cellar|dungeon"),
      ("bathroom", r"bath ?room|toilet|shower|restroom|\bloo\b"), ("kitchen", r"kitchen|fridge|\boven\b|microwave"), ("home", r"living|bed ?room|hallway|\bden\b|couch|sofa|dining|basement|attic|nursery|apartment|\bhome\b|\bhouse\b|closet|stairs|armchair|fireplace|\broom\b")]
OUT = [("airfield", r"airport|runway|airfield|control tower"), ("roof", r"roof ?top|on the roof|\bledge\b"), ("space", r"mission control|(surface of|on) the moon|\bmoon\b.*(lander|flag|dust|crater|earth)|outer space|planet|\borbit|launch ?pad|astronaut"), ("stadium", r"stadium|bleachers|football (field|game)|baseball|speedway|race ?track|rodeo|finish line|marathon|grandstand|\bmatch\b|highschool ?f"), ("concert", r"concert|festival|main stage|mosh"),
       ("site", r"construction|bulldozer|demolition|junk ?yard|\bdump\b|scrap|wreck"), ("ship", r"cruise|\bship\b|\bboat\b|\bdeck\b|yacht|navy"), ("beach", r"beach|sea ?shore|seaside|boardwalk|\bpier\b|\bocean\b|\bsea\b|island|harbor|\bdock\b|jet ?ski"), ("swamp", r"swamp|everglades|alligator|bayou"),
       ("desert", r"desert|sahara|canyon|cactus|dunes|great wall"), ("snow", r"\bice (?:rink|lake|hole|fish\w*|skat\w*|tent|floor|sheet|cave|palace|castle|storm|house)\b|\bicy\b|\bon (?:the )?ice\b|frozen (?:lake|pond|river|sea|tundra|ground|yard|street|field|water)|\bski\b|north pole|igloo|arctic|blizzard|snowy (field|mountain|yard|lake)|snowman"), ("farm", r"\bfarm\b|\bbarn\b|\bcorn\b|\branch|\bcoop\b|\bcows?\b|pumpkin|stable|\bhay\b|tractor|orchard"),
       ("kids", r"playground|school ?yard|kids? party|bouncy|daycare|recess|lemonade"), ("fair", r"\bfair\b|carnival|theme park|amusement|roller ?coaster|\bzoo\b|parade|protest|crowd(ed)?\b|farmers.? market|street market|garage sale|tailgate|wedding|party|times square|audience"),
       ("lake", r"\blake\b|\bpool\b|river|\bpond\b|fishing|water ?park|waterfall|fountain|kayak"), ("highway", r"highway|traffic|freeway|interstate|\bjam\b|\bbridge\b|overpass|toll"), ("forest", r"forest|\bwoods\b|\bcamp|trail\b|mountain|jungle|mushroom|\bhik|cemetery|graveyard|christmas tree lot|tree lot"),
       ("roof", r"roof ?top|on the roof|\bbillboard\b|\btower\b|skyscraper"), ("park", r"\bpark\b|garden|meadow|\bgolf|picnic|\bfield|hills|dog run|pickleball|tennis"), ("suburb", r"drive ?way|\bcook ?out|block party|family reunion|front yard|back ?yard|\byard\b|\blawn\b|porch|suburb|neighbou?rhood|cul-de-sac|front door|mail ?box|\bcurb\b|\bhouses?\b|trailer|trash can"),
       ("city", r"street|downtown|\bcity\b|sidewalk|parking|gas station|drive-?thr|alley|bus ?stop|crosswalk|\btown\b|plaza|taxi|storefront|\bstore\b|skate|\broad\b|square")]
NIGHT_RE = re.compile(r"\b(at night|by night|night|midnight|after dark|moonlit|dawn|dusk)\b")


@functools.lru_cache(maxsize=1)
def _places() -> dict[str, tuple[str, bool]]:
    try:
        return {str(p["name"]): (f'{p["name"]} {p.get("desc", "")}'.lower(), bool(p.get("indoor"))) for p in json.loads(PLACES.read_text(encoding="utf-8"))["places"]}
    except (OSError, ValueError, KeyError):
        return {}


@functools.lru_cache(maxsize=2048)
def kind_of(bg: str) -> tuple[str, bool]:
    """(tipo de sitio, si es de noche de por sí)."""
    name = bg.split("_")[1] if "_" in bg else bg
    text, inside = _places().get(name, (name, None))
    if inside is None:   # hecho a mano: no trae descripción, se mira su nombre
        from .validate import _toon_base, indoor_sets
        inside = _toon_base(bg) in indoor_sets()
        text = re.sub(r"(room|store|house|street|yard|office|kitchen|court|airport|plane|gym|club|bar|park|desert|farm|beach|garage|museum|subway|lot)", r" \1 ", name)
    text = re.sub(r"parking lot|parking", "parking", text)
    for k, rx in (IN if inside else OUT):
        if re.search(rx, text):
            return k, bool(NIGHT_RE.search(text))
    return ("?in" if inside else "?out"), bool(NIGHT_RE.search(text))   # no se sabe: suena como el plano de al lado (`_runs`)


# ------------------------------------------------------------------ sonidos
def _t(d: float) -> np.ndarray:
    return np.arange(int(d * SR)) / SR


def _tone(parts, d: float, dec: float, at: float = 0.002) -> np.ndarray:
    t = _t(d); return sum(a * np.sin(2 * np.pi * f * t) for f, a in parts) * np.exp(-dec * t) * np.minimum(1, t / at)


def _seq(*items) -> np.ndarray:
    n = max(int(a * SR) + len(x) for a, x in items); y = np.zeros(n)
    for a, x in items:
        i = int(a * SR); y[i:i + len(x)] += x
    return y


def _made(name: str, r: np.random.Generator) -> np.ndarray | None:
    """Lo que en la vida real ya es un pitido o un timbre, hecho aquí."""
    if name == "beep": return _tone([(2640 + r.uniform(-60, 60), 1), (5280, 0.2)], 0.11, 6)
    if name == "monitor": return _tone([(980, 1), (1960, 0.25)], 0.12, 8)
    if name == "chime": return _seq((0, _tone([(784, 1), (1568, 0.3)], 1.4, 3.2)), (0.42, _tone([(622, 1), (1244, 0.3)], 1.7, 2.6)))
    if name == "ding": return _tone([(1318, 1), (2640, 0.4), (3960, 0.15)], 1.0, 5)
    if name == "ring":
        t = _t(0.9); x = (np.sin(2 * np.pi * 880 * t) + np.sin(2 * np.pi * 1108 * t)) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 13 * t))) * np.minimum(1, np.minimum(t, 0.9 - t) / 0.02); return _seq((0, x), (1.5, x * 0.9))
    if name == "knife": f = r.uniform(3100, 4300); return _seq((0, _tone([(f, 1), (f * 1.71, 0.7), (f * 2.4, 0.3)], 0.22, 26)), (r.uniform(0.07, 0.16), _tone([(f * 1.12, 0.8), (f * 1.9, 0.5)], 0.2, 30)))
    if name == "plate": f = r.uniform(1500, 2100); return _tone([(f, 1), (f * 2.32, 0.6), (f * 3.9, 0.35), (f * 5.6, 0.15)], 0.4, 14)
    if name == "drip": f = r.uniform(900, 1500); t = _t(0.16); return np.sin(2 * np.pi * np.cumsum(f * (1 + 1.4 * t / 0.16)) / SR) * np.exp(-30 * t) * np.minimum(1, t / 0.002)
    if name == "puff": n = int(0.42 * SR); return _noise(n, 500, 2400, int(r.integers(1, 9999))) * np.sin(np.pi * np.arange(n) / n) ** 1.5
    if name == "shiphorn":
        t = _t(1.9); g = np.minimum(1, np.minimum(t / 0.12, (1.9 - t) / 0.4)); return sum(a * np.sin(2 * np.pi * f * h * t + h) / h ** 0.7 for f, a in ((116, 1), (174.5, 0.7)) for h in range(1, 9)) * g
    if name == "backup": return _seq(*[(i * 0.95, _tone([(1000, 1), (2000, 0.3), (3000, 0.2)], 0.45, 0.6, 0.01)) for i in range(4)])
    if name == "jet":   # un avión que pasa: sube, baja de tono y se va
        t = _t(3.8); x = _noise(len(t), 180, 1600, int(r.integers(1, 9999))) + 0.35 * np.sin(2 * np.pi * np.cumsum(1500 - 420 / (1 + np.exp(-(t - 1.9) * 3))) / SR); return x * np.exp(-((t - 1.9) / 0.85) ** 2)
    if name == "coin": return _seq(*[(k * r.uniform(0.05, 0.09), _tone([(r.uniform(4200, 6400), 1), (r.uniform(7000, 9000), 0.5)], 0.18, 30)) for k in range(5)])
    if name == "blip": f = r.choice([660, 880, 990, 1320]); return _seq((0, _tone([(f, 1)], 0.09, 10)), (0.12, _tone([(f * 1.5, 1)], 0.09, 10)))
    if name in ("slots", "arcade"):
        base = r.choice([523, 587, 659]); sc = [0, 4, 7, 12, 16, 12, 7, 12] if name == "slots" else list(r.permutation([0, 3, 5, 7, 10, 12]))
        def q(f): t = _t(0.085); return np.sign(np.sin(2 * np.pi * f * t)) * np.exp(-9 * t) * 0.6 if name == "arcade" else np.sin(2 * np.pi * f * t) * np.exp(-11 * t)
        return _seq(*[(k * 0.085, q(base * 2 ** (s / 12) * (2 if name == "slots" else 1))) for k, s in enumerate(sc)])
    return None


OLD = {"shore": "shore", "crickets": "crickets", "gull": "gulls", "dog": "bark", **{n: n for n in ("horn", "birds", "robin", "laughs", "siren", "hammer", "cheer", "bells", "creak", "tick")}}   # de la biblioteca de siempre


@functools.lru_cache(maxsize=96)
def _file(name: str) -> np.ndarray | None:
    """Bucle o toma de `sfx_lib/amb` (n, 2), o de la biblioteca de siempre."""
    if name.endswith("~"):   # lejos: sin graves ni brillo y con el eco de la calle
        from .mixdown import band, tail
        x = _file(name[:-1])
        if x is None:
            x = _made(name[:-1], np.random.default_rng(len(name))); x = None if x is None else np.stack([x, x], 1)
        if x is None: return None
        x = band(np.vstack([x, np.zeros((SR // 2, 2))]), 260, 1700); x = x + tail("slap", x) * 4 + tail("hall", x) * 3; return x / max(1e-9, np.abs(x).max()) * 0.8
    f = DIR / f"{name}.ogg"
    if not f.exists():
        from . import sfx_lib
        old = OLD.get(name); x = sfx_lib.take(old, 1) if old else None
        if x is None:
            return None
        x = np.asarray(x, float)[: 9 * SR]; x = x / max(1e-9, np.abs(x).max()) * 0.8 if name not in ("shore", "crickets") else x * 10 ** (-26 / 20) / max(1e-9, float(np.sqrt(np.mean(x ** 2)))); return np.stack([x, x], 1)
    try:
        raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", str(f), "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"], check=True, capture_output=True, timeout=60).stdout
    except (OSError, subprocess.SubprocessError):
        return None
    return np.frombuffer(raw, np.float32).astype(float).reshape(-1, 2)


def _noise(n: int, lo: float, hi: float, seed: int) -> np.ndarray:
    m = min(n, 12 * SR); X = np.fft.rfft(np.random.default_rng(seed).standard_normal(m)); f = np.fft.rfftfreq(m, 1 / SR); x = np.fft.irfft(X / (1 + (lo / np.maximum(f, 1)) ** 4) / (1 + (f / hi) ** 2), m); return np.resize(x, n)


def _weave(f: np.ndarray, n: int, seed: int) -> np.ndarray:
    """`n` muestras de un bucle sin que se note que da vueltas: trozos al azar, cada uno fundido con el siguiente (con el bucle a pelo, Gemini oía «un latido muy repetitivo»)."""
    r = np.random.default_rng(seed)
    if len(f) >= n + SR // 2:
        a = int(r.integers(0, len(f) - n)); return f[a:a + n]
    X = int(min(0.4 * SR, len(f) // 5)); out = np.zeros((n + len(f), f.shape[1])); at = 0; up = np.sqrt(np.linspace(0, 1, X))[:, None]
    while at < n:
        m = int(len(f) * r.uniform(0.62, 0.98)); a = int(r.integers(0, len(f) - m + 1)); q = f[a:a + m].copy(); q[-X:] *= up[::-1]
        if at: q[:X] *= up
        out[at:at + m] += q; at += m - X
    return out[:n]


def _bed(name: str, n: int, seed: int) -> np.ndarray | None:
    """`n` muestras de una capa, a −26 dB de media. Las grabaciones son mono: dos trozos distintos, uno al centro y otro abierto, hacen el ancho."""
    if name == "tick":   # el reloj de pared: su número es el pico
        f = _file("clock1"); return None if f is None else np.take(f, np.arange(n), axis=0, mode="wrap") * 10 ** (-26 / 20) / max(1e-9, np.abs(f).max())
    if name == "room": x = np.stack([_noise(n, 220, 700, seed + k) for k in range(2)], 1)   # casi nada: el aire de un cuarto
    elif name == "fridge":
        t = np.arange(n) / SR; x = sum(a * np.sin(2 * np.pi * f * t + p) for f, a, p in ((120, 1, 0), (180, 0.3, 1), (240, 0.8, 2), (360, 0.5, 0.5), (480, 0.35, 1.4), (720, 0.12, 0.3))) * (1 + 0.08 * np.sin(2 * np.pi * 0.9 * t)) + 0.25 * _noise(n, 200, 900, seed); x = np.stack([x, x], 1)
    elif name == "hum":
        t = np.arange(n) / SR; x = np.stack([sum(np.sin(2 * np.pi * f * (1 + d) * t) / (k + 1) for k, f in enumerate((110, 165, 220, 330))) * (1 + 0.3 * np.sin(2 * np.pi * 0.21 * t)) for d in (-0.002, 0.002)], 1)
    elif name == "traffic":   # motores que pasan a lo lejos, cada uno con su nota (con ruido solo, sonaba a playa)
        r = np.random.default_rng(seed + 77); x = np.stack([0.5 * _noise(n, 90, 260, seed + k) for k in range(2)], 1); at = -2.0
        while at < n / SR:
            d = r.uniform(3, 6); m = int(d * SR); q = np.arange(m) / SR; f0 = r.uniform(42, 74) * (1.04 - 0.08 / (1 + np.exp(-(q - d / 2) * 4))); ph = 2 * np.pi * np.cumsum(f0) / SR; y = sum(np.sin(h * ph + h) / h ** 0.65 for h in range(1, 15)) * np.exp(-((q - d / 2) / (d / 5)) ** 2) * r.uniform(0.4, 1); a = int(at * SR); u, w = max(0, a), min(n, a + m); pan = r.uniform(0.2, 0.8)
            if w > u: x[u:w] += y[u - a:w - a, None] * np.array([1 - pan, pan])
            at += r.uniform(0.7, 1.9)
    else:
        f = _file(name)
        if f is None or len(f) < SR // 2:
            return None
        if name == "car":   # por dentro: el motor, sordo
            from .mixdown import band
            f = band(f, 60, 620)
        if name in ("washer", "washer2", "crickets"): a, b = (np.take(f, np.arange(int(o * len(f)), int(o * len(f)) + n), axis=0, mode="wrap") for o in ((seed * 0.37) % 1, (seed * 0.37 + 0.47) % 1))   # estos sí llevan compás
        else: a, b = _weave(f, n, seed), _weave(f, n, seed + 991)
        wide = np.abs(f[:, 0] - f[:, 1]).max() > 1e-4
        x = a if wide else np.stack([0.85 * a[:, 0] + 0.5 * b[:, 0], 0.85 * a[:, 0] - 0.5 * b[:, 0]], 1)
    X = np.fft.rfft(x, axis=0); f = np.fft.rfftfreq(len(x), 1 / SR)[:, None]; X /= (1 + (110 / np.maximum(f, 1)) ** 4) ** 0.5; x = np.fft.irfft(X, len(x), axis=0); heard = np.fft.irfft(X * (f > 300) * (f < 9000), len(x), axis=0)
    return x * (10 ** (-26 / 20) / max(1e-9, float(np.sqrt(np.mean(heard ** 2))), 0.35 * float(np.sqrt(np.mean(x ** 2)))))


def _runs(scenes: list[dict], fps: int, dur: float) -> list[dict]:
    """Los tramos del vídeo que pasan en el mismo sitio y a la misma hora."""
    out: list[dict] = []
    for si, s in enumerate(scenes):
        v = s.get("visual") or {}
        beats = v.get("beats") or [{}]
        a = s["start"] / fps; z = a + s["frames"] / fps
        for k, b in enumerate(beats):
            bg = str(b.get("bg") or v.get("bg") or ""); t0 = a + float(b.get("at", 0.0)) if k else a; t1 = a + float(beats[k + 1].get("at", 0.0)) if k + 1 < len(beats) else z
            if not bg.startswith("toon_") or t1 <= t0:
                continue
            kind, dark = kind_of(bg); kind = "?in" if kind[0] != "?" and re.search(r"close-?up", _places().get(bg.split("_")[1], ("",))[0]) else kind; night = b.get("time_of_day") == "night" or dark and b.get("time_of_day") != "day"; wet = b.get("weather") in ("rain", "storm"); mute = b.get("ambience") is False or bool(b.get("mute_set"))
            out.append({"key": (kind, night, wet, mute), "t0": t0, "t1": min(t1, dur), "seed": si * 31 + k * 7 + 1})
    known = [q["key"] for q in out if q["key"][0][0] != "?"]; last = None; fin: list[dict] = []
    for q in out:   # un plano de detalle (o un sitio sin nombre claro) suena como el sitio en el que se estaba
        k = q["key"]
        if k[0][0] == "?":
            near = last or next((x for x in known), None); k = (near[0], near[1], *k[2:]) if near else ("room" if k[0] == "?in" else "suburb", *k[1:])
        else: last = k; known.pop(0)
        if fin and fin[-1]["key"] == k and abs(fin[-1]["t1"] - q["t0"]) < 0.05: fin[-1]["t1"] = q["t1"]
        else: fin.append({**q, "key": k})
    return fin


SUNNY = {"meadow", "pasture", "alpine", "canyon", "birds2", "birds3"}   # con lluvia manda la lluvia
VARY = {"moto", "pass2", "iron1", "iron2", "iron3", "tin1", "plate1", "plate2", "plate3", "glass1", "glass2", "glass3", "laugh1", "laugh2", "laugh3", "walk1", "walk2"}   # con otro tono cada vez


def used() -> set[str]:
    """Todo lo que se pide por su nombre: lo que tiene que haber en `sfx_lib/amb` o salir de la síntesis."""
    return {n.rstrip("~") for beds, spots, *_ in [*R.values(), *NIGHT.values()] for n in [*(b for b, _ in beds), *(m for names, *_ in spots for m in names)]} - {"room", "traffic", "fridge", "hum", "tick"} | {"clock1"}


def build(scenes: list[dict], fps: int, dur: float) -> np.ndarray:
    """La pista de ambiente (n, 2), ya a su volumen definitivo respecto a una voz a −16 LUFS."""
    N = int(dur * SR); buf = np.zeros((N, 2)); F = int(0.09 * SR)
    for q in _runs(scenes, fps, dur):
        kind, night, wet, mute = q["key"]
        if mute:
            continue
        beds, spots, eco = R[kind]
        if night and kind in NIGHT:
            beds, spots = NIGHT[kind]
        a, z = max(0, int(q["t0"] * SR) - F), min(N, int(q["t1"] * SR) + F); n = z - a
        if n < SR // 5:
            continue
        env = np.minimum(1, np.minimum(np.arange(n) + 1, np.arange(n)[::-1] + 1) / (2 * F))[:, None] ** 0.5
        for k, (name, db) in enumerate(beds):
            if wet and name in SUNNY:
                continue
            x = _bed(name, n, q["seed"] + k)
            if x is not None:
                buf[a:z] += x * env * 10 ** ((db + 26) / 20)
        r = np.random.default_rng(q["seed"] * 101 + 7); loose = np.zeros((n, 2))
        for names, lo, hi, db in spots:
            if wet and names[0].rstrip("~")[:3] in ("dog", "gul", "cow", "lau", "cla"):
                continue
            t = q["t0"] + (r.uniform(0.25, 0.8) * lo if hi > lo else 0.15); last = ""
            while t < q["t1"] - 0.25:
                name = str(r.choice([m for m in names if m != last] or list(names))); last = name if len(set(names)) > 1 else ""
                x = _made(name, r); y = np.stack([x, x], 1) if x is not None else _file(name)
                if y is not None and name.rstrip("~") in VARY and len(y): k = float(r.uniform(0.86, 1.14)); m = int(len(y) / k); y = np.stack([np.interp(np.arange(m) * k, np.arange(len(y)), y[:, c]) for c in range(2)], 1)
                if y is not None and len(y):
                    y = y[: int(4.0 * SR)]; e = min(len(y), int(0.05 * SR)); y = y.copy(); y[-e:] *= np.linspace(1, 0, e)[:, None]; p = float(r.uniform(-0.7, 0.7)); g = 10 ** ((db + r.uniform(-3, 1)) / 20) / max(1e-9, np.abs(y).max()); i = int(t * SR); m = min(len(y), z - i)
                    if m > 0:
                        y = y[:m]; y[-min(m, e):] *= np.linspace(1, 0, min(m, e))[:, None]; loose[i - a:i - a + m] += y * g * np.array([min(1, 1 - p), min(1, 1 + p)])
                t += r.uniform(lo, hi) if hi > lo else lo
        if eco != "none":   # la tos y las llaves también rebotan en la iglesia
            from .mixdown import tail
            loose += tail(eco, loose) * 1.6
        buf[a:z] += loose
    return buf
