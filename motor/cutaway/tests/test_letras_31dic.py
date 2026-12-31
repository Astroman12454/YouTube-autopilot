"""31-12-2026: cada letrero con su letra (Letters.ts) y los números de pantalla (Digits.ts). Todo lo escrito dentro del dibujo iba con la letra de los subtítulos, y la cuenta atrás era un rectángulo negro."""
import json
import subprocess

from cutaway.tests.test_decorado_30dic import RENDER, SRC, rig

HEAD = """
import { createRequire } from "node:module"; import path from "node:path"; import { tmpDir } from "./tools/tmpdir.mjs"; import { pathToFileURL } from "node:url";
const require = createRequire(process.cwd() + "/package.json"), { build } = require("esbuild"), file = path.join(tmpDir("letras-"), "l.mjs");
await build({ stdin: { contents: 'export * from "./Letters"; export {setUpgrades} from "./upgrades";', resolveDir: path.resolve("src"), loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: file, logLevel: "error" });
const L = await import(pathToFileURL(file).href); const out = {};
"""


def js(code: str) -> dict:
    p = subprocess.run(["node", "--input-type=module", "-e", HEAD + code + "\nconsole.log(JSON.stringify(out));"], cwd=RENDER, capture_output=True, text=True)
    assert p.returncode == 0, p.stderr[-2000:]
    return json.loads(p.stdout.strip().splitlines()[-1])


def test_each_sign_wears_its_own_letter():
    """La panadería, cursiva; el juzgado, de piedra; la caja, de plantilla. Las pantallas y los números, como estaban."""
    want = {"BAKERY": "cursiva", "COUNTY COURT": "piedra", "R.I.P. SANDWICH": "piedra", "FRAGILE": "plantilla", "POST OFFICE": "taco", "WANTED": "oeste", "NO PARKING": "via", "GRAND OPENING": "feria", "SORRY WE MISSED YOU": "rotulador", "FRANKLIN TIMES": "imprenta"}
    r = js(f"""for (const w of {json.dumps(list(want))}) out[w] = L.voiceFor("panel", w); out.phone = L.voiceFor("chat_phone", "WHO'S THIS?"); out.tv = L.voiceFor("tv_show", "BAKERY"); out.neon = L.voiceFor("neon", "THE NEXT BAR"); out.bam = L.voiceFor("wave_words", "CLANK");
      out.num = L.faceFor("panel", "$4.99"); out.same = L.faceFor("storefront", "TODD'S").f === L.faceFor("storefront", "TODD'S").f; out.shop = !!L.voiceFor("storefront", "TODD'S"); out.wall = !!L.voiceFor("wall_art", "XYLO QUARTZ"); out.name = L.voiceFor("cottage", "EARL"); out.cap = L.voiceFor("actor", "BAKERY"); out.door = L.voiceFor("auto_door", "BANK");""")
    for w, v in want.items():
        assert r[w] == v, (w, r[w])
    assert r["phone"] is None and r["tv"] is None and r["num"] is None and r["neon"] == "neon" and r["bam"] == "comic" and r["same"] and r["shop"] and r["wall"], r
    assert r["name"] is None and r["cap"] is None and r["door"] == "piedra", r   # la gorra y la camiseta de los personajes no se tocan


def test_every_letter_is_in_the_repo_with_its_licence():
    r = js("out.faces = [...new Set(Object.values(L.FACES).flat().map((f) => f.f))]; out.files = L.FILES;")
    files = {f: n for f, n, _ in r["files"]}
    assert set(r["faces"]) <= set(files), set(r["faces"]) - set(files)
    for f, n in files.items():
        d = RENDER / "public/fonts"
        assert (d / f"{n}.woff2").stat().st_size > 4000 and (d / f"LICENSE-{n}.txt").stat().st_size > 1000, f


