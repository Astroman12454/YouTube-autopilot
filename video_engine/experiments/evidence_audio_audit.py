"""Export isolated evidence sound effects for auditory QA, using actual 30fps cues.

No narration, provider charges or publishing. One WAV per scene family.
Run: python -m video_engine.experiments.evidence_audio_audit /tmp/orynax-evidence-audio
"""
from __future__ import annotations

import json
import sys
import wave
from pathlib import Path

import numpy as np

from .. import evidence_scenes, evidence_motion, sfx
from .evidence_audit import CASES, DURATION


def main(dest: Path) -> int:
    dest.mkdir(parents=True, exist_ok=True)
    report = {}
    for family, scene in CASES.items():
        scene = json.loads(json.dumps(scene))
        evidence_scenes.direct_evidence({"case": {"title": "Audio audit"}, "scenes": [scene]})
        events = sfx.effects_for_scene(scene, DURATION)
        audio = np.zeros(int(DURATION * sfx.SR), dtype=np.float64)
        for at, signal in events:
            i = round(at * sfx.SR)
            if i >= len(audio):
                continue
            m = min(len(signal), len(audio) - i)
            audio[i:i + m] += signal[:m]
        peak = float(np.max(np.abs(audio)))
        if peak > .7:
            audio *= .7 / peak
        pcm = (np.clip(audio, -1, 1) * 32767).astype(np.int16)
        path = dest / f"{family}.wav"
        with wave.open(str(path), "wb") as out:
            out.setnchannels(1)
            out.setsampwidth(2)
            out.setframerate(sfx.SR)
            out.writeframes(pcm.tobytes())
        report[family] = {
            "frames": evidence_motion.cues(scene, DURATION),
            "sample_rate": sfx.SR,
            "duration": DURATION,
            "peak": peak,
            "file": path.name,
        }
    (dest / "cue_report.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(dest)
    return 0


if __name__ == "__main__":
    sys.exit(main(Path(sys.argv[1])))
