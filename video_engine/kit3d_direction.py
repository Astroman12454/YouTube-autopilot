"""Shot planning from compiled geometry, not from generic camera presets.
Camera choices are deterministic; no new narrative facts or generated assets.
"""
from __future__ import annotations
import math
from . import kit3d_paths

ASPECT=1080/1920
FULL={"walk","run","carry","sit","stand","crouch","open_door","open_fixture","raise_hands","enter_vehicle","exit_vehicle"}
CONTACT={"take","give","receive","handshake","write","type","phone","point","read","inspect","open_fixture","place","operate"}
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
        top=2.12*size
        if typ in ("sit","crouch","stand","type","open_fixture"):floor=0
        half=.64*size if typ in CONTACT or typ in ("raise_hands","run") else .40*size
        for dx in (-half,half):
            pts.extend(([x+dx,y+floor,z],[x+dx,y+top,z]))
        if a.get("target") and typ in CONTACT:
            px,py,pz=a["target"]
            pts.extend(([px-.20,py-.12,pz],[px+.20,py+.12,pz]))
    return pts

def _fit(pts,fov,pad=1.12,*,yaw=0.,pitch=0.,minimum=2.1):
    """Project the full subject envelope into the vertical camera frustum."""
    lo=[min(p[i] for p in pts) for i in range(3)]
    hi=[max(p[i] for p in pts) for i in range(3)]
    look=[(lo[i]+hi[i])/2 for i in range(3)]
    look[1]+=(hi[1]-lo[1])*.035
    cy,sy=math.cos(yaw),math.sin(yaw);cp,sp=math.cos(pitch),math.sin(pitch)
    right=[cy,0,-sy];up=[-sy*sp,cp,-cy*sp];back=[sy*cp,sp,cy*cp]
    tan=math.tan(math.radians(fov/2))
    def dot(a,b):return sum(x*y for x,y in zip(a,b))
    dist=minimum
    for p in pts:
        v=[p[i]-look[i] for i in range(3)]
        dist=max(dist,dot(v,back)+max(abs(dot(v,right))*pad/(tan*ASPECT),abs(dot(v,up))*pad/tan))
    return [look[i]+back[i]*dist for i in range(3)],look

def _push(pos,look,amount):
    return [p+(q-p)*amount for p,q in zip(pos,look)]

def plan(cast,layout,authored,duration,scene):
    if not cast:return None
    types={a["type"] for c in cast for a in _actions(c)}
    moving=bool(types&{"walk","run","carry"})
    wide=len(cast)>2 or bool(types&FULL)
    contact=bool(types&CONTACT)
    # Select by content rather than cycling presets. Keep contact hands and
    # the full body visible during movement; use closer portraits for speech.
    fov=48 if wide else 43 if len(cast)>1 or contact else 39
    last=max(1,round(duration*30)-1)
    times={0,last}
    for c in cast:
        for a in _actions(c):
            for n in range(7):
                times.add(max(0,min(last,round((a["at"]+a["duration"]*n/6)*30))))
    points=[p for f in sorted(times) for p in _bounds(cast,f/30,wide)]
    for c in cast:
        size=c["look"].get("size",1)
        for a in _actions(c):
            for x,y,z in a.get("via",[]):
                points.extend(([x-.43*size,y,z],[x+.43*size,y+2.12*size,z]))
    if not points:return None
    # Frontal angle during object contact keeps both hands aligned with the
    # billboard rig. A mild elevated portrait is reserved for static scenes.
    pitch=0 if moving or contact else .045
    pos,look=_fit(points,fov,1.22 if wide else 1.18,pitch=pitch)
    end=_push(pos,look,.035 if moving else .06)
    return [{"f":0,"pos":pos,"look":look,"fov":fov},
            {"f":last,"pos":end,"look":look,"fov":fov,"ease":"smooth"}]

