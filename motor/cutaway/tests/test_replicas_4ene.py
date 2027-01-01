"""Réplicas de virales de los días 3 y 4 (1-1-2027): piezas de Pieces39.ts a Pieces44.ts, su registro, sus tornos y su sonido."""
import json
import re
from pathlib import Path

from cutaway.engine import piece_sounds as P
from cutaway.tests.test_decorado_30dic import rig
from cutaway.tests.test_gestos_31dic import SETUP

SRC = Path(__file__).resolve().parent.parent / "render" / "src"
NEW = ("Pieces39", "Pieces40", "Pieces41", "Pieces42", "Pieces43", "Pieces44")


def _args(text: str, i: int) -> list[str]:
    """Argumentos de la llamada cuyo paréntesis se abre en `i`, separados por sus comas de fuera."""
    out, depth, a = [], 0, i + 1
    for j in range(i, len(text)):
        c = text[j]
        if c in "([{":
            depth += 1
        elif c in ")]}":
            depth -= 1
            if depth == 0:
                return out + [text[a:j].strip()]
        elif c == "," and depth == 1:
            out.append(text[a:j].strip()); a = j + 1
    return out


def test_every_new_piece_is_registered_once():
    kit = (SRC / "KitSets.ts").read_text(encoding="utf-8"); names = re.findall(r"\n  (\w+)\(A, k, x, z, ry, o\) \{[^\n]*PM(?:39|40|41|42|43|44)\.", kit)
    assert len(names) > 100 and len(names) == len(set(names))
    for n in names:
        assert kit.count(f"\n  {n}(A, k, x, z, ry, o)") == 1, n


def test_lathes_have_sides():
    """Platos, cubos y campanas que no se veían: los lados del torno y el grosor de la línea, cambiados de sitio (1-1-2027)."""
    seen = 0
    for f in [*SRC.glob("Pieces*.ts"), *SRC.glob("Props*.ts")]:
        t = f.read_text(encoding="utf-8")
        if not re.search(r"import \{[^}]*\bturn\b[^}]*\} from \"./Pieces7\"", t):   # los que hacen el suyo ponen la línea antes que los lados
            continue
        for m in re.finditer(r"(?<![\w.])turn\(", t):
            a = _args(t, m.end() - 1)
            if len(a) < 8 or not a[0].startswith("k"):
                continue
            try:
                seg = float(a[7])
            except ValueError:
                continue
            seen += 1; assert seg >= 8, (f.name, t[m.start():m.start() + 120])
    assert seen > 40


def _at(v):
    """Las marcas («m0-.2») en segundos, como las deja el motor."""
    if isinstance(v, str):
        m = re.fullmatch(r"m(\d)([+-][\d.]+)?", v); return 0.6 + 0.7 * int(m.group(1)) + float(m.group(2) or 0) if m else v
    return [_at(x) for x in v] if isinstance(v, list) else v


def test_every_sound_of_the_new_pieces_exists_and_fits_in_its_shot():
    kit = (SRC / "KitSets.ts").read_text(encoding="utf-8"); names = set(re.findall(r"\n  (\w+)\(A, k, x, z, ry, o\) \{[^\n]*PM(?:39|40|41|42|43|44)\.", kit)); n = 0
    for s in json.loads((SRC / "kit_places.json").read_text(encoding="utf-8"))["places"]:
        for p in s.get("props", []):
            if p[0] in names:
                for c in P.cues(p[0], {k: _at(v) for k, v in (p[4] if len(p) > 4 else {}).items()}, 2.2):
                    n += 1; assert 0 <= c[1] < 2.2 and (c[0] in P.LOOP and len(c) == 4 or c[0] in P.HIT and len(c) == 3), (s["name"], p[0], c)
    assert n > 200


def test_things_sound_when_they_happen():
    assert [c[:2] for c in P.cues("plot_cut", {"roof": [[0.2, 0], [0.5, 1]]}, 1.5)] == [("thud", 0.5)]
    assert P.cues("plot_cut", {"walls": 1, "roof": 1, "dep": 0.4}, 1.5) == []      # lo que ya estaba no suena
    assert [c[0] for c in P.cues("peloton", {"x": [[0, -1.8], [0.5, 0.9]], "crash": 0.42}, 2.0)].count("crash") == 1
    assert P.cues("peloton", {"x": 0, "crash": -9}, 2.0) == []                     # el montón ya está en el suelo
    assert [c[0] for c in P.cues("roll_house", {"fire": [-9, -9], "rockets": 1, "h": [[0, 1.7], [0.5, 0.25]]}, 1.5)] == ["jet", "thud"]
    assert [c[1] for c in P.cues("kick_scooter", {"ring": [0.3, 0.65, 1.0]}, 2.0) if c[0] == "ding"] == [0.3, 0.65, 1.0]
    assert "burp" in [c[0] for c in P.cues("growl_hole", {"burp": 0.4}, 1.5)]


def test_whoever_is_up_on_something_is_already_there_when_the_shot_starts():
    """Al casero, en su porche, se le veía subir medio segundo desde el sótano atravesando la casa; al del agujero, de pie encima antes de salir (1-1-2027)."""
    want = {"wlab": 2.14, "wlah": 3.39, "wjag": 1.64, "wian": 6.5, "wmai": -2.2, "wman": -2.2}
    r = rig(SETUP + f"""for (const [n, y] of Object.entries({json.dumps(want)})) {{ const {{ b }} = site(n); at(b, 0.05); out[n] = Math.min(...b.s.children.filter((o) => o.userData.pieza === "actor").map((g) => Math.abs((g.children[0]?.position.y ?? 99) - y))); }}""")
    assert all(d < 0.06 for d in r.values()), r
