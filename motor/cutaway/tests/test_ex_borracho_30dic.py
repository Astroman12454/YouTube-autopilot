"""30-12-2026 · vídeos de ex, borracho y fumado (Pieces34.ts, Sleepwear.ts, HandD34.ts): piezas dadas de alta con su sonido, cada sonido existe, y el pijama, la armadura y la fregona llegan al personaje."""
from pathlib import Path

from cutaway.engine import piece_sounds as P

SRC = Path(__file__).resolve().parents[1] / "render" / "src"
KIT = ("avo_bin", "pea_freezer", "cereal_box", "grocery_cart", "mop_bucket", "dog_tag", "wedding_cake", "rocker", "shop_app", "kayak", "duck_sea", "couch_horse", "photo_post", "truck_feed", "white_board", "thumb_xray", "heart_button", "typing_screen", "big_photo", "facade4", "drunk_note", "sock_bag", "big_binder", "dumb_chart", "binder_page", "tiny_report")
SUENAN = {"avo_bin": {"shake": 0.4}, "pea_freezer": {}, "cereal_box": {}, "grocery_cart": {}, "mop_bucket": {}, "dog_tag": {}, "wedding_cake": {}, "rocker": {}, "big_binder": {"drop": 0.4}, "dumb_chart": {}, "sock_bag": {}, "shop_app": {"press": [0.5, 1.0]}, "duck_sea": {"rise": [[0, 0.2], [0.4, 1]]},
          "couch_horse": {"drunk": 1}, "photo_post": {"like": 0.3}, "truck_feed": {"run": 0.05, "T": 1.5}, "white_board": {"t": [0.1, 0.4]}, "thumb_xray": {"on": 0.3, "label": 0.6}, "heart_button": {"press": 0.5}, "typing_screen": {"msg": {"s": ["HI"], "t": 0.1}}}


def _src(n: str) -> str:
    return (SRC / n).read_text(encoding="utf-8")


def test_las_piezas_estan_dadas_de_alta():
    kit = _src("KitSets.ts")
    for n in KIT:
        assert f"\n  {n}(A, k, x, z, ry, o)" in kit, n


def test_cada_sonido_existe_y_cae_dentro():
    names = set(P.HIT) | set(P.LOOP)
    for kind, o in SUENAN.items():
        got = P.cues(kind, o, 2.4)
        assert got, kind
        for c in got:
            assert c[0] in names and c[1] >= 0, (kind, c)


def test_la_foto_ya_puesta_no_vuelve_a_sonar():
    assert not P.cues("photo_post", {"like": -9}, 2.0) and not P.cues("truck_feed", {"run": -9}, 2.0)


def test_pijama_armadura_y_fregona_llegan_al_actor():
    t = _src("Toon3D.tsx")
    assert "if (o.knight) knightWrap(e.root); if (o.pj) pajamas(e.root, o.pj, o.sock);" in t and '"mop"' in t and "mop: t(" in _src("HandThings.ts")
    assert "out.knight = g" in _src("Hats.ts") and '"knight"' in _src("Cartoon.ts")


def test_el_publico_de_earl_es_gente():
    assert "o.folk || o.uniform ? (o.face ? folkFace(" in _src("Pieces26.ts")
