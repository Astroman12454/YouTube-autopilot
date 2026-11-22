"""Strict reader for explicitly exported native social analytics.

An authorized export can enrich Buffer, including retention and followers.
No native API credentials are assumed and no data is synthesized. Files must
map to an existing episode+network+Buffer post ID to prevent duplicate posts.
"""
import json
from pathlib import Path
from analytics_quality import NATIVE_SOURCES, METRICS, metric_value, timestamp

PLATFORMS = {"youtube", "tiktok", "instagram"}
ALIASES = {
    "youtube": {"youtube_studio_export", "youtube_analytics_api"},
    "tiktok": {"tiktok_native_export", "tiktok_analytics_api"},
    "instagram": {"instagram_insights_export", "instagram_graph_api"},
}
RATE_METRICS = {"averagePercentViewed", "completionRate"}


def validate(record):
    if not isinstance(record, dict):
        raise ValueError("native export row must be an object")
    required = {"episode_id", "platform", "post_id", "native_post_id",
                "sent_at", "metrics_updated_at", "source", "metrics"}
    if not required.issubset(record):
        raise ValueError("native export row missing required identity/provenance")
    net = record["platform"]
    if net not in PLATFORMS or record["source"] not in ALIASES[net]:
        raise ValueError("native source does not match social platform")
    for key in ("episode_id", "post_id", "native_post_id"):
        if not isinstance(record[key], str) or not record[key].strip():
            raise ValueError("native identity cannot be missing")
    sent = timestamp(record["sent_at"])
    updated = timestamp(record["metrics_updated_at"])
    if not sent or not updated or updated < sent:
        raise ValueError("native metric timestamp missing or before publication")
    raw = record["metrics"]
    if not isinstance(raw, dict) or not raw:
        raise ValueError("native export requires real metrics")
    if set(raw) - set(METRICS):
        raise ValueError("unknown native metric definition; no silent unit conversion")
    for key, value in raw.items():
        if key == "retentionCurve":
            if not isinstance(value, list) or not value or any(
                not isinstance(point, dict) or metric_value(point.get("pct")) is None
                or not 0 <= point["pct"] <= 100 for point in value
            ):
                raise ValueError("invalid retention curve")
        elif metric_value(value) is None:
            raise ValueError("invalid missing/negative native value")
        elif key in RATE_METRICS and value > 100:
            raise ValueError("native percentages must be 0–100")
    # Never rewrite or guess the native ID or absolute publishing timestamp.
    return {
        "episode_id": record["episode_id"], "platform": net,
        "post_id": record["post_id"], "native_post_id": record["native_post_id"],
        "sent_at": record["sent_at"],
        "metrics_updated_at": record["metrics_updated_at"],
        "observed_at": record.get("observed_at") or record["metrics_updated_at"],
        "source": record["source"], "status": "sent",
        "text": record.get("text", ""),
        "metrics": dict(raw), "metric_definitions": record.get("metric_definitions", {}),
    }


def load_dir(directory):
    base = Path(directory)
    if not base.is_dir():
        return []
    entries = []
    for path in sorted(base.glob("*.json")):
        data = json.loads(path.read_text(encoding="utf-8"))
        rows = data if isinstance(data, list) else data.get("snapshots", [])
        for row in rows:
            entries.append(validate(row))
    return entries
