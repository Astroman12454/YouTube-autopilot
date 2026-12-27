"""Las acciones se leen (Luis, 23-12-2026: «empieza a comprobar fotogramas de vídeos, ve en qué fallan»). En el vídeo real del timbre,
«Earl tiptoes» y «then he dances» salían como estar de pie con los brazos abiertos, la misma silueta que casi todas las poses."""
from pathlib import Path

SRC = (Path(__file__).resolve().parents[1] / "render" / "src" / "Toon3D.tsx").read_text(encoding="utf-8")


def test_sneak_tucks_the_hands_and_goes_in_profile():
    arms = SRC[SRC.index("export function actArms"):SRC.index("export function actArms") + 9000]
    assert 'case "sneak": { const c = Math.sin(bt * 3.2); both(' in arms          # manos recogidas delante, no abiertas a los lados
    body = SRC[SRC.index('case "sneak": { const c = Math.sin(Math.max(0, bt) * SNEAK_W), up'):][:500]   # 24-12: con el reloj del gesto, como las manos y como su sonido (foley.py)
    assert "body.rotation.y += -0.62 * e" in body and "L.knee.rotation.x = 0.5 + 1.25" in body   # medio perfil y rodilla arriba


def test_dance_moves_the_whole_body():
    i = SRC.index('} else if (pose === "dance") {')
    body = SRC[i:i + 1400]
    assert "DANCE_SPIN_S" in body and "body.rotation.y += Math.PI * 2" in body    # una vuelta entera cada pocos segundos
    assert "L.hip.rotation.z" in body and "body.position.x = 0.14 * sw" in body   # la pierna sale a un lado y el paso lateral es largo
    assert "export const DANCE_SPIN_S = 3.2" in SRC


def test_captions_and_feet_sit_above_what_the_apps_cover():
    """23-12-2026: los subtítulos iban de y=1536 a 1664 en un vídeo de 1920, dentro de la franja que TikTok, Reels y Shorts tapan con
    la cuenta y la descripción (≈ 320 px desde abajo como mínimo). Ahora acaban en 1564 y los pies suben lo mismo."""
    import re
    cap = (Path(__file__).resolve().parents[1] / "render" / "src" / "ClayCaptions.tsx").read_text(encoding="utf-8")
    top = int(re.search(r"export const CAPTION_TOP = (\d+);", cap).group(1))
    feet = int(re.search(r"export const FEET_Y = (\d+);", SRC).group(1))
    assert top + 128 <= 1600 and "top: top ? 229 : CAPTION_TOP" in cap
    assert feet <= top and top - feet <= 60      # los pies, justo encima de los subtítulos


def test_fright_scream_and_shrug_have_their_own_silhouette():
    """23-12-2026: asustarse, gritar y encogerse de hombros salían con los brazos abiertos o en V, como celebrar y saltar."""
    arms = SRC[SRC.index("export function actArms"):SRC.index("export function actArms") + 9000]
    for pose in ("recoil", "scream", "shrug"):
        assert f'case "{pose}": {{' in arms, pose


def test_filler_cuts_punch_in_to_a_medium_shot():
    """23-12-2026: el corte de relleno de una frase larga dejaba la misma imagen 3–4 s (la cámara solo se movía de lado)."""
    src = Path(__file__).resolve().parents[1] / "render" / "src"
    fr = (src / "Framing.ts").read_text(encoding="utf-8")
    assert "export const PUNCH = 1.3, PUNCH_TWO = 1.15;" in fr and "export function punchIn(" in fr
    assert "e[9] = z * e[9] - (1 - z) * cy" in fr                       # la coronilla es el punto fijo: la cabeza no sube al titular
    assert "punch={!!shot?.extra && (!overlay2d(cur.b) || bandOnly(cur.b))}" in (src / "InfoScene.tsx").read_text(encoding="utf-8")   # con rótulos de franja sí; con los que van junto al personaje, no
    assert "const plainShot = !insert && !stF && !stS && !talkFocus && !lieAt && !lieAt2 && !bedOn && !move && !hero?.pov" in SRC and "if (plainShot && (punch || again || near1)) {" in SRC   # nunca con acciones de grupo ni cámara en movimiento


