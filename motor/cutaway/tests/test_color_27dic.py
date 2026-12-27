"""EL COLOR DEL VÍDEO QUE SE PUBLICA ES EL QUE DIBUJA EL MOTOR (27-12-2026).

Comparando el vídeo ya publicado con un fotograma del motor: los verdes, un 14 % más oscuros, y la camisa roja tirando a naranja. Remotion entrega BT.601 de rango completo y la mezcla final solo le ponía la etiqueta BT.709."""
import shutil
import subprocess

import numpy as np
import pytest

from cutaway.engine import run

COLORS = [(16, 170, 45), (214, 38, 46), (0, 112, 230), (242, 184, 143), (232, 200, 40), (250, 250, 250), (22, 24, 34), (90, 40, 130)]
W, H, N = 64, 96, len(COLORS)


def _frames(tags: list[str], fmt: str, dest, vf: str = "null") -> None:
    im = np.concatenate([np.full((H, W, 3), c, np.uint8) for c in COLORS], axis=1)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W * N}x{H}", "-r", "30", "-i", "-", "-vf", vf, "-c:v", "libx264", "-crf", "6", "-pix_fmt", fmt, *tags, str(dest)], input=im.tobytes() * 12, check=True)


def _read(path) -> list[tuple[int, ...]]:
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", str(path), "-frames:v", "1", "-pix_fmt", "rgb24", "-f", "rawvideo", "-"], capture_output=True, check=True).stdout
    im = np.frombuffer(raw, np.uint8).reshape(H, W * N, 3)
    return [tuple(int(v) for v in im[20:-20, i * W + 20:(i + 1) * W - 20].reshape(-1, 3).mean(0).round()) for i in range(N)]


@pytest.mark.skipif(not shutil.which("ffmpeg"), reason="sin ffmpeg")
@pytest.mark.parametrize("origen", ["remotion", "arreglado", "ya en 709"])
def test_el_color_del_final_es_el_del_motor(tmp_path, origen):
    raw, wav, out = tmp_path / "silent.mp4", tmp_path / "a.wav", tmp_path / "final.mp4"
    if origen == "remotion":      # lo que entrega el render: JPEG de rango completo en 601
        _frames(["-colorspace", "bt470bg", "-color_range", "pc"], "yuvj420p", raw, "scale=out_color_matrix=bt601:out_range=pc")
    elif origen == "arreglado":   # lo que deja repair.hold: el mismo 601, ya en rango de vídeo
        _frames(["-colorspace", "bt470bg", "-color_range", "tv"], "yuv420p", raw, "scale=out_color_matrix=bt601:out_range=tv")
    else:
        _frames(run.BT709, "yuv420p", raw, "scale=out_color_matrix=bt709:out_range=tv")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "lavfi", "-i", "sine=frequency=300:duration=0.5", str(wav)], check=True)
    run.mix(raw, wav, wav, out, 0.4, audio=wav)
    info = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=pix_fmt,color_range,color_space", "-of", "csv=p=0", str(out)], capture_output=True, text=True).stdout.strip()
    assert info == "yuv420p,tv,bt709", info
    for want, got in zip(COLORS, _read(out)):
        assert max(abs(a - b) for a, b in zip(want, got)) <= 5, (origen, want, got)   # el verde del botón salía (1, 141, 32) en vez de (11, 164, 34)
