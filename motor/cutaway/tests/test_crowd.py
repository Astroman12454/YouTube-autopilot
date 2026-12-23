"""Multitudes que hacen lo que dice la frase y subirse a cosas (Luis, 22-12-2026 08:23: «dice que se sube a una camioneta y no se sube;
dice que toda la discoteca baila y nadie baila; dice que hay una reunión y no hay nadie»)."""
import re
from pathlib import Path

from cutaway.engine import validate as v

SRC = Path(__file__).resolve().parents[1] / "render" / "src"


def _ep(narr, beat_extra=None, mascot_extra=None, bg="toon_tailgate"):
    g = {"type": "mascot", "who": "earl", "pose": "stand", **(mascot_extra or {})}
    beats = [{"head": "A", "hi": "B", "on": narr.split()[0], "bg": bg, "graphic": [g], **(beat_extra or {})}]
    for i, s in enumerate(re.split(r"(?<=[.!?])\s+", narr)[1:]):
        beats.append({"head": "A", "hi": "B", "on": s.split()[0], "bg": bg, "graphic": [dict(g)], **(beat_extra or {})})
    return {"episode_id": "2026-12-23-x-01-en", "format": "humor", "scenes": [{"id": "s1", "narration": narr, "visual": {"bg": bg, "beats": beats}}]}


def _errs(ep):
    e = []
    v._crowd_rules(ep, e)
    return e


def test_acts_match_render():
    ts = (SRC / "Crowd3D.ts").read_text(encoding="utf-8")
    acts = re.findall(r'"(\w+)"', re.search(r"CROWD_ACTS = \[([^\]]*)\]", ts).group(1))
    assert tuple(acts) == v.CROWD_ACTS


def test_group_doing_something_needs_crowd():
    assert _errs(_ep("The whole parking lot dances with you."))
    assert not _errs(_ep("The whole parking lot dances with you.", {"crowd": "dance:20"}))
    assert _errs(_ep("Sixty thousand fans follow you home."))
    assert not _errs(_ep("Sixty thousand fans follow you home.", {"crowd": "follow"}))
    assert _errs(_ep("The whole room stares at you.", {"crowd": "dance"}))   # el acto tiene que cuadrar


def test_climbing_onto_something_needs_ride():
    assert _errs(_ep("So you climb onto a stranger's pickup to look around."))
    assert not _errs(_ep("So you climb onto a stranger's pickup to look around.", mascot_extra={"ride": "truck"}))
    assert _errs(_ep("You jump onto the bar and scream."))


def test_meeting_needs_people():
    assert _errs(_ep("It's the most serious meeting of the year.", bg="toon_boardroom"))
    assert not _errs(_ep("It's the most serious meeting of the year.", {"crowd": "sit_around"}, bg="toon_boardroom"))


def test_bad_crowd_value_rejected():
    assert _errs(_ep("You stand there.", {"crowd": "moonwalk"}))
    assert _errs(_ep("You stand there.", {"crowd": "dance:99"}))


def test_render_wiring():
    t3 = (SRC / "Toon3D.tsx").read_text(encoding="utf-8")
    assert "buildCrowd(b.s, crowdSpec" in t3 and 'crowd?.act === "lift"' in t3 and "CROWD.act = crowd" in t3
    assert "crowd={(cur.b as { crowd?: string }).crowd}" in (SRC / "InfoScene.tsx").read_text(encoding="utf-8")
    cr = (SRC / "Crowd3D.ts").read_text(encoding="utf-8")
    assert "z > Z - 0.45" in cr and "RAY.intersectBox" in cr   # nunca delante de él ni al otro lado de una pared
    assert '"truck"' in (SRC / "Cartoon.ts").read_text(encoding="utf-8") and "truck" in v.RIDES


def test_small_groups_are_detailed_characters():
    """Luis, 22-12-2026: «si son una reunión y 8 personajes, deberían verse con detalle, no monigotes iguales»."""
    ts = (SRC / "Crowd3D.ts").read_text(encoding="utf-8")
    t3 = (SRC / "Toon3D.tsx").read_text(encoding="utf-8")
    assert int(re.search(r"DETAIL_MAX = (\d+)", ts).group(1)) >= 16
    assert "crowdMaker(" in t3 and "fam ?? crowdSpec(i, kind)" in t3   # 23-12-2026: crowd_cast puede poner personajes del reparto
    acts = set(re.findall(r"(\w+): \[\"", ts.split("ACT_POSE")[1].split("};")[0]))
    assert acts == set(v.CROWD_ACTS)   # cada acto, su pose del reparto
    assert "p.g.visible = ok && !detailed" in ts   # el monigote no sale a la vez que el personaje


