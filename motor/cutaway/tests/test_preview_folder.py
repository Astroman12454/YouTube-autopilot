"""La compilación de cada lote se retira, incluso al fallar el navegador."""
from pathlib import Path
import shutil
import subprocess

import pytest


def test_carpeta_privada_de_compilacion(tmp_path):
    if not shutil.which("node"):
        pytest.skip("sin Node")
    tools = Path(__file__).parents[1] / "render" / "tools"
    assert "else pack(temp)" in (tools / "stills.mjs").read_text() and "outDir: process.argv[2]" in (tools / "bundleOnce.mjs").read_text()   # empaqueta en otro proceso (26-12-2026)
    subprocess.run(["node", "--input-type=module", "-e", """
import assert from "node:assert/strict";
import {existsSync,writeFileSync} from "node:fs";
import {join} from "node:path";
import {previewFolder} from "./previewFolder.mjs";
const output = join(process.argv[1],"imagen.jpg");
let name;
await previewFolder(async temp=>{
  name=temp;
  writeFileSync(join(temp,"prueba.js"),"");
  writeFileSync(output,"foto");
  await assert.rejects(previewFolder(async other=>{
    assert.notEqual(other,temp);
    throw Error("fallo simulado");
  }), /fallo simulado/);
  assert(existsSync(name));
});
assert(!existsSync(name));
assert(existsSync(output));
let failed;
await assert.rejects(previewFolder(async temp=>{ failed=temp; throw Error("cierre"); }), /cierre/);
assert(!existsSync(failed));
""", str(tmp_path)], cwd=tools, check=True)
