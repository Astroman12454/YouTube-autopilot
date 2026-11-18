#!/usr/bin/env python3
"""Prepare ORYNAX release package from a render manifest; no network, no publishing."""
import argparse
import json
from pathlib import Path

CHANNELS = {"youtube": "Orynax", "tiktok": "orynaxx", "instagram": "orynaxx"}
EPISODE = "2026-11-18-jarabo-drycleaner-01-en"

def prepare(manifest, episode_id, video_url=""):
    video = manifest.get("video") or {}
    qa = manifest.get("qa") or {}
    checks = qa.get("checks") or []
    passed = {x["name"]: x.get("passed") is True for x in checks}
    if manifest.get("status") != "succeeded" or not all(passed.get(k) for k in
            ("resolution", "duration", "audio_stream", "codec_h264")):
        raise ValueError("El vídeo no supera los controles técnicos obligatorios")
    if not str(episode_id).endswith("-en"):
        raise ValueError("Solo se permiten vídeos en inglés")
    if int(video.get("width", 0)) != 1080 or int(video.get("height", 0)) != 1920:
        raise ValueError("Formato distinto de 1080x1920")
    if not 15 <= float(video.get("duration_s", 0)) <= 180:
        raise ValueError("Duración fuera del rango configurado")
    if episode_id != EPISODE:
        raise ValueError("Este episodio no tiene aún metadatos revisados")

    title = "The Bloodstained Suit That Exposed a Killer | The Jarabo Case"
    short = ("In Madrid, a bloodstained suit became a crucial clue in the investigation "
             "of José María Jarabo. A true-crime story told through cinematic 3D reconstruction.")
    disclaimer = ("Dramatized 3D reconstruction of a historical criminal case. "
                  "Visuals are illustrative, not real footage.")
    descriptions = {
        "youtube": title + "\n\n" + short + "\n\n" + disclaimer +
                   "\n\n#TrueCrime #CrimeHistory #ORYNAX",
        "tiktok": "A bloodstained suit. A deadly secret. The Jarabo case. " +
                  disclaimer + " #TrueCrime #CrimeStories #ORYNAX",
        "instagram": title + "\n\n" + short + "\n\n" + disclaimer +
                     "\n\n#TrueCrime #CrimeDocumentary #3DAnimation #ORYNAX",
    }
    return {
        "schema_version": "1.0",
        "episode_id": episode_id,
        "brand": "ORYNAX",
        "language": "en",
        "technical_qa_passed": True,
        "editorial_approved": False,
        "synthetic_media": True,
        "video_url": video_url,
        "channels": {name: {"account": account, "text": descriptions[name]}
                     for name, account in CHANNELS.items()},
        "status": "DRAFT_NOT_AUTHORIZED",
        "blockers": ["editorial approval", "permanent public HTTPS MP4 URL",
                     "final human visual review", "deduplication / publication testing"],
    }

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--manifest", required=True)
    parser.add_argument("--output", required=True)
    parser.add_argument("--episode-id", default=EPISODE)
    args = parser.parse_args()
    manifest = json.loads(Path(args.manifest).read_text(encoding="utf-8"))
    package = prepare(manifest, args.episode_id)
    path = Path(args.output)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(package, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("Created publication draft (NO PUBLISH):", path)

if __name__ == "__main__":
    main()
