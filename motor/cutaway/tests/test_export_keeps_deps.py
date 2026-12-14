"""Reinstalar el motor en otro canal no borra sus dependencias ya instaladas (13-12-2026: el render local de Rocco falló
dos veces porque install_motor.py borraba motor/cutaway/render/node_modules y había que repetir npm ci)."""
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
from cutaway.tests.refdata import mayday_only   # noqa: E402  (export_motor copia episodios de Mayday: en el otro canal no están)
sys.path.insert(0, str(ROOT / "scripts" / "dev"))


@mayday_only
def test_export_keeps_installed_node_modules(tmp_path):
    from export_motor import export
    nm = tmp_path / "cutaway" / "render" / "node_modules" / "pkg"
    nm.mkdir(parents=True)
    (nm / "index.js").write_text("ok")
    export(tmp_path)
    assert (nm / "index.js").read_text() == "ok"
    assert (tmp_path / "cutaway" / "render" / "package.json").exists()
