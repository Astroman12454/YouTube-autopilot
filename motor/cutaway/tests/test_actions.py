"""19-12-2026 (Luis): sentarse y levantarse, beber, abrir una puerta, entrar en un sitio, y no chocar al moverse."""
from pathlib import Path

from cutaway.engine import validate

SRC = Path(__file__).resolve().parents[1] / "render" / "src"


def test_actions_wired():
    ts = (SRC / "Toon3D.tsx").read_text(encoding="utf-8")
    assert ts.count("actArms(p, LA, RA);") == 4                       # Earl, Rocco, Gary y la familia
    assert ts.count("rigFor(p, t)") == 4
    assert "seat.visible = sitting" in ts and "doorObj.update(" in ts
    assert "pts = avoid(pts, obst)" in ts                              # los recorridos rodean muebles y gente
    a = (SRC / "Actions3D.ts").read_text(encoding="utf-8")
    assert "export function avoid" in a and "export function buildSeat" in a and "export function buildDoor" in a
    info = (SRC / "InfoScene.tsx").read_text(encoding="utf-8")
    assert 'door={(cur.b as { door?: string }).door}' in info and '{ drink: "water", eat: tasteOf(grAll ?? gr, g)' in info


def test_door_rules():
    def ep(bg, **beat):
        return {"scenes": [{"id": 1, "visual": {"bg": bg, "beats": [{"at": 0, **beat}]}}]}
    errs = []
    validate._door_rules(ep("toon_bodega", door="slide"), errs)
    validate._door_rules(ep("toon_bodega", door="swing"), errs)
    assert errs == []
    validate._door_rules(ep("toon_bodega", door="revolving"), errs)
    validate._door_rules(ep("street", door="slide"), errs)
    assert len(errs) == 2


def test_avoid_goes_around(tmp_path):
    import subprocess, shutil
    if not shutil.which("node") or not (SRC.parent / "node_modules/esbuild").exists():
        return
    js = """
const {outputFiles} = require("esbuild").buildSync({entryPoints:["src/Actions3D.ts"], bundle:true, format:"cjs", platform:"node", external:["three"], write:false});
const m = new Function("module","require",outputFiles[0].text+"; return module.exports;")({},require);
const box = {x0:-0.5,x1:0.5,z0:-2.5,z1:-1.5};
const p = m.avoid([[0,0],[0,-4]],[box]);
const hit = (a,b)=>{for(let s=0;s<=1;s+=0.02){const x=a[0]+(b[0]-a[0])*s,z=a[1]+(b[1]-a[1])*s;if(x>box.x0-0.3&&x<box.x1+0.3&&z>box.z0-0.3&&z<box.z1+0.3)return true;}return false;};
for(let i=0;i<p.length-1;i++) if(hit(p[i],p[i+1])) throw new Error("atraviesa "+JSON.stringify(p));
if (p.length < 3) throw new Error("no rodea");
"""
    subprocess.run(["node", "-e", js], cwd=SRC.parent, check=True)


def test_new_cast_needs_approval():
    """Reparto nuevo (19-12-2026): construido, pero no se usa hasta que Luis apruebe aspecto y voces."""
    def ep(who):
        return {"format": "humor", "scenes": [{"id": 1, "speaker": who, "visual": {"bg": "toon_bank", "beats": [{"at": 0, "graphic": [
            {"type": "mascot", "who": "earl"}, {"type": "mascot", "who": who}]}]}}]}
    ch = {"humor": {"family_approved": True, "family": {w: {"voice": "X"} for w in validate.CAST_NEW}}}
    errs = []
    validate._family_rules(ep("cop"), errs, ch)
    assert any("cast_approved" in e for e in errs)
    errs = []
    validate._family_rules(ep("cop"), errs, {"humor": {**ch["humor"], "cast_approved": True}})
    assert not any("cast_approved" in e for e in errs)
    ts = (SRC / "Toon3D.tsx").read_text(encoding="utf-8")
    for w in validate.CAST_NEW:
        assert f"  {w}: {{ h:" in ts and any(f"  {w}: {{ {k}:" in ts for k in ("fur", "hood", "role"))
