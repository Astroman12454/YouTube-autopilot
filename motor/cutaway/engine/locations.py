"""Catálogo de escenarios del estilo investigación (2-12-2026).

Norma de Luis: «en los vídeos de avión siempre es lo mismo: la misma mesa, la misma pantalla… deberíamos tener una base
mucho más amplia para que en los cambios de plano también cambie el fondo», con unos 50 escenarios por formato
(AIRE, MAR, TIERRA, CIUDAD).

- BASES: cada escenario base (constructor 3D en Inv3D.tsx / InvAir.ts / InvSea.ts / InvLand.ts / InvCity.ts / InvCommon.ts),
  con sus familias, los escenarios relacionados que se pueden intercalar y qué cielos y climas admite.
- catalog(): todas las variantes (id «base-n»); cada una cambia paleta, luz, clima, ángulo de cámara y distribución (`lay`).
- assign(): para un episodio, una variante por escenario base. Dos episodios seguidos nunca usan la misma variante de un
  mismo escenario (se elige por el orden del episodio, no por azar).
- plan_locs(): reparte escenarios entre los planos de una escena (el principal y los relacionados alternando), de modo que
  al cambiar de plano también cambie el fondo.
"""
from __future__ import annotations

import json
import zlib
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
EPISODES = ROOT / "episodes"

FAMILIES = ("air", "sea", "land", "city")
ALL_SKIES = ["night", "dusk", "day", "storm"]
OUT = ["none", "rain", "fog", "none", "snow"]          # climas de exterior
IN = ["none", "none", "smoke", "dust"]                  # interiores: como mucho humo o polvo en el aire
WATER = ["none", "rain", "fog", "none"]


def _b(fams, related, skies=ALL_SKIES, weathers=OUT, emergency=True):
    return {"fams": list(fams), "related": list(related), "skies": list(skies), "weathers": list(weathers), "emergency": emergency}


