"""Opt-in bridge from the existing source-checked director to the new 2.5D rig.
Only supported layouts are routed. No new provider, TTS, or publication call.
Private use until a full episode has been approved by the owner.
"""
from __future__ import annotations
import math
import os
import zlib

RECIPES = {
    "hollow_woodland": ("WoodlandKitPilot", "discovery", {"hollow_tree"}),
    "woodland_group_path": ("WoodlandKitPilot", "approach", set()),
    "police_archive": ("KitScene", "archive", set()),
    "graffiti_wall": ("KitScene", "brick_wall", {"graffiti"}),
}
ACTIONS = {
    "actor_idle":"idle", "actor_walk":"walk", "actor_run":"run",
    "actor_point":"point", "actor_look":"look", "actor_read":"read",
    "actor_examine":"read", "actor_talk":"talk", "actor_sit":"sit",
    "actor_crouch":"crouch", "actor_react":"look",
}
COATS = ["#646b50","#6c5140","#475d64","#887044"]
HAIR = ["#59412f","#382c23","#645039","#453525"]

def enabled():
    return os.environ.get("ORYNAX_KIT3D","").lower() == "on"

def preflight(sb):
    """Cheap compatibility check before the existing paid voice step."""
    errors=[]
    if os.environ.get("ORYNAX_PUBLISH_ENABLED","NO").upper() != "NO":
        errors.append("KIT3D is private-only until an episode is approved.")
    for sc in sb.get("scenes",[]):
        if sc.get("shot_type","reconstruction_3d") != "reconstruction_3d":
            continue
        sid=sc["scene_id"]
        st=sc.get("staging") or {}
        recipe=st.get("recipe_id")
        req=sc.get("visual_requirements") or {}
        if recipe not in RECIPES:
            errors.append(f"{sid}: unsupported kit layout {recipe!r}")
            continue
        missing=set(req.get("props") or [])-RECIPES[recipe][2]
        actions=set(req.get("actions") or [])-ACTIONS.keys()
        if missing or actions:
            errors.append(f"{sid}: kit needs models {sorted(missing)} or actions {sorted(actions)}")
        ids={f.get("cast_id") for f in st.get("figures",[])}
        if set(req.get("cast_ids") or [])-ids:
            errors.append(f"{sid}: missing authored cast")
    return errors

def _look(c,i):
    desc=(c.get("description") or "").lower()
    police="police officer" in desc
    boy="teenage" in desc
    return {"coat":c.get("clothing_color") or ("#364658" if police else COATS[i%4]),
            "hair":HAIR[i%4], "hat":"police" if police else "flatcap" if boy and i%4==1 else "none",
            "outfit":"uniform" if police else "coat" if boy else "suit",
            "size":.94 if boy else 1.10}

def _smooth(u):
    return u*u*u*(u*(u*6-15)+10)

def _inverse_smooth(x):
    lo,hi=0.,1.
    for _ in range(28):
        m=(lo+hi)/2
        if _smooth(m)<x: lo=m
        else: hi=m
    return (lo+hi)/2

def events_for_cast(cast,duration,woodland):
    """Use the same distances and phase thresholds as CardActor/actions.ts.
    Preserve a quiet mix; no generated sound for an unshown action."""
    events=[]
    def add(sound,at,gain,pan):
        if 0 <= at < duration:
            events.append({"sound":sound,"at":round(at,4),"gain_db":gain,"pan":pan})
    for c in cast:
        a=c["action"]
        typ=a["type"];at=a["at"];d=a["duration"]
        pan=max(.15,min(.85,.5+c["start"][0]/10))
        if typ in ("walk","run","carry") and a.get("to"):
            dist=math.hypot(a["to"][0]-c["start"][0],a["to"][2]-c["start"][2])
            step=.64 if typ=="run" else .42
            for n in range(1,min(36,int(dist/step))+1):
                add("footstep_soft" if woodland else "footstep_wood",at+d*_inverse_smooth(n*step/dist),-20,pan)
        elif typ=="read": add("paper_unfold",at+.18*d,-18,pan)
        elif typ=="phone": add("handset_lift",at+.40*d,-20,pan)
        elif typ=="open_door": add("door_creak",at+.32*d,-16,pan)
        elif typ=="take": add("paper_slide",at+.40*d,-18,pan)
        elif typ=="sit": add("seat_contact",at+.90*d,-21,pan)
        elif typ=="write":
            for n in range(1,min(18,int(d*5.7))+1):
                add("pen_scratch",at+n*d/(max(1,int(d*5.7))),-22,pan)
    return sorted(events,key=lambda x:x["at"])

