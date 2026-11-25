"""Pista de narración.

- Modo `full` (v1.0.0 sin segmentos): un único audio con todo el guion, empezando en NARRATION_OFFSET_S.
- Modo `segments` (v1.0.0 con segmentos o v1.1.0): un audio por segmento colocado en `start_s`
  (o al inicio de su escena + `lead_s`). Nunca se solapan: si un segmento acabaría después del inicio
  del siguiente, el siguiente se retrasa y se avisa. Si algo sobrepasa el montaje, se avisa y el vídeo
  no queda listo para publicar.
"""
from __future__ import annotations

import json
import os

import subprocess
from dataclasses import dataclass, field
from pathlib import Path

from .voice import audio_duration, synthesize

FULL_OFFSET_S = 0.4
SEGMENT_LEAD_S = 0.12  # igual que generator.SEGMENT_LEAD_S
MIN_GAP_S = 0.15
MAX_TEMPO = 1.10      # aceleración máxima admisible para que la voz quepa (imperceptible hasta ~10 %)
TAIL_MARGIN_S = 0.3


def require_verified_alignment(sb: dict, method: str, direct_words: int, total_words: int) -> None:
    """Fail closed for paid true-crime edits; proportional offsets are not sync.

    The visual director already requires audio-led timing for these episodes.
    This second check uses speech recognition of the *actual WAV* before any
    video renders, not guesses based on each sentence's number of words.
    """
    strict = bool((sb.get("provenance") or {}).get("asset_preflight_required"))
    investigative = (strict and
                     str(sb.get("content_profile") or "").lower() in ("true_crime","fictional_simulation") and
                     len(sb.get("scenes") or []) >= 6)
    if investigative and (method != "whisper" or total_words < 1 or
                          direct_words / max(1, total_words) < .8):
        raise RuntimeError(
            f"VOICE_ALIGNMENT_UNVERIFIED: {direct_words}/{total_words} direct "
            f"word matches using {method!r}. The video must not be rendered "
            "using proportional estimates or largely interpolated timestamps. "
            "Run reliable forced alignment or rewrite the narration and review it.")


def fit_tempo(durations: list[float], wanted_starts: list[float], video_s: float) -> float:
    """Factor de velocidad mínimo (≥1) para que todo quepa; limitado a MAX_TEMPO."""
    for factor in [1.0 + i * 0.01 for i in range(int((MAX_TEMPO - 1) * 100) + 1)]:
        _, _, overflow = place_segments([d / factor for d in durations], wanted_starts, video_s - TAIL_MARGIN_S)
        if not overflow:
            return round(factor, 2)
    return MAX_TEMPO


def _atempo(src: Path, factor: float, dest: Path) -> Path:
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(src), "-filter:a", f"atempo={factor}", str(dest)],
                   check=True, capture_output=True, timeout=300)
    return dest


@dataclass
class NarrationResult:
    path: Path
    mode: str
    engines: list[str]
    placements: list[dict] = field(default_factory=list)
    warnings: list[str] = field(default_factory=list)
    overflow: bool = False
    script_text: str = ""


def place_segments(durations: list[float], wanted_starts: list[float], video_s: float) -> tuple[list[float], list[str], bool]:
    """Calcula inicios sin solapes. Función pura (testeable)."""
    starts, warnings, prev_end = [], [], 0.0
    for i, (dur, want) in enumerate(zip(durations, wanted_starts)):
        start = max(want, prev_end + (MIN_GAP_S if i else 0.0))
        if start > want + 1e-6:
            warnings.append(f"segmento {i + 1}: retrasado {start - want:.2f}s para no solaparse con el anterior")
        starts.append(round(start, 3))
        prev_end = start + dur
    overflow = prev_end > video_s + 1e-6
    if overflow:
        warnings.append(f"la narración termina en {prev_end:.2f}s y el montaje dura {video_s:.2f}s")
    return starts, warnings, overflow


def _mix(files: list[Path], starts: list[float], video_s: float, dest: Path) -> Path:
    cmd = ["ffmpeg", "-y", "-loglevel", "error"]
    for f in files:
        cmd += ["-i", str(f)]
    chains = []
    for i, st in enumerate(starts):
        ms = int(st * 1000)
        chains.append(f"[{i}:a]aresample=24000,aformat=channel_layouts=mono,adelay={ms}|{ms}[s{i}]")
    mix_in = "".join(f"[s{i}]" for i in range(len(files)))
    graph = ";".join(chains) + f";{mix_in}amix=inputs={len(files)}:normalize=0:duration=longest," \
                               f"apad=whole_dur={video_s:.3f},atrim=0:{video_s:.3f}[out]"
    cmd += ["-filter_complex", graph, "-map", "[out]", str(dest)]
    subprocess.run(cmd, check=True, capture_output=True, timeout=600)
    return dest


