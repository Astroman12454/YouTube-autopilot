"""Tanda del 20-12-2026 (revisión completa del motor): coste del render 3D y tinta de dibujos."""
from pathlib import Path

from cutaway.engine import validate

TOON = (Path(__file__).parents[1] / "render/src/Toon3D.tsx").read_text(encoding="utf-8")


def test_glow_is_computed_once_at_low_resolution():
    # el pase final no toma muestras: lee el resplandor calculado antes en pequeño y ya desenfocado (24-12-2026: antes, 12 puntos sueltos)
    assert "const rtB = small(4), rtH = small(8), rtV = small(8), rtW = small(8), rtG = small(8)" in TOON
    assert "vec3 glow(){ return texture2D(tG, vUv).rgb; }" in TOON
    assert "for (const [m, rt] of p.steps) { p.quad.material = m; r.setRenderTarget(rt); r.render(p.scene, p.cam); } p.quad.material = p.mat;" in TOON
    final = TOON.split("const mat = new THREE.ShaderMaterial")[1].split("depthTest: false")[0]
    assert "2.39996" not in final.split("LOOK_GLSL_DEPTH")[1]   # la espiral de 12 muestras solo queda en el desenfoque de fondo


def test_ink_line_varies_and_inner_lines_are_coloured():
    ink = TOON.split("const INK_GLSL = `")[1].split("`;")[0]
    assert "float w = mix(2.5, 1.15, smoothstep(5., 26., d0))" in ink          # gruesa cerca, fina lejos
    assert "smoothstep(0.08, 0.6, lum)" in ink                                 # más peso en el lado en sombra
    assert "return vec2(de, nn * (1. - de))" in ink                            # silueta y pliegue interior por separado
    assert "c * vec3(0.11, 0.09, 0.14)" in ink                                 # pliegue: el color de la pieza oscurecido, no negro (24-12: más marcado)
    assert "vec3(0.9, 0.92, 1.12)" in ink                                      # sombras de color
    assert "smoothstep(0.05, 0.22, y0)" in ink                                 # (se conserva) nada de contorno en las matas del suelo
    assert "(1. - sky)" in ink                                                 # (se conserva) el cielo no se parte en bandas


def test_30_fps_covers_every_humor_video():
    assert validate.SMOOTH_MAX_WORDS == validate.HUMOR_WORDS[1]   # 24-12-2026: medido a tamaño real, 30 cuesta lo mismo que 15: también en los largos
    ep = {"format": "humor", "style": "toon3d", "scenes": [{"narration": "word " * 110, "visual": {"bg": "toon_office"}}]}
    if validate.clay_on(ep):
        assert validate.smooth_on(ep)
        ep["scenes"][0]["narration"] += "word " * 120              # los de 45–50 s tampoco van ya a tirones
        assert validate.smooth_on(ep)


def test_teaser_moves_in_slow_motion_and_stays_inside_its_scene():
    ep = (Path(__file__).parents[1] / "render/src/Episode.tsx").read_text(encoding="utf-8")
    assert "Math.max(0, Math.min(sceneFrames - 1, at - 4 + Math.round(f * 0.5)))" in ep
    local = lambda at, f, n: max(0, min(n - 1, at - 4 + round(f * 0.5)))   # misma cuenta que teaserLocal
    assert local(14, 0, 200) == 10 and local(14, 23, 200) > local(14, 0, 200)   # avanza: no es una foto
    assert local(2, 0, 200) == 0 and local(198, 23, 200) == 199                  # nunca fuera de la escena


def test_fine_detail_is_restored_before_the_background_blur():
    # el 3D se dibuja al 75 % y se amplía: se devuelve el detalle fino, acotado (sin halos) y antes del desenfoque de fondo
    assert "vec4 c = dof(crisp());" in TOON
    assert "clamp(c.rgb - m, -0.09, 0.09) * 0.65" in TOON


