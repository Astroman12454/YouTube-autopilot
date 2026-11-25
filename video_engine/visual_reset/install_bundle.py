"""Install the exact prepared source-kit overlay from a single owner-uploaded archive.
No workflow, renderer, TTS or publication action is started by installation.
"""
from pathlib import Path, PurePosixPath
from zipfile import ZipFile
import hashlib,json
ROOT=Path(__file__).resolve().parent
BUNDLE_SHA="43a13018dc085030251d116cf545383c596ca7fb1791120a2f82ff1392862f42"
EPISODE={
    "episodes/best-friend/clock.js":"e14485e16bda925630e42db2f844321108dad55790f065e590842880907edfc7",
    "episodes/best-friend/story.js":"5e12a4d72cab092fc17516f4074b141856523cfe55b9684a157966d68b342a08",
    "episodes/best-friend/world.js":"548e3b623268a89f955222004e9085c638b2db1fc2b579e6d528f84039ac4e87",
}
def install(path=None):
    path=Path(path or ROOT/"source-kit-bundle.zip")
    if hashlib.sha256(path.read_bytes()).hexdigest()!=BUNDLE_SHA:raise ValueError("Wrong source-kit bundle")
    with ZipFile(path) as z:
        manifest=json.loads(z.read("source-manifest.json"))
        expected={"upstream/"+k:v for k,v in manifest["files"].items()}
        expected.update(EPISODE)
        if len(z.namelist())!=len(expected)+1 or set(z.namelist())!=set(expected)|{"source-manifest.json"}:
            raise ValueError("Unexpected bundle contents")
        contents={}
        for name,digest in expected.items():
            p=PurePosixPath(name)
            if p.is_absolute() or ".." in p.parts:raise ValueError("Unsafe archive path")
            b=z.read(name)
            if hashlib.sha256(b).hexdigest()!=digest:raise ValueError("Corrupt source file "+name)
            contents[name]=b
        contents["source-manifest.json"]=z.read("source-manifest.json")
    for name,b in contents.items():
        target=ROOT/name
        if not target.resolve().is_relative_to(ROOT.resolve()):raise ValueError("Unsafe destination")
        if target.exists() and target.read_bytes()!=b:raise FileExistsError("Refusing to overwrite changed source "+name)
    for name,b in contents.items():
        target=ROOT/name
        target.parent.mkdir(parents=True,exist_ok=True)
        if not target.exists():target.write_bytes(b)
    print("Installed",len(contents),"verified files; no render started.")
if __name__=="__main__":install()