def segment_bounds(word_counts: list[int], timed: list[tuple[float, float, str]], total_s: float) -> list[tuple[float, float]]:
    """Inicio y fin (s) de cada segmento a partir de las marcas por palabra. Función pura."""
    bounds, idx = [], 0
    for n in word_counts:
        a, b = idx, idx + n - 1
        start = max(timed[a][0] - 0.05, 0.0) if a < len(timed) else total_s
        end = min(timed[min(b, len(timed) - 1)][1] + 0.12, total_s)
        bounds.append((start, end))
        idx += n
    # cortes sin solaparse: el fin de uno no pasa del inicio del siguiente
    fixed = []
    for k, (st, en) in enumerate(bounds):
        nxt = bounds[k + 1][0] if k + 1 < len(bounds) else total_s
        fixed.append((st, max(min(en, nxt), st + 0.2)))
    return fixed


def _cut(src: Path, start: float, end: float, dest: Path) -> Path:
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(src), "-ss", f"{start:.3f}", "-to", f"{end:.3f}",
                    "-af", "afade=t=in:d=0.02,areverse,afade=t=in:d=0.04,areverse", str(dest)],
                   check=True, capture_output=True, timeout=120)
    return dest


def combine_scene_word_rows(rows: list[dict]) -> list[dict]:
    """Build one scene-local clock, matching successive WAV placements.

    Use the actual audio slice length plus the existing inter-segment gap.
    Old cached alignments without slice lengths retain their legacy offset.
    """
    merged = {}
    for row in rows:
        sid = row["scene_id"]
        dest = merged.setdefault(sid, {"scene_id": sid, "words": [],
                                      "confirmed_indices": [], "_next": 0.0})
        off = dest["_next"]
        index = len(dest["words"])
        words = row["words"]
        dest["words"].extend([[round(off+float(t), 4), w] for t,w in words])
        dest["confirmed_indices"].extend(index+i for i in row.get("confirmed_indices", []))
        length = row.get("segment_duration_s")
        if length is not None:
            dest["_next"] = off + float(length) + MIN_GAP_S
        elif words:
            dest["_next"] = off + float(words[-1][0]) + .4
    for dest in merged.values():
        dest.pop("_next")
    return list(merged.values())


def measured_cue_holds(sb: dict, rows: list[dict]) -> tuple[dict, list[str]]:
    """Check each trigger against the WAV alignment and reserve time after it."""
    from .fictional_simulation import enabled, timed_beats, action_approved
    fiction=enabled(sb)
    if not fiction and not (sb.get("provenance") or {}).get("narration_visual_lock_required"):
        return {}, []

    from .narration_choreography import MIN_HOLD_S, TRANSITION_S, _at, _items
    from .shot_pacing import COORDINATED_ACTION_SECONDS

    scenes = {scene["scene_id"]: scene for scene in sb["scenes"]}
    holds, missing = {}, []
    for row in combine_scene_word_rows(rows):
        sid = row["scene_id"]
        items = _items(row["words"])
        confirmed = set(row["confirmed_indices"])
        cursor = 0
        visual = (scenes[sid].get("staging") or {}).get("visual_action") or {}
        motion_seconds = COORDINATED_ACTION_SECONDS.get(visual.get("type"))
        if motion_seconds and (visual.get("source_checked") or action_approved(sb,scenes[sid])) and visual.get("trigger"):
            motion_match = _at(items, visual["trigger"], after=0)
            if motion_match is not None:
                holds[sid] = max(holds.get(sid, 0.0),
                                 SEGMENT_LEAD_S + items[motion_match[0]]["t"] + motion_seconds + .30)
        beats = timed_beats(scenes[sid]) if fiction else (scenes[sid].get("narration_visual_lock") or {}).get("beats") or []
        for beat in beats:
            phrase = beat["quote"]
            match = _at(items, phrase, after=cursor)
            if match is None:
                missing.append(f"{sid}: {phrase}")
                break
            start, cursor = match
            for anchor in beat.get("anchors") or []:
                trigger = anchor.get("trigger")
                found = _at(items[:cursor], trigger, after=start) if trigger else (start, start + 1)
                if found is None or any(items[i]["word_index"] not in confirmed
                                        for i in range(*found)):
                    missing.append(f"{sid}: {trigger or phrase}")
                    continue
                onset = SEGMENT_LEAD_S + items[found[0]]["t"]
                floor = onset + TRANSITION_S + MIN_HOLD_S
                sc = scenes[sid]
                module = ((sc.get("board") or {}).get("narrative_v2") or {}).get("module") or (sc.get("narrative_evidence") or {}).get("preferred_module")
                if module == "document_reveal" and anchor.get("kind") == "evidence_node":
                    # At least one frame per visible glyph plus the reading
                    # hold; use already verified narration, no extra TTS.
                    claim = next((c for c in sb.get("claims",[]) if c.get("claim_id")==anchor.get("claim_id")),{})
                    label = str(claim.get("text") or "").strip()[:95]
                    glyphs = sum(not ch.isspace() for ch in label)
                    if glyphs:
                        floor = max(floor,onset + glyphs/30 + .85 + 2/30)
                holds[sid] = max(holds.get(sid, 0.0), floor)
    return holds, missing


