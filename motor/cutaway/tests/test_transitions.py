"""19-12-2026 (Luis): transiciones chulas entre escenas que sigan el dinamismo (no solo cortes secos)."""
import json
import re
import subprocess
from .test_grupos_25dic import needs_node
from pathlib import Path

from cutaway.engine import transitions as T, validate

SRC = Path(__file__).resolve().parents[1] / "render" / "src"


def _sc(i, bg="toon_office", **beat):
    beat.setdefault("graphic", {"type": "mascot", "who": "earl", "pose": "point"})
    return {"id": f"s{i}", "visual": {"kind": "info", "bg": bg, "transition": "cut", "beats": [beat]}}


def _ep(narrs):
    return {"episode_id": "2026-12-20-x-01-en", "format": "humor", "scenes": [{"id": f"s{i}", "narration": n} for i, n in enumerate(narrs)]}


def test_follows_the_action():
    scenes = [_sc(0, graphic={"type": "mascot", "pose": "run", "path": [[0.2, 0], [0.8, -1]]}), _sc(1), _sc(2, graphic={"type": "mascot", "pose": "fall"}),
              _sc(3), _sc(4, "toon_downtown"), _sc(5)]
    ep = _ep(["You run.", "Into the office.", "You slip.", "The boss looks at you.", "Outside now.", "The end."])
    T.choose(ep, scenes)
    trs = [s["visual"].get("transition") for s in scenes]
    assert trs[0] == "cut"                                 # la primera escena no tiene de dónde venir
    assert trs[1] == "whippan" and scenes[1]["visual"]["tr_dir"] == 1   # corría hacia la derecha
    assert trs[2] == "punch"                               # se cae: el estrellón
    assert trs[4] == "swipe" or trs[3] == "swipe"          # de dentro a fuera: el papel de la serie
    assert trs[-1] in ("iris", "smash", "punch", "star")         # el remate final entra fuerte
    assert all(a != b for a, b in zip(trs[1:], trs[2:]))   # nunca la misma dos veces seguidas


def test_hard_cut_and_old_episodes():
    scenes = [_sc(0), _sc(1)]
    ep = _ep(["a", "b"]); ep["scenes"][1]["hard_cut"] = True
    T.choose(ep, scenes)
    assert scenes[1]["visual"]["transition"] == "cut"
    scenes = [_sc(0), _sc(1)]; ep = _ep(["a", "b"]); ep["episode_id"] = "2026-12-18-x-01-en"
    T.choose(ep, scenes)
    assert scenes[1]["visual"]["transition"] == "cut"      # lo ya publicado se renderiza igual


def _tabla(tr: str, name: str) -> dict:
    return {k: int(v) for k, v in re.findall(r"(\w+): (\d+)", re.search(r"export const " + name + r": Record<string, number> = \{([^}]*)\}", tr).group(1))}


def test_render_and_sound_wired():
    ep = (SRC / "Episode.tsx").read_text(encoding="utf-8")
    assert "<TrWrap" in ep and "<TrFx" in ep and "trBehind(tr!)" in ep and "<Freeze frame={0}>" in ep   # centradas en el corte
    tr = (SRC / "Transitions.tsx").read_text(encoding="utf-8")
    assert _tabla(tr, "HTR") == T.FRAMES and _tabla(tr, "PRE") == T.PRE   # el sonido y la imagen, con la misma cuenta
    for k in T.HUMOR:
        assert f'case "{k}"' in tr
    from cutaway.engine import sfx2
    assert set(sfx2.HUMOR_SOUNDS) == set(T.HUMOR)
    assert set(T.HUMOR) <= set(validate.HUMOR_TR) and set(T.HUMOR) <= set(validate.SPEC["transitions"])


def test_new_kinds_follow_the_story():
    sc = [_sc(0), _sc(1), _sc(2), _sc(3, graphic={"type": "mascot", "pose": "cheer"})]
    T.choose(_ep(["a.", "You pass out.", "You fly to the roof.", "You win."]), sc)
    assert [s["visual"]["transition"] for s in sc[1:]] == ["blink", "whipv", "star"]
    assert sc[2]["visual"]["tr_dir"] == -1 and T.pre("blink") == 7


