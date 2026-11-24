"""Coordinate already authored cast actions using actual world-space positions.
No dialogue, new actors or narrative events are generated here.
"""
from __future__ import annotations
import math
from . import kit3d_paths

CONTACT={"give","receive","handshake"}
SOCIAL=CONTACT|{"talk","listen"}

def actions(card):
    return card.get("track") or [card["action"]]

def overlapping(a,b):
    return a["at"] < b["at"]+b["duration"]-.015 and b["at"] < a["at"]+a["duration"]-.015

def coordinate(cast):
    by_id={c["id"]:c for c in cast}
    # Bind a conversation to the explicitly selected person. Where the
    # directed shot contains exactly two people there is only one listener.
    for card in cast:
        for a in list(actions(card)):
            if a["type"] not in SOCIAL:continue
            partner=by_id.get(a.get("partnerId"))
            if not partner and len(cast)==2:
                partner=next(c for c in cast if c["id"]!=card["id"])
            if not partner:
                if a["type"] in CONTACT:
                    raise ValueError(f"{card['id']}: contact requires identified partner")
                continue
            a["partnerId"]=partner["id"]
            if a["type"]=="talk":
                other=actions(partner)
                # Preserve a deliberate independent action; don't overwrite it.
                if all(b["type"]=="idle" for b in other):
                    partner["track"]=[{"type":"listen","at":a["at"],"duration":a["duration"],
                                       "partnerId":card["id"],"target":card["start"][:]}]
                    partner["action"]=partner["track"][0]
                elif not any(overlapping(a,b) for b in other):
                    cue={"type":"listen","at":a["at"],"duration":a["duration"],
                         "partnerId":card["id"],"target":card["start"][:]}
                    partner["track"]=sorted([*other,cue],key=lambda b:b["at"])
    seen=set()
    for card in cast:
        for a in actions(card):
            if a["type"] not in SOCIAL:continue
            partner=by_id.get(a.get("partnerId"))
            if not partner:continue
            t=a["at"]+a["duration"]*.5
            p=kit3d_paths.actor_position(card,t);q=kit3d_paths.actor_position(partner,t)
            a["facing"]=1 if q[0]>=p[0] else -1
            if a["type"] in ("talk","listen"):
                a["target"]=[q[0],q[1]+1.67*partner["look"].get("size",1),q[2]]
                continue
            key=(tuple(sorted((card["id"],partner["id"]))),round(a["at"],3))
            if key in seen:continue
            seen.add(key)
            mate_type={"give":"receive","receive":"give","handshake":"handshake"}[a["type"]]
            mate=next((b for b in actions(partner) if b["type"]==mate_type
                       and abs(b["at"]-a["at"])<.02 and b.get("partnerId")==card["id"]),None)
            if not mate:raise ValueError(f"{card['id']}: reciprocal contact is missing")
            # Both participants must be in actual reach; the same target is
            # used by both rigs. Never teleport a previously moving actor.
            size_a=card["look"].get("size",1);size_b=partner["look"].get("size",1)
            gap=math.hypot(p[0]-q[0],p[2]-q[2])
            if gap>.63*(size_a+size_b) or gap<.32:
                raise ValueError(f"{card['id']}: contact participants outside plausible reach")
            share=size_a/(size_a+size_b)
            target=[p[0]+(q[0]-p[0])*share,
                    (p[1]+q[1])/2+1.25*min(size_a,size_b),
                    p[2]+(q[2]-p[2])*share]
            a["target"]=target;mate["target"]=target
            mate["duration"]=a["duration"];mate["at"]=a["at"]
            mate["facing"]=-a["facing"]
