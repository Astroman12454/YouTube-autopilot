"""Objetos de mano (24-12-2026): `phone_light` y `phone_dead` se crearon sin registrarlos y salían en las DOS manos de TODOS los
personajes de todos los vídeos. Todo grupo de `commonProps` tiene que estar en `out` y en `COMMON_PROPS` (lo que no está no se oculta)."""
import re
from pathlib import Path

SRC = (Path(__file__).parents[1] / "render/src/Toon3D.tsx").read_text(encoding="utf-8")


def test_every_hand_prop_is_registered_so_it_starts_hidden():
    body = SRC[SRC.index("function commonProps("):]
    body = body[:body.index("Object.entries(out)")]
    made = set(re.findall(r"const (\w+) = g\(", body))
    out = set(re.findall(r"\w+", body[body.index("const out = {"):]))
    assert not made - out, f"sin registrar en out: {made - out}"
    listed = set(re.findall(r'"(\w+)"', re.search(r"export const COMMON_PROPS = \[(.*?)\] as const", SRC, re.S).group(1)))
    assert {"phone_light", "phone_dead"} <= listed
