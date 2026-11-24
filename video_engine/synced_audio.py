"""Eventos sonoros derivados de las MISMAS fases de animación que Remotion.

Las fórmulas de tiempo se mantienen sincronizadas con:
  ActorActions.tsx: penAt (23 rad/s), actorWork (.55/.9 s),
                    takeState (.34/.48), stashState (.1/.32/.5/.66/.72/.86)
  ActorMore.tsx: actorRun (zancada por period, llegada a x2).
No se programa un efecto si su gesto no ocurre dentro del plano.
"""
from __future__ import annotations

import math

W = 1080.0
WALK_STRIDE = 4 * 278 * math.sin(math.radians(22))
RUN_STRIDE = 4 * 278 * math.sin(math.radians(38)) * 0.92
PEN_ANGULAR_SPEED = 23.0  # mismo sin(u * 23) de penAt
MAX_EVENT_COUNT = 36


def _event(sound: str, when: float, gain: float, dur: float, pan: float = 0.5) -> dict | None:
    if not (0 <= when < dur):
        return None
    return {"sound": sound, "at": round(when, 4), "gain_db": gain, "pan": pan, "av3": True}


def _add(out: list, sound: str, when: float, gain: float, dur: float, pan: float = 0.5) -> None:
    ev = _event(sound, when, gain, dur, pan)
    if ev is not None:
        out.append(ev)


def _movement_end(a: dict, dur: float, running: bool) -> float:
    """Detiene las pisadas cuando el actor llega al x2, no al terminar el plano."""
    at = float(a.get("at", 0))
    if a.get("scroll"):
        return min(dur, at + float(a.get("dur", dur)))
    start = float(a.get("x", .2))
    finish = float(a.get("x2", .8))
    period = max(0.1, float(a.get("period", .62 if running else 1.05)))
    scale = max(0.1, float(a.get("scale", .95)))
    amp = .92 if running else max(.1, float(a.get("amp", 1)))
    stride = RUN_STRIDE if running else WALK_STRIDE
    speed = stride * scale * (1 if running else amp) / period
    return min(dur, at + abs(finish - start) * W / speed)


