"""Las 12 mejoras visuales del 19-12-2026 (Luis: «haz las 10»): conectadas y con control en el validador."""
import json
from pathlib import Path

from cutaway.engine import sfx2, validate as V

SRC = Path(__file__).resolve().parents[1] / "render" / "src"


def test_render_wiring():
    toon = (SRC / "Toon3D.tsx").read_text()
    for k in ("cartoonPass(e3.root", "setLook(", "LOOK_GLSL_DEPTH", "impactAt(", "pov.g.visible = true", "sides?.forEach", "buildMotes(", "popScale(stage!.bt)", "glance:"):
        assert k in toon, k
    assert '"thumbs_up"' in toon and "thumbs_up" in V.POSES_3D
    assert set(V.LOOK_GRADES) == set(__import__("re").findall(r"\b(\w+): \[[\d.-]+, [\d.-]+, [\d.-]+, [\d.-]+, \[", toon.split("export const GRADES")[1].split("};")[0]))
    info = (SRC / "InfoScene.tsx").read_text()
    assert "FreezeTag" in info and "pov: !!g.pov" in info and "grade={tbc && bt" in info
    arms = (SRC / "ClayArms.ts").read_text()
    assert "handRig" in arms and "armSide" in arms
    eyes = (SRC / "ClayEyes.ts").read_text()
    assert "glance" in eyes


def _ep(beat: dict, gr: dict | None = None) -> dict:
    g = {"type": "mascot", "who": "earl", "pose": "stand", **(gr or {})}
    return {"scenes": [{"id": "s1", "visual": {"kind": "info", "bg": "toon_office", "beats": [{**beat, "graphic": g}]}}]}


def test_look_rules():
    e = lambda ep: (lambda errs: (V._look_rules(ep, errs), errs)[1])([])
    assert e(_ep({"freeze": "YEP. THAT'S ME."})) == []
    assert e(_ep({"freeze": "x" * 60}))
    assert e(_ep({"grade": "party"})) == [] and e(_ep({"grade": "rainbow"}))
    assert e(_ep({}, {"glance": "up"})) == [] and e(_ep({}, {"glance": "behind"}))
    assert e(_ep({}, {"sides": {"left": "EGO", "right": "WALLET", "talk": "left"}})) == []
    assert e(_ep({}, {"sides": {"left": "EGO"}}))
    assert e(_ep({}, {"pov": True})) == [] and e(_ep({"stage": "powerup"}, {"pov": True}))


def test_sounds():
    assert len(sfx2.record_scratch()) > 0


def test_second_batch_rules():
    """Segunda tanda (19-12-2026 19:14, «mete todo»)."""
    e = lambda ep: (lambda errs: (V._look_rules(ep, errs), errs)[1])([])
    for tk in V.TAKES:
        assert e(_ep({}, {"take": tk})) == []
    assert e(_ep({}, {"take": "explode"}))
    assert e(_ep({}, {"ride": "cart"})) == [] and e(_ep({}, {"ride": "tank"}))
    assert e(_ep({}, {"sign": "I REGRET NOTHING"})) == [] and e(_ep({}, {"sign": "x" * 30}))
    assert e(_ep({"smash": "cake"})) == [] and e(_ep({"smash": "car"}))
    assert e(_ep({"tv": "BREAKING: EARL WINS"})) == []
    assert e(_ep({"slowmo": True})) == [] and e(_ep({"slowmo": True, "freeze": "YEP. THAT'S ME."}))
    assert e(_ep({"panels": 3})) == [] and e(_ep({"panels": 5}))
    assert e(_ep({"texts": [{"from": "MOM", "msg": "WHERE ARE YOU"}]})) == [] and e(_ep({"texts": [{"from": "MOM"}]}))