def test_night_is_readable_and_head_clears_the_card_under_the_title():
    """23-12-2026: los vídeos reales de noche salían azul marino casi negro; y con los pies 80 px más arriba la tarjeta «MISSION»
    tapaba los ojos del protagonista en la portada."""
    import re
    src = Path(__file__).resolve().parents[1] / "render" / "src"
    at = (src / "Atmos.ts").read_text(encoding="utf-8")
    m = re.search(r"export const NIGHT_OUT = \{ sun: ([\d.]+), hemi: ([\d.]+) \}", at)
    assert m and float(m.group(1)) >= 0.6 and float(m.group(2)) >= 0.75      # antes 0,42 y 0,5
    fr = (src / "Framing.ts").read_text(encoding="utf-8")
    assert "export const TITLE_CARD_SAFE_Y = 800;" in fr and "safeY = CLEAN ? CLEAN_SAFE : TITLE_SAFE_Y" in fr
    assert "lowTitle ? TITLE_CARD_SAFE_Y : undefined" in SRC
    assert 'lowTitle={cur.gr.some((g) => String(g.type) === "mission")}' in (src / "InfoScene.tsx").read_text(encoding="utf-8")


def test_wall_sign_hides_behind_the_headline_and_overlays_clear_the_head():
    """23-12-2026 (vídeo real del pavo): «THANKFUL» y «COOKIE HQ» asomaban cortados bajo el titular en casi todos los planos, y al
    subir los pies el reloj «3 HOURS EARLIER» tapaba la gorra."""
    src = Path(__file__).resolve().parents[1] / "render" / "src"
    assert "panel.userData.wallSign = true" in (src / "KitSets.ts").read_text(encoding="utf-8")
    assert "(inZone(top) || top.userData.wallSign || top.userData.kind === \"sign\" ||" in SRC                 # pieza propia: si se funde con el escenario no se puede ocultar
    assert "if (o !== shownPiece && (o.userData.wallSign || o.userData.kind === \"sign\")) {" in SRC and "export const SIGN_BAND" in SRC
    fr = (src / "Framing.ts").read_text(encoding="utf-8")
    assert "export const OVERLAY_SAFE_Y = 905;" in fr and "wide ? OVERLAY_SAFE_Y + (move === \"face\" ? FACE_BAND_LOW : 0) : lowTitle ? TITLE_CARD_SAFE_Y : undefined" in SRC


def test_chart_sits_under_the_title_and_no_blurry_paper_on_the_floor():
    """23-12-2026 (vídeos reales del timbre, el banco y el pavo): la gráfica tapaba las piernas y los subtítulos, y en todos los
    interiores había una hoja borrosa de medio metro en primer término."""
    import re
    src = Path(__file__).resolve().parents[1] / "render" / "src"
    info = (src / "InfoScene.tsx").read_text(encoding="utf-8")
    cards = (src / "BandCards.tsx").read_text(encoding="utf-8")
    y, h = map(int, re.search(r"export const BAND_MID = (\d+), BAND_H = (\d+);", cards).groups())
    assert y + h / 2 <= 900 and y - h / 2 >= 615 and "StockChart" in info      # entre el titular y la cabeza
    assert "fillRect(-18, -24, 36, 48)" not in (src / "Dressing.ts").read_text(encoding="utf-8")


def test_crowd_members_cut_by_the_frame_edge_are_removed():
    """23-12-2026 (vídeo real del apagón): los vecinos de los lados salían con media cara."""
    assert "export const EDGE_MIN = 0.6, EDGE_HALF_M = 0.38;" in SRC
    assert "if (f > 0 && f < EDGE_MIN) m.root.visible = false;" in SRC
    assert 'crowd.act !== "sit_around" && crowd.act !== "lineup"' in SRC       # las filas y los sentados se quedan como están


