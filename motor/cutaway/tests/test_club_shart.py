"""Vídeo de la discoteca (Luis, 21-12-2026): pantalón manchado, aguantarse, andar de pato, peste con moscas, papel higiénico y sonidos."""
import copy
import json
from pathlib import Path

from cutaway.engine import sfx2, validate as V
from cutaway.tests.refdata import mayday_only

ROOT = Path(__file__).resolve().parents[1]
TOON = (ROOT / "render/src/Toon3D.tsx").read_text()
CART = (ROOT / "render/src/Cartoon.ts").read_text()
KIT = (ROOT / "render/src/KitSets.ts").read_text()
EP = ROOT.parent / "episodes/2026-12-21-club-shart-01-en.json"


@mayday_only   # usa un episodio de Earl: en ORYNAX tumbaba motor-sync (22-12-2026)
def test_episode_valid_and_uses_new_actions():
    ep = json.loads(EP.read_text())
    assert V.validate(ep) == []
    s = json.dumps(ep)
    for k in ('"pants": "soiling"', '"gait": "waddle"', '"fx": "stink"', '"drop": "tp"', '"pose": "clench"', "toon_clubloo", "toon_pantsad"):
        assert k in s, k


@mayday_only   # usa un episodio de Earl: en ORYNAX tumbaba motor-sync (22-12-2026)
def test_validator_rejects_bad_pants_and_gait():
    ep = json.loads(EP.read_text())
    bad = copy.deepcopy(ep)
    g = bad["scenes"][2]["visual"]["beats"][0]["graphic"][0]
    g["pants"] = "wet"; g["gait"] = "waddle"   # gait sin walk
    errs = " ".join(V.validate(bad))
    assert "pants «wet»" in errs and "gait «waddle»" in errs


def test_render_pieces_exist():
    assert "export function soilPants(" in TOON and TOON.count("soil(p, t);") == 2 and TOON.count("waddle(p, body, torso, L, R, LA, RA);") == 4
    assert 'case "clench":' in TOON and "WADDLE_MS = 0.8" in TOON and '"tp", "samples"' in TOON
    assert "export function buildStink(" in CART and "CROWD.stink" in TOON and "F.stink" in KIT
    for prop in ("loo_stalls(A, k", "hand_dryer(A, k", "attendant_tray(A, k", "pants_display(A, k"):
        assert prop in KIT


def test_sounds():
    for x in (sfx2.fart(1), sfx2.squelch(2), sfx2.fly_buzz(1.2, 3)):
        assert x.ndim == 1 and len(x) > 1000 and abs(x).max() <= 1.0 + 1e-6


def test_big_renders_go_through_git():
    """21-12-2026: final.mp4 de 45 MB (HD + CRF 16) lo rechazaba la API de blobs (422): los grandes se suben con git."""
    src = (ROOT.parent / "scripts/dev/push_renders.py").read_text()
    assert "def _git_blob(" in src and "BIG = 25_000_000" in src and "_git_blob(f) if f.stat().st_size > BIG" in src