def reactions(card, cinematic=False, others=()):
    """Performance cues only: concentration, gaze, listening. Do not invent
    fear, guilt or surprise from generic actions in documentary accounts."""
    result=[]
    for a in _actions(card):
        typ=a["type"];at=a["at"];d=a["duration"]
        expression={"read":"think","write":"think","type":"think","take":"think",
                    "listen":"think","phone":"think","inspect":"think","idle":"neutral","walk":"neutral",
                    "run":"neutral","talk":"neutral","look":"neutral","point":"neutral"}.get(typ)
        if expression:
            result.append({"at":at,"duration":min(.30,max(.10,d*.25)),"expression":expression})
    if cinematic:
        # Neutral, source-safe attentional acting on observed action beats.
        # Do not manufacture fear or guilt in real witnesses. Explicit reaction
        # tracks may use a nervous/shocked face only when authored separately.
        for a in _actions(card):
            typ=a["type"];at=a["at"];length=a["duration"]
            if typ in ("inspect","read","write","type","phone","listen","look"):
                for j in range(1,max(1,int(length/.70))):
                    t=at+j*.70
                    if t<at+length-.15:
                        result.append({"at":t,"duration":.22,"expression":"think" if j%2==0 else "neutral"})
            elif typ=="idle" and len(others)>1:
                for other in others:
                    if other["id"]==card["id"]:continue
                    for action in _actions(other):
                        if action["type"] in ("talk","point","give","inspect","open_door","open_fixture") and at<=action["at"]<at+length:
                            result.append({"at":action["at"],"duration":.25,"expression":"think"})
        result.sort(key=lambda x:x["at"])
    return result

def transit_plan(layout,authored,duration,cast=()):
    """Follow a single authored moving vehicle while retaining its full body."""
    moving=[(v,"car_sedan") for v in layout.get("vehicles",[]) if v.get("travel")]
    moving.extend((p,p["kind"]) for p in (authored or {}).get("pieces",[]) if p.get("travel"))
    if len(moving)!=1:return None
    v,kind=moving[0];a=v["travel"]
    size=v.get("scale",1)
    half,height,depth={"train_carriage":(4.2,3.8,1.05),"city_bus":(3.2,3.1,1.05),"car_sedan":(2.4,1.6,1.05)}[kind]
    x,y,z=v["position"]
    heading=v.get("heading",0)-(math.pi/2 if kind=="car_sedan" else 0)
    c,s=math.cos(heading),math.sin(heading)
    pts=[[x+(dx*c+dz*s)*size,y+dy*size,z+(-dx*s+dz*c)*size] for dx in (-half,half) for dy in (0,height) for dz in (-depth,depth)]
    pos,look=_fit(pts,52,1.12)
    end=max(1,round(duration*30)-1)
    begin=max(0,min(end-1,round(a["at"]*30)));stop=max(begin+1,min(end,round((a["at"]+a["duration"])*30)))
    delta=[a["to"][i]-v["position"][i] for i in range(3)]
    occupied={o["actorId"] for o in v.get("occupants",[])}
    # If people remain outside or a boarding phase is visible, use a single
    # wider composition for the complete movement, rather than tracking the
    # vehicle out of the shot while leaving a required person off-screen.
    if any(c["id"] not in occupied for c in cast) or any(o.get("enter") or o.get("exit") for o in v.get("occupants",[])):
        all_points=pts+[[p[i]+delta[i] for i in range(3)] for p in pts]
        for n in range(9):
            all_points.extend(_bounds(cast,duration*n/8,True))
        for offset in ([0,0,0],delta):
            for lx in (-1.7,1.7):
                for lz in (-2.45,2.45):
                    all_points.extend([[x+lx*math.cos(v.get("heading",0))+lz*math.sin(v.get("heading",0))+offset[0],y+h+offset[1],z-lx*math.sin(v.get("heading",0))+lz*math.cos(v.get("heading",0))+offset[2]] for h in (0,2.25)])
        pos,look=_fit(all_points,50,1.18)
        return [{"f":0,"pos":pos,"look":look,"fov":50},{"f":end,"pos":_push(pos,look,.025),"look":look,"fov":50,"ease":"smooth"}]
    keys=[{"f":0,"pos":pos,"look":look,"fov":52}]
    if begin>0:keys.append({**keys[0],"f":begin})
    keys.append({"f":stop,"pos":[pos[i]+delta[i] for i in range(3)],"look":[look[i]+delta[i] for i in range(3)],"fov":52,"ease":"smooth"})
    if stop<end:keys.append({**keys[-1],"f":end})
    return keys

# Real physical geometry in the compiled payload, keyed by the source item ID.
# A single explicitly named prop is required; never invent a substitute.
PROP_EXTENTS={"phone":(.22,.20),"typewriter":(.30,.25),"cash_register":(.30,.27),
              "microscope":(.19,.40),"fingerprint_kit":(.23,.17),"evidence_bag":(.13,.03),"sealed_envelope":(.16,.08),"written_message_envelope":(.16,.08),
              "papers":(.17,.08),"document_tray":(.17,.08),"police_notebook":(.16,.08),
              "period_diary":(.16,.08),"chair":(.28,.50),"hollow_tree":(.46,.83),"graffiti":(2.4,1.18),
              "cinema_seats":(.89,.60),"marquee":(1.74,1.95),"poster":(.34,.55)}
