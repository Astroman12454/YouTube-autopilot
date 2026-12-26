"""25-12-2026 (Luis: «cómo se ve el cielo, el sol, la luna, los fondos…»): la hora que dice la frase, y la casa de noche."""
import json
from pathlib import Path

from cutaway.engine import daylight as D, validate
from cutaway.tests.test_grupos_25dic import _node

SRC = Path(__file__).parents[1] / "render" / "src"


def test_the_hour_a_phrase_says():
    for text, want in {"It's 3 AM": "night", "THURSDAY 3:12 AM": "night", "It was three AM.": "night", "3:00 PM": "day", "It's three PM.": "day", "12:30 PM": "day",
                       "12 AM": "night", "SUNDAY 6:30 PM": "sunset", "Three in the morning": "night", "The next morning": "day", "I steal one cookie every night": "night",
                       "The whole house is asleep": "night", "The lights go out": "night", "By sunset he owns the town": "sunset",
                       "Rocco hosts bingo night": None, "the night manager": None, "A dark secret": None, "You arrive Thursday": None}.items():
        assert D.hour_of(text) == want, (text, D.hour_of(text))


def _scene(start, text, beats):
    ws = [{"w": w, "s": start + 10 * i, "e": start + 10 * i + 8} for i, w in enumerate(text.split())]
    vis = [{"head": "", "hi": "", "at": 10 * at / 30, "bg": bg, **more} for at, bg, more in beats]
    return {"id": f"s{start}", "start": start, "frames": 10 * len(ws), "words": ws, "visual": {"kind": "info", "bg": beats[0][1], "beats": vis}}


def _run(*scenes, **ep):
    sc = list(scenes)
    D.apply({"format": "humor", **ep}, sc, 30)
    return [(b.get("time_of_day"), b.get("lights")) for s in sc for b in s["visual"]["beats"]]


def test_the_phrase_sets_the_light():
    # la frase partida en dos planos es de noche en los dos, aunque cambie el sitio; y a oscuras si todos duermen
    assert _run(_scene(0, "The first night, the family watches TV.", [(0, "toon_cookiekitchen", {}), (4, "toon_tvroom", {})])) == [("night", None)] * 2
    assert _run(_scene(0, "The whole house is asleep.", [(0, "toon_popkitchen", {}), (3, "toon_popkitchen", {})])) == [("night", "off")] * 2
    # sigue de noche en el mismo sitio, hasta que se dice otra cosa
    a = _scene(0, "It's 3 AM. You want popcorn.", [(0, "toon_tvroom", {}), (3, "toon_tvroom", {})])
    b = _scene(100, "You sit down. The next morning, nobody is home.", [(0, "toon_tvroom", {}), (3, "toon_tvroom", {})])
    assert _run(a, b) == [("night", None), ("night", None), ("night", None), (None, None)]
    # la hora de una tarjeta es de ese momento; en la escena siguiente ya no
    a = _scene(0, "You wake up Thursday.", [(0, "toon_mattress", {"timecard": "THURSDAY 3:12 AM"})])
    assert _run(a, _scene(60, "Forty strangers nap beside you.", [(0, "toon_mattress", {})])) == [("night", None), (None, None)]
    # el sitio nuevo que un beat después dice que son las 3 de la tarde, de día desde el principio
    a = _scene(0, "It's 3 AM.", [(0, "toon_popkitchen", {})])
    b = _scene(40, "You turn around. A family is staring at you.", [(0, "toon_popkitchen", {}), (5, "toon_popkitchen2", {}), (8, "toon_popkitchen2", {"timecard": "3:00 PM"})])
    assert _run(a, b) == [("night", None), ("night", None), (None, None), (None, None)]


def test_the_script_has_the_last_word():
    s = [_scene(0, "It's 3 AM on the moon.", [(0, "toon_moon", {})]), _scene(100, "It's 3 AM.", [(0, "toon_tvroom", {"time_of_day": "day"})]),
         _scene(200, "It's midnight.", [(0, "toon_suburbstreet", {"lights": "party"})])]
    assert _run(*s) == [(None, None), ("day", None), ("night", "party")]
    assert _run(_scene(0, "It's 3 AM.", [(0, "toon_tvroom", {})]), auto_hour=False) == [(None, None)]
    # apagar la luz con la noche puesta a mano: solo en una sala
    assert _run(_scene(0, "The lights go out.", [(0, "toon_tvroom", {"time_of_day": "night"})])) == [("night", "off")]
    assert _run(_scene(0, "The lights go out.", [(0, "toon_suburbstreet", {"time_of_day": "night"})])) == [("night", None)]
    assert "off" in validate.LIGHTS and "day" in validate.TIMES_OF_DAY