def compile_episode(sb,durations):
    """Materialize actual scene props after final narration choreography.
    Keep existing evidence boards. No hardcoded identities or demo fallback."""
    report=[]
    people={c["cast_id"]:c for c in sb.get("cast",[])}
    for sc in sb.get("scenes",[]):
        if sc.get("shot_type","reconstruction_3d")!="reconstruction_3d":
            continue
        st=sc.get("staging") or {};sid=sc["scene_id"];recipe=st.get("recipe_id")
        comp,kind,_=RECIPES[recipe];d=float(durations.get(sid,sc["duration_s"]))
        anim=sc.get("animation") or {}
        planned=(sc.get("visual_requirements") or {}).get("actions") or []
        actual={a.get("cast_id"):a for a in anim.get("actions",[]) if a.get("cast_id") and a.get("type") in ACTIONS}
        cast=[];figures=st.get("figures",[])
        ordered=sorted(figures,key=lambda f:f.get("start",[0,0])[0])
        for i,f in enumerate(ordered):
            cid=f["cast_id"];a=actual.get(cid)
            if planned and not a:
                raise ValueError(f"{sid}: directed motion missing for {cid}")
            a=a or {"type":"actor_idle","at":0}
            typ=ACTIONS[a["type"]]
            x=(-3.1+i*1.05) if kind=="approach" else (-2.10+i*1.05) if kind=="discovery" else (-.95+i*1.8)
            z=.35+(i%2)*.32
            at=max(0,min(float(a.get("at",0)),max(0,d-.35)))
            dur=max(.1,min(float(a.get("dur",.8)),d-at))
            action={"type":typ,"at":at,"duration":dur}
            if typ in ("walk","run"):
                dx=float(a.get("x2",0))-float(a.get("x",0))
                if abs(dx)<.025:raise ValueError(f"{sid}: movement absent for {cid}")
                action["to"]=[x+dx*12,0,z]
            if typ in ("point","look"):
                if recipe!="hollow_woodland":raise ValueError(f"{sid}: no authored 3D target")
                action["target"]=[2.15,1.66,-.25]
            if typ=="read":action["prop"]="paper"
            cast.append({"id":cid,"seed":zlib.crc32(cid.encode())%997,"start":[x,0,z],"look":_look(people[cid],list(people).index(cid)),"action":action})
        props={"duration_s":d,"cast":cast}
        if comp=="WoodlandKitPilot":
            props["mode"]="tree" if recipe=="hollow_woodland" and not cast else kind
        else:
            props["set"]=kind
            if kind=="brick_wall":
                graffiti=next((p for p in (st.get("spec") or {}).get("items",[]) if p.get("type")=="graffiti"),None)
                if not graffiti or not graffiti.get("text"):raise ValueError(f"{sid}: inscription missing")
                props["inscription"]=graffiti["text"]
        sc["_kit3d"]={"composition":comp,"props":props}
        events=events_for_cast(cast,d,comp=="WoodlandKitPilot")
        # Replace the old rig's contact timings with the actual new rig's.
        sc.setdefault("animation",{})["sfx"]=events
        report.append({"scene_id":sid,"composition":comp,"cast":[c["id"] for c in cast],"sound_events":len(events)})
    return report
