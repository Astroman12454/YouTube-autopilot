"""Repaso entero del motor (Luis, 24-12-2026: «mira entero el motor y mejóralo todo lo que puedas»)."""
import json
import re
from pathlib import Path

import pytest

from cutaway.engine import sfx, validate

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "render" / "src"
read = lambda n: (SRC / n).read_text(encoding="utf-8")  # noqa: E731


def test_no_code_swallowed_by_a_comment():
    """Siete líneas llevaban días con el código detrás de un «//» (al unir líneas): 100 salas sin textura en el suelo, el trofeo sin base,
    la bufanda sin cola, la pizarra sin marco…"""
    bad = []
    for f in [*SRC.glob("*.ts"), *SRC.glob("*.tsx")]:
        for i, line in enumerate(f.read_text(encoding="utf-8").split("\n"), 1):
            for m in re.finditer(r"//", line):
                pre = line[:m.start()]
                if pre.endswith(":") or pre.count('"') % 2 or pre.count("`") % 2 or pre.count("'") % 2:
                    continue
                tail = line[m.end():].rstrip()
                if pre.strip() and (re.search(r"[;{}]$", tail) or re.search(r"\w\(.*\);", tail)):
                    bad.append(f"{f.name}:{i}: {tail.strip()[-80:]}")
                break
    assert not bad, bad


def test_places_are_dressed_with_their_own_things():
    """El tema se elegía por trozos de palabra: altavoces de discoteca en el cementerio («gRAVEstones»), palmeras en la sala de fotocopias
    («coPIER»), estanterías de tienda en el juzgado («sMALL claims»), pista de baloncesto en los juzgados («COURTroom»)."""
    dr, art = read("Dressing.ts"), read("Art.ts")
    themes = re.findall(r"\{ keys: /(.*?)/i, props: (\[[^\]]*\]).*?(in: true)? ?\}", dr)
    mislead = [(re.compile(a, re.I), b) for a, b in re.findall(r"\[/((?:[^/\\]|\\.)*)/gi, \"([^\"]*)\"\]", art[art.index("const MISLEAD"):art.index("export const plainWords")])]
    assert len(themes) > 30 and len(mislead) >= 12
    places = {p["name"]: p for p in json.loads(read("kit_places.json"))["places"]}

    def props(name):
        p = places[name]
        t = f"{p['name']} {p['desc']}"
        for a, b in mislead:
            t = a.sub(b, t)
        return next((pr for k, pr, ind in themes if (p.get("indoor") or not ind) and re.search(k, t, re.I)), "")

    assert "speaker" not in props("cemetery") and "umbrella" not in props("copyhq") and "store_shelf" not in props("courtclerk")
    assert "dumpster" not in props("drinkcart") and "hydrant" not in props("bowlalley") and "stall" not in props("kidroom")
    assert "road_case" not in props("yogastudio") and "stool" not in props("police") and "gravestone" in props("cemetery")
    surf = dr[dr.index("export function surfaceOf("):dr.index("export function foreGround(")]
    assert "/court|" not in surf and 'return "moon"' in surf


def test_every_screen_shows_something():
    """Las pantallas gigantes sin texto eran un rectángulo blanco encendido (Super Bowl, bolsa, control de la misión…)."""
    ss, kit = read("ScreenShows.ts"), read("KitSets.ts")
    for show in ("sport", "space", "chart", "concert", "slide", "bingo", "startup", "dating", "news", "quiz", "cartoon", "game", "desk", "slots"):
        assert re.search(rf"^  {show}\(c: Ctx, H: number, t: number", ss, re.M) or re.search(rf"[ ,]{show}: (match|orbit|gig|swipes|newsdesk|chase),", ss), show   # seis, en ShowToons.ts (1-1-2027)
    assert "if (!o.movie && !o.text) onScreen(" in kit and kit.count("onScreen(") >= 6