def test_windows_show_the_hour_and_glowing_things_are_known():
    out = json.loads(json.dumps(_node("""
const RES = {}, cam = new THREE.PerspectiveCamera(40, 9 / 16, 0.1, 400); cam.position.set(0, 1.6, 8);
for (const n of ["tvroom", "cookiekitchen", "popkitchen", "roccoden"]) { const b = R.SETS["toon_" + n](), at = MOD.Atmos.buildAtmos(), P = b.s.children.filter((o) => o.userData.deHora), S = b.s.children.filter((o) => o.userData.deDia);
  const see = (tod, dark) => { at.update(b.s, undefined, tod, true, cam, 0.5, undefined, !!dark); return [P.filter((o) => o.visible).map((o) => o.userData.deHora).join(), S.filter((o) => o.visible).length]; };
  RES[n] = { day: see(undefined), night: see("night"), dark: see("night", true), sunset: see("sunset"), again: see(undefined), own: b.s.userData.noche ?? null, lamps: MOD.Paint.nightLamps(b.s, false).length, left: MOD.Paint.nightLamps(b.s, true).length }; }
console.log(JSON.stringify(RES));""", 'export * as Atmos from "./Atmos"; export * as Paint from "./Paint";')))
    for n in ("tvroom", "cookiekitchen"):
        o = out[n]
        assert o["day"][0] == o["again"][0] == "" and set(o["night"][0].split(",")) == {"night"} and set(o["sunset"][0].split(",")) == {"sunset"}, (n, o)
        assert o["night"][1] == 0 and o["dark"][1] == o["day"][1], (n, o)      # el sol del suelo se va; a oscuras entra la luna
    assert out["popkitchen"]["own"] == "dark" and out["roccoden"]["own"] == "lamp" and out["tvroom"]["own"] is None
    assert out["tvroom"]["lamps"] >= 1 and out["roccoden"]["lamps"] >= 1


def test_night_is_painted_at_the_end():
    paint, cel, toon = ((SRC / f).read_text(encoding="utf-8") for f in ("Paint.ts", "Cel.ts", "Toon3D.tsx"))
    assert "c = nightRoom(c, id);" in paint and "id > 0.5 && id < 1." in paint       # lo que da luz no se oscurece
    assert "CEL_BASE + celN" in cel and "#elif defined( CEL_LAMP )" in cel
    assert 'setNight(pu, hour === "night"' in toon


def test_the_time_card_wears_the_sky_of_that_hour():
    """La tarjeta de salto de tiempo lleva el cielo de la hora que dice; el VS, sus dos bandas."""
    r = _node("""console.log(JSON.stringify(["THURSDAY 3:12 AM", "THE NEXT MORNING", "2 HOURS LATER", "SUNDAY 6:30 PM", "12:00 PM", "MIDNIGHT", "9 PM"].map((q) => MOD.Cards.hourOf(q))));""", 'export * as Cards from "./BandCards";')
    assert r == ["night", "morning", "later", "evening", "day", "night", "night"]
    info = (SRC / "InfoScene.tsx").read_text(encoding="utf-8")
    assert "return <TimeRibbon" in info and "return <VersusBands" in info


def test_a_flower_pot_does_not_weigh_a_million_points():
    """Las láminas con las esquinas redondas llevan solo los puntos que se notan: una maceta pasaba del millón de vértices en cada fotograma."""
    r = _node("""const RES = {}; for (const n of ["boardroom", "mattress", "villa"]) { let v = 0; R.SETS["toon_" + n]().s.traverse((o) => { if (o.isMesh) v += o.geometry.attributes.position?.count ?? 0; }); RES[n] = v; } console.log(JSON.stringify(RES));""")
    assert all(v < 2_100_000 for v in r.values()), r


def test_the_crowd_carries_drawn_things():
    toon = (SRC / "Toon3D.tsx").read_text(encoding="utf-8")
    for want in ("HG.popcorn(k", "HG.sampleTray(k", "HG.mug(k", "HP.foamFinger(k", "HG.flute(k", "HG.dumbbell(k", "HG.pennant(k", "HG.book(k", "HG.notepad(k"):
        assert want in toon, want


