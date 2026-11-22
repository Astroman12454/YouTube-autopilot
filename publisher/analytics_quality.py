"""Metric quality and source reconciliation for ORYNAX.

Only observed, attributed data is eligible. Prefer authorized native results
per metric; Buffer remains complementary. A delayed Buffer zero is not proof
of no audience. Missing values remain None. No network calls or mutations.
"""
from __future__ import annotations

from datetime import datetime, timezone
from math import isfinite

NATIVE_SOURCES = frozenset({
    "youtube_studio_export", "youtube_analytics_api",
    "tiktok_native_export", "tiktok_analytics_api",
    "instagram_insights_export", "instagram_graph_api",
})
WINDOWS = {"1h": (1, 0.75), "6h": (6, 2), "24h": (24, 6),
           "72h": (72, 12), "7d": (168, 24)}
METRICS = (
    "views", "reactions", "comments", "shares", "saves", "reach",
    "impressions", "averageTimeWatched", "averagePercentViewed",
    "completionRate", "follows", "watchTime", "retentionCurve",
)


def timestamp(value):
    if not isinstance(value, str) or not value.strip():
        return None
    try:
        dt = datetime.fromisoformat(value.strip().replace("Z", "+00:00"))
        return dt.astimezone(timezone.utc) if dt.tzinfo else None
    except ValueError:
        return None


def metric_value(value):
    if isinstance(value, bool) or value is None:
        return None
    if isinstance(value, (int, float)) and isfinite(value) and value >= 0:
        return value
    return None


def quality(row, metric, asof=None):
    """Classify a raw field, without manufacturing a value or a timestamp."""
    data = row.get("metrics") or {}
    value = data.get(metric)
    if metric == "retentionCurve":
        if not isinstance(value, list) or not value:
            return "unavailable"
        if not all(isinstance(p, dict) and metric_value(p.get("pct")) is not None
                   for p in value):
            return "unavailable"
    elif metric_value(value) is None:
        return "unavailable"
    if row.get("status") != "sent" or not row.get("sent_at"):
        return "pending"
    sent = timestamp(row.get("sent_at"))
    recorded = timestamp(row.get("metrics_updated_at"))
    observed = timestamp(row.get("observed_at"))
    if not sent:
        return "pending"
    # An official export without a data timestamp is not a confirmed sample.
    if not recorded or recorded < sent:
        return "delayed"
    if observed and recorded > observed:
        return "delayed"
    now = timestamp(asof) or observed or datetime.now(timezone.utc)
    if recorded > now:
        return "delayed"
    if row.get("source") not in NATIVE_SOURCES:
        # Buffer can lag one or more days. An old zero (or any old value)
        # must not masquerade as an up-to-date observation.
        if (now - recorded).total_seconds() > 6 * 3600:
            return "delayed"
    return "confirmed"


def reconcile(rows, asof):
    """Choose best value per metric, not entire snapshots or networks.

    Native data wins when confirmed. A stale Buffer zero is returned as None
    with delayed provenance, while its original raw observation persists.
    """
    latest = sorted(rows, key=lambda r: r.get("observed_at") or "")
    values, status, sources, updated = {}, {}, {}, {}
    for name in METRICS:
        candidates = []
        delayed = []
        for row in latest:
            if name not in (row.get("metrics") or {}):
                continue
            state = quality(row, name, asof)
            if state == "confirmed":
                candidates.append(row)
            elif state == "delayed":
                delayed.append(row)
        pool = candidates or delayed
        if not pool:
            values[name] = None
            status[name] = "pending" if any(r.get("status") != "sent" for r in latest) else "unavailable"
            sources[name] = None
            updated[name] = None
            continue
        pool.sort(key=lambda r: (
            int(r.get("source") in NATIVE_SOURCES),
            r.get("metrics_updated_at") or "",
            r.get("observed_at") or "",
        ), reverse=True)
        winner = pool[0]
        state = quality(winner, name, asof)
        # A positive last-known metric remains an observed historical
        # count, explicitly tagged delayed. A delayed zero is not proof of
        # zero audience and therefore stays unavailable for rankings.
        raw = winner["metrics"].get(name)
        values[name] = raw if state == "confirmed" or (
            state == "delayed" and isinstance(raw, (int, float))
            and not isinstance(raw, bool) and raw > 0) else None
        status[name] = state
        sources[name] = winner.get("source")
        updated[name] = winner.get("metrics_updated_at")
    return {"metrics": values, "metric_status": status,
            "metric_sources": sources, "metric_updated_at": updated,
            "raw_observation_count": len(latest)}


def age_window(row, target):
    """Return actual metric age in h, only when within a comparable window."""
    sent = timestamp(row.get("sent_at"))
    updated = timestamp(row.get("metrics_updated_at"))
    if not sent or not updated or updated < sent:
        return None
    hours = (updated - sent).total_seconds()/3600
    lower, max_late = WINDOWS[target]
    return hours if lower <= hours <= lower + max_late else None


def milestones(rows, asof, metric="views"):
    """Comparable snapshots 1h/6h/24h/72h/7d; None for missing sampling."""
    result = {}
    for label in WINDOWS:
        eligible = []
        for row in rows:
            if age_window(row, label) is None:
                continue
            value=metric_value((row.get("metrics") or {}).get(metric))
            if row.get("status") != "sent" or value is None:
                continue
            # An unresolved delayed Buffer zero cannot become a seemingly
            # valid 24h/72h milestone just because the snapshot age matches.
            if value == 0 and row.get("source") not in NATIVE_SOURCES:
                if quality(row,metric,asof) != "confirmed":
                    continue
            # A native confirmed result is higher quality; otherwise use
            # the closest sample to the requested *measurement* age.
            age = age_window(row, label)
            eligible.append((int(row.get("source") in NATIVE_SOURCES),
                             -abs(age - WINDOWS[label][0]), row))
        if eligible:
            eligible.sort(key=lambda p: (p[0], p[1]), reverse=True)
            row = eligible[0][2]
            result[label] = row["metrics"][metric]
        else:
            result[label] = None
    return result
