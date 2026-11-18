"""Estado persistente por episodio para reanudar sin repetir trabajo ni gasto."""
from __future__ import annotations

import json
import os
from pathlib import Path

SCENE_STATES = ("pending", "submitted", "downloaded", "passed", "failed", "policy_rejected")


class RunState:
    def __init__(self, run_dir: Path):
        self.run_dir = Path(run_dir)
        self.path = self.run_dir / "state.json"
        self.data: dict = {"spent_usd": 0.0, "scenes": {}, "stages": {}}
        if self.path.exists():
            self.data = json.loads(self.path.read_text(encoding="utf-8"))

    def save(self) -> None:
        self.run_dir.mkdir(parents=True, exist_ok=True)
        tmp = self.path.with_suffix(".tmp")
        tmp.write_text(json.dumps(self.data, ensure_ascii=False, indent=2), encoding="utf-8")
        os.replace(tmp, self.path)

    # Escenas
    def scene(self, scene_id: str) -> dict:
        return self.data["scenes"].setdefault(
            scene_id, {"status": "pending", "attempts": 0, "cost_usd": 0.0, "operation": None, "clip": None, "errors": []}
        )

    def update_scene(self, scene_id: str, **fields) -> None:
        sc = self.scene(scene_id)
        if "status" in fields and fields["status"] not in SCENE_STATES:
            raise ValueError(fields["status"])
        sc.update(fields)
        self.save()

    def add_spend(self, scene_id: str | None, cost: float) -> None:
        self.data["spent_usd"] = round(self.data.get("spent_usd", 0.0) + cost, 4)
        if scene_id:
            sc = self.scene(scene_id)
            sc["cost_usd"] = round(sc["cost_usd"] + cost, 4)
        self.save()

    # Etapas (voz, subtítulos, montaje…)
    def stage_done(self, name: str) -> bool:
        return bool(self.data["stages"].get(name, {}).get("done"))

    def mark_stage(self, name: str, **info) -> None:
        self.data["stages"][name] = {"done": True, **info}
        self.save()

    @property
    def spent(self) -> float:
        return self.data.get("spent_usd", 0.0)