def test_the_phrase_sets_the_weather_even_behind_the_glass():
    for text, want in {"It starts snowing in Texas": "snow", "Make it rain in the club": None, "He storms out of the office": None, "A thunderstorm hits the wedding": "storm",
                       "You walk home in the pouring rain": "rain", "winter snow starts falling outside": "snow", "The storm is my wife": None, "It's raining tacos": None,
                       "It's raining.": "rain", "The wind picks up": "wind", "a snowman": None, "brainstorming session": None}.items():
        assert D.weather_of(text) == want, (text, D.weather_of(text))
    glass, blind = sorted(validate.windowed_sets())[0], sorted(validate.indoor_sets() - validate.windowed_sets())[0]
    say = lambda bg, **b: [q.get("weather") for q in (lambda s: (D.apply({"format": "humor"}, [s], 30), s["visual"]["beats"])[1])(_scene(0, "It starts snowing.", [(0, bg, b)]))]
    assert say("toon_suburbstreet") == ["snow"] and say(glass) == ["snow"] and say(blind) == [None] and say("toon_suburbstreet", weather="rain") == ["rain"]
    errs: list = []
    validate._atmos_rules({"scenes": [{"id": "s1", "visual": {"beats": [{"bg": glass, "weather": "rain"}, {"bg": glass, "weather": "wind"}, {"bg": blind, "weather": "rain"}]}}]}, errs)
    assert len(errs) == 2 and all("interior" in e for e in errs), errs


def test_rain_falls_behind_the_window_and_the_sky_races_on_a_time_card():
    r = _node("""
const RES = {}, cam = new THREE.PerspectiveCamera(40, 9 / 16, 0.1, 400); cam.position.set(0, 1.6, 8);
{ const b = R.SETS.toon_tvroom(), at = MOD.Atmos.buildAtmos(), on = () => b.s.children.filter((o) => o.visible && (o.userData.deHora || o.userData.deTiempo)).map((o) => o.userData.deHora ?? o.userData.deTiempo);
  for (const [n, w, tod] of [["rain", "rain"], ["snow", "snow"], ["both", "rain", "night"], ["wind", "wind"], ["none"]]) { at.update(b.s, w, tod, true, cam, 0.5); RES[n] = [...new Set(on())].sort().join(); } }
{ const b = R.SETS.toon_suburbstreet(), at = MOD.Atmos.buildAtmos(), sun = b.s.children.find((o) => o.isDirectionalLight && o.castShadow), at0 = (k) => { at.update(b.s, undefined, undefined, false, cam, 0.5, cam, false, k); return Math.atan2(sun.position.x, sun.position.z); };
  const cones = (tod) => { at.update(b.s, undefined, tod, false, cam, 0.5, cam); let n = 0; b.s.traverse((o) => { if (o.isMesh && o.parent?.userData.farola && o.material.blending === THREE.AdditiveBlending && o.visible) n++; }); return n; };
  RES.sweep = Math.abs(at0(1) - at0(0)); RES.day = cones(undefined); RES.night = cones("night"); RES.pools = MOD.Paint.nightLamps(b.s, false).length; }
console.log(JSON.stringify(RES));""", 'export * as Atmos from "./Atmos"; export * as Paint from "./Paint";')
    assert r["rain"] == "gray,rain" and r["snow"] == "gray_snow,snow" and r["both"] == "murky,rain" and r["wind"] == r["none"] == "", r
    assert r["sweep"] > 1 and r["day"] == 0 and r["night"] >= 2 and r["pools"] >= 1, r


