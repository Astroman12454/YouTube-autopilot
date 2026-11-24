"""Shot planning from compiled geometry, not from generic camera presets.
Camera choices are deterministic; no new narrative facts or generated assets.
"""
from __future__ import annotations
import math
from . import kit3d_paths

ASPECT=1080/1920
FULL={"walk","run","carry","sit","stand","crouch","open_door"}
CONTACT={"take","give","receive","handshake","write","type","phone","point","read"}
CONVERSATION={"talk","listen"}

def _actions(card):
    return card.get("track") or [card["action"]]

def _active(card,t):
    a=[a for a in _actions(card) if a["at"]<=t]
    return a[-1] if a else {"type":"idle"}

def _bounds(cast,t,wide):
    pts=[]
    for card in cast:
        x,y,z=kit3d_paths.actor_position(card,t)
        size=card["look"].get("size",1)
        a=_active(card,t);typ=a["type"]
        # Medium shots retain hands and head; locomotion retains the feet.
        floor=0 if wide or typ in FULL else (.65 if typ in CONTACT else .83)
        if typ in ("sit","type","crouch"):floor=0
        top=2.0*size
        for dx in (-.33*size,.33*size):
            pts.extend(([x+dx,y+floor,z],[x+dx,y+top,z]))
        if a.get("target") and typ in CONTACT:
            px,py,pz=a["target"]
            pts.extend(([px-.20,py-.12,pz],[px+.20,py+.12,pz]))
    return pts

def _fit(pts,fov,pad=1.12):
    """Fit with vertical aspect and actual subject depth; keep level camera."""
    lo=[min(p[i] for p in pts) for i in range(3)]
    hi=[max(p[i] for p in pts) for i in range(3)]
    x=(lo[0]+hi[0])/2;y=(lo[1]+hi[1])/2
    # Slightly raise the visual center so hands sit below the face.
    y+=(hi[1]-lo[1])*.035
    z=(lo[2]+hi[2])/2
    tan=math.tan(math.radians(fov/2))
    distance=max(max(abs(p[0]-x)*pad/(tan*ASPECT),abs(p[1]-y)*pad/tan)+p[2]-z for p in pts)
    return [x,y,z+max(2.1,distance)],[x,y,z]

def plan(cast,layout,authored,duration,scene):
    if not cast:return None
    # Preserve wide framing on multi-person motion, tight framing on
    # stationary interactions. Don't crop the only subject of the narration.
    wide=len(cast)>2 or any(a["type"] in FULL for c in cast for a in _actions(c))
    exterior=bool((authored or {}).get("exterior"))
    fov=49 if wide else 43 if len(cast)>1 else 40
    last=max(1,round(duration*30)-1)
    times={0,last}
    for c in cast:
        for a in _actions(c):
            for t in (a["at"],a["at"]+a["duration"]*.55,a["at"]+a["duration"]):
                times.add(max(0,min(last,round(t*30))))
    # A common framing over the entire interval prevents a late crop caused
    # by a subject entering after the first camera key.
    points=[p for f in sorted(times) for p in _bounds(cast,f/30,wide)]
    for c in cast:
        size=c["look"].get("size",1)
        for a in _actions(c):
            for x,y,z in a.get("via",[]):
                points.extend(([x-.33*size,y,z],[x+.33*size,y+2*size,z]))
    if not points:return None
    pos,look=_fit(points,fov,1.19 if wide else 1.15)
    # Maintain a modest push-in only within a composition-safe margin.
    end=[pos[0],pos[1],pos[2]-(pos[2]-look[2])*.045]
    return [{"f":0,"pos":pos,"look":look,"fov":fov},
            {"f":last,"pos":end,"look":look,"fov":fov,"ease":"smooth"}]

def reactions(card):
    """Performance cues only: concentration, gaze, listening. Do not invent
    fear, guilt or surprise from generic actions in documentary accounts."""
    result=[]
    for a in _actions(card):
        typ=a["type"];at=a["at"];d=a["duration"]
        expression={"read":"think","write":"think","type":"think","take":"think",
                    "listen":"think","phone":"think","idle":"neutral","walk":"neutral",
                    "run":"neutral","talk":"neutral","look":"neutral","point":"neutral"}.get(typ)
        if expression:
            result.append({"at":at,"duration":min(.30,max(.10,d*.25)),"expression":expression})
    return result

def transit_plan(layout,authored,duration):
    """Follow a single authored moving vehicle while retaining its full body."""
    moving=[(v,"car_sedan") for v in layout.get("vehicles",[]) if v.get("travel")]
    moving.extend((p,p["kind"]) for p in (authored or {}).get("pieces",[]) if p.get("travel"))
    if len(moving)!=1:return None
    v,kind=moving[0];a=v["travel"]
    size=v.get("scale",1)
    half,height,depth={"train_carriage":(4.2,3.8,1.05),"city_bus":(3.2,3.1,1.05),"car_sedan":(2.4,1.6,1.05)}[kind]
    x,y,z=v["position"]
    pts=[[x+dx*size,y+dy*size,z+dz*size] for dx in (-half,half) for dy in (0,height) for dz in (-depth,depth)]
    pos,look=_fit(pts,52,1.12)
    end=max(1,round(duration*30)-1)
    begin=max(0,min(end,round(a["at"]*30)));stop=max(begin+1,min(end,round((a["at"]+a["duration"])*30)))
    delta=[a["to"][i]-v["position"][i] for i in range(3)]
    keys=[{"f":0,"pos":pos,"look":look,"fov":52}]
    if begin>0:keys.append({**keys[0],"f":begin})
    keys.append({"f":stop,"pos":[pos[i]+delta[i] for i in range(3)],"look":[look[i]+delta[i] for i in range(3)],"fov":52,"ease":"smooth"})
    if stop<end:keys.append({**keys[-1],"f":end})
    return keys