def test_second_batch_wiring():
    cart = (SRC / "Cartoon.ts").read_text()
    for k in ("export function takePass", "export function buildPoof", "export function buildSpeed", "export function buildSmash", "export function buildRide"):
        assert k in cart, k
    import re
    def ts_list(name):
        return tuple(re.findall(r'"(\w+)"', cart.split(f"export const {name} = [")[1].split("]")[0]))
    assert ts_list("TAKES") == V.TAKES and ts_list("RIDES") == V.RIDES and ts_list("SMASHES") == V.SMASHES
    toon = (SRC / "Toon3D.tsx").read_text()
    for k in ("takePass(e3.root", "speed?.update(", "poof.update(", "smashObj?.update(", "ride?.update(", "signObj", "tvObj", "focus2:", "cámara en mano"):
        assert k in toon, k
    info = (SRC / "InfoScene.tsx").read_text()
    for k in ("slowmo", "pnl", "Notifs", "poof:"):
        assert k in info, k
    assert "visemeAt" in (SRC / "Speech.ts").read_text() and "setViseme(visemeAt" in (SRC / "Episode.tsx").read_text()
    assert len(sfx2.boing()) > 0


def test_viseme_shapes():
    # desde el 26-12-2026 son doce, medidas en la voz (test_boca_26dic); las cuatro de antes siguen valiendo en las vistas previas sin voz
    sp = (SRC / "ClaySpeech.ts").read_text()
    for k in ("A: { w:", "o: { w:", "e: { w:", "f: { w:", "OLD: Record<string, string> = { O: \"o\", E: \"e\", M: \"m\" }"):
        assert k in sp, k


def test_third_batch():
    """Tercera tanda (19-12-2026 19:35): mareo, símbolos, grieta, fuegos artificiales y lanzar."""
    cart = (SRC / "Cartoon.ts").read_text()
    for k in ("export function buildDizzy", "export function buildEmanata", "export function buildCrack", "export function buildFireworks", "export function throwArc"):
        assert k in cart, k
    toon = (SRC / "Toon3D.tsx").read_text()
    for k in ("dizzy.update(", "ema.update(", "crack.update(", "fireworks?.update(", "throwArc(from, to"):
        assert k in toon, k
    assert "throw" in V.POSES_3D and '"throw"' in toon
    e = lambda ep: (lambda errs: (V._look_rules(ep, errs), errs)[1])([])
    assert e(_ep({"fx": "fireworks"})) == [] and e(_ep({"fx": "lasers"}))


def test_fourth_batch():
    """Cuarta tanda (19-12-2026 19:46): pensamiento, sudor, explosión, rayos, cosas que suben, onda, alma, cabezón, foco y líneas de manga."""
    cart = (SRC / "Cartoon.ts").read_text()
    for k in ("buildThink", "buildSweat", "buildBoom", "buildZap", "buildStream", "buildShock", "buildSoul", "bigHeadScale"):
        assert f"export function {k}" in cart, k
    toon = (SRC / "Toon3D.tsx").read_text()
    for k in ("think?.update(", "sweat.update(", "boom?.update(", "zap?.update(", "stream?.update(", "shock.update(", "soul?.update(", "spot.z > 0.5"):
        assert k in toon, k
    assert "MangaLines" in (SRC / "InfoScene.tsx").read_text()
    e = lambda ep: (lambda errs: (V._look_rules(ep, errs), errs)[1])([])
    for fx in V.FX:
        assert e(_ep({"fx": fx})) == []
    assert e(_ep({"lines": "focus"})) == [] and e(_ep({"lines": "zigzag"}))
    assert e(_ep({"spotlight": True})) == []
    assert e(_ep({}, {"think": "FREE SNACK?"})) == [] and e(_ep({}, {"think": "x" * 40}))
    assert e(_ep({}, {"take": "soul"})) == [] and e(_ep({}, {"take": "bighead"})) == []


def test_fifth_batch():
    """Quinta tanda (19-12-2026 19:55): clones, hielo, tiznado, globos, ángel, diablo, pantalla rota, TO BE CONTINUED, sueño y película antigua."""
    cart = (SRC / "Cartoon.ts").read_text()
    assert "export function buildClones" in cart and "export function buildCostumes" in cart
    toon = (SRC / "Toon3D.tsx").read_text()
    assert "clones?.update(" in toon and "costumes?.update(" in toon and "costumes.lift(" in toon
    info = (SRC / "InfoScene.tsx").read_text()
    for k in ("ScreenCrack", "ToBeContinued", "DreamFrame", "OldFilm"):
        assert k in info, k
    e = lambda ep: (lambda errs: (V._look_rules(ep, errs), errs)[1])([])
    for tk in ("frozen", "burnt", "float", "angel", "devil"):
        assert e(_ep({}, {"take": tk})) == []
    assert e(_ep({"fx": "clones"})) == []
    for fl in ("crack_screen", "tbc", "dream"):
        assert e(_ep({fl: True})) == [] and e(_ep({fl: "yes"}))
    assert e(_ep({"tbc": True, "freeze": "YEP. THAT'S ME."}))
    assert e(_ep({"grade": "oldfilm"})) == [] and e(_ep({"grade": "sepia"})) == []