def test_the_street_at_night_is_lit():
    """Los escaparates dan su propia luz de noche y vuelven a su color de día; y una calle descrita de noche lo es también en la luz."""
    r = _node("""
const RES = {}, cam = new THREE.PerspectiveCamera(40, 9 / 16, 0.1, 400); cam.position.set(0, 1.6, 8); const b = R.SETS.toon_barstreet(), at = MOD.Atmos.buildAtmos(), shop = new Set();
b.s.traverse((o) => { if (o.isMesh && o.material?.userData?.nightLit === "own") shop.add(o.material); });
const glow = (tod) => { at.update(b.s, undefined, tod, false, cam, 0.5, cam); let n = 0; shop.forEach((m) => { if (m.emissive.r + m.emissive.g + m.emissive.b > 0.02 && m.emissiveIntensity > 0.3) n++; }); return n; };
RES.shop = shop.size; RES.night = glow("night"); RES.day = glow("day"); RES.own = b.s.userData.noche; RES.pools = MOD.Paint.nightLamps(b.s, false).map((v) => Math.sign(v.w));
console.log(JSON.stringify(RES));""", 'export * as Atmos from "./Atmos"; export * as Paint from "./Paint";')
    assert r["own"] == "sky" and r["shop"] >= 4 and r["night"] >= r["shop"] - 2 and r["day"] == 0, r
    assert -1 in r["pools"] and 1 in r["pools"], r      # escaparates (solo la acera) y farolas


def test_he_dances_on_the_lights():
    import json as J
    P = {p["name"]: p for p in J.loads((SRC / "kit_places.json").read_text(encoding="utf-8"))["places"]}
    f = next(q for q in P["club"]["props"] if q[0] == "dance_floor")
    assert f[2] - f[4]["d"] / 2 < -6 and f[2] + f[4]["d"] / 2 > 3      # del DJ hasta por delante de sus pies


def test_a_home_has_a_home_ceiling_and_windows():
    """El salón y el cuarto del bebé tenían techo de oficina (placas y fluorescentes); y una de cada dos casas, ninguna ventana por la que ver la hora."""
    r = _node("""
const RES = {}; for (const n of ["tvroom", "living", "nursery", "airbnb", "office", "classroom", "basement"]) { const b = R.SETS["toon_" + n](); let lamps = 0; b.s.traverse((o) => { if (o.name === "plafón") lamps++; }); RES[n] = [lamps, b.s.children.some((o) => o.userData.deHora === "night")]; }
console.log(JSON.stringify(RES));""")
    assert all(r[n][0] >= 2 for n in ("tvroom", "living", "nursery", "airbnb")), r
    assert all(r[n][0] == 0 for n in ("office", "classroom", "basement")), r
    assert r["airbnb"][1] and not r["basement"][1], r
    assert "toon_airbnb" in validate.windowed_sets() and "toon_basement" not in validate.windowed_sets()


def test_the_phone_lights_his_face_in_the_dark():
    cel, toon = ((SRC / f).read_text(encoding="utf-8") for f in ("Cel.ts", "Toon3D.tsx"))
    assert "sh.uniforms.celShade = OWN.shade" in cel and "mix( CEL_SHADE, CEL_LIT, lit )" in cel
    assert "phone_(?!light|dead)" in toon and 'person.prop === "smartphone"' in toon and "screenGlow(" in toon


def test_the_phone_up_close_can_be_read():
    """El plano del móvil era una placa negra; ahora la pantalla dice lo que cuenta la frase y ningún dedo tapa lo escrito."""
    r = _node("""
const RES = { halves: [MOD.PHX.halves("WHERE ARE YOU"), MOD.PHX.halves("SOLD"), MOD.PHX.halves("YOU SAID THAT AN HOUR AGO")] }, b = R.SETS.toon_navyhand();
let scr = null; b.s.traverse((o) => { if (o.isMesh && o.userData.plane && o.material.toneMapped === false && o.geometry.parameters.height === 0.78) scr = o; });
b.s.updateMatrixWorld(true); const own = scr.parent, inv = own.matrixWorld.clone().invert(), box = new THREE.Box3(), v = new THREE.Vector3(); let over = 0, n = 0;
own.traverse((o) => { if (!o.isMesh || !/Capsule/.test(o.geometry.type)) return; const q = o.geometry.attributes.position, m = inv.clone().multiply(o.matrixWorld); box.makeEmpty(); for (let i = 0; i < q.count; i++) box.expandByPoint(v.fromBufferAttribute(q, i).applyMatrix4(m)); if (box.max.z < 0.04) return; n++; over = Math.max(over, Math.min(box.max.x, 0.195) - Math.max(box.min.x, -0.195)); });
RES.lit = scr.material.isMeshBasicMaterial === true; RES.over = over; RES.n = n; console.log(JSON.stringify(RES));""", 'export * as PHX from "./PhoneHand";')
    assert [len(h) for h in r["halves"]] == [2, 1, 2], r
    assert r["lit"] and r["n"] >= 5 and r["over"] < 0.06, r
