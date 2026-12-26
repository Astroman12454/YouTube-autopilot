"""Cómo se cogen, se llevan y se comen las cosas (Luis, 23-12-2026: «parece que lleva el pavo dado la vuelta o que pasa de mano a
mano rapidísimo»). Pruebas sobre el texto del motor, como el resto de esta carpeta."""
from pathlib import Path

SRC = (Path(__file__).resolve().parents[1] / "render" / "src" / "Toon3D.tsx").read_text(encoding="utf-8")
THINGS = (Path(__file__).resolve().parents[1] / "render" / "src" / "HandThings.ts").read_text(encoding="utf-8")


def test_la_mano_del_objeto_no_se_elige_en_cada_fotograma():
    assert "export function propInLeft(" in SRC
    assert "? false : r[0] > r[2]" not in SRC          # la regla antigua: el brazo más alto en ese instante
    assert SRC.count("propInLeft(p.pose, run || walk") == 3


def test_lo_que_se_lleva_no_se_vuelca():
    assert "export function uprightProps(" in SRC and "export const FOLLOW_HAND" in SRC
    assert "o.userData.upright = !FOLLOW_HAND.has(n)" in SRC
    assert "uprightProps(e3.root, t)" in SRC and "uprightProps(e2.root, t)" in SRC   # protagonista y acompañante
    for name in ("turkey", "coffee", "burger", "cup"):
        assert f'"{name}"' not in SRC.split("export const FOLLOW_HAND")[1].split(";")[0]


def test_lo_grande_con_las_dos_manos():
    assert '"turkey"' in SRC.split("export const TWO_HANDS")[1].split(";")[0]
    assert "TWO_HANDS.has(held) && CARRY_IDLE.has(p.pose)" in SRC


def test_comer_y_beber_llegan_a_la_boca():
    assert "export const MOUTH_AT" in SRC and "SIP_TILT" in SRC and "o.userData.mouthK" in SRC
    assert "export const CONTAINERS" in SRC and "CONTAINERS.has(prop)) return true" in SRC   # el cubo, en la otra mano
    assert "hotdog: [0, 0, Math.PI / 2]" in SRC      # el perrito, atravesado


INFO = (Path(__file__).resolve().parents[1] / "render" / "src" / "InfoScene.tsx").read_text(encoding="utf-8")


def test_lo_que_se_lleva_no_baja_al_empezar_cada_frase():
    line = [l for l in SRC.splitlines() if "TWO_HANDS.has(held) && CARRY_IDLE.has(p.pose)" in l][0]
    assert "A.sh.rotation.set(-0.5, 0, s * 0.06)" in line     # sin multiplicar por la entrada del beat


def test_quien_come_prueba_lo_que_lleva_el_otro():
    assert 'turkey: "drumstick"' in INFO and "eat: tasteOf(grAll ?? gr, g)" in INFO
    assert '"drumstick", "cookie", "notepad"' in SRC and "drumstick: t(" in THINGS


def test_primer_plano_con_rotulo_deja_la_cabeza_debajo():
    assert "FACE_BAND_BACK" in SRC and "faceBand = !!wide" in SRC
    assert 'OVERLAY_SAFE_Y + (move === "face" ? FACE_BAND_LOW : 0)' in SRC


def test_el_trozo_sube_a_la_boca_al_comer_de_un_recipiente():
    assert 'export const PIECE: Record<string, string> = { fries: "fry", popcorn: "kernel"' in SRC
    assert "fry: t(" in THINGS and "kernel: t(" in THINGS
    assert SRC.count("bite(") >= 5          # Earl, Rocco, Gary y reparto, familia (y su definición)
    assert "o.userData.headRef" in SRC      # la boca es la de su propio cuerpo, no la primera cabeza de la raíz


def test_coger_un_objeto_es_un_solo_gesto():
    assert "export const GRAB_AT = 0.38" in SRC and "pickBend(bt)" in SRC


def test_gesto_de_mano_en_primer_plano_y_pulgar_que_se_ve():
    assert 'export const FACE_HAND = new Set(["thumbs_up", "wave", "point", "salute"]);' in SRC
    assert "if (faceShot && FACE_HAND.has(p.pose))" in SRC
    cartoon = (Path(__file__).resolve().parents[1] / "render" / "src" / "Cartoon.ts").read_text(encoding="utf-8")
    assert "export const THUMB_UP: [number, number] = [0.04, 0.085];" in cartoon


