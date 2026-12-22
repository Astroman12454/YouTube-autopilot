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


def test_custom_stages_22_dec():
    """Luis, 22-12-2026: «para todos los guiones hay que crear sus escenarios y sus acciones al detalle… si hay un juego de pickleball,
    la pista y las acciones de jugar entre él y su abuela; si hay un concurso de perritos hay que montar todo eso»."""
    assert {"pickleball", "tip_screen", "doorbell", "microwave"} <= set(STAGES)
    kit = set(validate._kit_props())
    assert {"pb_ball", "tip_tablet", "doorbell_door", "parcel", "microwave_cart", "hotdog_tower", "score_sign"} <= kit
    assert [s["n"] for s in STAGES["eating_contest"]["steps"]][:1] == ["arrive"] and "stare" in [s["n"] for s in STAGES["eating_contest"]["steps"]]
    ts = (SRC / "Toon3D.tsx").read_text(encoding="utf-8")
    assert '"mushroom", "paddle"]' in ts and 'famPaddle.visible = p.prop === "paddle"' in ts      # la pala también en la familia
    assert "q.g !== stF && q.focus !== stF" in ts                                                # la pieza enfocada no se oculta a sí misma
    st = (SRC / "Stage3D.ts").read_text(encoding="utf-8")
    assert 'case "swing"' in st and 'case "stare"' in st and "focus: k.focus" in st
    errs = validate.narrated_actions(_ep("I challenged a grandma to pickleball."))
    assert len(errs) == 1 and '"stage": "pickleball"' in errs[0]


def test_boss_sign_needs_a_boss():
    def ep(**beat):
        e = _ep("He stares.", **beat); e["episode_id"] = "2026-12-22-x-01-en"; return e
    hero = {"type": "mascot", "who": "earl", "pose": "point"}
    sign = {"type": "boss", "name": "FINAL BOSS", "sub": "THE CHEF", "hp": 1}
    errs: list[str] = []; validate._boss_rules(ep(graphic=[hero, sign]), errs)
    assert len(errs) == 1 and "sin jefe" in errs[0]
    for ok in (ep(graphic=[hero, {"type": "mascot", "who": "boss", "pose": "point"}, sign]), ep(graphic=[hero, sign], stage="boss_fight:face_off")):
        errs = []; validate._boss_rules(ok, errs); assert errs == []
    old = ep(graphic=[hero, sign]); old["episode_id"] = "2026-12-21-x-01-en"
    errs = []; validate._boss_rules(old, errs); assert errs == []


def test_pickleball_court_is_regulation():
    """Luis, 22-12-2026: «la pista de pickleball no parece una pista de pickleball»."""
    ks = (SRC / "KitSets.ts").read_text(encoding="utf-8")
    assert "pickleball_court(A, k" in ks and "L = 13.41, W = 6.1, KZ = 2.13" in ks
    places = json.loads((SRC / "kit_places.json").read_text(encoding="utf-8"))
    ps = places if isinstance(places, list) else places.get("places", places)
    pb = next(p for p in (ps if isinstance(ps, list) else ps.values()) if isinstance(p, dict) and p.get("name") == "pickleball")
    assert pb["dress"] is False and sum(1 for q in pb["props"] if q[0] == "pickleball_court") >= 2
    assert not any(q[0] in ("court_lines", "net") for q in pb["props"])
    assert 'if (/pickleball/i.test(text)) return "none"' in (SRC / "Dressing.ts").read_text(encoding="utf-8")
    assert STAGES["pickleball"]["roles"]["partner"]["at"][1] < -3          # la rival, al otro lado de la red
    assert set(STAGES["tip_screen"]["roles"]) == {"partner"}                # la cola la pone crowd (gente con detalle)


def test_more_custom_stages_22_dec():
    assert {"email", "bank_teller", "sponsor"} <= set(STAGES)
    assert {"email_desk", "brand_can", "contract_table"} <= set(validate._kit_props())
    assert STAGES["microwave"]["roles"] == {}                      # la gente la pone crowd (con detalle)
    assert {s["n"]: s["shot"] for s in STAGES["eating_contest"]["steps"]}["eat"] == "two"
    errs = validate.narrated_actions(_ep("And I hit reply all."))
    assert len(errs) == 1 and '"stage": "email"' in errs[0]
