"""Analizador de vídeos virales (Luis, 20-12-2026: recrear vídeos virales copiando tiempos y planos, con historia propia)."""
from cutaway.engine import viral

D = {"title": "The Burglar", "duration_s": 58.2, "why_viral": "x", "hook": {"first_seconds": "a", "on_screen_text": "b", "technique": "c"},
     "structure": [{"part": "hook", "t0": 0, "t1": 3, "what": "w"}],
     "shots": [{"t0": 0, "t1": 2.5, "shot": "wide", "camera": "glide left", "who": "man", "where": "street", "action": "a|b",
                "text": "white", "narration": "summary", "words": 9, "sound": "whoosh", "transition_out": "hard cut"}],
     "pacing": {"words_per_second": 3.6, "cuts": 18}, "characters": [{"role": "hero", "look": "l", "acting": "a"}],
     "recreate_needs": {"sets": ["street"], "secondary_characters": ["mocker"]}, "recipe": ["r1"]}


def test_json_and_ficha():
    assert viral._json('Here:\n{"a": 1}\nend') == {"a": 1}
    md = viral.ficha_md(D, "https://youtube.com/shorts/x", "earl-19:00", "gemini/test")
    assert "| 0 | 2.5 | wide | glide left |" in md and "a/b" in md   # tabla de planos, sin romper la tabla con «|»
    assert "Para: **earl-19:00**" in md and "Copiar la CONSTRUCCIÓN" in md
    assert "viral_ref" in md


def test_prompt_never_asks_for_verbatim():
    assert "never verbatim" in viral.PROMPT and "paraphrase" in viral.PROMPT
