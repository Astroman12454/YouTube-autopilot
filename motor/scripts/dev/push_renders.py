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
            if e.code in (404, 409, 422) or intento == 3:
                raise
            time.sleep(5 * (intento + 1))
            req = urllib.request.Request(req.full_url, method=method, data=req.data, headers=dict(req.header_items()))


def main(pub: Path) -> None:
    eps = sorted(d for d in pub.iterdir() if d.is_dir())
    if not eps:
        print("nada que guardar"); return
    blobs: dict[str, str] = {}   # los archivos se suben una sola vez; si otro render movió la rama, se rehace solo el commit
    for intento in range(6):
        try:
            commit, n = _commit(eps, blobs)
            print(f"renders → {commit[:7]} ({n} cambios)"); return
        except urllib.error.HTTPError as e:
            # 20-12-2026: los renders ya no van en fila (uno por episodio a la vez): si otro guardó entre medias, la rama
            # no avanza (422) y se repite sobre la nueva punta, sin perder lo de nadie
            if e.code != 422 or intento == 5:
                raise
            import time
            time.sleep(3 + 4 * intento)


# 21-12-2026: con la calidad nueva (3D en HD, CRF 16) final.mp4 pasa de ~32 a ~45 MB y la API de blobs lo rechaza («input too large»,
# 422): el vídeo de la discoteca pasó el QA y no se guardó. Los archivos grandes se suben con git en un repositorio vacío de un solo
# archivo (rama temporal tmp/blob-<sha>, sin descargar la rama renders); el blob queda en GitHub con el mismo sha y el commit de la API lo usa.
BIG = 25_000_000


def _git_blob(f: Path) -> str:
    import subprocess
    import tempfile
    run = lambda *a, **k: subprocess.run(a, check=True, capture_output=True, text=True, **k).stdout.strip()
    with tempfile.TemporaryDirectory() as d:
        g = lambda *a: run("git", "-C", d, *a)
        g("init", "-q"); sha = g("hash-object", "-w", str(f))
        g("update-index", "--add", "--cacheinfo", f"100644,{sha},{f.name}")
        tree = g("write-tree")
        env = {**os.environ, "GIT_AUTHOR_NAME": "mayday-bot", "GIT_AUTHOR_EMAIL": "actions@users.noreply.github.com",
               "GIT_COMMITTER_NAME": "mayday-bot", "GIT_COMMITTER_EMAIL": "actions@users.noreply.github.com"}
        commit = run("git", "-C", d, "commit-tree", tree, "-m", f"blob {f.name}", env=env)
        url = f"https://x-access-token:{os.environ['GITHUB_TOKEN']}@github.com/{os.environ['GITHUB_REPOSITORY']}.git"
        ref = f"refs/heads/tmp/blob-{sha[:12]}"
        run("git", "-C", d, "push", "-q", "-f", url, f"{commit}:{ref}")
    try:
        call("DELETE", f"/git/{ref.removeprefix('refs/')}")
    except urllib.error.HTTPError:
        pass   # la rama temporal sobra pero no estorba
    print(f"  {f.name}: subido con git ({sha[:7]})", flush=True)
    return sha


def _commit(eps: list[Path], blobs: dict[str, str]) -> tuple[str, int]:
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
            if rel not in blobs:
                print(f"subiendo {rel} ({f.stat().st_size / 1e6:.1f} MB)", flush=True)
                blobs[rel] = (_git_blob(f) if f.stat().st_size > BIG else
                              call("POST", "/git/blobs", {"content": base64.b64encode(f.read_bytes()).decode(), "encoding": "base64"})["sha"])
            entries.append({"path": rel, "mode": "100644", "type": "blob", "sha": blobs[rel]})
        entries += [{"path": t["path"], "mode": "100644", "type": "blob", "sha": None}
                    for t in old if t["type"] == "blob" and t["path"].startswith(prefix) and t["path"] not in new and not t["path"].endswith("/published.json")]   # lo publicado no es del render: al volver a dibujar un vídeo ya programado se perdían sus ids de Buffer (29-12-2026)
    tree = call("POST", "/git/trees", {**({"base_tree": base} if base else {}), "tree": entries})["sha"]
    commit = call("POST", "/git/commits", {"message": "render: " + " ".join(d.name for d in eps), "tree": tree,
                                           "parents": [parent] if parent else []})["sha"]
    if parent:
        call("PATCH", "/git/refs/heads/renders", {"sha": commit})
    else:
        call("POST", "/git/refs", {"ref": "refs/heads/renders", "sha": commit})
    return commit, len(entries)

if __name__ == "__main__":
    main(Path(sys.argv[1]))
