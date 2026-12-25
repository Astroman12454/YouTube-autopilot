"""25-12-2026: el móvil de cerca, vivo, en cualquier sitio (`"phone"` en el beat): engine/phone.py y render/src/PhoneHand.ts."""
import json

from cutaway.engine import catalogo, phone, shots, validate
from cutaway.tests.test_grupos_25dic import _node


def _beat(**p):
    return {"bg": "toon_tvroom", "at": 1.0, "phone": p}


def test_the_messages_arrive_when_they_sound():
    sc = [{"start": 0, "frames": 120, "visual": {"kind": "info", "beats": [{"bg": "toon_tvroom", "at": 0.0}, _beat(screen="chat", text="MOM", msgs=["WHERE ARE YOU", ">5 MIN AWAY"])]}}]
    assert phone.apply(sc) == 1
    b = sc[0]["visual"]["beats"][1]
    assert b["insert"] == "phone" and b["phone"]["at"] == phone.times(2, 3.0) and b["phone"]["at"][1] < 2.0
    # el plano se queda lo que da la norma (≤ 2,2 s) y al último mensaje le queda un segundo antes del corte a su reacción
    for dur, msgs in ((2.43, 2), (3.4, 3), (2.0, 2), (5.0, 1)):
        vis = {"kind": "info", "bg": "toon_tvroom", "beats": [{**_beat(screen="chat", text="MOM", msgs=["HI"] * msgs), "at": 0.0}]}
        vis["shots"] = shots.toon_plan(vis, [], 0, round(dur * 30), 30, False)
        phone.apply([{"start": 0, "frames": round(dur * 30), "visual": vis}])
        cut = vis["shots"][1]["at"] if len(vis["shots"]) > 1 else dur
        assert shots.longest(vis["shots"], dur) <= shots.RULE_MAX_S + 0.01 and [q["extra"] for q in vis["shots"]] == [False] + [True] * (len(vis["shots"]) - 1)
        assert cut - vis["beats"][0]["phone"]["at"][-1] >= 0.85, (dur, msgs, vis["shots"], vis["beats"][0]["phone"])
    r = _node("console.log(JSON.stringify({ a: MOD.PHX.msgTimes(3, 2.4), b: MOD.PHX.msgTimes(2, 0.7), c: MOD.PHX.msgTimes(1, 5) }));", 'export * as PHX from "./PhoneHand";')
    for k, (n, d) in {"a": (3, 2.4), "b": (2, 0.7), "c": (1, 5.0)}.items():
        assert all(abs(x - y) < 0.002 for x, y in zip(r[k], phone.times(n, d))) and len(r[k]) == n, r


def test_the_phone_is_alive():
    """La mano sube, los mensajes llegan de uno en uno, la batería se muere y la linterna se enciende."""
    r = _node("""
const RES = {}, look = { hand: 0xf2b88f, sleeve: 0xc8282e }, K = () => { const b = R.SETS.toon_tvroom(); const k = new R.Kit(); k.s = b.s; return k; };
const shown = (g) => { let n = 0; g.traverse((o) => { if (o.isMesh && o.userData.plane) { let v = true; for (let p = o; p; p = p.parent) if (!p.visible) v = false; if (v) n++; } }); return n; };
for (const [n, say] of Object.entries({ chat: { screen: "chat", text: "MOM", msgs: ["HI", ">YO", "CALL ME"], at: [0.2, 1, 1.8] }, dead: { screen: "dead" }, flash: { screen: "flash" }, call: { screen: "call", text: "BOSS" }, text: { screen: "text", text: "LOW BALANCE" } })) {
  const q = MOD.PHX.phoneBeat(K(), say, look); RES[n] = [0.05, 0.6, 1.3, 2.4].map((bt) => { q.update(bt, bt); return shown(q.g); }); q.update(0, 0); const y0 = q.g.children[0].position.y; q.update(1, 1); RES[n].push(+(q.g.children[0].position.y - y0).toFixed(2)); }
console.log(JSON.stringify(RES));""", 'export * as PHX from "./PhoneHand";')
    assert r["chat"][0] == 1 and r["chat"][3] == 4 and r["chat"][1] < r["chat"][3], r      # la pantalla y luego tres mensajes
    assert r["dead"][:1] == [2] and r["dead"][3] <= 1 and r["text"][:2] == [1, 2], r
    assert all(v[-1] > 0.2 for v in r.values()), r                                          # sube desde abajo


def test_the_script_is_told_what_fits():
    ok = [_beat(screen="chat", text="MOM", msgs=["WHERE ARE YOU", ">5 MIN AWAY"]), _beat(screen="call", text="BOSS"), _beat(screen="dead"), _beat(screen="text", text="LOW BALANCE")]
    assert not [e for b in ok for e in phone.errors(b, "x", True)]
    bad = [_beat(screen="tv"), _beat(screen="chat", text="MOM"), _beat(screen="chat", text="MOM", msgs=["A" * 40]), _beat(screen="call"), {**ok[2], "stage": "wedding"}, {**ok[1], "call": "MOM"},
           {**ok[2], "graphic": [{"type": "mascot", "pov": True}]}]
    assert all(phone.errors(b, "x", True) for b in bad) and phone.errors(ok[2], "x", False)
    row = next(r for r in validate._SEEN if r[0] == "llamar / escribir al móvil")
    assert validate._action_seen(row, [ok[0]])
    assert any(name == "phone_text_messages_chat" for _, name, _ in catalogo.find("text messages", sites=False)), "el catálogo no lo ofrece"
    json.dumps(ok)


def test_every_contact_has_a_face():
    """La llamada de MOM enseñaba una «M» en un círculo."""
    r = _node("""
const key = (w, c) => JSON.stringify(MOD.AV.portrait(w, c)), RES = { same: key("KEVIN") === key("kevin"), other: key("KEVIN") !== key("BRENDA"), mom: key("MOM") !== key("DAD"), coon: key("MOM", true) !== key("MOM"), signs: ["BANK", "UNKNOWN", "911"].map((w) => MOD.AV.portrait(w).length), ok: ["MOM", "BOSS", "SANTA", "KEVIN"].every((w) => MOD.AV.portrait(w).every((q) => !/NaN|undefined/.test(q.d))) };
console.log(JSON.stringify(RES));""", 'export * as AV from "./Avatar";')
    assert r["same"] and r["other"] and r["mom"] and r["coon"] and r["ok"] and all(n <= 4 for n in r["signs"]), r