def test_sixth_batch_overlays():
    info = (SRC / "InfoScene.tsx").read_text()
    for k in ("Newspaper", "Achievement", "Receipt", "TravelMap"):
        assert f"const {k}: React.FC" in info + (SRC / "BandCards.tsx").read_text(), k
    e = lambda ep: (lambda errs: (V._look_rules(ep, errs), errs)[1])([])
    assert e(_ep({"news": "EARL BANNED FROM COSTCO"})) == [] and e(_ep({"news": "x" * 60}))
    assert e(_ep({"achievement": "ATE THE SAMPLE"})) == []
    assert e(_ep({"receipt": [["PRETZEL", "$9"], ["TOTAL", "$84"]]})) == [] and e(_ep({"receipt": [["A"]]}))
    assert e(_ep({"travel": ["VEGAS", "OHIO"]})) == [] and e(_ep({"travel": ["VEGAS"]}))
    assert e(_ep({}, {"take": "tiny"})) == []


def test_auto_gags():
    from cutaway.engine import gags
    def sc(text, **beat):
        ws = [{"w": w, "s": i * 10, "e": i * 10 + 8} for i, w in enumerate(text.split())]
        return {"start": 0, "words": ws, "visual": {"kind": "info", "bg": "toon_office", "beats": [{"at": 0.0, "graphic": {"type": "mascot", "who": "earl", "pose": "stand"}, **beat}]}}
    ep = {"format": "humor"}
    s1, s2, s3, s4 = sc("Your microwave explodes"), sc("You fall in love with a cashier"), sc("You dream of tacos"), sc("Nothing happens here")
    assert gags.apply(ep, [s1, s2, s3, s4]) == 3
    b = lambda s: s["visual"]["beats"][0]
    assert b(s1)["fx"] == "boom" and b(s2)["graphic"]["take"] == "heart_eyes" and b(s3)["dream"] is True and "fx" not in b(s4)
    s5 = sc("Your microwave explodes", fx="fireworks")   # lo escrito manda
    assert gags.apply(ep, [s5]) == 0 and b(s5)["fx"] == "fireworks"
    s6 = sc("Your microwave explodes", stage="party")
    assert gags.apply(ep, [s6]) == 0
    assert gags.apply({"format": "humor", "auto_gags": False}, [sc("it explodes")]) == 0
    many = [sc("it explodes") for _ in range(6)]
    assert gags.apply(ep, many) == gags.MAX_PER_VIDEO


def test_beat_objects_are_removed():
    """Lo que monta un beat (vehículo, tarta, explosión, clones…) se quita al pasar al beat siguiente de la misma escena (19-12-2026)."""
    toon = (SRC / "Toon3D.tsx").read_text()
    for n in ("fireworks", "boom", "zap", "stream", "clones", "smashObj", "ride"):
        assert f"const {n} = useMemo(() => owned(b.s," in toon, n
    for n in ("fireworks", "boom", "zap", "stream", "clones", "smashObj", "ride", "stink", "breach", "dustFx", "poleObj", "feetFx"):
        assert f"useLayoutEffect(() => () => drop_({n}), [{n}]);" in toon, n   # cada cosa, cuando cambia ella (24-12-2026): con la limpieza común, al salir el público desaparecía el cubo


def test_gags_drive_cover():
    from cutaway.engine.timeline import _punch
    plain = {"graphic": {"type": "mascot", "pose": "stand"}}
    assert _punch({"fx": "boom", **plain}) > _punch(plain)
    assert _punch({"graphic": {"type": "mascot", "pose": "stand", "take": "eyes_pop"}}) > _punch(plain)