def test_footsteps_and_falls_sound_when_they_are_seen():
    ga, ge = read("Gait.ts"), read("Gestures.ts")
    walk, run = map(float, re.search(r"WALK_K = ([\d.]+), RUN_K = ([\d.]+)", ga).groups())
    assert (walk, run) == (sfx.STEP_K["walk"], sfx.STEP_K["run"])
    assert float(re.search(r"export const FALL_AT = ([\d.]+)", ge).group(1)) == sfx.FALL_AT
    toon = read("Toon3D.tsx")
    assert 'pose === "fall" ? bt - hit' in toon and 'hit = FALL_AT' in toon and 'if (pose === "fall") return bt - hit;' in read("Cartoon.ts")   # cada caída, su golpe (28-12-2026: Spills.ts, test_caidas_28dic.py)
    ms = {k: float(v) for k, v in re.findall(r"(WALK|RUN)_MS = ([\d.]+)", toon)}
    assert ms["WALK"] == sfx.STEP_MS["walk"] and ms["RUN"] == sfx.STEP_MS["run"] and "const tRamp = 0.25" in toon and sfx.STEP_RAMP == 0.25
    w, r = sfx.step_times("walk", 3), sfx.step_times("run", 2)
    assert len(w) == 7 and len(r) == 7 and w[0] > 0.2 and all(b > a for a, b in zip(w, w[1:]))
    brisk = sfx.step_times("walk", 1.2, {"path": [[0.5, 0], [0.5, -3]]}, 1.2)
    assert brisk[1] - brisk[0] < w[1] - w[0]                                  # apretando el paso, pisa más seguido
    assert sfx.step_times("walk", 9, {"path": [[0.5, 0], [0.5, -1]]}, 9)[-1] < 1.1     # al llegar, deja de sonar


def test_sprint_start_is_a_pose_and_whoever_comes_running_arrives():
    assert "ready" in validate.POSES_3D and "ready:" in read("Toon3D.tsx")
    toon = read("Toon3D.tsx")
    assert "late = toward && p.dur ?" in toon and "followIn(c, cast[0], PERSON_M, 0.25 + 0.2" in toon


def test_cartoon_shapes_are_single_smooth_lumps():
    fx, car = read("FxShapes.ts"), read("Cartoon.ts")
    assert "export function cloudGeo(" in fx and "export function flameGeo(" in fx and "export function leafShape(" in fx
    for fn in ("buildStepDust", "buildDustCloud", "buildPoof", "buildBoom"):
        body = car[car.index(f"export function {fn}("):]
        body = body[:body.index("\n}\n")]
        assert "cloudShape(i)" in body and "SphereGeometry" not in body, fn
    assert "solesOf(e3.root)" in read("Toon3D.tsx")                             # el fuego y el agua, pegados a los zapatos


@pytest.mark.parametrize("pose", ["run", "walk", "sit", "plead", "eat", "lie"])
def test_pets_have_jointed_legs_and_their_own_poses(pose):
    pets = read("Pets.ts")
    assert f'"{pose}"' in pets and "l.knee.rotation.z" in pets and "PET_STRIDE" in pets


def test_band_cards_are_readable_on_a_phone():
    """A 1080 de ancho, nada de letras por debajo de 34 px en los rótulos de la franja."""
    cards = read("BandCards.tsx")
    sizes = [int(v) for v in re.findall(r"(?:px|fontSize)=\{(\d+)\}", cards)]
    assert sizes and min(sizes) >= 34, sorted(sizes)[:5]
    assert not re.search(r"scale\(0\.\d", cards)                                  # nada dibujado encogido


def test_rooms_show_what_they_are_in_a_vertical_frame():
    kit = read("KitSets.ts")
    assert "function tuckIn(" in kit and "function clearSign(" in kit and "function wallTint(" in kit
    assert "const half = (z: number) => 1.6 *" in read("Dressing.ts")


def test_one_hand_props_are_held_in_front_and_mics_are_spoken_into():
    ge, toon = read("Gestures.ts"), read("Toon3D.tsx")
    assert "export function holdOne(" in ge and "holdOne(H, ps)" in read("Body.ts")
    assert toon.count("inLeft: p.prop ? propInLeft(p.pose, false, p.prop) : undefined") == 4      # los cuatro cuerpos
    assert 'SPEAK_PROPS = new Set(["mic", "megaphone"])' in ge and "speakK" in toon


def test_lamp_post_spin_is_held_with_both_hands_and_fills_the_frame():
    assert "POLE_GRIP" in read("Gestures.ts") and "(2.9 * 16) / 9 / (2 * tv)" in read("Toon3D.tsx")