def _prop_geometry(scene,layout,authored,name):
    if name=="hollow_tree" and (scene.get("staging") or {}).get("recipe_id")=="hollow_woodland":
        return [2.15,1.66,-.25],PROP_EXTENTS[name]
    if name=="graffiti" and (scene.get("staging") or {}).get("recipe_id")=="graffiti_wall":
        return [0,1.95,-1.376],PROP_EXTENTS[name]
    items=((scene.get("staging") or {}).get("spec") or {}).get("items") or []
    ids=[f"piece_{n}" for n,p in enumerate(items) if p.get("type")==name]
    if len(ids)!=1:return None
    pieces=list((authored or {}).get("pieces",[]))
    for bucket in ("objects","phones","desks","chairs","doors","vehicles"):
        pieces.extend(layout.get(bucket,[]))
    piece=next((p for p in pieces if p["id"]==ids[0]),None)
    if not piece:return None
    spec=piece.get("spec",{})
    p=piece.get("position") or spec.get("position") or spec.get("hinge")
    if p is None:return None
    scale=piece.get("scale",1)
    # Precise tabletop and wall anchors are supported; arbitrary furnishings
    # are not zoomed into based on unverified dimensions.
    if name not in PROP_EXTENTS:return None
    hx,hy=PROP_EXTENTS[name];x,y,z=p
    center_y=hy if name in ("cinema_seats","marquee") else 0. if name=="poster" else hy*.65
    return [x,y+center_y*scale,z],[hx*scale,hy*scale]

def phrase_plan(scene,cast,layout,authored,duration,base):
    """Translate confirmed spoken anchors into timed, world-space reframing.
    No additional alignment or invented timestamps. Preserve wide moving shots.
    """
    events=[e for e in scene.get("narration_choreography",[]) if e.get("kind")=="prop"]
    # Older independently confirmed attention cues are also valid.
    if not events:
        events=[{"id":e["subject"],"at":e["narrated_onset_s"]} for e in scene.get("timed_attention",[]) if "narrated_onset_s" in e]
    if not events:return base
    if any(a["type"] in FULL for c in cast for a in _actions(c)):return base
    last=max(1,round(duration*30)-1)
    keys={k["f"]:k for k in (base or []) if k["f"]==0}
    if not keys:
        positions=[]
        for e in events:
            geo=_prop_geometry(scene,layout,authored,e["id"])
            if geo:
                (x,y,z),(hx,hy)=geo
                positions.extend(([x-hx,y-hy,z],[x+hx,y+hy,z]))
        if not positions:return base
        pos,look=_fit(positions,44,1.36)
        keys[0]={"f":0,"pos":pos,"look":look,"fov":44}
    current=keys[0]
    for i,e in enumerate(sorted(events,key=lambda e:e["at"])):
        geo=_prop_geometry(scene,layout,authored,e["id"])
        if not geo:continue
        f=max(current["f"],min(last,round(float(e["at"])*30)))
        end=min(last,f+13)
        if end<=f:continue
        (x,y,z),(hx,hy)=geo
        pts=[[x-hx,y-hy,z],[x+hx,y+hy,z]]
        # Keep performers and actual contact visible; only empty evidence
        # shots may become tight inserts.
        if cast:
            for sample in (f/30,end/30,duration):
                pts.extend(_bounds(cast,sample,False))
        pos,look=_fit(pts,42,1.18,minimum=2.1 if cast else .65,pitch=0 if cast else .25)
        if cast:
            # The focus moves only as much as the geometry permits.
            pos[2]+=.12
        keys[f]={**current,"f":f}
        current={"f":end,"pos":pos,"look":look,"fov":42,"ease":"smooth"}
        keys[end]=current
    if len(keys)==1:return base
    keys[last]={**current,"f":last}
    return [keys[f] for f in sorted(keys)]

def boarding_plan(layout,duration):
    """Keep the car, open door and boarding lane in the same portrait shot."""
    v=next((v for v in layout.get("vehicles",[]) if v.get("occupants")),None)
    if not v:return None
    x,y,z=v["position"];a=v.get("heading",0)
    c,s=math.cos(a),math.sin(a)
    pts=[[x+lx*c+lz*s,y+ly,z-lx*s+lz*c] for lx in (-1.7,1.7) for ly in (0,2.1) for lz in (-2.45,2.45)]
    pos,look=_fit(pts,46,1.16)
    last=max(1,round(duration*30)-1)
    return [{"f":0,"pos":pos,"look":look,"fov":46},
            {"f":last,"pos":[pos[0],pos[1],pos[2]-(pos[2]-look[2])*.025],"look":look,"fov":46}]

