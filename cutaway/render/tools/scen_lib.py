"""Ayudas para escribir escenarios del 3D en Python y volcarlos a src/scenarios/<familia>.json (2-12-2026).
Cada escenario es un sitio distinto: env (room/outdoor/sea/void), items (piezas de InvProps.ts), people, cam y 3 detalles."""
import json
from pathlib import Path

OUT = Path(__file__).resolve().parents[1] / "src" / "scenarios"


def I(nm, x, y, z, ry=0, s=1, /, **o):
    return [nm, x, y, z, ry, s, o]


def P(x, z, ry=0, /, **o):
    return [x, z, ry, o]


HV = dict(shirt="#d9a21a", hardhat=True, cap="#f2f2f2")      # chaleco y casco blanco
FF = dict(shirt="#3a3a2a", hardhat=True, cap="#d62828")      # bombero
MED = dict(shirt="#3a8a8a", pants="#3a8a8a")                 # sanitario
COP = dict(shirt="#1d2a44", pants="#1d2a44")                 # policía
SAILOR = dict(shirt="#f2f2f2", pants="#1d2a44")
CG = dict(shirt="#d8661a", pants="#1d2a44")                  # guardacostas


class Family:
    def __init__(self, fam):
        self.fam, self.S = fam, []

    def add(self, id, name, env, items, people, cam, details, related, **kw):
        d = dict(id=id, fams=[self.fam], name=name, env=env, items=items, people=people, cam=cam, details=details, related=related)
        d.update(kw)
        self.S.append(d)

    def save(self):
        ids = [s["id"] for s in self.S]
        assert len(ids) == len(set(ids)), "ids repetidos"
        (OUT / f"{self.fam}.json").write_text(json.dumps(self.S, indent=1))
        print(self.fam, len(self.S))
