"""Revisión plano a plano de los 14 vídeos del 22-12-2026 (Luis, 23-12: «no te los tengo que decir yo: tienes que ser tú capaz de
identificarlos y corregirlos»). Cada fallo encontrado queda con su control para que no vuelva."""
import re
from pathlib import Path

SRC = Path(__file__).resolve().parents[1] / "render" / "src"
toon = (SRC / "Toon3D.tsx").read_text(encoding="utf-8")
framing = (SRC / "Framing.ts").read_text(encoding="utf-8")
info = (SRC / "InfoScene.tsx").read_text(encoding="utf-8")
cartoon = (SRC / "Cartoon.ts").read_text(encoding="utf-8")
actions = (SRC / "Actions3D.ts").read_text(encoding="utf-8")


def _num(src: str, name: str) -> float:
    return float(re.search(rf"{name} = ([0-9.]+)", src).group(1))


def test_head_never_under_the_title():
    """Earl volando salía en la portada con la cabeza tapada por el titular; el jefe y la novia, con la frente debajo."""
    assert "export function keepHeadsBelowTitle(" in framing
    assert "keepHeadsBelowTitle(c, [person ? e3.root : null" in toon
    assert 600 <= _num(framing, "TITLE_SAFE_Y") <= 700


def test_2d_overlays_use_the_wide_frame_and_the_stamp_dodges_the_head():
    """«FINED», «GUILTY», «CLOSED» y «ON SALE» caían sobre la gorra y la cara con el plano lleno."""
    assert "wide={overlay2d(cur.b) && !strip && !bare}" in info and "<Toon3D opening={open0 && bt < 0.7} seatSaid={seatSaid} clean={bare} titleRows={" in info
    for k in ("stamp", "vs", "chat", "rating", "receipt", "call", "typing", "timecard", "freeze"):
        assert f'"{k}"' in info.split("OVERLAY_KEYS = [")[1].split("]")[0]
    assert "setWideFrame(!!wide);" in toon and "!WIDE" in framing
    assert "export function stampSpot(" in info and "at={hero ? personOnSet(" in info


def test_nobody_right_behind_the_hero():
    """En el aparcamiento, el estadio, la oficina y la acera había siempre un figurante justo detrás de la cabeza de Earl."""
    assert "export function inSight(" in toon and "stackedBehind(b.s, mains, { x: SIGHT_CAM.position.x" in toon
    back = float(re.search(r"SIGHT = \{ half: [0-9.]+, margin: [0-9.]+, back: ([0-9.]+)", toon).group(1))
    assert back >= 8


def test_takes_do_not_cover_the_body_or_the_title():
    """La mandíbula caída llegaba por debajo de las rodillas (una mancha negra) y la cabeza gigante se metía bajo el titular."""
    assert _num(cartoon, "JAW_DROP") <= 0.9
    assert _num(cartoon, "BIGHEAD") <= 0.5


def test_lying_down_uses_the_bed_and_the_chair_does_not_grow():
    """«I lie down» en la tienda de colchones: tumbado en el suelo delante de la cama. «The boss stands up»: de pie sobre la silla."""
    assert "export function nearestBed(" in toon and "nearestBed(b.s, w1, " in toon
    assert "rising = false" in actions and 'posed.pose === "stand_up"' in toon and 'p2.pose === "stand_up"' in toon


def test_crowds_are_never_mannequins_and_cards_go_beside_the_hero():
    """«cheer:30»/«stare:30» sacaban maniquíes sin cara junto a Rocco; el recibo le tapaba la cara y la gráfica las piernas."""
    crowd = (SRC / "Crowd3D.ts").read_text(encoding="utf-8")
    assert "const n = maker ? Math.min(n0, DETAIL_MAX) : n0;" in crowd
    assert "translate(${SW - W2 - 26},606) rotate(2)" in (SRC / "BandCards.tsx").read_text(encoding="utf-8")   # recibo al borde, no sobre la cara