def events_for_action(a: dict, scene_duration: float) -> list[dict]:
    """Devuelve marcas de SFX dentro del plano, referidas al inicio de la escena."""
    typ = a.get("type")
    at = float(a.get("at", 0))
    dur = max(0.01, float(scene_duration))
    action_dur = max(0.01, float(a.get("dur", 4.2 if typ == "actor_stash" else 4)))
    out: list[dict] = []
    if typ in ("actor_walk", "actor_run"):
        run = typ == "actor_run"
        foot_sound = a.get("footstep_sound", "footstep_gravel")
        period = max(0.1, float(a.get("period", .62 if run else 1.05)))
        if not run and a.get("scroll"):
            # ActorActions.tsx computes scroll-walk foot phase from the
            # real displacement, not a fixed-time cadence. Two footfalls per
            # normalized stride, using identical 1080px and STRIDE constants.
            distance = abs(float(a.get("x2", .5)) - float(a.get("x", .3))) * W
            scale = max(0.1, float(a.get("scale", .95)))
            amplitude = max(.35, float(a.get("amp", 1)))
            if distance > .001:
                period = max(.01, action_dur * WALK_STRIDE * scale * amplitude / distance)
        # Actor.tsx / ActorMore.tsx: dos pasos por ciclo.
        end = _movement_end(a, dur, run)
        n = 0
        while at + n * period / 2 < end - 0.04 and len(out) < MAX_EVENT_COUNT:
            _add(out, foot_sound, at + n * period / 2, -14 if run else -17 - (n % 2), dur,
                 .44 if n % 2 else .56)
            n += 1
    elif typ == "actor_write":
        # penAt: oscilación real del trazo sin(u * 23); ciclo completo = 2*pi/23.
        # Es un bolígrafo/pluma, NO un teclado: suena roce de tinta, no teclas falsas.
        active_until = min(dur, at + action_dur * .82)
        n = 0
        step = 2 * math.pi / PEN_ANGULAR_SPEED
        while at + .09 + n * step < active_until and len(out) < MAX_EVENT_COUNT:
            _add(out, "pen_scratch", at + .09 + n * step, -17 - (n % 3), dur, .57)
            n += 1
    elif typ == "actor_work":
        kind = a.get("kind", "carve")
        period = .9 if kind == "sew" else .55
        phase = .5 if kind == "sew" else .25
        n = 0
        while at + (phase + n) * period < min(dur, at + action_dur) and len(out) < MAX_EVENT_COUNT:
            _add(out, "cloth_rustle" if kind == "sew" else "tool_tap",
                 at + (phase + n) * period, -20 if kind == "sew" else -15, dur, .55)
            n += 1
    elif typ == "actor_stash":
        # stashState: tapa empieza .1; recoge .32; deposita .66; cierra .72-.86.
        _add(out, "lid_creak", at + .10 * action_dur, -14, dur)
        _add(out, "cloth_rustle", at + .38 * action_dur, -20, dur)
        _add(out, "soft_thud", at + .65 * action_dur, -14, dur)
        _add(out, "lid_latch", at + .86 * action_dur, -12, dur)
    elif typ == "actor_take":
        # takeState: comienza a despegar en .34 y a tirar en .48.
        sound = "metal_scrape" if a.get("src") == "wall" else "paper_slide"
        _add(out, sound, at + .34 * action_dur, -15, dur)
    elif typ in ("actor_enter_vehicle", "actor_exit_vehicle"):
        # ActorMore: door starts opening .05, travel .27-.73, latch .95.
        # The mirrored exit reverses the visual phases, not their order in sound.
        d = max(.1, float(a.get("dur",2.8)))
        pan = max(.16,min(.84,float(a.get("ox",a.get("x",.5)))))
        _add(out,"car_hinge",at+.05*d,-16,dur,pan)
        if typ == "actor_enter_vehicle":
            _add(out,"seat_contact",at+.69*d,-19,dur,pan)
        else:
            _add(out,a.get("footstep_sound","footstep_gravel"),at+.73*d,-20,dur,pan)
        _add(out,"car_latch",at+.95*d,-14,dur,pan)
    elif typ == "actor_exchange":
        pan = max(.16,min(.84,(float(a.get("x",.35))+float(a.get("x2",.65)))/2))
        _add(out,"paper_handling" if a.get("kind")!="cash" else "paper_slide",at+.43*float(a.get("dur",1.8)),-15,dur,pan)
    elif typ == "actor_handshake":
        _add(out,"cloth_rustle",at+.36*float(a.get("dur",1.8)),-23,dur)
    elif typ == "actor_sit":
        d=max(.1,float(a.get("dur",1.3)))
        _add(out,"chair_shift",at+.38*d,-20,dur)
        if a.get("kind")!="stand_up":
            _add(out,"seat_contact",at+.90*d,-21,dur)
    elif typ == "actor_phone":
        _add(out,"handset_lift",at+(.30 if a.get("ox") is not None and a.get("oy") is not None else .08),-20,dur)
    elif typ == "actor_read":
        _add(out,"paper_handling",at+.08,-18,dur)
    elif typ == "actor_examine":
        _add(out,"paper_unfold",at,-14,dur)
        reveal = float(a.get("reveal", at + 1.6))
        if reveal < dur:
            _add(out,"reveal_hit",reveal,-12,dur)
    elif typ in ("actor_react","actor_raise_hands","actor_crouch"):
        _add(out,"cloth_rustle",at+.12,-25,dur)
    elif typ == "actor_door":
        # actorDoor: hoja se mueve entre at+.5 y at+1.5, paso at+1.5.
        _add(out, "door_creak", at + .5, -11, dur)
        for i in range(2):
            _add(out, a.get("footstep_sound", "footstep_gravel"), at + 1.5 + i * .55, -19, dur)
    return sorted(out, key=lambda e: e["at"])