COMMON = ("air", "sea", "land", "city")
BASES: dict[str, dict] = {
    # --- comunes (cuentan para las cuatro familias)
    "desk": _b(COMMON, ["boxlab", "hearing", "reconstruction", "press", "crisis"], weathers=IN),
    "press": _b(COMMON, ["hotelbrief", "hearing", "familyroom", "desk", "crisis"], weathers=["none", "none", "none", "smoke"], emergency=False),
    "crisis": _b(COMMON, ["opscenter", "dispatch", "press", "desk", "hearing"], weathers=IN),
    # --- AIRE
    "cockpit": _b(["air"], ["inflight", "cabin", "atc", "tracon", "cargohold", "threshold", "opscenter"], weathers=["none", "none", "smoke", "none"]),
    "atc": _b(["air"], ["tracon", "towernight", "runway", "inflight", "cockpit", "radarsite", "threshold"], weathers=IN),
    "tracon": _b(["air"], ["atc", "radarsite", "inflight", "cockpit", "opscenter", "towernight"], weathers=IN),
    "cabin": _b(["air"], ["cockpit", "inflight", "cargohold", "evacuation", "terminal", "familyroom"], weathers=["none", "smoke", "none", "smoke"]),
    "inflight": _b(["air"], ["cockpit", "cabin", "atc", "threshold", "crashsite", "searchheli", "oceandebris"], weathers=["none", "rain", "fog", "none"]),
    "runway": _b(["air"], ["evacuation", "firestation", "apron", "towernight", "crashsite", "runwaycheck", "terminal"]),
    "terminal": _b(["air"], ["checkin", "familyroom", "baggagehall", "jetway", "press", "security"], weathers=["none", "rain", "none", "snow"]),
    "crashsite": _b(["air"], ["firestation", "hangar", "reconstruction", "boxlab", "press", "memorial", "hearing"]),
    "hangar": _b(["air"], ["reconstruction", "boxlab", "enginebay", "crashsite", "hearing"], weathers=IN),
    "ditching": _b(["air"], ["inflight", "cockpit", "cabin", "evacuation", "searchship", "atc", "runway"], weathers=WATER),
    # --- MAR
    "bridge": _b(["sea"], ["freighter", "radioroom", "engineroom", "lifeboatdeck", "corridor", "containerdeck", "ocean"], weathers=["none", "none", "smoke", "none"]),
    "freighter": _b(["sea"], ["bridge", "ocean", "radioroom", "containerdeck", "trawlerstorm", "searchheli", "lighthouse"], weathers=WATER),
    "ocean": _b(["sea"], ["freighter", "liferaft", "helo", "seabed", "sinkingstern", "rescueboat", "searchship"], weathers=WATER),
    "seabed": _b(["sea"], ["diveboat", "rovroom", "ocean", "hearing", "desk"], skies=["night"], weathers=["none", "none", "dust", "none"]),
    "engineroom": _b(["sea"], ["corridor", "bridge", "radioroom", "ferrydeck", "muster"], weathers=IN),
    "corridor": _b(["sea"], ["engineroom", "shipcabin", "muster", "lifeboatdeck", "messhall"], weathers=["none", "smoke", "none", "none"]),
    "liferaft": _b(["sea"], ["helo", "ocean", "rescueboat", "island", "beach", "cgstation"], weathers=WATER),
    "helo": _b(["sea", "land"], ["liferaft", "ocean", "port", "crisis"], weathers=WATER),
    "port": _b(["sea"], ["harbormaster", "containerdeck", "tugrescue", "marina", "press", "drydock"]),
    "radioroom": _b(["sea"], ["bridge", "cgstation", "harbormaster", "helo", "crisis"], weathers=IN),
    # --- TIERRA
    "mine": _b(["land"], ["collapsedmine", "minehead", "drillsite", "crisis", "newsroom", "hospital", "fieldhospital", "citymap"], skies=["night"], weathers=["none", "dust", "none", "smoke"]),
    "drillsite": _b(["land"], ["mine", "minehead", "collapsedmine", "crisis", "press", "newsroom", "fieldhospital"]),
    "roadbridge": _b(["land", "city"], ["riverrescue", "overpass", "street", "helo", "press", "citymap"]),
    "rail": _b(["land"], ["traincab", "traincar", "levelcrossing", "signalbox", "trainstation", "fieldhospital", "press"]),
    "dam": _b(["land"], ["floodvillage", "plant", "rooftopwait", "helo", "newsroom", "citymap"]),
    "plant": _b(["land"], ["nuclearext", "reactorhall", "refinery", "crisis", "press", "newsroom"], weathers=IN),
    "refinery": _b(["land", "city"], ["plant", "gasleak", "firestation", "hospital", "press", "newsroom"]),
    "mountain": _b(["land"], ["basecamp", "crevasse", "avalanchevillage", "helo", "mountaincrash", "crisis"], weathers=["none", "snow", "fog", "snow"]),
    "cave": _b(["land"], ["forest", "crisis", "helo", "press", "fieldhospital", "newsroom"], skies=["night"], weathers=["none", "none", "fog", "none"]),
    "forest": _b(["land"], ["searchparty", "wildfire", "mountain", "helo", "junglecrash", "crisis"]),
    # --- CIUDAD
    "street": _b(["city"], ["rubble", "highrise", "erbay", "dispatch", "newsroom", "sinkhole", "ladderrescue"]),
    "rubble": _b(["city"], ["apartmentblock", "street", "erbay", "fieldhospital", "dispatch", "newsroom"]),
    "atrium": _b(["city"], ["mallcollapse", "erbay", "hospital", "courtroom", "newsroom", "dispatch"], weathers=IN),
    "highrise": _b(["city"], ["officefloor", "stairwell", "ladderrescue", "street", "skylinesmoke", "newsroom"]),
    "subway": _b(["city"], ["tickethall", "street", "erbay", "dispatch", "newsroom", "hospital"], weathers=["none", "smoke", "none", "smoke"]),
    "hospital": _b(["city", "land", "sea", "air"], ["erbay", "fieldhospital", "newsroom", "press", "familyroom"], weathers=IN),
    "citymap": _b(["city", "land", "sea"], ["street", "crisis", "newsroom", "press"], weathers=["none"]),
    "courtroom": _b(["city"], ["hearing", "newsroom", "press", "church", "street"], weathers=["none"], emergency=False),
    "newsroom": _b(["city", "land", "sea"], ["press", "dispatch", "street", "courtroom", "skylinesmoke"], weathers=["none"], emergency=False),
}


# Escenarios desde datos (src/scenarios/*.json, ver InvCompose.ts): cada uno es un sitio distinto
SCEN_DIR = ROOT / "cutaway" / "render" / "src" / "scenarios"
_ENV_WX = {"room": IN, "outdoor": OUT, "sea": WATER, "void": ["none"]}
for _f in sorted(SCEN_DIR.glob("*.json")):
    for _s in json.loads(_f.read_text(encoding="utf-8")):
        assert _s["id"] not in BASES, f"escenario repetido: {_s['id']}"
        BASES[_s["id"]] = _b(_s["fams"], _s.get("related", []), weathers=_s.get("weathers") or _ENV_WX[_s["env"]["t"]])
        BASES[_s["id"]]["name"] = _s.get("name", _s["id"])


def bases_for(fam: str) -> list[str]:
    return [b for b, d in BASES.items() if fam in d["fams"]]


def _nvar(base: str) -> int:
    """Variantes por escenario: 4, más las que hagan falta para llegar a 50 en su familia (sin contar los comunes)."""
    return 4   # variantes de aspecto (luz, hora, clima); NO cuentan como escenarios


HUE = [0, 6, -6, 10, -9, 4]      # suave: las variantes no deben teñir la roca de morado (2-12-2026)
LIT = [0, 0.05, -0.05, 0.03, -0.03, 0.06]
ANG = [0, 14, -14, 8, -8, 18]
HGT = [0, 0.35, -0.25, 0.6, -0.15, 0.2]


