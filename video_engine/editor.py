"""Montaje con FFmpeg: normaliza clips, concatena, mezcla audio y quema subtítulos."""
from __future__ import annotations

import subprocess
from pathlib import Path


def _run(cmd: list[str], timeout: int = 900) -> None:
    proc = subprocess.run(cmd, capture_output=True, text=True, timeout=timeout)
    if proc.returncode != 0:
        raise RuntimeError(f"FFmpeg falló: {proc.stderr[-800:]}")


def has_audio(path: Path) -> bool:
    out = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "a", "-show_entries", "stream=index",
                          "-of", "csv=p=0", str(path)], capture_output=True, text=True).stdout.strip()
    return bool(out)


def normalize_clip(src: Path, dest: Path, duration: float, w: int, h: int, fps: int) -> Path:
    """Escala y recorta a w×h, fija fps, recorta a la duración y garantiza pista de audio estéreo 48 kHz."""
    vf = f"scale={w}:{h}:force_original_aspect_ratio=increase,crop={w}:{h},fps={fps},setsar=1,format=yuv420p"
    cmd = ["ffmpeg", "-y", "-loglevel", "error", "-i", str(src)]
    if has_audio(src):
        amap = ["-map", "0:v:0", "-map", "0:a:0"]
    else:
        cmd += ["-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo"]
        amap = ["-map", "0:v:0", "-map", "1:a:0"]
    cmd += [*amap, "-t", f"{duration:.3f}", "-vf", vf, "-af", "aresample=48000,aformat=channel_layouts=stereo",
            "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-c:a", "aac", "-b:a", "192k", str(dest)]
    dest.parent.mkdir(parents=True, exist_ok=True)
    _run(cmd)
    return dest


def concat(clips: list[Path], dest: Path) -> Path:
    dest.parent.mkdir(parents=True, exist_ok=True)
    listing = dest.with_suffix(".txt")
    listing.write_text("".join(f"file '{c.resolve()}'\n" for c in clips), encoding="utf-8")
    _run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", str(listing), "-c", "copy", str(dest)])
    return dest


def media_duration(path: Path) -> float:
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)],
                         capture_output=True, text=True, check=True).stdout.strip()
    return float(out)


def final_mix(video: Path, narration: Path, subs_ass: Path | None, dest: Path, narration_offset: float,
              ambient_volume: float, lufs: float, burn_subs: bool) -> Path:
    """Ambiente de los clips + narración con ducking, normalizado a `lufs`; subtítulos quemados."""
    delay_ms = int(narration_offset * 1000)
    vdur = media_duration(video)
    afilter = (
        f"[1:a]aresample=48000,aformat=channel_layouts=stereo,adelay={delay_ms}|{delay_ms},"
        f"apad=whole_dur={vdur:.3f},atrim=0:{vdur:.3f}[nar];"
        f"[nar]asplit=2[nar1][nar2];"
        f"[0:a]volume={ambient_volume}[amb];"
        f"[amb][nar1]sidechaincompress=threshold=0.03:ratio=8:attack=20:release=400[ducked];"
        f"[ducked][nar2]amix=inputs=2:duration=first:normalize=0,loudnorm=I={lufs}:TP=-1.5:LRA=11[aout]"
    )
    cmd = ["ffmpeg", "-y", "-loglevel", "error", "-i", str(video), "-i", str(narration),
           "-filter_complex", afilter, "-map", "0:v", "-map", "[aout]"]
    if burn_subs and subs_ass:
        path = str(subs_ass.resolve()).replace("\\", "/").replace(":", "\\:")
        cmd += ["-vf", f"ass='{path}'", "-c:v", "libx264", "-preset", "medium", "-crf", "19"]
    else:
        cmd += ["-c:v", "copy"]
    cmd += ["-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-movflags", "+faststart", "-t", f"{vdur:.3f}", str(dest)]
    dest.parent.mkdir(parents=True, exist_ok=True)
    _run(cmd)
    return dest
