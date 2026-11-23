"""GSAP choreography in the evidence timeline must stay frame-synced and pinned."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / "render3d"


def test_gsap_packages_pinned_to_remotion_version():
    pkg = json.loads((ROOT / "package.json").read_text(encoding="utf-8"))
    deps = pkg["dependencies"]
    assert deps["@remotion/gsap"] == deps["remotion"] == "4.0.545"
    assert deps["gsap"][0].isdigit()  # exact pin, no ^ or ~


def test_timeline_uses_gsap_with_unchanged_onsets():
    src = (ROOT / "src" / "NarrativeEvidence.tsx").read_text(encoding="utf-8")
    seg = src.split("export const TimelineBuild", 1)[1].split("export const MapRoute", 1)[0]
    assert 'import {useGsapTimeline} from "@remotion/gsap";' in src
    assert "useGsapTimeline<HTMLDivElement>" in seg
    # Same onsets as evidence_motion.py SFX cues.
    assert "const t = sec(marks[0]+i*13);" in seg
    assert "const sec = (frame:number) => frame/fps;" in seg
    # Deterministic: no wall clock, no unseeded randomness, no free tweens.
    for banned in ("Math.random", "gsap.to(", "onUpdate", ".play(", "Date.now"):
        assert banned not in seg
    # Pulse rings must stay hidden until their beat.
    assert "immediateRender: false" in seg
