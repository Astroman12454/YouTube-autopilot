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

    # Buffer: YouTube title <=100, text <=5000; TikTok video <=2200;
    # Instagram <=2196 including line-break counting (2 units each).
    # Editorial targets are deliberately much shorter than hard platform limits.
    disclaimer = ("Dramatized cinematic 3D reconstruction of a real case. "
                  "Illustrative scenes, not original footage.")
    descriptions = {
        "youtube": (
            "The case of José María Jarabo unfolded in Madrid in 1958. "
            "A bloodstained suit provided investigators with a key lead.\\n\\n"
            "Discover the investigation in this short, cinematic 3D reconstruction.\\n\\n"
            + disclaimer + "\\n\\n#TrueCrime #CrimeHistory #Shorts"
        ),
        "tiktok": (
            "A bloodstained suit led police to a killer in 1958 Madrid. "
            "Would you have spotted the clue? 🔎\\n"
            + disclaimer + "\\n#TrueCrimeTok #CrimeMystery #JaraboCase #Orynax"
        ),
        "instagram": (
            "One suit. One clue. A case that shocked Madrid. 🔎\\n\\n"
            "In 1958, bloodstains on a suit helped investigators unravel "
            "the case of José María Jarabo. Explore the evidence in a "
            "cinematic 3D reconstruction.\\n\\n"
            + disclaimer + "\\n\\n"
            "Save this Reel for more crime-history investigations.\\n"
            "#TrueCrimeCommunity #CrimeHistory #3DReconstruction "
            "#HistoricalCrime #Orynax"
        ),
    }
    titles = {
        "youtube": "The Bloodstained Suit That Exposed a Killer | The Jarabo Case",
        "tiktok": "One bloodstained suit exposed a killer",
        "instagram": "The Jarabo Case: The Clue Hidden in a Suit",
    }
    hashtags = {
        "youtube": ["#TrueCrime", "#CrimeHistory", "#Shorts"],
        "tiktok": ["#TrueCrimeTok", "#CrimeMystery", "#JaraboCase", "#Orynax"],
        "instagram": ["#TrueCrimeCommunity", "#CrimeHistory",
                      "#3DReconstruction", "#HistoricalCrime", "#Orynax"],
    }
    limits = {"youtube": 5000, "tiktok": 2200, "instagram": 2196}
    def counted_length(channel, value):
        # Buffer counts UTF-16 code units; Instagram counts each newline as two.
        length = len(value.encode("utf-16-le")) // 2
        return length + (value.count("\\n") if channel == "instagram" else 0)

    for channel, description in descriptions.items():
        if counted_length(channel, description) > limits[channel]:
            raise ValueError("Texto demasiado largo para " + channel)
        if channel == "youtube" and (
            counted_length(channel, titles[channel]) > 100 or
            any(x in description + titles[channel] for x in "<>")):
            raise ValueError("Metadatos inválidos para YouTube")
        expected = " ".join(hashtags[channel])
        if expected not in description:
            raise ValueError("Hashtags ausentes en " + channel)
    if len(set(descriptions.values())) != 3 or len(set(titles.values())) != 3:
        raise ValueError("Metadatos no diferenciados por plataforma")
    return {
        "schema_version": "1.0",
        "episode_id": episode_id,
        "brand": "ORYNAX",
        "language": "en",
        "technical_qa_passed": True,
        "editorial_approved": False,
        "synthetic_media": True,
        "video_url": video_url,
        "channels": {name: {"account": account, "title": titles[name],
                            "text": descriptions[name], "hashtags": hashtags[name],
                            "character_limit": limits[name],
                            "length_counted": counted_length(name, descriptions[name])}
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