def test_seventh_batch():
    cart = (SRC / "Cartoon.ts").read_text()
    assert "export function buildBirds" in cart and "export function buildStepDust" in cart
    toon = (SRC / "Toon3D.tsx").read_text()
    assert "birds.update(" in toon and "stepDust.update(" in toon and "flareLight()" in toon


def test_eighth_batch_reactions():
    toon = (SRC / "Toon3D.tsx").read_text()
    assert "REACT_ZOOM" in toon and "gagBig" in toon and "evBt:" in toon
    assert "REACT_TAKE" in (SRC / "InfoScene.tsx").read_text()


def test_hats():
    cart = (SRC / "Cartoon.ts").read_text()
    import re
    assert tuple(re.findall(r'"(\w+)"', cart.split("export const HATS = [")[1].split("]")[0])) == V.HATS
    assert "hatPass(e3.root" in (SRC / "Toon3D.tsx").read_text() and "function headBox" in cart
    e = lambda ep: (lambda errs: (V._look_rules(ep, errs), errs)[1])([])
    assert e(_ep({}, {"hat": "cowboy"})) == [] and e(_ep({}, {"hat": "sombrero"}))


def test_tenth_batch_overlays():
    info = (SRC / "InfoScene.tsx").read_text()
    for k in ("Stamp", "Rating", "LiveChat", "Loading"):
        assert f"const {k}: React.FC" in info + (SRC / "BandCards.tsx").read_text(), k
    e = lambda ep: (lambda errs: (V._look_rules(ep, errs), errs)[1])([])
    assert e(_ep({"stamp": "DENIED"})) == [] and e(_ep({"stamp": "x" * 20}))
    assert e(_ep({"rating": {"stars": 1, "text": "WORST NAP EVER"}})) == [] and e(_ep({"rating": {"stars": 7}}))
    assert e(_ep({"chat": ["W EARL", "ratio"]})) == [] and e(_ep({"chat": []}))
    assert e(_ep({"loading": "BRAIN"})) == [] and e(_ep({"loading": 3}))


def test_eleventh_batch_overlays():
    info = (SRC / "InfoScene.tsx").read_text()
    for k in ("Poll", "StockChart", "VersusCard", "TimeCard"):
        assert f"const {k}: React.FC" in info + (SRC / "BandCards.tsx").read_text(), k
    e = lambda ep: (lambda errs: (V._look_rules(ep, errs), errs)[1])([])
    assert e(_ep({"poll": {"q": "SHOULD EARL?", "a": ["YES", "NO"], "win": 1}})) == [] and e(_ep({"poll": {"q": "X?", "a": ["A"]}}))
    assert e(_ep({"chart": "crash"})) == [] and e(_ep({"chart": "sideways"}))
    assert e(_ep({"vs": ["EGO", "WALLET"]})) == [] and e(_ep({"vs": ["EGO"]}))
    assert e(_ep({"timecard": "THURSDAY 3:12 AM"})) == [] and e(_ep({"timecard": "x" * 30}))


def test_twelfth_batch_overlays():
    info = (SRC / "InfoScene.tsx").read_text()
    for k in ("IncomingCall", "Typing", "GpsCard", "Calendar"):
        assert f"const {k}: React.FC" in info + (SRC / "BandCards.tsx").read_text(), k
    e = lambda ep: (lambda errs: (V._look_rules(ep, errs), errs)[1])([])
    assert e(_ep({"call": "MOM"})) == [] and e(_ep({"call": "M"}))
    assert e(_ep({"typing": "MOM"})) == [] and e(_ep({"gps": "RECALCULATING"})) == []
    assert e(_ep({"calendar": ["MON", "TUE", "WED"]})) == [] and e(_ep({"calendar": ["MON"]}))
    assert e(_ep({"call": "MOM", "gps": "LOST", "stamp": "DENIED"}))   # 3 rótulos en un beat: no