def test_the_new_letter_fits_where_the_old_one_was():
    """Nunca más ancha que la de antes, centrada a la misma altura, y quien mide sigue midiendo con la de siempre. Sin el acabado nuevo, o en una pantalla, no cambia nada."""
    r = js("""const wide = { "Montserrat": 0.8, "Alfa Slab One": 0.9, "Lobster": 0.4, "Oswald": 0.45 }, fam = (f) => /px "?([^",]+)/.exec(f)[1], size = (f) => Number(/([\\d.]+)px/.exec(f)[1]);
      const P = { fillText(s, x, y) { this.log.push({ s, y, f: fam(this.font), px: size(this.font), w: this.measureText(s).width }); }, strokeText() {} }; L.wearLetters(P);
      const ctx = () => { const c = Object.create(P); Object.assign(c, { canvas: {}, log: [], font: "900 100px Montserrat, Arial", st: [], fillStyle: "#000", measureText(s) { const z = size(this.font); return { width: s.length * z * (wide[fam(this.font)] ?? 0.7), actualBoundingBoxAscent: 0.35 * z, actualBoundingBoxDescent: 0.35 * z }; }, save() { this.st.push(this.font); }, restore() { this.font = this.st.pop(); } }); return c; };
      const go = (kind, o, s) => { const c = ctx(); L.lettered(kind, o, () => c.fillText(s, 0, 50)); c.fillText("AFTER", 0, 50); return { ...c.log[0], font: c.font, after: c.log[1].f }; };
      out.off = go("storefront", { text: "BAKERY" }, "BAKERY"); L.setUpgrades(["clean_frame"]); out.bakery = go("storefront", { text: "BAKERY" }, "BAKERY"); out.wide = go("panel", { text: "POST OFFICE" }, "POST OFFICE"); out.phone = go("chat_phone", { msgs: ["BAKERY"] }, "BAKERY"); const c = ctx(); c.fillText("BAKERY", 0, 0); out.loose = c.log[0];""")
    assert r["off"]["f"] == "Montserrat" and r["phone"]["f"] == "Montserrat" and r["loose"]["f"] == "Montserrat"   # lo que se pinta fuera de una pieza no se toca
    b, w = r["bakery"], r["wide"]
    assert b["f"] in ("Lobster", "Shrikhand") and b["s"] == "Bakery" and b["w"] <= 6 * 80 + 0.01 and b["font"].startswith("900 100px Montserrat") and b["after"] == b["f"], b
    assert w["f"] == "Alfa Slab One" and w["s"] == "POST OFFICE" and abs(w["w"] - 11 * 80) < 0.5 and w["y"] == 50, w   # la más ancha encoge hasta caber


def test_the_words_of_a_piece_come_from_its_options():
    r = js("""out.a = L.wordsOf({ text: ["JOE'S", "DINER"], c: "#ff00aa", who: "GARY", pose: "stand", w: 2 }); out.b = L.wordsOf({ sign: "OPEN", mood: "HAPPY" }); out.c = [L.lowered("JOE'S DINER"), L.lowered("DJ BASS"), L.lowered("EST. 1952")];""")
    assert r["a"] == "JOE'S ¦ DINER" and r["b"] == "OPEN" and r["c"] == ["Joe's Diner", "DJ Bass", "Est. 1952"], r


def test_the_countdown_is_a_real_display():
    """Con su caja, su luz en la pared y números de rayas; quieta mientras no cambia (latía sin parar)."""
    s = (SRC / "Digits.ts").read_text(encoding="utf-8")
    assert "Math.sin(t * 6)" not in s and "halo(g" in s and "segText(" in s
    assert 'export { bigDigits } from "./Digits"' in (SRC / "Pieces34.ts").read_text(encoding="utf-8")
    r = rig("""const b = R.SETS["toon_mteleven"](), D = b.s.children.find((o) => o.userData.pieza === "big_digits"); let n = 0, w = null; D.traverse((o) => { if (o.isMesh) n++; if (o.userData.ancho) w = o.userData.ancho; }); out.n = n; out.w = w;""")
    assert r["n"] >= 6 and r["w"] and 0.5 < r["w"][1] < 2.6, r


def test_a_sign_on_a_table_does_not_sink_into_it():
    """La placa «DEFENSE» bajaba nueve centímetros para no pisar la barba de quien la tiene delante, y se metía en la madera. Lo que está apoyado no baja; lo que cuelga, sí."""
    r = rig("""const S = new THREE.Scene(), T = new THREE.Group(), P = new THREE.Group(), put = (g, w, h, d, y) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial()); m.position.y = y; g.add(m); }; put(T, 1.9, 0.05, 0.7, 0.75); T.userData.pieza = "table"; put(P, 0.6, 0.2, 0.03, 0.1); P.userData.pieza = "name_plate"; S.add(T, P);
      const at = (y) => { P.position.y = y; S.updateMatrixWorld(true); const v = Fr.restOf(S, P); return v === Infinity ? -1 : v; }; out.on = at(0.775); out.near = at(0.805); out.hung = at(1.4);""")
    assert abs(r["on"]) < 1e-6 and abs(r["near"] - 0.03) < 1e-6 and r["hung"] == -1, r