def test_crowd_fills_rows_inside_the_frame_first():
    """23-12-2026 (vídeo real del apagón): «fifty angry neighbors» y en plano salían 3; el abanico ponía a casi todos fuera del vertical."""
    cr = (Path(__file__).resolve().parents[1] / "render" / "src" / "Crowd3D.ts").read_text(encoding="utf-8")
    assert "export const ROWS = { n: 6, z0: 1.5, dz: 0.8, dx: 0.62, half: 1.2, grow: 0.22 };" in cr and "export const SIDE_R0 = 0.86;" in cr
    assert cr.index("for (let row = 0; row < ROWS.n") < cr.index("for (let ring = 0; ring < 8")     # primero las filas, luego el abanico
    assert "if (Math.abs(x - X) < 0.5 && row < 2) continue;" in cr                                   # nadie justo detrás de él


def test_low_overlays_moved_under_the_title_and_lying_reads_from_the_side():
    """23-12-2026 (vista previa del vídeo de la suegra): la encuesta tapaba los cuerpos y los subtítulos, y «I sleep on the porch»
    era un bulto visto desde los pies."""
    info = (Path(__file__).resolve().parents[1] / "render" / "src" / "InfoScene.tsx").read_text(encoding="utf-8")
    cards = (Path(__file__).resolve().parents[1] / "render" / "src" / "BandCards.tsx").read_text(encoding="utf-8")
    assert "translate(${SW / 2 + dx},${BAND_MID})" in cards and "translate(${SW / 2},1370)" not in info + cards and "translate(${SW / 2},1440)" not in info + cards
    assert "if (LIE_ACROSS) { body.rotation.z = 1.48 * k;" in SRC and 'across = (!bedAt || !!bedAt.across) && (crowd?.act !== "lift" || surf)' in SRC and "setLieAcross(across);" in SRC
    assert "torso.rotation.z = 0; body.position.x = 0;" in SRC          # el paso lateral del baile no se queda puesto


def test_videos_without_captions_use_the_empty_bottom_third():
    """23-12-2026 (vídeo real de la cita de Rocco, sin subtítulos): el tercio de abajo de la pantalla salía vacío en todos los planos."""
    src = Path(__file__).resolve().parents[1] / "render" / "src"
    fr = (src / "Framing.ts").read_text(encoding="utf-8")
    assert "export const NOCAP_K = 1.16;" in fr and "export const setNoCaptions" in fr
    assert "setNoCaptions(!p.captions);" in (src / "Episode.tsx").read_text(encoding="utf-8")
    assert "if (noCaptions() && !insert && !stF && !vista && !hero?.pole && !hero?.pov && move !== \"prop\" && cast.length && giantK(hero) <= 1) punchIn(c, cast, PERSON_M, NOCAP_K);" in SRC   # el gigante no se acerca: se le vería cortado


def test_face_closeup_fits_the_whole_head_and_long_timecards_fit():
    """23-12-2026 (vídeo real de Costco): en el primer plano solo cabían ojos y nariz (corona tras el titular, subtítulo sobre la boca)
    y «YESTERDAY 8:58 PM» se salía de la tarjeta y de la pantalla."""
    import re
    assert float(re.search(r"export const FACE_DIST = ([\d.]+);", SRC).group(1)) >= 1.5
    assert '(has("body_v2") ? FACE_DIST : 1.15) + (faceBand ? FACE_BAND_BACK : 0)' in SRC
    info = (Path(__file__).resolve().parents[1] / "render" / "src" / "InfoScene.tsx").read_text(encoding="utf-8")
    assert "export const timeFont = (text: string) => Math.round(Math.min(72, 640 / (" in info and "fontSize={timeFont(text)}" in info