def test_what_the_line_says_picks_the_drawing():
    """25-12-2026: humo si algo desaparece, chorreo del color de lo que se come, el despertador hacia atrás con «ago», el papel al cambiar de sitio."""
    sc = [_sc(k) for k in range(6)]
    T.choose(_ep(["a.", "Your keys disappear.", "Cheese is everywhere.", "Three years ago.", "Everybody is drunk.", "b."]), sc)
    v = [s["visual"] for s in sc]
    assert [x["transition"] for x in v[1:5]] == ["poof", "splat", "spin", "glitch"]
    assert v[2]["tr_tint"] == "#FFC23A" and v[3]["tr_dir"] == -1
    a, b = _sc(0, "toon_kitchen"), _sc(1, "toon_kitchen_wrap")
    assert T.pick(a["visual"], _sc(1, "toon_bakery")["visual"], "x", [], 1)[0] == "swipe"
    assert T._place(a["visual"]["bg"]) == T._place(b["visual"]["bg"])


def test_nothing_that_drips_looks_like_blood():
    for _, c in T.TINTS:
        r, g, b = (int(c[k:k + 2], 16) for k in (1, 3, 5))
        assert g > 0.42 * r, c
    assert T.tint("ketchup on the ceiling") and not T.tint("you open the door")


def test_variety_inside_one_video():
    """Un vídeo de 11 escenas sin nada especial: ninguna más de dos veces ni repetida en tres seguidas."""
    for seed in ("2026-12-26-a-01-en", "2026-12-26-hold-the-door-02-en", "2026-12-27-zz-03-en"):
        sc = [_sc(k, mood="shock") for k in range(11)]
        ep = _ep(["You look at it."] * 11); ep["episode_id"] = seed
        T.choose(ep, sc)
        trs = [s["visual"]["transition"] for s in sc[1:]]
        assert all(trs.count(t) <= 2 for t in trs), trs
        assert all(len(set(trs[k:k + 3])) == 3 for k in range(len(trs) - 2)), trs


@needs_node
def test_scenes_are_never_drawn_twice_without_need():
    """Las que tapan la pantalla no tienen las dos escenas montadas a la vez; los barridos, sí, y estiradas lo que hace falta para que no asome el negro entre ellas."""
    out = subprocess.run(["node", "--input-type=module", "-e", """
import { build } from "esbuild"; import path from "node:path"; import os from "node:os"; import fs from "node:fs";
const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "tr-")), "t.mjs");
await build({ entryPoints: ["src/Transitions.tsx"], bundle: true, platform: "node", format: "esm", outfile: f, logLevel: "error", external: ["react", "remotion", "react-dom", "react/jsx-runtime"] });
let src = fs.readFileSync(f, "utf8"); const here = path.join(process.cwd(), ".tr-test.mjs"); fs.writeFileSync(here, src);
const T = await import(here); fs.unlinkSync(here);
const o = { cover: [...T.COVER], both: Object.keys(T.HTR).filter((k) => T.trAhead(k) + T.trBehind(k) > 0), gap: [] };
for (const [k, L, ax] of [["whippan", 1080, 0], ["whipv", 1920, 1]]) for (const d of [1, -1]) for (let f = 0; f < T.HTR[k]; f++) {
  const g = (s) => { const q = T.trStyle(k, s, f, d), m = q.style.transform.match(/\\((-?[\\d.]+)px\\) scale.\\(([\\d.]+)\\)/), org = q.style.transformOrigin.match(/([\\d.]+)% ([\\d.]+)%/)[ax ? 2 : 1] / 100; const t = +m[1], z = +m[2]; return [t + org * L * (1 - z), t + org * L * (1 - z) + L * z, q.smear[ax]]; };
  const a = g("out"), b = g("in"), over = Math.min(a[1], b[1]) - Math.max(a[0], b[0]); o.gap.push(over - 3 * a[2]); if (Math.min(a[0], b[0]) > 0.6 || Math.max(a[1], b[1]) < L - 0.6) o.hueco = [k, d, f, a, b]; }
console.log(JSON.stringify(o));
"""], cwd=SRC.parent, capture_output=True, text=True, timeout=120)
    assert out.returncode == 0, out.stderr[-1500:]
    o = json.loads(out.stdout.strip().splitlines()[-1])
    assert set(o["cover"]) == {"punch", "swipe", "glitch", "iris", "smash", "blink", "poof", "splat"} and set(o["both"]) == {"whippan", "whipv", "star", "spin"}
    assert min(o["gap"]) >= -1.5 and "hueco" not in o, o


def test_centred_on_his_face():
    """El círculo se cerraba sobre una nube si él estaba a un lado: Toon3D apunta dónde queda la cabeza y las transiciones la leen en ese fotograma."""
    toon, tr, hs = ((SRC / f).read_text(encoding="utf-8") for f in ("Toon3D.tsx", "Transitions.tsx", "HeroSpot.tsx"))
    assert "headSpot(c, e3.root)" in toon and "setHead(sid" in toon and "useSpot(" in tr and "WATCH.forEach" in hs
