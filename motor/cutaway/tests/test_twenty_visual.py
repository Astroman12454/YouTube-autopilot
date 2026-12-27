"""Las 20 mejoras visuales del 23-12-2026 (Luis: «haz las 20»). Cada control fija lo que se vio en la hoja de las 49 poses, en la hoja
de los 19 rótulos y en los vídeos reales del día."""
import re
from pathlib import Path

from cutaway.engine import validate

SRC = Path(__file__).resolve().parents[1] / "render" / "src"
T3 = (SRC / "Toon3D.tsx").read_text(encoding="utf-8")
INFO = (SRC / "InfoScene.tsx").read_text(encoding="utf-8")
ARMS = T3[T3.index("export function actArms"):T3.index("export function actArms") + 12000]


def test_every_weak_pose_has_its_own_silhouette():
    for pose in ("panic", "stretch", "flex", "laugh", "kiss", "salute", "cross_arms", "look", "recoil", "scream", "shrug", "sneak"):
        assert ARMS.count(f'case "{pose}":') == 1, pose      # una sola definición: la antigua no queda viva por debajo


def test_face_follows_the_action_unless_the_script_sets_a_mood():
    m = re.search(r"export const POSE_MOOD: Record<string, string> = \{(.*?)\};", T3, re.S)
    moods = dict(re.findall(r"(\w+): \"(\w+)\"", m.group(1)))
    assert moods["laugh"] == "happy" and moods["scream"] == "scared" and moods["kiss"] == "love" and moods["punch"] == "angry" and len(moods) >= 30
    assert '(!p.mood || p.mood === "neutral") && p.pose ? POSE_MOOD[' in T3


def test_eating_chews_and_the_food_shrinks():
    assert "export const EAT_MIN = 0.4, EAT_BITE = 0.15;" in T3
    assert T3.count("const fq = faceOf(p), fo = chew(p, open); drawFace(fq, fo, t);") == 3 and T3.count("bite(p, Pp as unknown as Record<string, THREE.Object3D>, Po as unknown as Record<string, THREE.Object3D>);") == 2


def test_second_character_reacts_to_every_action():
    m = re.search(r"const REACT: Record<string, \[string, string\]> = \{(.*?)\n\};", INFO, re.S)
    assert len(re.findall(r"\w+: \[", m.group(1))) >= 40          # eran 13
    for pose in ("punch", "scream", "laugh", "kiss", "eat", "lie"):
        assert f"{pose}: [" in m.group(1)


def test_overlays_never_sit_on_the_body_or_the_captions():
    cards = (SRC / "BandCards.tsx").read_text(encoding="utf-8")
    assert "translate(${SW / 2},${BAND_MID}) rotate(${rot})" in cards
    for old in ("translate(${SW / 2},900) rotate(${rot}) scale(${sc})", "},1360) rotate(-3) scale(0.92)", "translate(60,${1330 + 200 * (1 - k)}) scale(1.35)",
                "translate(${SW - 250 + buzz},${1200 + 500 * (1 - k)})"):
        assert old not in INFO + cards, old


def test_filler_cut_also_punches_in_with_band_overlays_and_last_beat_gets_a_face_closeup():
    assert "punch={!!shot?.extra && (!overlay2d(cur.b) || bandOnly(cur.b))}" in INFO and "export const BAND_KEYS" in INFO
    assert 'const autoFace = !!closer && k === st.length - 1 && (cur.b as { nudge?: boolean }).nudge !== false && autoFaceOk(cur.b, cur.gr, cur.bg);' in INFO
    assert "autoFace?: boolean }).autoFace && p.scenes[p.scenes.length - 1]?.id === s.id" in (SRC / "Episode.tsx").read_text(encoding="utf-8")
    ep = {"episode_id": "2026-12-23-x-01-en", "format": "humor", "scenes": [{"visual": {"beats": [{"head": "A"}]}}]}
    assert validate.auto_face(ep)
    ep["scenes"][0]["visual"]["beats"][0]["cam"] = "face"
    assert not validate.auto_face(ep)
    assert not validate.auto_face({**ep, "episode_id": "2026-12-22-x-01-en", "scenes": [{"visual": {"beats": [{}]}}]})


def test_side_people_fit_and_wall_pictures_hide_behind_the_title():
    cr = (SRC / "Crowd3D.ts").read_text(encoding="utf-8")
    assert "for (let r = SIDE_R0; r < 4" in cr
    assert 'g.name = "cuadro"; g.userData.wallSign = true;' in (SRC / "Dressing.ts").read_text(encoding="utf-8")


def test_contact_actions_bring_the_two_together_and_food_stays_in_the_eating_hand():
    """23-12-2026: abrazo, beso y puñetazo se hacían a 1 m, sin llegar al otro; y comiendo, la hamburguesa se quedaba en la otra mano
    mientras el puño vacío subía a la boca."""
    m = re.search(r"export const CONTACT: Record<string, number> = \{(.*?)\};", T3)
    gaps = {k: float(v) for k, v in re.findall(r"(\w+): ([\d.]+)", m.group(1))}
    assert gaps["hug"] < 0.7 and gaps["punch"] <= 1.0 and set(gaps) >= {"hug", "kiss", "punch", "give"}
    assert "if (want && gap0 > want)" in T3                       # solo acerca; nunca separa ni cruza a nadie
    assert 'export const RIGHT_HAND = new Set(["eat", "drink", "phone"' in T3
    assert T3.count("propInLeft(p.pose, run || walk") == 3 and "RIGHT_HAND.has(ps)) return false" in T3   # desde el 23-12 tarde, la mano la decide propInLeft