def test_group_members_do_their_own_thing():
    """Luis, 22-12-2026 09:45: «que cada uno baile distinto, nunca dos sincronizados; en la reunión uno con el ordenador, otro con papel y
    boli; en el campo bebida, palomitas, animando, pancarta». Y 09:55: «en la reunión, orientados a la mesa, no todos a cámara»."""
    t3 = (SRC / "Toon3D.tsx").read_text(encoding="utf-8")
    ts = (SRC / "Crowd3D.ts").read_text(encoding="utf-8")
    roles = t3.split("export const CROWD_ROLES")[1].split("\n};")[0]
    for need in ("laptop", "notes", "coffee", "popcorn", "sign", "foam", "cup", "dance_cup", "film"):
        assert f'"{need}"' in roles
    for kind in ("office", "stadium", "club", "casual"):
        for lst in re.findall(kind + r": \{(.*?)\}", roles, re.S):
            for L in re.findall(r"\[([^\]]*)\]", lst):
                items = re.findall(r'"(\w+)"', L)
                pairs = list(zip(items, items[1:] + items[:1]))
                assert all(a != b or a == "dance" for a, b in pairs), (kind, items)   # vecinos con papeles distintos
    assert "fx: seed" in t3 and "spd" in t3   # cada uno con su semilla y su ritmo: nadie va sincronizado
    assert "held.forEach" in t3   # el vaso y el papel se quedan derechos en la mano
    assert "c.f" in ts and "Math.cos(b.f ?? 0)" in ts   # sentados mirando a la mesa, primero los del otro lado
    assert "q.userData.air || skip.includes(q)" in ts   # las piernas de la gente no cuentan como sillas


def test_more_places_and_lineup_room():
    """22-12-2026 (Luis: «sigue con este tipo de mejoras»): clase, boda, restaurante y gimnasio con sus papeles; la rueda solo en su sala;
    de pie nadie da la espalda a cámara."""
    t3 = (SRC / "Toon3D.tsx").read_text(encoding="utf-8")
    ts = (SRC / "Crowd3D.ts").read_text(encoding="utf-8")
    roles = t3.split("export const CROWD_ROLES")[1].split("\n};")[0]
    for kind, need in (("class", "raise_hand"), ("wedding", "toast"), ("restaurant", "eat"), ("gym", "dumbbell")):
        assert f"  {kind}: {{" in roles and f'"{need}"' in roles and f'case "{need}"' in t3
    assert "Math.max(-lim, Math.min(lim," in ts and 'act === "dance" ? 0.85 : 1.2' in ts
    ep = _ep("They line you up.", beat_extra={"crowd": "lineup"}, bg="toon_police")
    assert any("toon_lineup" in e for e in _errs(ep))
    ep = _ep("They line you up.", beat_extra={"crowd": "lineup"}, bg="toon_lineup")
    assert not any("toon_lineup" in e for e in _errs(ep))


def test_crowd_stays_between_beats_and_flinches():
    """22-12-2026: el grupo no vuelve a aparecer con rebote en cada beat (si está desde el principio de la escena, ya estaba allí) y se
    sobresalta con lo gordo que le pasa a él."""
    info = (SRC / "InfoScene.tsx").read_text(encoding="utf-8")
    t3 = (SRC / "Toon3D.tsx").read_text(encoding="utf-8")
    ts = (SRC / "Crowd3D.ts").read_text(encoding="utf-8")
    assert "crowdT={crowdT}" in info and "st[j].at <= 0.001 ? 99" in info
    assert "crowdT ?? bt" in t3
    assert "jumpy ? \"recoil\"" in ts and "const jumpy = p.pose === \"recoil\"" in t3


def test_crowd_glances_and_chats():
    """22-12-2026: cada uno a su reloj mira lo suyo, le mira a él o charla con el de al lado; la cara nunca de espaldas."""
    t3 = (SRC / "Toon3D.tsx").read_text(encoding="utf-8")
    ts = (SRC / "Crowd3D.ts").read_text(encoding="utf-8")
    assert "lookYaw, lookW" in ts and "chatOpen" in ts and "(t + i * 1.37) / per" in ts
    assert "Math.max(-1.3 - by, Math.min(1.3 - by" in t3


def test_wall_posters_fit_the_place():
    """22-12-2026: las paredes llevaban cuadros de barras de colores en todas partes (parecían gráficas en el gimnasio o la boda)."""
    art = (SRC / "Art.ts").read_text(encoding="utf-8")
    dr = (SRC / "Dressing.ts").read_text(encoding="utf-8")
    for th in ("gym", "food", "office", "school", "wedding", "police", "club", "clinic", "store"):
        assert f"  {th}: [[" in art
    assert "posterTheme(text)" in dr and "drawPoster(c, theme" in dr
    assert "fillRect(20 + j * 45" not in dr and "fillRect(30 + j * 52" not in dr   # sin barras


def test_dancers_pair_up():
    ts = (SRC / "Crowd3D.ts").read_text(encoding="utf-8")
    assert 'act === "dance" ? (i % 2 ? i - 1 : i + 1)' in ts and "toMate" in ts
