"""La barbacoa del barrio (27-12-2026): la música que se para como un disco, las piezas pedidas a mano, la foto con destello, los tiempos de la vista previa y los vecinos."""
import json
import re
from pathlib import Path

import numpy as np

from cutaway.engine import ambience, piece_sounds, score, timeline
from cutaway.engine import validate as V
from cutaway.tests.refdata import ref

SRC = Path(__file__).resolve().parents[1] / "render" / "src"


def _scene(start, frames, beats, **v):
    return {"id": f"s{start}", "start": start, "frames": frames, "words": [], "visual": {"kind": "info", "bg": "toon_ckcook", "beats": beats, **v}}


def test_la_musica_se_para_como_un_disco_y_luego_calla():
    sc = [_scene(0, 150, [{"at": 0.0}]), _scene(150, 120, [{"at": 0.0, "music": "stop"}, {"at": 1.0, "music": False}])]
    at = score.stops(sc, 30, 9.0)
    assert at == [round(5.0 + score.STOP_AT, 3)]
    a, z = score.quiet(sc, 30, 9.0)[0]
    assert abs(a - (at[0] + score.STOP_S)) < 1e-6 and z == 6.0   # el silencio empieza cuando el disco ya se ha parado
    sr = score.SR; x = np.sin(2 * np.pi * 440 * np.arange(2 * sr) / sr)[:, None].repeat(2, 1); y = x.copy(); score.brake(y, 0.5); i = int(0.5 * sr); n = int(score.STOP_S * sr)
    assert np.allclose(y[:i], x[:i]) and np.allclose(y[i + n:], x[i + n:])
    cross = lambda q: int(np.sum(np.diff(np.signbit(q[:, 0]).astype(int)) != 0))
    assert cross(y[i:i + n // 3]) > 2.5 * cross(y[i + 2 * n // 3:i + n]) and np.abs(y[i + n - 40:i + n]).max() < 0.12   # cada vez más grave y más bajo


def test_la_pieza_pedida_a_mano_vale_en_una_escena_corta():
    main = [_scene(0, 300, [{"at": 0.0}]), _scene(300, 105, [{"at": 0.0}], tune="entierro"), _scene(405, 300, [{"at": 0.0}])]
    assert [t for _, _, t in score.plan(main, 30, 23.5, "barbacoa")] == ["barbacoa", "entierro", "barbacoa"]
    main[1]["frames"] = 60; main[2]["start"] = 360
    assert [t for _, _, t in score.plan(main, 30, 22.0, "barbacoa")] == ["barbacoa"]   # dos segundos no dan para una pieza


def test_la_vista_previa_respira_como_la_voz():
    ep = {"format": "humor", "scenes": [{"id": "s1", "narration": "The music stops. Nobody moves.", "visual": {}}, {"id": "s2", "narration": "Then Gary moves in.", "pause_before": 0.5, "visual": {}}]}
    ws = "The music stops. Nobody moves. Then Gary moves in.".split(); t = timeline.spoken(ep, ws)
    assert [w for _, _, w in t] == ws and all(b > a for a, b, _ in t)
    gap = lambda i: t[i][0] - t[i - 1][1]
    assert gap(3) > 0.35 and gap(1) < 0.05 and gap(5) > gap(3) + 0.45


def test_foto_solo_en_3d_y_sin_insert():
    beat = {"on": "row", "head": "", "hi": "FRONT ROW", "bg": "toon_ckphoto", "photo": "FAMILY REUNION", "graphic": [{"type": "mascot", "who": "earl", "pose": "lie"}]}
    ep = {"format": "humor", "episode_id": "2026-12-27-x", "scenes": [{"id": "s1", "narration": "You're front row.", "visual": {"kind": "info", "bg": "toon_ckphoto", "beats": [beat]}}]}
    bad = lambda **k: [e for e in _look(ep, {**beat, **k}) if "photo" in e]
    assert not bad() and bad(insert="family_tree") and bad(photo="X") and bad(freeze="ME") and bad(photo="A" * 40)


def _look(ep, beat):
    ep = json.loads(json.dumps(ep)); ep["scenes"][0]["visual"]["beats"] = [beat]; errs: list = []; V._look_rules(ep, errs); return errs


def test_congelados_mirando_no_es_nieve():
    known = {p["name"] for p in json.loads((SRC / "kit_places.json").read_text(encoding="utf-8"))["places"]}
    for n in ("ckblock", "ckstare", "cklist", "ckice", "ckgary"):
        assert n in known and ambience.kind_of(f"toon_{n}")[0] == "suburb", n
    assert ambience.kind_of("toon_icerink")[0] in ("snow", "rink", "?out")


def test_cada_pieza_de_la_barbacoa_suena_dentro_de_su_plano():
    for kind, o in (("neighbor_file", {}), ("stuff_fridge", {}), ("stuff_fridge", {"burst": True}), ("salad_close", {}), ("record_stop", {}), ("eulogy_page", {}), ("bring_list", {}), ("family_tree", {}), ("tumbleweed", {})):
        c = piece_sounds.cues(kind, o, 2.0)
        assert c and all(q[0] in piece_sounds.HIT or q[0] in piece_sounds.LOOP for q in c) and all(0 <= q[1] < 2.0 for q in c), kind


def test_los_vecinos_son_los_mismos_en_todas_partes():
    toon = (SRC / "Toon3D.tsx").read_text(encoding="utf-8"); avatar = (SRC / "Avatar.ts").read_text(encoding="utf-8")
    for w in ("loretta", "bernice", "odessa", "otis", "marcus", "tanya", "denise"):
        assert f"  {w}: {{ h:" in toon and f"{w}: {{ skin:" in avatar, w
        a = toon[toon.index(f"  {w}: {{ h:"):].split("skin: 0x")[1][:6]; b = avatar[avatar.index(f"{w}: {{ skin:"):].split('skin: "#')[1][:6]
        assert a == b, w   # el retrato del árbol y del móvil, con su mismo tono


def test_los_platos_suenan_cuando_caen():
    """La pila de platos crece plato a plato: el dibujo y el sonido usan los mismos tiempos."""
    from cutaway.engine import piece_sounds as PS
    m = re.search(r"PLATES = \{ n: (\d+), first: (\d+), at: ([\d.]+), step: ([\d.]+)", (SRC / "Props28.ts").read_text(encoding="utf-8"))
    assert m and PS.PLATES == {"n": int(m[1]), "first": int(m[2]), "at": float(m[3]), "step": float(m[4])}
    b = {"graphic": [{"type": "mascot", "who": "earl", "prop": "plate_tower"}]}
    assert [c[0] for c in PS.beat_cues(b, "toon_ckplates", 2.6)].count("clink") == PS.PLATES["n"] - PS.PLATES["first"]
    t = (SRC / "Toon3D.tsx").read_text(encoding="utf-8"); i = t.index("holdBoth(o, A, head"); assert "userData.live" in t[i:i + 700]   # con las dos manos también se mueve


def test_la_sorpresa_no_se_destripa():
    """Las nubes de azúcar no se ven hasta «it has marshmallows»."""
    s3 = json.loads(ref("2026-12-27-the-cookout-01-en.json").read_text(encoding="utf-8"))["scenes"][2]["visual"]["beats"]; props = [g.get("prop") for b in s3 for g in (b["graphic"] if isinstance(b["graphic"], list) else [b["graphic"]])]
    assert props[:2] == ["salad_plain", "salad_plain"] and s3[2]["insert"] == "salad_close"


def test_la_mano_va_al_hombro_del_otro():
    t, g = (SRC / "Toon3D.tsx").read_text(encoding="utf-8"), (SRC / "Gestures.ts").read_text(encoding="utf-8")
    assert t.count("shoulderOf(actor.root)") == 2 and "sh: e2?.root.userData.shY" in t and 'sh + (has("clean_frame") ? -0.02 : 0.05)' in g
    assert '"sunhat"' in (SRC / "Cartoon.ts").read_text(encoding="utf-8").split("CROWNED = new Set(")[1][:240] and (SRC / "Hair.ts").read_text(encoding="utf-8").count("userData.crownHair =") == 2