def test_tight_frame_is_the_norm_and_feet_stay_clear_of_captions():
    assert 'c.fov = d.fov * (has("tight_frame") ? 0.84 : 1)' in TOON
    assert '- (has("tight_frame") ? 0.28 : 0)' in TOON               # el mundo sube: los pies no rozan los subtítulos
    ep = {"format": "humor", "upgrades": [], "scenes": [{"narration": "word " * 30, "visual": {"bg": "toon_office"}}]}
    if validate.clay_on(ep):
        assert "tight_frame" in validate.hook_upgrades(ep)           # aprobado por Luis el 20-12-2026 09:57


def test_outdoor_kit_sets_get_layered_far_backdrop_and_painted_sky():
    sky = (Path(__file__).parents[1] / "render/src/ClaySky.ts").read_text(encoding="utf-8")
    kit = (Path(__file__).parents[1] / "render/src/KitSets.ts").read_text(encoding="utf-8")
    assert "export function farBackdrop(" in sky and "export function paintedSky(" in sky and "export const farKind" in sky
    assert "[[150, 0.3, 1.0], [185, 0.56, 1.25], [220, 0.76, 1.6]]" in sky        # tres capas que se aclaran con la distancia
    assert 'root.userData.decor = true; root.userData.air = true; root.userData.paisaje = true;' in sky   # de noche no se oculta: Atmos le da la luz de la hora
    assert "A.skyDome(k, p.sky?.[0] ?? \"#5aa8e8\", p.sky?.[1] ?? \"#dff1ff\", true, { text:" in kit
    assert "farBackdrop(farKind(far.text), far.ground, bot, far.seed)" in TOON and "paintedSky(top, bot, far.seed)" in TOON


def test_big_outdoor_grounds_get_a_detail_texture_by_kind():
    g = (Path(__file__).parents[1] / "render/src/Ground.ts").read_text(encoding="utf-8")
    for kind in ("grass", "paved", "sand", "snow", "dirt"):
        assert f'"{kind}"' in g
    assert "export const GROUND_TILE_M = 12" in g and "for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S])" in g   # casa en los bordes
    assert 'if (typeof c.ellipse !== "function") return null;' in g                 # sin lienzo de verdad: suelo liso, no falla
    assert "groundGrid(w, d), groundMat(c, w, d))" in TOON             # el suelo general
    assert "!road && w * d >= 400 ? groundMat(c, w, d) : T(c)" in TOON              # explanadas grandes sí; calzadas y alfombras no


def test_plain_rooms_get_floor_wall_finish_and_painted_pictures():
    src = Path(__file__).parents[1] / "render/src"
    g, kit, art = ((src / f).read_text(encoding="utf-8") for f in ("Ground.ts", "KitSets.ts", "Art.ts"))
    for kind in ("wood", "tile", "lino", "carpet"):
        assert f'"{kind}"' in g
    assert "export function finishPlainRoom(" in g and "const y0 = H - 1.0 * py;   // friso hasta 1 m" in g
    assert "finishPlainRoom(back, fl, hex(p.floor, 0xd8c8a8)" in kit                  # salas del kit sin acabado propio
    assert "!p.floorTex && p.size !== \"arena\"" in kit                              # las que ya tienen suelo propio, como estaban
    for case in ("paisaje", "mar con velero", "ciudad de noche", "bodegón", "abstracto"):
        assert case in art
    assert 'if (typeof c.ellipse !== "function") return null;' in art                 # sin lienzo de verdad: el rótulo de antes
    assert "paintPlate(pc," in kit and "paintPlate(pc," in TOON                         # pared del fondo del kit y paredes laterales


def test_camera_never_sits_inside_a_piece_or_outside_the_room():
    """21-12-2026: la cabina del avión salía negra 2/3 del beat con «orbit» (cámara bajo los portaequipajes) y los planos laterales
    enseñaban el exterior (±3,2 m en una cabina de 3,8 m); un giro en la calle se metía en un árbol y la grúa del ático entre vigas."""
    t = TOON
    assert "if (room) confine(c.position, room);" in t                       # los planos laterales también se quedan dentro
    assert "const mx = r.hx - (r.plane ? 1.0 : 0.3);" in t                   # lejos de los portaequipajes
    assert "camTop: 2.7" in t and "r.camTop ?? r.ceil - 0.25" in t            # ático: por debajo de las vigas
    assert "export function camBlockers(" in t and "camBlockers(b.s, c.position" in t   # lo que envuelve la cámara no sale en ese fotograma
    assert "la cámara queda dentro o pegada a una pieza" in t                 # y check_sets lo vigila en todos los escenarios