def _aligned_segment_words(usable, counts, bounds, timed, direct_indices):
    rows, idx = [], 0
    for seg, n, (start, _end) in zip(usable, counts, bounds):
        rows.append({
            "scene_id": seg["scene_id"],
            "segment_duration_s": round(_end-start, 6),
            "words": [[round(max(0.0, w[0] - start), 3), w[2]]
                      for w in timed[idx:idx + n]],
            "confirmed_indices": [j for j in range(n) if idx + j in direct_indices],
        })
        idx += n
    return rows


def _single_call_segments(sb, cfg, work_dir: Path, usable: list, allow_fallback: bool, log, cached: dict):
    from .subtitles import word_timings

    full_text = " ".join(seg["text"] for seg in usable)
    full = work_dir / "narration_single.wav"
    supplied_wav = os.environ.get("ORYNAX_EXISTING_NARRATION_WAV")
    if supplied_wav:
        full = Path(supplied_wav)
        if not full.is_file():
            raise RuntimeError(f"VOICE_WAV_NOT_FOUND: {full}")
        used = os.environ.get("ORYNAX_EXISTING_NARRATION_ENGINE") or "existing_wav"
        log.log("voice_reused_wav", engine=used)
    elif cached.get("single_call") and full.exists() and cached.get("engines"):
        used = cached["engines"][0]
    else:
        full, used = synthesize(sb, cfg, full, allow_fallback, log, text=full_text)
    counts = [len(seg["text"].split()) for seg in usable]
    duration = audio_duration(full)

    def align_take(alignment_cfg):
        timed, method = word_timings(full, full_text, alignment_cfg, log,
                                     use_whisper=used != "silence")
        direct = set(getattr(word_timings, "last_direct_match_indices", [])) if method == "whisper" else set()
        bounds = segment_bounds(counts, timed, duration)
        rows = _aligned_segment_words(usable, counts, bounds, timed, direct)
        _, missing = measured_cue_holds(sb, rows)
        return method, direct, bounds, rows, missing

    method, direct, bounds, rows, missing = align_take(cfg)
    strict = sb.get("content_profile")=="fictional_simulation" or (sb.get("provenance") or {}).get("narration_visual_lock_required")
    if strict and used != "silence" and (missing or len(direct) < .8 * sum(counts)):
        subtitles_cfg = cfg["subtitles"]
        retry_model = subtitles_cfg.get("whisper_retry_model", "small.en"
                                       if subtitles_cfg.get("language") == "en" else "small")
        if retry_model != subtitles_cfg["whisper_model"]:
            log.log("voice_alignment_retry", model=retry_model, missing_cues=missing)
            retry_cfg = {**cfg, "subtitles": {**subtitles_cfg, "whisper_model": retry_model}}
            retry = align_take(retry_cfg)
            if (bool(retry[4]), len(retry[4]), -len(retry[1])) < (bool(missing), len(missing), -len(direct)):
                method, direct, bounds, rows, missing = retry

    require_verified_alignment(sb, method, len(direct), sum(counts))
    if missing:
        log.log("voice_cues_unverified", missing_cues=missing)
        raise RuntimeError("VOICE_CUES_UNVERIFIED: " + "; ".join(missing))
    files = [_cut(full, st, en, work_dir / f"seg_{i + 1:02d}_{seg['scene_id']}.wav")
             for i, (seg, (st, en)) in enumerate(zip(usable, bounds))]
    # Correct actual audio BEFORE scene pacing/rendering, not after the edit.
    # Keep the original WAV untouched. The second assembly call repeats the
    # same deterministic transformation from the same original audio.
    if (sb.get("timing") == "audio_led" and sb.get("content_profile") in ("true_crime","fictional_simulation")
            and str(sb.get("language", "en")).startswith("en") and used != "silence"):
        from .editorial_pacing import speech_tempo
        target = float(cfg["voice"].get("target_words_per_second", 3.0))
        original_durs = [audio_duration(f) for f in files]
        before = sum(original_durs)
        factor = speech_tempo(sum(counts), before, target)
        if factor != 1.0:
            files = [_atempo(f, factor, f.with_name(f.stem + "_paced.wav")) for f in files]
            for row, old, f in zip(rows, original_durs, files):
                new = audio_duration(f)
                ratio = new / old if old > 0 else 1.0
                row["words"] = [[round(float(t) * ratio, 4), w] for t, w in row["words"]]
                row["segment_duration_s"] = round(new, 6)
        after = sum(audio_duration(f) for f in files)
        log.log("voice_editorial_pace", target_wps=target, words=sum(counts),
                original_wps=round(sum(counts) / max(before, .001), 3),
                actual_wps=round(sum(counts) / max(after, .001), 3), tempo=factor)
    log.log("voice_single_call", engine=used, cut=method, bounds=[(round(a, 2), round(b, 2)) for a, b in bounds])
    (work_dir / "words.json").write_text(json.dumps(rows, ensure_ascii=False), encoding="utf-8")
    return files, used, method