def object_plan(scene,layout,authored,duration):
    """Object-only scene: frame the explicit primary subject, or use the
    actual set as an establishing shot. No invented evidence insert."""
    st=scene.get("staging") or {}
    primary=(st.get("brief") or {}).get("primary_subject")
    geo=_prop_geometry(scene,layout,authored,primary) if isinstance(primary,str) else None
    if geo:
        (x,y,z),(hx,hy)=geo
        pts=[[x+dx,y+dy,z] for dx in (-hx,hx) for dy in (-hy,hy)]
        pos,look=_fit(pts,42,1.35,pitch=.22,minimum=.8)
    elif authored:
        pts=[]
        for p in authored.get("pieces",[]):
            if p["position"][1]>.5:continue
            x,y,z=p["position"];s=p.get("scale",1)
            hx,hz=kit3d_paths.HALF.get(p["kind"],(.36,.3))
            pts.extend([[x-hx*s,y,z-hz*s],[x+hx*s,y+2*s,z+hz*s]])
        for bucket in ("desks","vehicles"):
            for p in layout.get(bucket,[]):
                x,y,z=p.get("position") or p["spec"]["position"]
                hx=2.4 if bucket=="vehicles" else p["spec"].get("width",1.65)/2
                pts.extend([[x-hx,y,z-.55],[x+hx,y+1.7,z+.55]])
        if not pts:return None
        pos,look=_fit(pts,48,1.20,pitch=.08)
    else:return None
    last=max(1,round(duration*30)-1)
    fov=42 if geo else 48
    return [{"f":0,"pos":pos,"look":look,"fov":fov},
            {"f":last,"pos":_push(pos,look,.055),"look":look,"fov":fov,"ease":"smooth"}]

def rhythmic_camera(scene,cast,layout,authored,duration,base):
    """Generate purposeful wide/detail reframing inside long native shots.
    Existing measured phrase moves take precedence. No new story events.
    The cadence is an authoring target, never a validation gate.
    """
    if any(v.get("travel") or v.get("occupants") for v in layout.get("vehicles",[])):
        return base
    if any(p.get("travel") for p in (authored or {}).get("pieces",[])):
        return base
    st=scene.get("staging") or {}
    primary=(st.get("brief") or {}).get("primary_subject")
    if not primary:
        required=(scene.get("visual_requirements") or {}).get("props",[])
        if len(required)==1:primary=required[0]
    geo=_prop_geometry(scene,layout,authored,primary) if isinstance(primary,str) else None
    last=max(1,round(duration*30)-1)
    # Preserve word-locked compositions including their existing approach.
    source=sorted(base or [],key=lambda k:k["f"])
    if not source:
        if not geo:return base
        (x,y,z),(hx,hy)=geo
        pos,look=_fit([[x-hx,y-hy,z],[x+hx,y+hy,z]],42,1.30,minimum=.8)
        source=[{"f":0,"pos":pos,"look":look,"fov":42},
                {"f":last,"pos":_push(pos,look,.035),"look":look,"fov":42}]
    if len(source)>2:
        # During holds after phrase-directed moves, preserve the subject and
        # add a gradual pull-back rather than parking on duplicate keys.
        result=[source[0]]
        for a,b in zip(source,source[1:]):
            gap=b["f"]-a["f"]
            if gap>60 and a["look"]==b["look"] and a["pos"]==b["pos"]:
                for f in range(a["f"]+60,b["f"],60):
                    u=(f-a["f"])/gap
                    result.append({**a,"f":f,"pos":_push(a["pos"],a["look"],-.10*u),"ease":"linear"})
                b={**b,"pos":_push(b["pos"],b["look"],-.10),"ease":"linear"}
            result.append(b)
        return result
    # Use subject geometry, not a blind zoom. Reserve wide framing for
    # locomotion/contact and group shots. Detail shots reveal the surroundings.
    moving=any(a["type"] in FULL for c in cast for a in _actions(c))
    wide=moving or len(cast)>2
    pts=[]
    if cast:
        for i in range(13):pts.extend(_bounds(cast,duration*i/12,wide))
        for c in cast:
            size=c["look"].get("size",1)
            for a in _actions(c):
                for x,y,z in a.get("via",[]):
                    pts.extend([[x-.43*size,y,z],[x+.43*size,y+2.12*size,z]])
    if geo:
        (x,y,z),(hx,hy)=geo
        pts.extend([[x-hx,y-hy,z],[x+hx,y+hy,z]])
    if st.get("recipe_id")=="hollow_woodland":
        pts.extend([[1.7,.82,-.25],[2.60,2.51,-.25]])
    if st.get("recipe_id")=="cinema_interior":
        # Frame the actual screen and auditorium together with the visitors.
        pts.extend([[-1.85,1.18,-3.25],[1.85,2.92,-3.25]])
    if not pts:return source
    # First frame already shows the narrated subject. Fast ease into the
    # next composition and keep a slow drift between visual beats.
    count=max(1,math.ceil(last/60))
    beats=[round(i*last/count) for i in range(count+1)]
    out=[]
    for i,f in enumerate(beats):
        fov=46 if wide else 42
        pad=(1.22 if wide else 1.18)+(0.17 if i%2 else 0)
        if not cast:pad=1.32 if i%2==0 else 1.68
        yaw=(.035 if i%2 else -.035) if not moving else 0
        pitch=.035 if cast else .10
        pos,look=_fit(pts,fov,pad,yaw=yaw,pitch=pitch,minimum=2.1 if cast else .8)
        key={"f":f,"pos":pos,"look":look,"fov":fov,"roll":0 if moving else (.65 if i%2 else -.65),"ease":"smooth"}
        if i:
            previous=out[-1]
            # Ease across 0.45 s, leaving the rest of the beat for drift.
            start=max(previous["f"]+1,f-14)
            if start<f:
                out.append({**previous,"f":start,"pos":_push(previous["pos"],previous["look"],.018),"ease":"linear"})
        out.append(key)
    return out

