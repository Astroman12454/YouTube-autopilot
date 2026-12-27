#!/usr/bin/env python3
"""Read-only host preflight for an ORYNAX render worker (no secrets/network)."""
import argparse
import json
import os
from pathlib import Path
import platform
import shutil
import subprocess
import sys


def version(cmd):
    executable = shutil.which(cmd[0])
    if not executable:
        return None
    try:
        result = subprocess.run([executable, *cmd[1:]], capture_output=True,
                                text=True, timeout=8, check=False)
        if result.returncode != 0:
            return None
        output = (result.stdout or result.stderr).strip().splitlines()
        return output[0][:220] if output else None
    except (OSError, subprocess.TimeoutExpired):
        return None


def memory_gib():
    try:
        for line in Path("/proc/meminfo").read_text().splitlines():
            if line.startswith("MemTotal:"):
                return round(int(line.split()[1]) / 1024 / 1024, 2)
    except (OSError, ValueError, IndexError):
        pass
    return None


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--strict", action="store_true",
                        help="exit non-zero if a required dependency is missing")
    args = parser.parse_args()
    base = Path(__file__).resolve().parents[1]
    required = {
        "python": version([sys.executable, "--version"]),
        "node": version(["node", "--version"]),
        "npm": version(["npm", "--version"]),
        "ffmpeg": version(["ffmpeg", "-version"]),
        "ffprobe": version(["ffprobe", "-version"]),
        "espeak-ng": version(["espeak-ng", "--version"]),
        "git": version(["git", "--version"]),
    }
    # Chromium/Remotion browser is installed by the project setup workflow;
    # checking only OS-level prerequisites here prevents false confidence.
    disk = shutil.disk_usage(base)
    report = {
        "purpose": "ORYNAX read-only migration preflight; NOT a successful video render",
        "platform": platform.platform(),
        "architecture": platform.machine(),
        "cpu_count": os.cpu_count(),
        "memory_gib": memory_gib(),
        "disk_free_gib": round(disk.free / 1024**3, 2),
        "dependencies": required,
        "missing": [k for k, v in required.items() if v is None],
        "source_paths": {
            "remotion_lockfile": (base / "video_engine/render3d/package-lock.json").is_file(),
            "python_requirements": (base / "video_engine/requirements.txt").is_file(),
            "video_engine_workflow": (base / ".github/workflows/video-engine.yml").is_file(),
        },
        "notes": [
            "ARM64 compatibility is NOT confirmed by this preflight.",
            "No API calls, publishing actions, installations or secrets are used.",
            "A full 1080x1920 render, font/Chromium tests, audio quality, and upload integration must pass separately.",
            "Disk space and memory requirements depend on concurrency and scene complexity."
        ],
    }
    print(json.dumps(report, ensure_ascii=False, indent=2))
    return 2 if args.strict and (report["missing"] or not all(report["source_paths"].values())) else 0


if __name__ == "__main__":
    raise SystemExit(main())
