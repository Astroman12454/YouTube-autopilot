"""Inspect all ten synthetic Remotion smoke pairs without displaying them.

This detects runtime failures, blank/solid frames and frozen v2 compositions.
It cannot replace human inspection of real-case narrative readability or
historical fidelity. PNGs are deliberately labeled as synthetic samples.
"""
from pathlib import Path

from PIL import Image, ImageChops, ImageStat

DIRECTORY = Path("/tmp/orynax-narrative-smoke")
MODULES = (
    "timeline_build", "map_route", "document_reveal", "call_trace",
    "object_reveal", "layout_explain", "real_connection_board",
    "contradiction_compare", "media_escalation", "unsolved_questions",
)


def main() -> None:
    for name in MODULES:
        early = DIRECTORY / f"{name}_early.png"
        late = DIRECTORY / f"{name}_late.png"
        assert early.is_file() and late.is_file(), f"{name}: missing Remotion render"
        assert early.stat().st_size > 10000 and late.stat().st_size > 10000, name
        with Image.open(early) as e, Image.open(late) as l:
            assert e.size == (1080, 1920), (name, e.size)
            assert l.size == e.size, (name, l.size)
            assert max(ImageStat.Stat(l.convert("RGB")).stddev) > 10, (
                name, "late frame too flat or empty"
            )
            diff = ImageChops.difference(e.convert("RGB"), l.convert("RGB"))
            assert diff.getbbox() is not None, (name, "visual animation frozen")
        print(f"PASS {name}: distinct early/late live Remotion frames")
    print(f"{len(MODULES)} animated Remotion modules smoke-validated (synthetic pixels).")


if __name__ == "__main__":
    main()