def test_ground_in_front_of_the_character_is_never_a_flat_colour():
    """21-12-2026 (auditoría de los 406 escenarios): el 40 % de abajo del vertical era asfalto, pista o suelo liso."""
    dr = (Path(__file__).parents[1] / "render/src/Dressing.ts").read_text(encoding="utf-8")
    assert "export function foreGround(" in dr and 'm.name = "suelo_delante"' in dr and "m.userData.plane = true" in dr   # plano: no tapa
    for kind in ('"paved"', '"court"', '"grass"', '"sand"', '"snow"'):
        assert f"kind === {kind}" in dr
    assert 'foreGround(A, k, b.stand, seed, surfaceOf(' in dr                         # escenarios del kit
    assert '!k.s.children.some((o) => o.name === "suelo_delante")' in TOON            # y los hechos a mano


def test_smoke_has_no_ink_outline_and_ground_decal_matches_real_ground():
    """21-12-2026: el humo de la parrilla salía como globos con borde de tinta; el aparcamiento sobre hierba llevaba flores en el asfalto;
    en el rodeo la calcomanía quedaba bajo la arena y salían conchas."""
    dr = (Path(__file__).parents[1] / "render/src/Dressing.ts").read_text(encoding="utf-8")
    assert "transparent: true, depthWrite: false })); m.userData.air = true" in TOON          # humo sin profundidad
    assert "(m.transparent && m.opacity < 0.9)" in TOON                                         # ni en el pase de normales
    assert "new THREE.Raycaster(new THREE.Vector3(0, 6, d.stand + 2.3)" in TOON                 # suelo real bajo la calcomanía
    assert "(hit?.point.y ?? 0) + 0.008" in TOON                                                # y encima de él
    assert 'if (g === "sand" && !/beach' in dr                                                  # conchas solo en la playa


def test_house_planks_and_drive_in_movie():
    """21-12-2026: las tablas de la casa sobresalían en las esquinas redondeadas (girando la cámara parecía una torre con aros) y la
    pantalla del autocine estaba en blanco."""
    kit = (Path(__file__).parents[1] / "render/src/KitSets.ts").read_text(encoding="utf-8")
    house = (Path(__file__).parents[1] / "render/src/Pieces2.ts").read_text(encoding="utf-8")
    assert "suburbHouse(this, g, {" in TOON and "rows.push([2 * hw, 0.018, 0.002, 0, y, s * (F + 0.005)])" in house   # tablas planas, pegadas a cada cara (24-12-2026)
    assert "function moviePicture(" in kit and "if (o.movie) moviePicture(" in kit
    assert '"movie": true' in (Path(__file__).parents[1] / "render/src/kit_places.json").read_text(encoding="utf-8")


def test_parking_lots_get_their_own_dressing_theme():
    dr = (Path(__file__).parents[1] / "render/src/Dressing.ts").read_text(encoding="utf-8")
    i = dr.index("const THEMES: Theme[] = [")
    themes = [t for t in dr[i:dr.index("];\n", i)].split("\n  {") if "keys:" in t and "in: true" not in t]
    at = {w: next(j for j, t in enumerate(themes) if w in t) for w in ("parking|", "store|shop", "concourse|stadium")}
    assert '"car"' in themes[at["parking|"]] and at["parking|"] < at["store|shop"] and at["parking|"] < at["concourse|stadium"]     # al aire libre gana a «tienda» y a «estadio»


def test_base_camera_is_still_without_cam():
    """Luis, 21-12-2026: con los personajes parados el suelo se deslizaba (la cámara de base derivaba siempre)."""
    src = TOON
    i = src.index("function poseCamera(")
    body = src[i:src.index("\n}\n", i)]
    assert "Math.sin(t" not in body and "t / 5" not in body


