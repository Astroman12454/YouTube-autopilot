#!/usr/bin/env bash
# Isolated ORYNAX host benchmark: tests only. Never generates or publishes a video.
set -Eeuo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"
OUT="${1:-/tmp/orynax-host-benchmark}"
mkdir -p "$OUT"
if [[ ! -d video_engine/render3d/node_modules ]]; then
  echo "Missing node_modules; run 'npm ci' inside video_engine/render3d first." >&2
  exit 2
fi
if ! command -v /usr/bin/time >/dev/null 2>&1 && [[ ! -x /usr/bin/time ]]; then
  echo "GNU /usr/bin/time is required for maximum RSS measurement." >&2
  exit 2
fi
# No credentials are read, and no publish/render commands are invoked.
python3 scripts/orynax_host_preflight.py --strict > "$OUT/preflight.json"
printf 'task,elapsed_seconds,max_rss_kb,exit_code\n' > "$OUT/results.csv"
run_measured() {
  local label="$1"
  shift
  local rc=0
  /usr/bin/time -f '%e,%M' -o "$OUT/$label.metrics" "$@" >"$OUT/$label.log" 2>&1 || rc=$?
  local metrics
  metrics="$(tail -n 1 "$OUT/$label.metrics")"
  printf '%s,%s,%s\n' "$label" "$metrics" "$rc" >> "$OUT/results.csv"
  if [[ "$rc" -ne 0 ]]; then
    echo "$label failed (exit $rc). See $OUT/$label.log" >&2
    exit "$rc"
  fi
}
run_measured typescript bash -c 'cd video_engine/render3d && ./node_modules/.bin/tsc --noEmit'
run_measured python_tests python3 -m pytest -c video_engine/pytest.ini video_engine/tests -q -m 'not slow'
echo "Preflight and isolated checks complete: $OUT"
echo "NO video render was attempted; NO publishing was attempted."