def spatialize(events,keys):
    """Map short contact sounds to the actual camera's horizontal projection.
    Preserve moving vehicle envelopes already authored in the transport cue.
    """
    keys=sorted(keys,key=lambda k:k["f"])
    def camera_at(f):
        if f<=keys[0]["f"]:return keys[0]
        if f>=keys[-1]["f"]:return keys[-1]
        for a,b in zip(keys,keys[1:]):
            if a["f"]<=f<=b["f"]:
                u=(f-a["f"])/max(1,b["f"]-a["f"])
                if b.get("ease")!="linear":u=u**3*(u*(u*6-15)+10)
                return {k:[x+(y-x)*u for x,y in zip(a[k],b[k])] for k in ("pos","look")}|{"fov":a["fov"]+(b["fov"]-a["fov"])*u}
        return keys[-1]
    def pan(point,t):
        k=camera_at(t*30);p=k["pos"];look=k["look"]
        front=[q-v for q,v in zip(look,p)]
        length=math.sqrt(sum(x*x for x in front)) or 1
        front=[x/length for x in front]
        right=[-front[2],0,front[0]]
        length=math.hypot(right[0],right[2]) or 1
        right=[x/length for x in right]
        delta=[q-v for q,v in zip(point,p)]
        depth=sum(x*y for x,y in zip(delta,front))
        if depth<=.05:return .5
        x=sum(x*y for x,y in zip(delta,right))/(depth*math.tan(math.radians(k["fov"]/2))*ASPECT)
        return round(max(.16,min(.84,.5+.34*x)),4)
    result=[]
    for raw in events:
        ev=dict(raw);point=ev.pop("world_position",None)
        if point is not None and keys:
            ev["pan"]=pan(point,ev["at"])
        result.append(ev)
    return result

def discovery_plan(cast,duration):
    """One continuous view of the documented group and actual hollow."""
    pts=[]
    for n in range(9):
        pts.extend(_bounds(cast,duration*n/8,True))
    # Opening in WoodlandPilot.HollowTree, not the entire crown.
    pts.extend([[1.7,.82,-.25],[2.60,2.51,-.25]])
    pos,look=_fit(pts,46,1.25)
    last=max(1,round(duration*30)-1)
    return [{"f":0,"pos":pos,"look":look,"fov":46},
            {"f":last,"pos":_push(pos,look,.035),"look":look,"fov":46,"ease":"smooth"}]


