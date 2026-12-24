"""24-12-2026 (Luis: «mira entero el motor»): gestos A DOS que van hacia el otro y lo tocan, y sonido de los gestos."""
import re
import sys
from pathlib import Path

import numpy as np
import pytest

sys.path.insert(0, str(Path(__file__).parent))
from test_sets_24dec import KIT, SRC, TOON, rig  # noqa: E402

from cutaway.engine import foley as F, sfx as S, validate as V  # noqa: E402

GEST = (SRC / "Gestures.ts").read_text(encoding="utf-8")
BODY = (SRC / "Body.ts").read_text(encoding="utf-8")
INFO = (SRC / "InfoScene.tsx").read_text(encoding="utf-8")
DUO = ("hug", "kiss", "punch", "give", "grab", "pull", "shove", "high_five", "handshake", "whisper", "pat", "shake")

PAIR = """
const two = (pose, pose2, bt, side, gap, extra = {}) => {   // él a la izquierda (side 1) o a la derecha (−1) de su hermano
  const k = new R.Kit(), a = R.buildEarl3D(k), b = R.buildFamily3D(k, "brother"); a.root.visible = b.root.visible = true;
  const s = new THREE.Scene(); s.add(a.root, b.root); const x1 = -side * gap / 2, x2 = side * gap / 2, f = (me, ot) => ({ fx: 0.5, mood: "happy", from: "stand", bt, pair: Math.sign(ot - me), gap, turn: Duo.faceTurn(ot - me, 0) });
  a.pose({ ...f(x1, x2), pose, ...extra }, 20 + bt, 0, x1, 0); b.pose({ ...f(x2, x1), pose: pose2 }, 20 + bt, 0, x2, 0); s.updateMatrixWorld(true);
  const h = (e) => e.root.userData.arms.map((A) => Duo.handWorld(A)); return { a: h(a), b: h(b), x1, x2, body: a.root.children[0] }; };
"""


def duo_rig(code: str) -> dict:
    """`rig` con dos personajes juntos y sus manos."""
    return rig(PAIR + code)


def test_pose_lists_match_and_solo_fallback():
    ts = re.search(r"export const POSES_3D = \[(.*?)\] as const", TOON, re.S).group(1)
    assert set(re.findall(r'"([a-z_]+)"', ts)) == set(V.POSES_3D)
    for p in ("shove", "high_five", "handshake", "whisper", "pat", "shake"):
        assert p in V.POSES_3D and re.search(rf"\b{p}: \[", INFO), p            # el otro personaje reacciona
        assert re.search(rf'\b{p}: "', GEST[GEST.index("export const SOLO"):]), p   # sin nadie al lado hace otra cosa
    assert set(re.findall(r"^  ([a-z_]+): \{ yaw:", GEST, re.M)) == set(DUO)
    assert 'const TOGETHER = new Set(["high_five", "handshake"]);' in INFO and F.TOGETHER == ("high_five", "handshake")


def test_hands_reach_the_other_on_both_sides():
    """Con él a la izquierda, abrazar, pegar, dar y tirar iban hacia el lado contrario. Ahora la mano llega al otro esté donde esté."""
    out = duo_rig("""
for (const side of [1, -1]) { const reach = (pose, bt, gap, p2 = "stand", extra = {}) => { const q = two(pose, p2, bt, side, gap, extra); return { best: Math.max(...q.a.map((h) => side * (h.x - q.x1))), gap, meet: Math.min(...q.a.flatMap((h) => q.b.map((g) => h.distanceTo(g)))) }; };
  out[side] = { hug: reach("hug", 0.8, 0.56), punch: reach("punch", 0.2, 0.9), shove: reach("shove", 0.4, 0.84), give: reach("give", 0.8, 0.95, "stand", { prop: "cash" }), pat: reach("pat", 0.8, 0.78), five: reach("high_five", 0.5, 0.9, "high_five"), shake: reach("handshake", 0.6, 0.92, "handshake"), kiss: reach("kiss", 0.8, 0.74) }; }""")
    for side in ("1", "-1"):
        r = out[side]
        assert r["hug"]["best"] > r["hug"]["gap"] - 0.05, r["hug"]              # le rodea
        assert r["punch"]["best"] > r["punch"]["gap"] - 0.3, r["punch"]        # el puño llega a la cara
        assert r["shove"]["best"] > r["shove"]["gap"] - 0.33 and r["kiss"]["best"] > r["kiss"]["gap"] - 0.3
        assert r["give"]["best"] > 0.36 and r["pat"]["best"] > 0.45
        assert r["five"]["meet"] < 0.17 and r["shake"]["meet"] < 0.14, (r["five"], r["shake"])   # las palmas se tocan


