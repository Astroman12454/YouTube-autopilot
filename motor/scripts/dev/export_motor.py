"""Exporta el MOTOR COMÚN (render, voz, validador, QA, publicación) para otro canal (Luis, 13-12-2026: «llevar 2 canales»).

El motor vive aquí (Mayday Atlas) y se copia tal cual a la carpeta `motor/` del otro canal (ORYNAX, repo YouTube-autopilot).
Lo de cada canal NO se copia: `channel.json` (marca, cuentas, voz, personaje), `episodes/` y `CLAUDE.md`.
Uso: python scripts/dev/export_motor.py <carpeta_destino>   (borra y rehace en el destino solo las rutas del motor)
"""
from __future__ import annotations

import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
# rutas del motor (todo lo versionado bajo cada una)
TREES = ["cutaway"]
FILES = [
    "video_engine/__init__.py", "video_engine/config.py", "video_engine/config.yaml", "video_engine/log.py", "video_engine/music.py",
    "video_engine/samples.py", "video_engine/subtitles.py", "video_engine/voice.py", "video_engine/channel.py",
    "publisher/mayday_publish.py", "publisher/buffer_check.py", "publisher/buffer_drafts.py", "publisher/buffer_preview.py",
    "publisher/cloudinary_upload.py", "publisher/youtube_upload.py", "publisher/buffer_delete.py", "publisher/cambiar_video.py", "publisher/mover_hora.py", "publisher/buffer_status.py", "publisher/buffer_post_status.py", "publisher/youtube_check.py", "publisher/channel_info.py", "publisher/buffer_post_metrics.py", "publisher/buffer_posts.py", "publisher/recover_published.py", "publisher/metrics_to_performance.py", "publisher/auto_produce.py",
    "scripts/dev/launch_render.sh", "scripts/dev/push_renders.py", "scripts/dev/ffmpeg.sh", "scripts/dev/export_motor.py", "scripts/dev/prod_busy.py", "scripts/dev/git_save.sh", "scripts/dev/save_published.sh", "scripts/dev/json_merge.py", "scripts/dev/animatica.py", "scripts/dev/fotos.py", "scripts/dev/sube_previas.sh",   # prod_busy: 20-12-2026 (sin él, test_prod_busy tumbaba la sincronización de ORYNAX)
]
CHANNEL_ONLY = {"channel.json", "episodes", "CLAUDE.md"}


KEEP = ("cutaway/render/node_modules",)   # dependencias instaladas en el destino: se conservan al reinstalar el motor


def tracked(paths: list[str]) -> list[str]:
    out = subprocess.run(["git", "-C", str(ROOT), "ls-files", "--", *paths], capture_output=True, text=True, check=True).stdout.split("\n")
    return [p for p in out if p]


def export(dest: Path) -> list[str]:
    files = tracked(TREES) + [f for f in FILES if (ROOT / f).exists()]
    for top in {f.split("/")[0] for f in files}:
        if top in CHANNEL_ONLY:
            raise SystemExit(f"{top} es del canal, no del motor")
    # limpiar en el destino solo lo que es del motor (nunca episodes/ ni channel.json). Las dependencias ya instaladas (node_modules)
    # se apartan y se devuelven: antes se borraban y el render local fallaba hasta volver a pasar npm ci (13-12-2026, vídeo de Rocco).
    import tempfile
    park = Path(tempfile.mkdtemp(prefix="motor-keep-"))
    kept = [k for k in KEEP if (dest / k).is_dir()]
    for k in kept:
        shutil.move(str(dest / k), str(park / k.replace("/", "__")))
    for t in TREES:
        shutil.rmtree(dest / t, ignore_errors=True)
    for f in files:
        (dest / f).parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(ROOT / f, dest / f)
    for k in kept:
        (dest / k).parent.mkdir(parents=True, exist_ok=True)
        shutil.move(str(park / k.replace("/", "__")), str(dest / k))
    shutil.rmtree(park, ignore_errors=True)
    # episodios de Mayday que usan los tests del motor como referencia → cutaway/tests/ref_episodes/
    import re
    names = set()
    for t in (ROOT / "cutaway" / "tests").glob("test_*.py"):
        names |= set(re.findall(r'ref\("(20[^"]+\.json)"\)', t.read_text(encoding="utf-8")))
    refdir = dest / "cutaway" / "tests" / "ref_episodes"; refdir.mkdir(parents=True, exist_ok=True)
    for n in sorted(names):
        shutil.copy2(ROOT / "episodes" / n, refdir / n)
    rev = subprocess.run(["git", "-C", str(ROOT), "rev-parse", "HEAD"], capture_output=True, text=True).stdout.strip()
    (dest / "MOTOR_VERSION").write_text(f"disaster-shorts-lab/disaster-autopilot@{rev}\n")
    return files


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    fs = export(Path(sys.argv[1]).resolve())
    print(f"motor exportado: {len(fs)} archivos")
