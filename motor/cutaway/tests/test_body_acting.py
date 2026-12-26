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
    assert TOON.count("blended(root, pose)") == 4   # el reparto, además, deja caer la falda después (Skirt.ts)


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


def test_el_giro_acaba_de_frente_y_no_salta():
    """24-12-2026: giraba sin fin y el siguiente gesto lo pillaba de espaldas (saltos de 1,36 m en un fotograma)."""
    assert "export function spinAt" in TOON and "Math.max(0, bt) * 9; body.position.y" not in TOON


def test_andar_con_path_aprieta_el_paso_para_llegar():
    assert "export const WALK_BRISK = 2.3" in TOON and "speed = Math.min(WALK_BRISK" in TOON


def test_el_plano_de_detalle_se_mueve_sin_diente_de_sierra():
    assert "Math.min(1, t % 3)" not in TOON and "0.07 * Math.max(0, u)" in TOON and "front(t, p, n, move ? btq : bt);" in TOON


def test_salto_de_tiempo_a_camara_rapida():
    info = (RENDER / "src/InfoScene.tsx").read_text(encoding="utf-8")
    assert "lapse={!!(cur.b as { timecard?: string }).timecard}" in info and "LAPSE_X * Math.min(LAPSE_S" in TOON


def test_los_objetos_con_cara_parpadean():
    """24-12-2026: el abeto hijo de Rocco salía en el 40 % del vídeo como una estatua. Vale para toda pieza con dos ojos."""
    kit = (RENDER / "src/KitSets.ts").read_text(encoding="utf-8")
    assert kit.count("withFaceLife(k, ") == 2 and "f(A, k, X, Z, ry ?? 0, o ?? {}), BEAT);" in kit
    assert "arms.forEach(([a, sd])" in kit


def test_abrazados_el_plano_es_de_los_dos():
    assert "close = sep < TALK_CLOSE" in TOON