def variant(base: str, i: int) -> dict:
    d = BASES[base]
    h = zlib.crc32(base.encode()) % 7
    moods = ["neutral", "warm", "cool"]   # sin verdes ni rojos de emergencia al azar (Luis, 2-12-2026: planos que no cuadran)
    return {
        "id": f"{base}-{i + 1}", "base": base,
        "sky": d["skies"][(i + h) % len(d["skies"])],
        "hue": 0 if i == 0 else HUE[i % len(HUE)],
        "lit": 0 if i == 0 else LIT[(i * 3) % len(LIT)],
        "mood": "neutral" if i == 0 else moods[(i + h) % len(moods)],
        "weather": "none" if i == 0 else d["weathers"][i % len(d["weathers"])],
        "ang": ANG[(i * 2 + h) % len(ANG)] if i else 0,
        "hgt": HGT[i % len(HGT)],
        "lay": i % 4,
        "seed": i,
    }


def catalog() -> dict[str, dict]:
    return {v["id"]: v for b in BASES for v in (variant(b, i) for i in range(_nvar(b)))}


def counts() -> dict[str, int]:
    """Escenarios DISTINTOS por formato (sitios, no variantes de color). Norma de Luis: ≥50."""
    return {f: len(bases_for(f)) for f in FAMILIES}


# ------------------------------------------------------------------ episodios
def _ordinal(ep_id: str) -> int:
    """Orden del episodio entre todos los episodios del repo (por nombre de archivo = fecha)."""
    names = sorted(p.stem for p in EPISODES.glob("20*.json"))
    return names.index(ep_id) if ep_id in names else len(names)


def assign(ep_id: str, bases: list[str]) -> dict[str, dict]:
    """Una variante por escenario base para este episodio: el episodio siguiente usa la siguiente variante de cada base."""
    n = _ordinal(ep_id)
    out = {}
    for b in bases:
        if b not in BASES:
            continue
        nv = _nvar(b)
        out[b] = variant(b, (zlib.crc32(b.encode()) + n) % nv)
    return out


def world(scenes_sets: list[str]) -> str:
    votes: dict[str, int] = {}
    for s in scenes_sets:
        fams = BASES.get(s, {}).get("fams", [])
        if len(fams) == 1:
            votes[fams[0]] = votes.get(fams[0], 0) + 1
    return max(votes, key=votes.get) if votes else "air"


def pool(main: str, fam: str, extra: list[str] | None = None, wide: bool = False) -> list[str]:
    """Escenarios que se pueden intercalar con `main`: solo los relacionados con la historia; con `wide`, también el
    resto de la familia (solo si el vídeo no llega a MIN_BACKGROUNDS con los relacionados)."""
    rel = [b for b in (extra if extra is not None else BASES.get(main, {}).get("related", [])) if b in BASES and b != main and (extra is not None or fam in BASES[b]["fams"])]
    if extra is not None or not wide:
        return rel
    # faltan sitios: se añaden los relacionados de los relacionados (siguen siendo de la historia), nunca el resto al azar
    more = [r2 for r in rel for r2 in BASES[r]["related"] if r2 in BASES and r2 != main and r2 not in rel and fam in BASES[r2]["fams"]]
    return rel + list(dict.fromkeys(more))


def plan_locs(shots: list[dict], main: str, candidates: list[str], counter: list[int]) -> None:
    """Pone `base` en cada plano: el principal en los planos pares y uno de los candidatos (rotando por todo el
    episodio con `counter`) en los impares. Así el fondo cambia cada dos planos sin perder el hilo de la escena."""
    for i, s in enumerate(shots):
        if i % 2 == 0 or not candidates:
            s["base"] = main
        else:
            # rota por los relacionados (los 4 primeros) y de vez en cuando por el resto de la familia
            s["base"] = candidates[counter[0] % len(candidates)]
            counter[0] += 1


MIN_BACKGROUNDS = 10     # norma de Luis (2-12-2026): sitios distintos por vídeo
MAX_SAME_RUN = 2         # planos seguidos en el mismo escenario dentro de una escena


def check_props(props: dict) -> list[str]:
    errs = []
    used: set[str] = set()
    for s in props.get("scenes", []):
        v = s.get("visual") or {}
        if v.get("kind") != "inv":
            continue
        run, last = 0, None
        for sh in v.get("shots") or []:
            loc = (sh.get("loc") or {}).get("id")
            if not loc:
                errs.append(f"{s['id']}: plano sin escenario (loc)")
                break
            used.add(loc)
            run = run + 1 if loc == last else 1
            last = loc
            if run > MAX_SAME_RUN and len(v.get("shots")) > 3:
                errs.append(f"{s['id']}: {run} planos seguidos en el mismo escenario (máximo {MAX_SAME_RUN})")
                break
    if any((s.get("visual") or {}).get("kind") == "inv" for s in props.get("scenes", [])) and len(used) < MIN_BACKGROUNDS:
        errs.append(f"solo {len(used)} escenarios distintos en el vídeo (mínimo {MIN_BACKGROUNDS})")
    return errs


if __name__ == "__main__":
    print(json.dumps(counts()))
