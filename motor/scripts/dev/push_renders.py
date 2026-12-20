"""Guarda los renders en la rama `renders` con la API de GitHub, sin clonar ni descargar la rama.

Luis (11-12-2026): «los vídeos no deberían tardar más de 10 minutos». La rama `renders` pesa más de 1 GB y git, aunque solo se suba un
vídeo, tardaba más de un minuto (descarga + negociación). Con la API se suben solo los archivos nuevos (blobs) y se crea un commit
encima del anterior.

Uso (en Actions): GITHUB_TOKEN=… GITHUB_REPOSITORY=owner/repo python scripts/dev/push_renders.py /tmp/pub
Cada subcarpeta de /tmp/pub es un episodio → cutaway_out/<id>/ (los archivos que ya no existen en esa carpeta se borran).
"""
from __future__ import annotations

import base64
import json
import os
import sys
import urllib.error
import urllib.request
from pathlib import Path

API = "https://api.github.com"


def call(method: str, path: str, body: dict | None = None) -> dict:
    req = urllib.request.Request(f"{API}/repos/{os.environ['GITHUB_REPOSITORY']}{path}", method=method,
                                 data=json.dumps(body).encode() if body is not None else None,
                                 headers={"Authorization": f"Bearer {os.environ['GITHUB_TOKEN']}",
                                          "Accept": "application/vnd.github+json", "Content-Type": "application/json"})
    import time
    for intento in range(4):
        try:
            with urllib.request.urlopen(req, timeout=600) as r:
                return json.loads(r.read() or b"{}")
        except urllib.error.HTTPError as e:
            cuerpo = e.read()[:400]
            print(f"HTTP {e.code} en {method} {path} (intento {intento + 1}): {cuerpo!r}", flush=True)
            if e.code in (404, 409) or intento == 3:
                raise
            time.sleep(5 * (intento + 1))
            req = urllib.request.Request(req.full_url, method=method, data=req.data, headers=dict(req.header_items()))


BIG = 25 * 1024 * 1024   # la API de blobs rechaza (422 «input too large») cuerpos de ~40 MB en base64: lo grande va por git


def big_blob(f: Path) -> str:
    """Sube un archivo grande con `git push` a una rama temporal (sin historia) y devuelve su sha de blob."""
    import shutil, subprocess, tempfile
    tmp = Path(tempfile.mkdtemp())
    env = {**os.environ, "GIT_TERMINAL_PROMPT": "0", "GIT_AUTHOR_NAME": "render", "GIT_AUTHOR_EMAIL": "render@example.com",
           "GIT_COMMITTER_NAME": "render", "GIT_COMMITTER_EMAIL": "render@example.com"}
    def g(*a):
        return subprocess.run(["git", *a], cwd=tmp, env=env, check=True, capture_output=True, text=True).stdout.strip()
    try:
        g("init", "-q"); shutil.copy(f, tmp / "blob.bin")
        g("add", "blob.bin"); g("commit", "-q", "-m", "blob")
        sha = g("rev-parse", "HEAD:blob.bin")
        url = f"https://x-access-token:{os.environ['GITHUB_TOKEN']}@github.com/{os.environ['GITHUB_REPOSITORY']}.git"
        ref = f"refs/heads/tmp-blob-{sha[:12]}"
        g("push", "-q", url, f"HEAD:{ref}")
        TMP_REFS.append(ref)
        return sha
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


TMP_REFS: list[str] = []


def main(pub: Path) -> None:
    eps = sorted(d for d in pub.iterdir() if d.is_dir())
    if not eps:
        print("nada que guardar"); return
    try:
        parent = call("GET", "/git/ref/heads/renders")["object"]["sha"]
        base = call("GET", f"/git/commits/{parent}")["tree"]["sha"]
        old = call("GET", f"/git/trees/{base}?recursive=1").get("tree", [])
    except urllib.error.HTTPError as e:
        if e.code != 404:
            raise
        parent, base, old = None, None, []
    entries = []
    for d in eps:
        prefix = f"cutaway_out/{d.name}/"
        new = set()
        for f in sorted(p for p in d.rglob("*") if p.is_file()):
            rel = prefix + f.relative_to(d).as_posix(); new.add(rel)
            print(f"subiendo {rel} ({f.stat().st_size / 1e6:.1f} MB)", flush=True)
            if f.stat().st_size > BIG:
                sha = big_blob(f)
            else:
                sha = call("POST", "/git/blobs", {"content": base64.b64encode(f.read_bytes()).decode(), "encoding": "base64"})["sha"]
            entries.append({"path": rel, "mode": "100644", "type": "blob", "sha": sha})
        entries += [{"path": t["path"], "mode": "100644", "type": "blob", "sha": None}
                    for t in old if t["type"] == "blob" and t["path"].startswith(prefix) and t["path"] not in new]
    tree = call("POST", "/git/trees", {**({"base_tree": base} if base else {}), "tree": entries})["sha"]
    commit = call("POST", "/git/commits", {"message": "render: " + " ".join(d.name for d in eps), "tree": tree,
                                           "parents": [parent] if parent else []})["sha"]
    if parent:
        call("PATCH", "/git/refs/heads/renders", {"sha": commit})
    else:
        call("POST", "/git/refs", {"ref": "refs/heads/renders", "sha": commit})
    print(f"renders → {commit[:7]} ({len(entries)} cambios)")
    for ref in TMP_REFS:
        try:
            call("DELETE", f"/git/{ref}")
        except Exception as e:   # no es grave: es solo una rama temporal
            print(f"no se pudo borrar {ref}: {e}")


if __name__ == "__main__":
    main(Path(sys.argv[1]))