def test_sello_legible_y_jamon_asado():
    assert "STAMP_PAPER = 0.9, STAMP_CH = 90" in INFO and 'fill="#fff8ec" opacity={STAMP_PAPER}' in INFO
    assert "k: 0.62" not in INFO.split("export function stampSpot")[1].split("const Stamp")[0]   # ya no se encoge ni se va a un lado
    kit = (Path(__file__).resolve().parents[1] / "render" / "src" / "KitSets.ts").read_text(encoding="utf-8")
    assert "function roastHam(" in kit and kit.count("roastHam(A, k, g, hx") == 2


def test_entrar_por_la_puerta_de_cerca_y_ojos_saltones_con_compania():
    fr = (Path(__file__).resolve().parents[1] / "render" / "src" / "Framing.ts").read_text(encoding="utf-8")
    assert "export function followIn(" in fr and "FOLLOW_MAX = 2.0, FOLLOW_FILL = 0.4" in fr
    assert 'if (door === "enter" && !insert && cast.length === 1 && move !== "face") followIn(c, cast[0], PERSON_M);' in SRC
    cartoon = (Path(__file__).resolve().parents[1] / "render" / "src" / "Cartoon.ts").read_text(encoding="utf-8")
    assert "export const EYES_NEAR: [number, number] = [0.7, 0.45];" in cartoon and "setTakeNear(!!person2);" in SRC


def test_moto_de_agua_con_forma_de_moto_de_agua():
    cartoon = (Path(__file__).resolve().parents[1] / "render" / "src" / "Cartoon.ts").read_text(encoding="utf-8")
    jet = cartoon.split('kind === "jetski") {')[1][:2600]
    assert "ConeGeometry" in jet and "parabrisas" in jet and "asiento" in jet     # proa en punta, parabrisas y asiento


def test_la_cabeza_se_mide_con_gorra_y_orejas():
    fr = (Path(__file__).resolve().parents[1] / "render" / "src" / "Framing.ts").read_text(encoding="utf-8")
    assert "export function headTopPx(" in fr and "top = Math.min(top, headTopPx(c, h, screenH));" in fr
    assert "HEAD_TOP_M * h.getWorldScale" not in fr      # la estimación «cuello + 0,44 m» ya no decide el encuadre


def test_carro_camioneta_y_coche_de_golf_rehechos():
    cartoon = (Path(__file__).resolve().parents[1] / "render" / "src" / "Cartoon.ts").read_text(encoding="utf-8")
    assert "export const TRUCK_K = 0.68;" in cartoon and "g.scale.setScalar(TRUCK_K); lift = 1.02 * TRUCK_K;" in cartoon
    cart = cartoon.split('if (kind === "cart") {')[1].split('kind === "scooter"')[0]
    assert "opacity: 0.55" not in cart and "barrotes" in cart        # alambre, no paneles translúcidos
    assert "TorusGeometry(0.11" in cartoon.split("// golf")[1][:2600]   # volante


def test_cocina_con_detalle_y_cartel_luminoso_tras_el_titular():
    kit = (Path(__file__).resolve().parents[1] / "render" / "src" / "KitSets.ts").read_text(encoding="utf-8")
    run = kit.split("  kitchen_run(A, k, x, z, ry, o) {")[1].split("  lockers(A, k, x, z, ry, o) {")[0]
    for word in ("azulejos", "tostadora", "hervidor", "fregadero", "muebles altos"):
        assert word in run
    assert "g.userData.wallSign = true;   // como los demás letreros" in kit
    assert "export const SIGN_SIDE = 260;" in SRC


def test_primer_plano_de_dos_caben_las_dos_caras():
    assert "const two = faceSep > 0 ? (faceSep / 2 + FACE_HEAD_HALF) / FACE_TAN_X : 0;" in SRC
    assert "faceSep = person2 && w1 && w2 ? Math.hypot(w1.X - w2.X, w1.Z - w2.Z) : 0;" in SRC