def test_better_motion():
    toon = (SRC / "Toon3D.tsx").read_text()
    assert "function danceArms" in toon and "function jumpArms" in toon and "export function cheat3q" in toon
    assert toon.count("cheat3q(p.heading") >= 4   # Earl, Gary, familia/reparto: 3/4 de frente al andar
    assert 'ps === "dance" || ps === "jump" || RIGHT_HAND.has(ps)) return false' in toon   # el objeto no cambia de mano al bailar (desde el 23-12, ni en ningún otro gesto: propInLeft)
    assert "strideArms(LA, RA, run, s1)" in toon and "s1 = 0" in (SRC / "ClayArms.ts").read_text()
    sp = (SRC / "Cartoon.ts").read_text(); sp = sp[sp.index("export function buildSpeed("):sp.index("export function buildSmash(")]
    assert "clone(" not in sp and "TorusGeometry" not in sp and "streakGeo()" in sp   # rayas y polvo; ni copias transparentes ni aro en las piernas (24-12-2026)


def test_finish_glow_vignette_and_no_dupe_banner():
    toon = (SRC / "Toon3D.tsx").read_text()
    assert "vec3 glow()" in toon and "c.rgb += glow();" in toon and "viñeta suave" in toon
    com = (SRC / "Comedy.tsx").read_text()
    assert "export function arcadeDupe" in com and "arcadeDupe(txt0" in com
    assert "_head:" in (SRC / "InfoScene.tsx").read_text()


def test_living_gestures():
    toon = (SRC / "Toon3D.tsx").read_text()
    for pose in ("panic", "wave", "cheer", "shrug"):
        assert f'if (p.pose === "{pose}")' in toon, pose          # brazos con movimiento (antes, foto fija)
    for pose in ("panic", "cheer", "shrug"):
        assert f'case "{pose}": {{' in toon, pose                  # y cuerpo
    # 20-12-2026: las palmas abiertas siguen, pero dentro del vocabulario de Natural.ts (golpes irregulares, sin repetir el mismo gesto)
    nat = (Path(__file__).parents[1] / "render/src/Natural.ts").read_text(encoding="utf-8")
    assert "// 0 palmas abiertas con las dos manos" in nat and "talkGesture(p.bt, seed," in toon   # hablar: palmas abiertas al remarcar


def test_face_gestures_and_sign_guard():
    toon = (SRC / "Toon3D.tsx").read_text()
    for pose in ("facepalm", "think", "plead"):
        assert toon.count(f'case "{pose}":') >= 2, pose   # brazos (actArms) y cuerpo (bigPose)
    assert 'case "recoil":' in toon
    e = lambda ep: (lambda errs: (V._look_rules(ep, errs), errs)[1])([])
    assert e(_ep({}, {"sign": "PLEASE", "pose": "plead"}))
    assert e(_ep({}, {"sign": "PLEASE", "pose": "cheer"})) == []


def test_partner_never_turns_its_back():
    toon = (SRC / "Toon3D.tsx").read_text()
    assert "export function faceTurn" in toon and toon.count("faceTurn(") >= 4
    assert "0.6 * Math.atan2(w1.X - w2.X" not in toon and "0.5 * Math.atan2(w2.X - w1.X" not in toon


# 20-12-2026: la altura sobre el suelo ya no se recalcula con wy(vUv): llega como y0 (se aprovecha la posición del píxel central).
def test_cartoon_ink_behind_a_name():
    toon = (SRC / "Toon3D.tsx").read_text()
    assert "const INK_GLSL" in toon and 'has("cartoon_ink")' in toon and "vec3 cartoon(vec3 c)" in toon
    assert "smoothstep(0.05, 0.22, y0)" in toon   # sin contorno a ras de suelo (la hierba se llenaba de puntos)
    import json
    assert "cartoon_ink" in json.loads((SRC.parent.parent / "spec.json").read_text())["upgrades"]


def test_cartoon_ink_is_the_norm():
    from cutaway.engine import validate as VV
    ep = {"format": "humor", "upgrades": []}
    assert VV.clay_on(ep) and VV.hook_upgrades(ep)[:2] == ["clay_depth", "cartoon_ink"]


def test_sides_are_dressed():
    dr = (SRC / "Dressing.ts").read_text()
    assert "function sideFill" in dr and "added += sideFill(" in dr          # franjas laterales (antes solo |x| < 3,2 m)
    assert "function sideWallDecor" in dr and "sideWallDecor(A, k, b, seed, posterTheme(text))" in dr   # cuadros en las paredes de los lados
    assert "function sideGround" in dr and "sideGround(A, k, b.stand, seed, sk)" in dr   # suelo de los lados con matices