def test_trembles_move_the_torso_not_the_feet():
    """21-12-2026: los temblores (tiritar, gritar, tirar, esconderse, pánico, suplicar) movían el cuerpo entero y los pies resbalaban; y la
    cámara en mano temblaba todo el beat con el personaje quieto."""
    i = TOON.index("function bigPoseInner(")
    body = TOON[i:TOON.index("\n}\n", i)]
    assert "torso.rotation.z = 0;" in body
    for pose in ("shiver", "scream", "pull", "hide", "panic"):
        k = body.index(f'case "{pose}"')
        assert "body.position.x" not in body[k:body.index("return", k)], pose
    assert "0.01 * Math.sin(bt * 13)" not in body
    assert "burst = keep ? 1 : Math.max(0, 1 - hero.bt / 0.7)" in TOON


def test_feet_stay_planted_when_walking_and_running():
    """21-12-2026: el pie apoyado resbalaba ~1,4 m/s andando a 1,3 y se hundía 7 cm (falso movimiento). gaitLegs: fase por pie + pierna de
    dos huesos. Se mide de verdad con tools/foot_skate.mjs (Earl en Node)."""
    import json, re, shutil, subprocess
    import pytest
    render = Path(__file__).parents[1] / "render"
    if not shutil.which("node") or not (render / "node_modules" / "esbuild").exists():
        pytest.skip("sin node/esbuild")
    out = subprocess.run(["node", "tools/foot_skate.mjs"], cwd=render, capture_output=True, text=True, timeout=120).stdout
    res = json.loads(out[out.index("{"):])
    for k, v in res.items():
        slide, sink = (float(x) for x in re.findall(r"([\d.]+) m/s resbala.*hunde ([\d.]+) cm", v)[0])
        assert slide < 0.05 and sink < 1.0, (k, v)


def test_held_gestures_live_and_partner_never_shows_the_back_of_the_head():
    """21-12-2026: el jefe con «give» sostenía el brazo 3 s como un maniquí y, girado hacia Earl + giro del gesto, enseñaba la nuca."""
    assert "const hold = (A: ArmPair" in TOON and 'case "give": { if (held && TWO_HANDS.has(held)) {' in TOON and "RA.sh.rotation.set(-1.45 * e, 0, 0.1); RA.el.rotation.set(-0.15 * e, 0, 0); hold(RA, 1);" in TOON
    i = TOON.index("function bigPose(")
    assert "bigPoseInner(" in TOON[i:i + 900] and "Math.min(0.95, y0 + d)" in TOON[i:i + 1100]


def test_arrival_blends_from_the_stride_and_arms_relax():
    """21-12-2026: al llegar corriendo pasaba de la zancada a «de pie» en un fotograma; los brazos en reposo colgaban rectos."""
    i = TOON.index("export function settle(")
    body = TOON[i:TOON.index("\n}\n", i)]
    assert "gaitLegs(L, R, cycleOf(pd, t, run, st)" in body and "body.rotation.x += (run ? 0.28 : 0.06) * (1 - w)" in body
    assert TOON.count("relaxArms(LA, RA, r, kk);") == 4


def test_bow_comes_back_up():
    """21-12-2026: la reverencia se quedaba doblada todo el beat (no se le veía la cara)."""
    i = TOON.index('case "bow": {')
    assert "bt % 2.6" in TOON[i:i + 400]


def test_person_is_placed_with_the_camera_of_its_own_shot():
    """Revisión 21-12: en los planos laterales Earl quedaba a medias en el borde (se colocaba con la cámara del plano central)."""
    i = TOON.index("export function personWorld(")
    assert "poseCamera(PCAM, d, 0, f.dy, shot);\n  let a = toScreen" in TOON[i:i + 900]


def test_pair_margin_covers_track_and_raised_arms():
    """Revisión 21-12: Gary cortado por el borde en «YOUR WALLET SAYS YES» (plano lateral + track con los brazos en alto)."""
    i = TOON.index("export function pairWorld(")
    assert "mFull = 0.38 * h + 40 + 0.5 * Math.abs(k)" in TOON[i:i + 3000] and "se acercan el uno al otro" in TOON[i:i + 3000]


