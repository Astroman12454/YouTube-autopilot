"""Actitudes / expresiones faciales (Luis, 18-12-2026): cada mood cambia ojos, cejas, boca, marcas y cuerpo, en todos los personajes."""
import re
from pathlib import Path

SRC = Path(__file__).resolve().parents[1] / "render" / "src"


def _moods():
    ts = (SRC / "Acting.ts").read_text(encoding="utf-8")
    return set(re.findall(r'"(\w+)"', re.search(r"MOODS = \[([^\]]*)\]", ts).group(1)))


def test_every_mood_has_a_face():
    moods = _moods() - {"neutral"}
    assert {"happy", "angry", "sad", "love", "evil", "cry", "disgust", "confused", "bored", "stoned"} <= moods
    eyes = (SRC / "ClayEyes.ts").read_text(encoding="utf-8")
    mouth = (SRC / "ClaySpeech.ts").read_text(encoding="utf-8")
    brows = eyes[eyes.index("const BROW"):eyes.index("};", eyes.index("const BROW"))]
    for m in moods:
        assert f"{m}:" in brows, f"cejas de {m}"
        assert f'"{m}"' in mouth, f"boca de {m}"


def test_marks_and_body_always_on():
    ts = (SRC / "Toon3D.tsx").read_text(encoding="utf-8")
    assert 'if (has("cartoon_face")) expression(' not in ts
    # 20-12-2026: el cuerpo usa la cara del gesto con significado si lo hay (faceOf, Natural.cueMood); si no, la del beat
    assert ts.count("expression(c, mood, t);") == 4 and ts.count("moodBody(faceOf(p).mood, t, head, torso);") == 4
