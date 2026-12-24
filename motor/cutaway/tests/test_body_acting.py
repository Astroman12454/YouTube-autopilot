"""Actuación de cuerpo entero (24-12-2026): pies clavados, sin tirones entre gestos y cada instante igual venga del fotograma que venga."""
import re
import subprocess
from pathlib import Path

import pytest

RENDER = Path(__file__).resolve().parents[1] / "render"
TOON = (RENDER / "src/Toon3D.tsx").read_text(encoding="utf-8")
BODY = (RENDER / "src/Body.ts").read_text(encoding="utf-8")

needs_node = pytest.mark.skipif(not (RENDER / "node_modules/esbuild").exists(), reason="sin node_modules (la sincronización con Rocco no los instala)")


def tool(*a):
    return subprocess.run(["node", *a], cwd=RENDER, capture_output=True, text=True, timeout=240)


def test_los_cuatro_personajes_actuan_con_todo_el_cuerpo():
    assert len(re.findall(r"^\s+perform\(", TOON, re.M)) == 4
    assert TOON.count("pose: blended(root, pose)") == 4


@needs_node
def test_un_instante_no_depende_del_fotograma_anterior():
    for who in ("earl", "rocco", "gary", "grandma"):
        r = tool("tools/order_check.mjs", who)
        assert r.returncode == 0 and f"{who}: 0 de" in r.stdout, r.stdout + r.stderr


@needs_node
def test_ningun_gesto_salta_en_su_primer_fotograma():
    r = tool("tools/pose_pops.mjs", "earl")
    assert "en el fotograma 0: 0" in r.stdout, r.stdout[:300] + r.stderr


def test_la_comida_y_el_movil_los_lleva_la_mano():
    assert "reachWith(o, head," in TOON and "export function reachWith" in TOON


def test_comiendo_la_camara_no_persigue_la_mano():
    assert "if (heldEats) {" in TOON


def test_el_encuadre_se_mide_con_el_personaje_en_reposo():
    assert "atRest(" in (RENDER / "src/Framing.ts").read_text(encoding="utf-8") and "export function atRest" in BODY