def test_letters_know_the_sticker_they_are_on():
    """Las piezas se funden en una malla con el color en los vértices, y el cascarón negro del contorno lo tapaba todo: la caja y su pegatina parecían del mismo color y «FRAGILE» se iba al cartón."""
    r = rig("""const S = new THREE.Scene(), quad = (w, h, z, c, side) => { const g = new THREE.PlaneGeometry(w, h).toNonIndexed(), n = g.attributes.position.count, k = new Float32Array(n * 3), col = new THREE.Color(c); for (let i = 0; i < n; i++) k.set([col.r, col.g, col.b], i * 3); g.setAttribute("color", new THREE.BufferAttribute(k, 3)); g.translate(0, 0, z); return g; };
      const a = quad(3, 2, -0.02, 0xd0a067), b = quad(0.8, 0.4, -0.01, 0xffffff), pos = [...a.attributes.position.array, ...b.attributes.position.array], col = [...a.attributes.color.array, ...b.attributes.color.array], g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 2 ? 1 : 0)), 3));
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true })), hull = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 2.1), new THREE.MeshBasicMaterial({ color: 0x101018, side: THREE.BackSide })); hull.position.z = 0.005; const w = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.2), new THREE.MeshBasicMaterial()); S.add(m, hull, w); S.updateMatrixWorld(true);
      const R1 = Wo.reliefOf(S, { o: w, hw: 0.3, hh: 0.1, mine: false }, new Set([w])); out.t = [R1.tone(0, 0), R1.tone(0.35, 0.1), R1.tone(1, 0)];""")
    a, b, c = r["t"]
    assert a is not None and a == b and c is not None and c != a, r


def test_who_is_inside_a_seat_sits_whatever_he_does():
    """El astronauta con la radio («grab») estaba de pie DENTRO del asiento, con las piernas atravesando el cojín. Y el asiento, aunque vaya pegado a una pared de mandos, baja a su medida."""
    r = rig("""for (const n of ["xkbl", "xkbk"]) { const { b } = site(n); let h = null, low = null; b.s.traverse((o) => { if (o.userData.celActor && o.userData.who === "hero") h = o; if (o.userData.lowered) low = o.userData.lowered; }); out[n] = { sat: h.userData.seatedNow, low }; }""")
    for n, q in r.items():
        assert q["sat"] > 0.99 and q["low"] and q["low"][0] > 0.1, (n, q)


def test_a_dark_room_has_a_dark_ceiling():
    """Las salas puestas a mano llevaban siempre el techo crema: en la recreativa o en la cámara del banco era lo que más brillaba de todo el plano."""
    r = rig("""const lum = (c) => 0.3 * c.r + 0.59 * c.g + 0.11 * c.b; for (const n of ["mtsafe", "arcadebar", "turkeyhug"]) { const q = R.ROOMS["toon_" + n], { b } = site(n); let best = null; b.s.traverse((o) => { if (!o.isMesh || !o.geometry.attributes.position) return; const x = new THREE.Box3().setFromObject(o), s = x.getSize(new THREE.Vector3()); if (Math.abs(x.min.y - q.ceil) < 0.02 && s.x > 8 && s.z > 8 && s.y < 0.5) best = o; }); const M = best && (Array.isArray(best.material) ? best.material[0] : best.material); out[n] = { set: q.ceilC ?? null, l: M ? lum(M.color) : null }; }
      out.told = Object.values(R.ROOMS).filter((q) => q.ceilC !== undefined).length;""")
    assert r["mtsafe"]["set"] is None and r["arcadebar"]["set"] is None and r["told"] > 5, r
    assert r["arcadebar"]["l"] is None or r["arcadebar"]["l"] < 0.4, r


def test_animals_have_legs_of_one_piece():
    """La caña era otro tubo metido en el muslo y en la rodilla salía una raya a mordiscos."""
    src = {f: (SRC / f).read_text(encoding="utf-8") for f in ("Pieces.ts", "Pieces2.ts", "Pieces19.ts", "KitSets.ts", "Pieces7.ts")}
    assert "export function beastLeg(" in src["Pieces7.ts"]
    for f in ("Pieces.ts", "Pieces2.ts", "Pieces19.ts", "KitSets.ts"):
        assert "beastLeg(k, " in src[f], f


def test_the_camera_does_not_go_where_it_would_cut_a_face():
    s = (SRC / "Toon3D.tsx").read_text(encoding="utf-8")
    assert 'how("caras enteras: no se acerca")' in s


def test_smoke_is_never_made_of_balls():
    """El despegue del cohete y el vapor de los perritos eran esferas sueltas."""
    a, b = (SRC / "Pieces36.ts").read_text(encoding="utf-8"), (SRC / "Pieces16.ts").read_text(encoding="utf-8")
    up = a[a.index("export function rocketUp("):]; up = up[:up.index("\n}\n")]
    cart = next(q for q in b.splitlines() if q.startswith("export function snackCart("))
    assert "puff(g, i" in up and "flameGeo(" in up and "puff(g, i" in cart
