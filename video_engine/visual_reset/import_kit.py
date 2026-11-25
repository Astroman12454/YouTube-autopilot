"""Recover the exact owner-supplied visual kit; never download a guessed equivalent."""
from pathlib import Path
from zipfile import ZipFile
import hashlib, json, sys
ARCHIVE_SHA="564ca85a7dc8847d761a3a0c41f33e796c6217de9bf60ae6bf9dd048dd2e79ae"
PATHS="""LICENSE THIRD_PARTY_NOTICES.md README.md RULEBOOK.md
docs/01_STYLE_BIBLE.md docs/02_SCRIPT_WRITING.md docs/03_HOOK_WRITING.md docs/04_PIPELINE.md docs/07_RICKS_DEEP_STUDY.md docs/08_SET_QUALITY_CELYXI_STUDY.md
engine/web/main_template.js engine/web/toonbase.js engine/web/paint.js engine/web/motion.js engine/web/index.html engine/web/lib/three.module.js
characters/rick.js characters/rick_ext.js tools/build_toon.py tools/new_project.py tools/render.mjs tools/render_pc.mjs
kit/engine/main.js kit/engine/roman.js kit/engine/paint.js kit/engine/motion.js kit/engine/index.html
kit/example/soldier/story.js kit/example/soldier/audio.py kit/vendor/toon.ts kit/tools/setup.sh kit/tools/render.mjs kit/tools/finish.sh kit/tools/timing.py kit/tools/sheet.py""".split()
def import_kit(archive, destination):
    archive=Path(archive); destination=Path(destination)
    if hashlib.sha256(archive.read_bytes()).hexdigest()!=ARCHIVE_SHA:
        raise ValueError("Wrong archive: use exact owner-provided ZIP")
    if destination.exists():
        raise FileExistsError("Import into a new directory; never overwrite the original")
    with ZipFile(archive) as z:
        data={p:z.read("ricksclips-style/"+p) for p in PATHS}
    destination.mkdir(parents=True)
    for p,b in data.items():
        f=destination/"upstream"/p
        f.parent.mkdir(parents=True,exist_ok=True)
        f.write_bytes(b)
    manifest={"archive_sha256":ARCHIVE_SHA,"files":{p:hashlib.sha256(b).hexdigest() for p,b in data.items()}}
    (destination/"source-manifest.json").write_text(json.dumps(manifest,indent=2)+"\n")
    return manifest
if __name__=="__main__":
    import_kit(sys.argv[1],sys.argv[2])
