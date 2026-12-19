"""19-12-2026 (Luis): lo que se narra se ve. «Si se casa un tío, debería aparecer un cura, las dos personas y la acción de casarse…
al detalle, en cambios de plano, cambios de cámara.» Campo `stage` del beat (Stage3D.ts + stages.json) y control `narrated_actions`."""
import json
from pathlib import Path

from cutaway.engine import validate

SRC = Path(__file__).resolve().parents[1] / "render" / "src"
STAGES = json.loads((SRC / "stages.json").read_text(encoding="utf-8"))["stages"]


def _ep(narr, **beat):
    beat.setdefault("graphic", {"type": "mascot", "who": "earl", "pose": "point"})
    return {"episode_id": "2026-12-20-x-01-en", "format": "humor",
            "scenes": [{"id": "s1", "narration": narr, "visual": {"bg": "toon_wedding", "beats": [beat]}}]}


def test_catalog_is_complete():
    assert {"wedding", "proposal", "arrest", "trial", "funeral", "birth", "fired", "checkout", "date", "award"} <= set(STAGES)
    ts = (SRC / "Stage3D.ts").read_text(encoding="utf-8")
    kit = set(validate._kit_props())
    own = {"flowers", "coffin", "register", "monitor", "xray", "riser"}
    for k, d in STAGES.items():
        assert d["triggers"] and d["steps"] and d["desc"], k
        for p in d["pieces"]:
            assert p[0] in kit or p[0] in own, (k, p[0])
        for r in d["roles"].values():
            assert f"  {r['costume']}:" in ts, (k, r["costume"])
            assert all(z <= 0.05 for z in [r["at"][1]]), (k, "nada por delante del protagonista")
        for st in d["steps"]:
            assert st["shot"] in ("wide", "two", "detail")
            assert set(st.get("roles", {})) <= set(d["roles"]), (k, st["n"])
            if st["shot"] == "detail":
                f = st["focus"]
                assert f.startswith("piece:") or f in d["roles"], (k, st["n"])


def test_wired():
    ts = (SRC / "Toon3D.tsx").read_text(encoding="utf-8")
    assert "buildStage(stKind" in ts and "animateStage(stObj!" in ts and "stageFocus(stObj!" in ts
    assert "stOcc.forEach((o) => { o.visible = true; });" in ts      # lo que tapa el plano de detalle vuelve a verse
    assert '"kneel"' in ts and '"ring", "diploma", "mic"' in ts
    info = (SRC / "InfoScene.tsx").read_text(encoding="utf-8")
    assert "stage={(cur.b as { stage?: string }).stage ?" in info


def test_narrated_action_must_be_shown():
    errs = validate.narrated_actions(_ep("You marry the guy from the bar."))
    assert len(errs) == 1 and '"stage": "wedding"' in errs[0]
    assert validate.narrated_actions(_ep("You marry the guy from the bar.", stage="wedding")) == []
    assert validate.narrated_actions(_ep("You marry the guy from the bar.", stage="wedding:kiss")) == []
    assert validate.narrated_actions(_ep("You marry the guy from the bar.", shows="wedding")) == []
    assert validate.narrated_actions(_ep("Cops arrest you at the party.", stage="arrest", lights="party")) == []
    assert len(validate.narrated_actions(_ep("Cops arrest you at the party.", stage="arrest"))) == 1
    old = _ep("You marry him."); old["episode_id"] = "2026-12-18-x-01-en"
    assert validate.narrated_actions(old) == []                    # los publicados antes no se tocan


def test_stage_rules():
    def ep(bg="toon_wedding", **b):
        b.setdefault("graphic", {"type": "mascot", "who": "earl", "pose": "point"})
        return {"scenes": [{"id": "s1", "visual": {"bg": bg, "beats": [b]}}]}
    errs = []
    validate._stage_rules(ep(stage="wedding"), errs)
    validate._stage_rules(ep(stage="wedding:rings", stage_partner="nacho_cop"), errs)
    assert errs == []
    validate._stage_rules(ep(stage="wedding:dance"), errs)                         # paso que no existe
    validate._stage_rules(ep(stage="spaceship"), errs)                             # acción que no existe
    validate._stage_rules(ep("street", stage="arrest"), errs)                      # solo 3D
    validate._stage_rules(ep(stage="arrest", graphic={"pose": "run"}), errs)        # quieto en la acción
    validate._stage_rules(ep(stage="wedding", stage_partner="unicorn"), errs)      # pareja = pieza del kit
    assert len(errs) == 5


def test_stage_sounds():
    import numpy as np
    from cutaway.engine import sfx
    sc = {"start": 0, "frames": 150, "visual": {"kind": "info", "beats": [{"at": 0, "stage": "wedding"}, {"at": 2.7, "stage": "trial:gavel"}]}}
    buf = np.zeros((sfx.SR * 6, 2))
    got = [n for _, n in sfx._toon_stage(buf, sc, 0, 30)]
    assert "sparkle" in got and "applause" in got and "pop" in got and got.count("knock") >= 2
    assert np.abs(buf).max() > 0.01
    assert [round(t, 1) for t, _ in sfx.stage_steps("wedding", 2.7)] == [0.0, 0.9, 1.8]