def continuous_holds(keys):
    """Keep exact phrase/contact keyframes. Add a small pull-back in otherwise
    stationary holds rather than inventing a new zoom or actor gesture.
    Endpoints remain identical; the excursion goes AWAY from the subject."""
    if not keys or len(keys)<2:return keys
    out=[keys[0]]
    for a,b in zip(keys,keys[1:]):
        gap=b["f"]-a["f"]
        if gap>=42 and math.dist(a["pos"],b["pos"])<.005 and math.dist(a["look"],b["look"])<.005:
            out.append({**a,"f":a["f"]+gap//2,"pos":_push(a["pos"],a["look"],-.018),"ease":"linear"})
            b={**b,"ease":"linear"}
        out.append(b)
    return out


def cinematic_camera(scene,cast,layout,authored,duration,base):
    """Continuous world-space composition; preserve all contact envelopes.
    Use a stronger lateral arc and alternating shot scale only for stable
    single-subject or grounded-object shots; keep locomotion and contact safe.
    """
    if any(v.get("travel") or v.get("occupants") for v in layout.get("vehicles",[])) or any(p.get("travel") for p in (authored or {}).get("pieces",[])):
        return base
    if any(a["type"] in FULL|CONTACT for c in cast for a in _actions(c)):
        return continuous_holds(base)
    if len(cast)>1:return continuous_holds(base)
    # Preserve measured phrase-driven object framing when present.
    if scene.get("narration_choreography") or scene.get("timed_attention"):
        return continuous_holds(base)
    if not base:return base
    st=scene.get("staging") or {}
    primary=(st.get("brief") or {}).get("primary_subject")
    geo=_prop_geometry(scene,layout,authored,primary) if isinstance(primary,str) else None
    if not cast and not geo:return base
    last=max(1,round(duration*30)-1)
    pts=[]
    if cast:
        for j in range(9):pts.extend(_bounds(cast,duration*j/8,False))
    if geo:
        (x,y,z),(hx,hy)=geo
        pts.extend([[x-hx,y-hy,z],[x+hx,y+hy,z]])
    if not pts:return base
    count=max(1,math.ceil(duration/2.0))
    keys=[]
    for i in range(count+1):
        f=round(i*last/count)
        fov=[42,47,39,44][i%4]
        yaw=[-.11,.13,-.06,.08][i%4]
        # For a named object, open on an insert and physically pull back
        # to reveal context. For portraits, alternate broader/closer coverage.
        pad=([1.16,1.70,1.30,1.52] if not cast and geo else [1.30,1.44,1.23,1.38])[i%4]
        pos,look=_fit(pts,fov,pad,yaw=yaw,pitch=.035,minimum=2.1 if cast else .85)
        key={"f":f,"pos":pos,"look":look,"fov":fov,"roll":[-.8,.8,-.5,.5][i%4],"ease":"smooth"}
        if keys and f-keys[-1]["f"]>16:
            prior=keys[-1]
            keys.append({**prior,"f":f-15,"pos":_push(prior["pos"],prior["look"],.025),"ease":"linear"})
        keys.append(key)
    return keys

def cinematic_lens(scene,cast,layout,authored,duration,camera):
    # Lens uses the actual framed target, not a fake foreground or invented
    # story object. Selective focus is restricted to stationary inserts and
    # single-person portraits; multi-person/contact/transport stay sharp.
    protected=any(a["type"] in FULL|CONTACT for c in cast for a in _actions(c))
    protected=protected or bool(layout.get("vehicles")) or len(cast)>1
    if not camera:return {"continuous":True}
    result={"continuous":True}
    # Track only an already authored solo action with a small look correction.
    # The geometry-fitted camera remains authoritative for all physical contact.
    if len(cast)==1 and not layout.get("vehicles"):
        card=cast[0]
        result["follow"]=[{"at":a["at"],"duration":a["duration"],"subject":{"kind":"actor","id":card["id"]},
                           "weight":.12,"release":.30,"mode":"look"}
                          for a in _actions(card) if a["type"] in ("walk","run") and a["duration"]>=.8]
    if not protected and len(camera)>1:
        result["depthOfField"]=True
        # Keep the established subject sharp at frame zero. Follow the fitted
        # optical target as the camera moves instead of repeatedly lagging.
        result["focus"]=[{"at":0.,"duration":.05,"subject":{"kind":"point","position":camera[0]["look"]},"aperture":.48}]
        for a,b in zip(camera,camera[1:]):
            if math.dist(a["look"],b["look"])>.15:
                result["focus"].append({"at":a["f"]/30,"duration":max(.10,(b["f"]-a["f"])/30),
                                        "subject":{"kind":"point","position":b["look"]},"aperture":.48})
    return result
