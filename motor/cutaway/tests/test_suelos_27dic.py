"""DOS SUELOS A LA MISMA ALTURA PARPADEAN (27-12-2026, «El coche equivocado», ya montado: las losas del caminito, encima de la autopista, aparecían y desaparecían durante un segundo).

El caminito de losas iba a 1,4 cm y el asfalto, también. Ahora cada capa tiene su altura, donde hay calzada no hay caminito, y las pruebas lo miran en todos los sitios (`FloorCheck.sameHeight`, en `checkAllSets`)."""
from .test_grupos_25dic import _node, needs_node
from .test_limpio_26dic import CLEAN, EXTRA, src

MODS = EXTRA + ' export { sameHeight } from "./FloorCheck";'


@needs_node
def test_dos_suelos_a_la_misma_altura_se_detectan():
    d = _node(CLEAN + """const suelo = (y, w, c, x = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w), new THREE.MeshBasicMaterial({ color: c })); m.rotation.x = -Math.PI / 2; m.position.set(x, y, 0); return m; }, junta = (...l) => { const g = new THREE.Group(); l.forEach((o) => g.add(o)); return MOD.sameHeight(g); };
      const caja = new THREE.Mesh(new THREE.BoxGeometry(2, 0.02, 2), new THREE.MeshBasicMaterial({ color: 0x565c6a })); caja.position.y = 0.004;   // la calzada: su cara de arriba, a 1,4 cm
      console.log(JSON.stringify([junta(suelo(0, 6, 0x00ff00), suelo(0.014, 2, 0xffffff), caja), junta(suelo(0, 6, 0x00ff00), suelo(0.0105, 2, 0xffffff), caja), junta(suelo(0.01, 2, 0xff0000), suelo(0.01, 2, 0xff0000)), junta(suelo(0.01, 2, 0xff0000), suelo(0.01, 2, 0x0000ff, 5))]));""", MODS)
    same, apart, equal, beside = d
    assert same and 3.5 < same[0][0] < 4.5 and "1.4 cm" in same[0][1], same
    assert not apart and not equal and not beside, d   # a 3,5 mm, del mismo color o uno al lado del otro, no


@needs_node
def test_en_la_carretera_no_hay_caminito_de_losas():
    d = _node(CLEAN + """const ver = (n) => { const b = R.SETS[n](); b.s.updateMatrixWorld(true); let y = null; b.s.traverse((o) => { if (o.name === "camino") y = o.position.y; }); return [n, y, MOD.sameHeight(b.s).filter(([a]) => a > 0.25).length]; };
      console.log(JSON.stringify(["toon_wbstates", "toon_ytway", "toon_backyard"].map(ver)));""", MODS)
    by = {n: (y, bad) for n, y, bad in d}
    assert by["toon_wbstates"] == (None, 0) and by["toon_ytway"] == (None, 0), by
    assert by["toon_backyard"][0] and 0.0092 < by["toon_backyard"][0] < 0.0128 and by["toon_backyard"][1] == 0, by   # en el jardín sigue, entre la hierba (0,8) y la calzada (1,4)


def test_lo_miran_las_pruebas_de_todos_los_sitios():
    t = src("Toon3D.tsx"); i = t.index("export function checkAllSets")
    assert "sameHeight(b.s).find(([a]) => a > 0.25)" in t[i:i + 1500]