def test_pieces_with_a_face_count_as_partner():
    """«IT HUGS YOU»: el pavo es una pieza del sitio y él abrazaba el aire del otro lado."""
    assert "export function nearOne(" in TOON and "g.userData.nearX = o.near;" in KIT and "o.near * BEAT.close" in KIT
    assert 'lone = stOn || insert ? null : hero && w1 && !person2 && !trav ? hero : !person && mate && w2 && !trav2 ? mate : null' in TOON
    out = duo_rig("""
const b = R.SETS.toon_turkeyhug(), h = Duo.nearOne(b.s, "hug", 1), s = Duo.nearOne(b.s, "stand", 1), n = Duo.nearOne(R.SETS.toon_living().s, "hug", 1);
out.h = h; out.s = s; out.none = n === null;""")
    assert out["none"] and out["h"]["pair"] == 1 and out["s"]["pair"] == 1
    assert out["s"]["gap"] >= 0.9 and 0.45 <= out["h"]["gap"] <= out["s"]["gap"]   # se le ve la cara, y al abrazar se arriman


def test_hits_sound_and_star_share_the_same_clock():
    """El puño, la estrella, la sacudida del otro y el golpe de sonido van con los mismos números en Python y en el render."""
    num = lambda n: float(re.search(rf"\b{n} = ([0-9.]+)", GEST).group(1))
    assert (num("JAB_HZ"), num("SHOVE_AT"), num("FIVE_AT"), num("CLAP_W"), num("HOP_W"), num("SNEAK_W"), num("SHAKE_W")) == (F.JAB_HZ, F.SHOVE_AT, F.FIVE_AT, F.CLAP_W, F.HOP_W, F.SNEAK_W, F.SHAKE_W)
    assert "export const JAB_T0 = 0.12 + 0.16 / JAB_HZ;" in GEST and abs(F.JAB_T0 - (0.12 + 0.16 / 2.3)) < 1e-9
    assert float(re.search(r"export const CUT_LEAD = ([0-9.]+)", INFO).group(1)) == F.CUT_LEAD and float(re.search(r"export const OPEN_LEAD = ([0-9.]+)", INFO).group(1)) == F.OPEN_LEAD
    assert "jabHit(hero.bt, 2)" in TOON and "knock: kn" in TOON and "p.knock" in BODY


@pytest.mark.parametrize("name", sorted(F.MAKE))
def test_every_gesture_sound_is_clean(name):
    x = F.MAKE[name](5)
    assert 0.1 <= len(x) / S.SR <= 2.0 and not np.isnan(x).any() and 0.6 <= np.abs(x).max() <= 1.0
    assert abs(x[-1]) < 0.12, "acaba de golpe (clic)"


def test_gesture_sounds_land_on_the_gesture():
    m = lambda pose, **k: {"type": "mascot", "who": "earl", "x": 0.3, "pose": pose, **k}
    mate = {"type": "mascot", "who": "brother", "x": 0.72, "pose": "stand"}
    scene = {"start": 90, "frames": 180, "visual": {"bg": "toon_living", "beats": [
        {"at": 0.0, "graphic": [m("high_five"), mate]}, {"at": 1.5, "graphic": [m("punch"), mate]}, {"at": 3.0, "graphic": [m("eat")]}, {"at": 4.4, "graphic": [m("sit")], "fx": "zzz"}]}}
    buf = np.zeros((S.SR * 12, 2)); got = F.place(buf, scene, 2, 30)
    assert (round(3 + 0.42 - F.CUT_LEAD, 2), "slap") in got and sum(n == "slap" for _, n in got) == 1   # una palmada, no dos
    assert (round(4.5 + F.JAB_T0, 2), "pow") in got and (round(6 + F.BITE_AT, 2), "crunch") in got and any(n == "snore" for _, n in got)
    assert 0.05 < np.abs(buf).max() < 0.6
    assert "foley.place(buf, s, si, fps)" in (Path(F.__file__).parent / "sfx.py").read_text(encoding="utf-8")


def test_new_gestures_are_only_required_from_the_day_after():
    """Una regla nueva no puede tumbar vídeos ya publicados: un «you whisper» del 24-12 paró la actualización del motor en el otro canal."""
    from cutaway.engine.validate import _unseen_actions
    ep = lambda day: {"episode_id": f"{day}-prueba-01-en", "scenes": [{"id": "s1", "narration": "You high five the cop.", "visual": {"beats": [{"bg": "toon_alley", "graphic": [{"type": "mascot", "pose": "stand"}]}]}}]}
    assert not _unseen_actions(ep("2026-12-24")) and "high_five" in _unseen_actions(ep("2026-12-25"))[0]