def test_dialogue_cuts_to_whoever_speaks():
    """21-12-2026 (Luis: «ponte a probar eso»): con `says`, plano medio del que habla y contraplano de Earl cuando contesta."""
    assert "const talkFocus = turn && w1 && w2 && person2" in TOON and "!talkFocus && move !== \"face\"" in TOON
    ep = (Path(__file__).parents[1] / "render/src/Episode.tsx").read_text(encoding="utf-8")
    assert "export function turnAt(" in (Path(__file__).parents[1] / "render/src/Speech.ts").read_text(encoding="utf-8") and "<TurnCtx.Provider value={turnAt(p.scenes, frame)}>" in ep


def test_cast_v2_is_a_named_proposal():
    """21-12-2026: propuesta de aspecto del reparto detrás de un nombre hasta que Luis la apruebe."""
    assert 'const V2 = has("cast_v2")' in TOON


def test_cast_v2_is_the_norm_and_body_v2_is_a_proposal():
    """21-12-2026: Luis aprueba las caras nuevas (cast_v2, norma) y pide mejorar los cuerpos (body_v2, propuesta)."""
    from cutaway.engine import validate
    assert '"cast_v2" not in ups' in (Path(validate.__file__)).read_text(encoding="utf-8")
    assert 'const BODY2 = has("body_v2")' in TOON and "export function torsoShape(" in TOON


def test_belts_hug_the_waist():
    """21-12-2026 (Luis: «los cinturones se ven rarísimos, sobresalen del cuerpo»): cinturón = aro pegado a la cintura, nunca una caja ancha."""
    assert "export function waistBelt(" in TOON and TOON.count("waistBelt(k, torso,") >= 4
    assert "k.box(0.56, 0.07, 0.44, 0x5a3a1a" not in TOON and "k.box(0.42 * sp.belly, 0.06, 0.31 * sp.belly, 0x3a2a1a" not in TOON


def test_hero_body_proposal_behind_its_name():
    """Propuesta 21-12-2026 (cuerpo de Earl, Rocco y Gary): detrás de `hero_body`, sin activar hasta que Luis la apruebe."""
    import json, pathlib
    root = pathlib.Path(__file__).resolve().parents[1]
    assert TOON.count('const HB = has("hero_body")') == 3
    assert TOON.count("roundShoe(k, knee,") == 3 and TOON.count("cartoonShoe(k, ") == 5 and "bigHands([LA, RA]" in TOON   # con el acabado de serie, zapato de Shoes.ts
    exp = json.loads((root / "experiments.json").read_text())
    assert '"hero_body"' in (root / "spec.json").read_text()
    from cutaway.engine import validate
    ups = validate.hook_upgrades({"format": "humor", "scenes": [{"id": "s1", "visual": {"bg": "toon_living"}}]}) if hasattr(validate, "hook_upgrades") else []
    assert "hero_body" in json.dumps(exp)


def test_capture_and_final_encode_quality():
    """21-12-2026 (Luis: «más calidad»): captura JPEG al 95 %, intermedio CRF 12 y final CRF 16 / slow; nunca se vuelve atrás."""
    from cutaway.engine import run
    assert run.CAPTURE_Q == ["--jpeg-quality=95", "--crf=12"]
    src = Path(run.__file__).read_text()
    assert '"-preset", "slow", "-crf", "16"' in src and src.count("*CAPTURE_Q") == 2


def test_hd_3d_norm_keeps_effects_in_reference_pixels():
    """21-12-2026: el 3D se dibuja a tamaño final; tinta, resplandor y nitidez se miden en píxeles de 810 de ancho."""
    assert 'const Qr = () => Q_ENV || (has("draft_3d") ? 0.6 : has("hd_3d") ? 1 : Q);' in TOON   # `draft_3d`: solo la vista previa (animatica.py); nunca en las props de un vídeo
    assert 'const rw = has("draft_3d") ? W * Q : Math.min(w, W * Q), rh = has("draft_3d") ? H * Q : Math.min(h, H * Q);' in TOON and TOON.count("1 / rw, 1 / rh") == 1