def build_narration(sb: dict, cfg: dict, work_dir: Path, scene_starts: dict[str, float], video_s: float,
                    allow_fallback: bool, log, state) -> NarrationResult:
    segments = sb["narration"].get("segments") or []
    work_dir.mkdir(parents=True, exist_ok=True)

    if not segments:
        dest = work_dir / "narration_full.wav"
        cached = state.data["stages"].get("voice", {})
        if cached.get("done") and cached.get("mode") == "full" and dest.exists():
            engine = cached["engines"][0]
        else:
            dest, engine = synthesize(sb, cfg, dest, allow_fallback, log)
            state.mark_stage("voice", mode="full", engines=[engine])
        dur = audio_duration(dest)
        placed = work_dir / "narration.wav"
        starts, warnings, overflow = place_segments([dur], [FULL_OFFSET_S], video_s)
        _mix([dest], starts, video_s, placed)
        return NarrationResult(placed, "full", [engine], [{"start_s": starts[0], "duration_s": round(dur, 2)}],
                               warnings, overflow, sb["narration"]["full_text"])

    usable = [seg for seg in segments if seg["scene_id"] in scene_starts]
    skipped = [seg["scene_id"] for seg in segments if seg["scene_id"] not in scene_starts]
    warnings = [f"segmentos omitidos (escena no montada): {skipped}"] if skipped else []

    cached = state.data["stages"].get("voice", {})
    engines, files, durations = [], [], []
    if cfg["voice"].get("single_call", True):
        # Una sola petición TTS por vídeo (cuota gratuita: 10 peticiones/día por modelo) y corte por segmentos
        files, used, cut_method = _single_call_segments(sb, cfg, work_dir, usable, allow_fallback, log, cached)
        engines = [used] * len(files)
        durations = [audio_duration(f) for f in files]
        state.mark_stage("voice", mode="segments", engines=engines, single_call=True, cut=cut_method)
    else:
        engine = None
        for i, seg in enumerate(usable):
            dest = work_dir / f"seg_{i + 1:02d}_{seg['scene_id']}.wav"
            if cached.get("mode") == "segments" and dest.exists() and i < len(cached.get("engines", [])):
                used = cached["engines"][i]
            else:
                dest, used = synthesize(sb, cfg, dest, allow_fallback, log, text=seg["text"], engine=engine)
            engine = engine or used
            engines.append(used)
            files.append(dest)
            durations.append(audio_duration(dest))
            state.mark_stage("voice", mode="segments", engines=engines, done=False)
        state.mark_stage("voice", mode="segments", engines=engines)

    wanted = [seg.get("start_s", scene_starts[seg["scene_id"]] + SEGMENT_LEAD_S) for seg in usable]
    factor = fit_tempo(durations, wanted, video_s)
    if factor > 1.0:
        files = [_atempo(f, factor, f.with_name(f.stem + "_fit.wav")) for f in files]
        durations = [audio_duration(f) for f in files]
        warnings.append(f"voz acelerada x{factor} para que quepa en el montaje")
    starts, w2, overflow = place_segments(durations, wanted, video_s)
    warnings += w2
    if len(set(engines)) > 1:
        warnings.append(f"voces mezcladas entre segmentos: {sorted(set(engines))}")
    placed = _mix(files, starts, video_s, work_dir / "narration.wav")
    placements = [{"scene_id": seg["scene_id"], "start_s": st, "duration_s": round(d, 2), "end_s": round(st + d, 2),
                   "engine": e} for seg, st, d, e in zip(usable, starts, durations, engines)]
    result = NarrationResult(placed, "segments", engines, placements, warnings, overflow,
                             " ".join(seg["text"] for seg in usable))
    result.tempo = factor
    return result
