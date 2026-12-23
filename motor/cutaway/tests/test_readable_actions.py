"""Las acciones se leen (Luis, 23-12-2026: «empieza a comprobar fotogramas de vídeos, ve en qué fallan»). En el vídeo real del timbre,
«Earl tiptoes» y «then he dances» salían como estar de pie con los brazos abiertos, la misma silueta que casi todas las poses."""
from pathlib import Path

SRC = (Path(__file__).resolve().parents[1] / "render" / "src" / "Toon3D.tsx").read_text(encoding="utf-8")


def test_sneak_tucks_the_hands_and_goes_in_profile():
    arms = SRC[SRC.index("export function actArms"):SRC.index("export function actArms") + 6000]
    assert 'case "sneak": { const c = Math.sin(bt * 3.2); both(' in arms          # manos recogidas delante, no abiertas a los lados
    body = SRC[SRC.index('case "sneak": { const c = Math.sin(t * 3.2), up'):][:500]
    assert "body.rotation.y += -0.62 * e" in body and "L.knee.rotation.x = 0.5 + 1.25" in body   # medio perfil y rodilla arriba


def test_dance_moves_the_whole_body():
    i = SRC.index('} else if (pose === "dance") {')
    body = SRC[i:i + 1400]
    assert "DANCE_SPIN_S" in body and "body.rotation.y += Math.PI * 2" in body    # una vuelta entera cada pocos segundos
    assert "L.hip.rotation.z" in body and "body.position.x = 0.14 * sw" in body   # la pierna sale a un lado y el paso lateral es largo
    assert "export const DANCE_SPIN_S = 3.2" in SRC