def test_las_tres_pendientes_de_la_noche_del_23():
    crowd = (Path(__file__).resolve().parents[1] / "render" / "src" / "Crowd3D.ts").read_text(encoding="utf-8")
    assert "export const TABLE_BOOST = 0.22, TABLE_NEAR = 1.5;" in crowd and "p.cushion" in crowd and "(boost ? PAD : 0) - u.y" in crowd   # 25-12-2026: los muslos en el asiento y un cojín fino, la cara igual de alta
    # recoger del suelo: el objeto está visible desde el principio y sube con la mano
    assert "export function pickBend(" in SRC and "export function pickFloor(" in SRC and "g0.visible = b >= GRAB_AT" not in SRC
    assert 'if (!pickProp) return; const r = pickBend(bt);' in SRC and SRC.count("pickProp = (p as { gap?: number }).gap === undefined ? (p as { prop?: string }).prop : undefined;") == 4
    # el objeto reacciona
    assert "export const JOLT_POSES = new Set([" in SRC and "JOLT_UP * jolt" in SRC
    # plano corto del objeto
    assert '"face", "prop"] as const;' in SRC and 'move === "prop" && !insert && heldEats && heldOn' in SRC and "thingAndFace(c, THING_PTS" in SRC   # comiendo, el de siempre; lo demás, la cara y la cosa (26-12-2026)
    assert "export function propNamed(" in INFO and 'const camMove = propCut ? "prop"' in INFO
    val = (Path(__file__).resolve().parents[1] / "engine" / "validate.py").read_text(encoding="utf-8")
    assert '"track", "face", "prop")' in val


def test_treinta_mejoras_tanda_a():
    kit = (Path(__file__).resolve().parents[1] / "render" / "src" / "KitSets.ts").read_text(encoding="utf-8")
    act = (Path(__file__).resolve().parents[1] / "render" / "src" / "Actions3D.ts").read_text(encoding="utf-8")
    assert "g.userData.wallSign = true; g.userData.signY = ys;" in kit and "SIGN_V.y += (o.userData.signY as number) ?? 0;" in SRC   # 17
    assert "0x1a1a22, 0, H / 2, -0.06, g);" not in act and "un pasillo en penumbra" in act                                       # 18
    assert 'export const DROP_POSES = new Set(["fall", "lie", "faint"])' in SRC                                                  # 3
    assert 'export const HOT_PROPS = ["coffee", "mug", "soup"' in SRC and "ch.userData.steam" in SRC and "ch.userData.crumb" in SRC     # 1 y 2


def test_treinta_mejoras_muebles():
    kit = (Path(__file__).resolve().parents[1] / "render" / "src" / "KitSets.ts").read_text(encoding="utf-8")
    assert "cojines de respaldo, un cojín suelto" in kit and "imanes, un dibujo sujeto con imán" in kit      # 20 y 24
    assert "una olla en el fuego" in kit and "la tele echa algo" in kit                                      # 24 y 25


def test_treinta_mejoras_dar_flecha_y_libreta():
    assert "export const GIVE_AT = 0.5, GIVE_HOLD = 0.45;" in SRC and "const takes = !!hero && hero.pose === \"give\"" in SRC   # 4
    assert "castMark?: number;" in SRC and "b.s.userData.castArrow" in SRC                                                  # 11
    assert "export function castNamed(" in INFO and "castMark={castNamed(" in INFO
    assert 'write: "notepad"' in INFO and "notepad: t(" in THINGS                                                     # 10


def test_treinta_mejoras_las_doce_ultimas():
    crowd = (Path(__file__).resolve().parents[1] / "render" / "src" / "Crowd3D.ts").read_text(encoding="utf-8")
    kit = (Path(__file__).resolve().parents[1] / "render" / "src" / "KitSets.ts").read_text(encoding="utf-8")
    assert "dr.userData.splash = i" in SRC and 'export const DRINKS = new Set(["coffee", "mug", "cup", "water"' in SRC   # 5
    assert "export const EAR_AT" in SRC and 'g0.userData.earK = ps0 === "phone"' in SRC                                      # 6
    assert "PICK_REACH: [number, number] = [0, 0];" in SRC                                                                   # 7, apagada
    assert "const toast = hero.pose === \"cheer\" && DRINKS.has(hero.prop ?? \"\")" in SRC                                   # 9
    assert "const nib = seated && !!boost" in crowd and 'if (p.pose === "sit" && (p0 as { nib?: boolean }).nib)' in SRC      # 13
    assert "fitSeat(p.chair, m.root)" in crowd                                                                               # 16 (25-12-2026: su silla, a su medida; sin reposapiés)
    assert "export function focusWords(" in kit and "const setCut = !!shot?.extra" in INFO                                   # 28
    assert "bl.userData.blob = true" in SRC and "if (ch.userData.blob) ch.visible = fk > 0.6;" in SRC                        # 30
