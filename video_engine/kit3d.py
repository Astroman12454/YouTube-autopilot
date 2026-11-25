"""Opt-in bridge from the existing source-checked director to the new 2.5D rig.
Only supported layouts are routed. No new provider, TTS, or publication call.
Private use until a full episode has been approved by the owner.
"""
from __future__ import annotations
import math
import re
import os
import zlib
from . import kit3d_paths, kit3d_direction, kit3d_people

RECIPES = {
    "hollow_woodland": ("WoodlandKitPilot", "discovery", {"hollow_tree"}),
    "woodland_group_path": ("WoodlandKitPilot", "approach", set()),
    "police_archive": ("KitScene", "archive", set()),
    "graffiti_wall": ("KitScene", "brick_wall", {"graffiti"}),
}
ACTIONS = {
    "actor_idle":"idle", "actor_walk":"walk", "actor_run":"run",
    "actor_point":"point", "actor_look":"look", "actor_read":"read",
    "actor_examine":"inspect", "actor_talk":"talk", "actor_sit":"sit",
    "actor_crouch":"crouch", "actor_react":"look",
}
# Generic interiors are accepted only if every item in their actual spec
# has a physical implementation. Unported models stay explicit blockers.
TABLES={"desk","interview_table","rustic_table","table"}
SURFACE_PROPS={"papers":"paper","document_tray":"paper","police_notebook":"book",
               "period_diary":"book","sealed_envelope":"envelope","written_message_envelope":"envelope",
               "phone":"receiver"}
STATIC_PIECES={"window","shutter_window","bookshelf","filing_cabinet","file_boxes",
               "armchair","clock","crate","bench","waiting_seats","bed","mirror",
               "two_way_mirror","oil_lantern","desk_lamp","rustic_chest"}
SPECIAL_MODELS={"train_carriage","city_bus","rail_tracks","luggage_trolley","hotel_luggage_cart",
    "streetlamp","gas_streetlamp","tree","pine","bush","rock","fence","farmhouse","wood_cabin",
    "period_shopfront","hospital_bed","privacy_screen","warehouse_rack","counter","kitchen_sink",
    "barn_beam","barn_crossbeam","hay_bale","garage_shutter","garage_workbench","sofa","church_pew",
    "podium","diner_booth","cinema_seats","tent","microscope","typewriter","cash_register","chess_table","early_public_call_box","marquee","fingerprint_kit","evidence_bag","poster"}
AUTHORED_MODELS=TABLES | SURFACE_PROPS.keys() | STATIC_PIECES | SPECIAL_MODELS | {"chair","stool","door","car_sedan"}
ACTIONS.update({"actor_phone":"phone","actor_write":"write","actor_take":"take",
                "actor_door":"open_door","actor_handshake":"handshake",
                "actor_exchange":"give","actor_place":"place","actor_stash":"stash","actor_meet":"talk","actor_raise_hands":"raise_hands",
                "actor_window":"look","actor_enter_vehicle":"enter_vehicle","actor_exit_vehicle":"exit_vehicle"})
WALLS={"wood":"planks","brick":"brick","stone":"stone","paneled":"planks",
       "plain":"plaster","wallpaper":"plaster","plaster":"plaster","concrete":"stone","tiles":"stone"}
FLOORS={"wood":"planks","concrete":"stone","tile":"stone","carpet":"plaster","street":"stone","dirt":"dirt","grass":"grass"}

def _route(st):
    recipe=st.get("recipe_id")
    spec=st.get("spec") or {}
    if recipe in ("hollow_woodland","woodland_group_path","graffiti_wall"):
        expected={"hollow_woodland":{"hollow_tree","tree","bush"},"woodland_group_path":{"tree","pine","bush"},"graffiti_wall":{"graffiti","bench","crate"}}[recipe]
        if {i.get("type") for i in spec.get("items",[])}<=expected:
            return RECIPES[recipe]
    if spec.get("kind") in ("interior","exterior") and spec.get("items"):
        kinds={i.get("type") for i in spec["items"]}
        if kinds <= AUTHORED_MODELS:
            return ("KitScene","authored",kinds)
    return None

def legacy_reason(sc):
    """Compatibility route for known existing assets, not a catch-all.
    Select before rendering; a broken native scene still fails normally.
    Unknown resources must be resolved before paid production.
    """
    from . import scene_catalog, scene_director, animation_director
    st=sc.get("staging") or {}
    req=sc.get("visual_requirements") or {}
    requested=set(req.get("actions") or [])
    required=set(req.get("props") or [])
    spec=st.get("spec") or {}
    kinds={i.get("type") for i in spec.get("items",[])}
    old_models=set(scene_director.FLOOR_TYPES+scene_director.TOP_TYPES+scene_director.WALL_TYPES)
    old_models |= scene_catalog.INSERT_PROPS | scene_catalog.SETTING_PROPS
    if (kinds|required)-old_models-AUTHORED_MODELS:return None
    old_actions=set(animation_director.ACTIONS)
    if requested-old_actions-ACTIONS.keys():return None
    route=_route(st)
    native_actions=set(ACTIONS)|{"vehicle_pass"}
    if _instrument(st,"actor_work"):native_actions.add("actor_work")
    if route and required<=route[2] and requested<=native_actions:
        # The earlier renderer is the honest route for non-chest storage.
        if not ("actor_stash" in requested and "rustic_chest" not in kinds):
            return None
    # Don't send a native-only action into a legacy renderer.
    if requested-old_actions:return None
    if st.get("setting")=="generated":
        if spec.get("kind") not in ("interior","exterior") or not kinds or kinds-old_models:return None
        if required-(kinds|set(st.get("props") or [])):return None
    else:
        setting=st.get("setting")
        if not setting or scene_catalog.nearest_setting(setting)!=setting:return None
        if required-set(st.get("props") or []):return None
    if requested-native_actions:return "existing_legacy_action"
    if route and required-route[2]:return "existing_legacy_required_prop"
    return "existing_legacy_catalog"

TABLETOP_MODELS={"microscope","typewriter","cash_register","fingerprint_kit","evidence_bag"}
SPECIAL_SURFACES={"counter":(1.85,1.06,.68),"chess_table":(.83,.84,.83),"garage_workbench":(1.85,1.06,.68)}

def _layout(st):
    spec=st["spec"]
    layout={k:[] for k in ("desks","chairs","doors","phones","objects","vehicles","mechanisms")}
    exterior=spec.get("kind")=="exterior"
    pieces=[]
    surfaces=[]
    def x_of(i):return (float(i.get("x",.5))-.5)*7.0
    def z_of(i):return ({"wall":-5.5,"back":-6.5,"mid":-2.5,"front":2.2,"floor":-2.0} if exterior else {"wall":-3.39,"back":-2.6,"mid":-1.0,"front":1.5,"floor":-1.0}).get(i.get("layer"),-1.0)
    for n,i in enumerate(spec["items"]):
        k=i["type"];pid=f"piece_{n}";x=x_of(i);z=z_of(i);scale=float(i.get("scale",1))
        if k in TABLES:
            layout["desks"].append({"id":pid,"spec":{"position":[x,0,z],"width":1.65*max(.75,scale),"depth":.76,"height":.80}})
            surfaces.append((x,z,.80,layout["desks"][-1]["spec"]["width"]))
        elif k=="car_sedan":
            layout["vehicles"].append({"id":pid,"position":[x,0,z],"heading":-math.pi/2 if i.get("flip") else math.pi/2,"color":i.get("color") or "#53645f","style":"period_sedan"})
        elif k in ("chair","stool"):
            layout["chairs"].append({"id":pid,"spec":{"position":[x,0,z],"seatHeight":.49}})
        elif k=="door":
            layout["doors"].append({"id":pid,"actorId":"","spec":{"hinge":[x-.45,0,z],"width":.9,"height":2.15,"handleHeight":1.08}})
        elif k not in SURFACE_PROPS and k not in TABLETOP_MODELS:
            y=(1.5+( .3-float(i.get("y",.3)))*2.5) if i.get("layer")=="wall" else 0
            scale=max(.55,scale)
            pieces.append({"id":pid,"kind":k,"position":[x,y,z],"scale":scale})
            if k in SPECIAL_SURFACES:
                w,h,_=SPECIAL_SURFACES[k];surfaces.append((x,z,h*scale,w*scale))
    for n,i in enumerate(spec["items"]):
        k=i["type"]
        if k not in SURFACE_PROPS and k not in TABLETOP_MODELS:continue
        x=x_of(i)
        surface=min(surfaces,key=lambda s:abs(s[0]-x),default=None)
        if surface is None:raise ValueError(f"{k} requires a physical tabletop")
        tx,tz,h,w=surface;half=max(.06,w/2-.16)
        pos=[max(tx-half,min(tx+half,x)),h,tz+.08]
        if k in TABLETOP_MODELS:
            pieces.append({"id":f"piece_{n}","kind":k,"position":pos,"scale":max(.55,min(1.0,float(i.get("scale",1))))})
        elif k=="phone":
            layout["phones"].append({"id":f"piece_{n}","actorId":"","spec":{"position":pos}})
        else:
            layout["objects"].append({"id":f"piece_{n}","kind":SURFACE_PROPS[k],"position":pos,"grip":[pos[0],pos[1]+.03,pos[2]]})
    wall=spec.get("wall") or {};floor=spec.get("floor") or {}
    return layout,{"wall":WALLS.get(wall.get("style"),"plaster"),"floor":FLOORS.get(floor.get("style"),"planks"),
                   "wallColor":wall.get("color","#c0b7a5"),"floorColor":floor.get("color","#c2b7a8"),"pieces":pieces,
                   "exterior":exterior,"backdrop":spec.get("backdrop","none")}
 
COATS = ["#646b50","#6c5140","#475d64","#887044"]
HAIR = ["#59412f","#382c23","#645039","#453525"]

def enabled():
    return os.environ.get("ORYNAX_KIT3D","").strip().lower() in {"on","1","true","yes"}

TRANSIT_MODELS={"train_carriage","city_bus","car_sedan"}
def _typing(st,a=None):
    cue=st.get("visual_action") or {}
    return bool((cue.get("source_checked") and re.search(r"\b(?:type[ds]?|typing|typewriter)\b",str(cue.get("trigger","")),re.I))
                or (a or {}).get("kind")=="typewriter")

FIXTURE_KINDS={"window","shutter_window","filing_cabinet","rustic_chest"}

def _instrument(st,action_type):
    cue=st.get("visual_action") or {}
    if cue.get("source_checked") is not True or cue.get("type")!=action_type:return None
    trigger=str(cue.get("trigger") or "")
    if not re.search(r"\b(?:used|operated|adjusted|focused|pressed|entered|examined|looked through)\b",trigger,re.I):return None
    subject=(st.get("brief") or {}).get("primary_subject")
    if subject=="microscope" or re.search(r"\bmicroscope\b",trigger,re.I):return "microscope"
    if subject=="cash_register" or re.search(r"\b(?:cash register|till)\b",trigger,re.I):return "cash_register"
    return None

def _opening_fixture(st,action_type):
    """Use only a source-checked opening cue with a named physical subject."""
    cue=st.get("visual_action") or {}
    if cue.get("source_checked") is not True or cue.get("type")!=action_type:
        return None
    trigger=str(cue.get("trigger") or "")
    if not re.search(r"\b(?:open(?:ed|ing|s)?|pulled open|lifted the lid|clos(?:ed|ing|es)|shut|lowered the lid)\b",trigger,re.I):
        return None
    if action_type not in ("actor_window","actor_examine","actor_door"):
        return None
    primary=(st.get("brief") or {}).get("primary_subject")
    if primary in FIXTURE_KINDS:return {primary}
    if action_type=="actor_window":return {"window","shutter_window"}
    if re.search(r"\b(?:drawer|cabinet)\b",trigger,re.I):return {"filing_cabinet"}
    if re.search(r"\b(?:chest|lid|trunk)\b",trigger,re.I):return {"rustic_chest"}
    return None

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
        route=_route(st)
        reason=legacy_reason(sc)
        if reason:
            ids={f.get("cast_id") for f in st.get("figures",[])}
            if set(req.get("cast_ids") or [])-ids:errors.append(f"{sid}: missing authored cast")
            continue
        if not route:
            kinds={i.get("type") for i in (st.get("spec") or {}).get("items",[])}
            errors.append(f"{sid}: unsupported kit layout {recipe!r}; unported models {sorted(kinds-AUTHORED_MODELS)}")
            continue
        missing=set(req.get("props") or [])-route[2]
        requested=set(req.get("actions") or [])
        actions=requested-ACTIONS.keys()-{"vehicle_pass"}
        if "actor_work" in actions and _instrument(st,"actor_work"):actions.remove("actor_work")
        if route[1]=="authored":
            try:
                layout,_=_layout(st)
            except (ValueError, KeyError, TypeError) as exc:
                errors.append(f"{sid}: {exc}")
                continue
            if "vehicle_pass" in requested and len([i for i in (st.get("spec") or {}).get("items",[]) if i.get("type") in TRANSIT_MODELS])!=1:
                errors.append(f"{sid}: moving transit needs exactly one identified vehicle")
            if "actor_write" in requested and _typing(st) and not any(p["kind"]=="typewriter" for p in _layout(st)[1]["pieces"]):
                errors.append(f"{sid}: typing requires a supported typewriter")
            if requested & {"actor_enter_vehicle","actor_exit_vehicle"} and len(layout["vehicles"])!=1:
                errors.append(f"{sid}: boarding requires one physical sedan")
            if "actor_place" in requested and not layout["desks"] and not any(p["kind"] in SPECIAL_SURFACES for p in _layout(st)[1]["pieces"]):
                errors.append(f"{sid}: deposit requires a physical surface")
            if "actor_stash" in requested and sum(p["kind"]=="rustic_chest" for p in _layout(st)[1]["pieces"])!=1:
                errors.append(f"{sid}: container deposit needs one physical chest")
            needs={"actor_phone":"phones","actor_take":"objects","actor_write":"objects","actor_door":"doors","actor_sit":"chairs"}
            for action in requested:
                fixtures=_opening_fixture(st,action)
                if fixtures:
                    matches=[p for p in _layout(st)[1]["pieces"] if p["kind"] in fixtures]
                    if len(matches)!=1:errors.append(f"{sid}: opening needs one identified physical fixture")
            for action,bucket in needs.items():
                if action in requested and not layout.get(bucket) and not (action=="actor_write" and _typing(st)) and not _opening_fixture(st,action):
                    errors.append(f"{sid}: {action} lacks physical {bucket}")
        if missing or actions:
            errors.append(f"{sid}: kit needs models {sorted(missing)} or actions {sorted(actions)}")
        ids={f.get("cast_id") for f in st.get("figures",[])}
        if set(req.get("cast_ids") or [])-ids:
            errors.append(f"{sid}: missing authored cast")
    return errors

def _look(c,i):
    # Presentation belongs to the cast, not to the age or role classifier.
    from . import costume
    desc=" ".join(str(c.get(k) or "") for k in ("description","visual_description")).lower()
    traits=c.get("traits") or {}
    police=bool(re.search(r"\b(?:police officer|policewoman|policeman|constable)\b",desc))
    teen=bool(re.search(r"\b(?:teenage|teenager|adolescent|teen)\b",desc))
    child=bool(re.search(r"\b(?:child|young child|little girl|little boy)\b",desc))
    explicit=str(traits.get("presentation") or "").lower()
    if explicit in ("female","feminine","male","masculine"):
        feminine=explicit in ("female","feminine")
    else:
        feminine=costume.is_female({**c,"visual_description":desc}) or bool(re.search(r"\b(?:sister|sisters)\b",desc))
    hair_style=traits.get("hair_style")
    if hair_style not in ("short","bob","bun","bald","long"):
        hair_style=("bob" if i%2==0 else "long") if feminine else "short"
    hair=costume.HAIR.get(traits.get("hair_color"),HAIR[i%4])
    coat=c.get("clothing_color") or ("#364658" if police else (["#62798a","#80605f","#5e766a","#806b4f"][i%4] if feminine else COATS[i%4]))
    hat="police" if police else "flatcap" if teen and not feminine and i%4==1 else "none"
    if traits.get("hat") in ("flatcap","bowler","fedora","police","none"):
        hat=traits["hat"]
    outfit="uniform" if police else "coat" if teen or child or feminine or "coat" in desc else "suit"
    if re.search(r"\b(?:dress|skirt)\b",desc) and not police:outfit="dress"
    # Generic historical illustration, no invented identifying likeness.
    return {"coat":coat,"hair":hair,"hat":hat,"hairStyle":hair_style,
            "outfit":outfit,"size":.72 if child else .94 if teen else 1.10,
            "glasses":bool(traits.get("glasses")),"silhouette":c.get("representation")=="silhouette",
            "presentation":"feminine" if feminine else "masculine" if explicit in ("male","masculine") else "unspecified"}

def _smooth(u):
    return u*u*u*(u*(u*6-15)+10)

def _inverse_smooth(x):
    lo,hi=0.,1.
    for _ in range(28):
        m=(lo+hi)/2
        if _smooth(m)<x: lo=m
        else: hi=m
    return (lo+hi)/2

def events_for_cast(cast,duration,woodland,*,floor=None,weather=None):
    """Use the same distances and phase thresholds as CardActor/actions.ts.
    Preserve a quiet mix; no generated sound for an unshown action."""
    events=[]
    step_sound={"wood":"footstep_wood","planks":"footstep_wood","tile":"footstep_stone","concrete":"footstep_stone","street":"footstep_stone","stone":"footstep_stone","grass":"footstep_soft","carpet":"footstep_soft","sand":"footstep_soft","snow":"footstep_soft","dirt":"footstep_mud" if weather=="rain" else "footstep_gravel"}.get(floor,"footstep_soft" if woodland else "footstep_wood")
    if woodland and floor=="dirt" and weather!="rain":step_sound="footstep_soft"
    def add(sound,at,gain,pan):
        if 0 <= at < duration:
            p=kit3d_paths.actor_position(c,at)
            if typ not in ("walk","run","carry") and a.get("target"):p=a["target"]
            events.append({"sound":sound,"at":round(at,4),"gain_db":gain,"pan":pan,"world_position":p})
    for c in cast:
        origin=c["start"]
        for a in c.get("track") or [c["action"]]:
            typ=a["type"];at=a["at"];d=a["duration"]
            pan=max(.15,min(.85,.5+origin[0]/10))
            if typ in ("walk","run","carry") and a.get("to"):
                dist=kit3d_paths.distance([origin,*a.get("via",[]),a["to"]])
                step=.64 if typ=="run" else .42
                for n in range(1,min(36,int(dist/step))+1):
                    add(step_sound,at+d*_inverse_smooth(n*step/dist),-20,pan)
                origin=a["to"]
            elif typ=="read": add("paper_unfold",at+.18*d,-18,pan)
            elif typ=="inspect" and a.get("paperReview"):
                add("paper_unfold",at+.28*d,-19,pan)
                add("paper_slide",at+.82*d,-24,pan)
            elif typ=="phone":
                add("handset_lift",at+.40*d,-20,pan)
                add("handset_lift",at+.88*d,-23,pan)
            elif typ=="place":add("paper_slide" if a.get("prop") in ("paper","book","envelope") else "soft_thud",at+.62*d,-21,pan)
            elif typ=="open_door":
                if not a.get("closing"):add("lid_latch",at+.28*d,-23,pan)
                add("door_creak",at+.32*d,-18,pan)
                if a.get("closing"):add("lid_latch",at+.88*d,-20,pan)
            elif typ=="take":
                add("paper_slide" if a.get("prop") in ("paper","book","envelope") else "cloth_rustle",at+.40*d,-18,pan)
            elif typ=="sit":
                add("chair_shift",at+.38*d,-23,pan)
                add("seat_contact",at+.90*d,-21,pan)
            elif typ=="stand": add("chair_shift",at+.38*d,-23,pan)
            elif typ in ("handshake","give"):
                # Both handshake tracks describe the same physical contact.
                if typ=="handshake" and a.get("partnerId") and c["id"]>a["partnerId"]:continue
                sound="paper_handling" if typ=="give" and a.get("prop") in ("paper","book","envelope") else "cloth_rustle"
                add(sound,at+.50*d,-23,pan)
            elif typ=="crouch":add("cloth_rustle",at+.20*d,-25,pan)
            elif typ=="type":
                rate=a["machine"]["rate"]
                for n in range(int(math.ceil(d*.53*rate))):
                    if (n+.5)/rate<d*.53:add("typewriter_key",at+d*.31+(n+.5)/rate,-17,pan)
            elif typ=="operate":
                if a["machine"].get("kind")=="register":
                    rate=a["machine"]["rate"]
                    for n in range(int(math.ceil(d*.53*rate))):
                        if (n+.5)/rate<d*.53:add("switch_click",at+d*.31+(n+.5)/rate,-23,pan)
            elif typ in ("enter_vehicle","exit_vehicle"):
                add("car_latch",at+.05*d,-18,pan)
                add("car_hinge",at+.12*d,-19,pan)
                add("seat_contact",at+(.70 if typ=="enter_vehicle" else .30)*d,-21,pan)
                add("car_latch",at+.97*d,-19,pan)
            elif typ=="open_fixture":
                add("lid_latch",at+(.83 if a.get("closing") else .28)*d,-22,pan)
                add("lid_creak" if a.get("fixtureLow") else "door_creak",at+.32*d,-19,pan)
            elif typ=="raise_hands":add("cloth_rustle",at+.2*d,-25,pan)
            elif typ=="write":
                # CardActor's pen has a sin(phase.u*36) stroke: 36 radians
                # across the complete action, not 36 radians every second.
                for n in range(1,6):
                    u=n*2*math.pi/36
                    if u<1:add("pen_scratch",at+d*u,-22,pan)
    return sorted(events,key=lambda x:x["at"])

def compile_episode(sb,durations):
    """Materialize actual scene props after final narration choreography.
    Keep existing evidence boards. No hardcoded identities or demo fallback."""
    report=[]
    cinematic=(sb.get("editorial_flags") or {}).get("narrative_format")=="cinematic_fear"
    fiction=sb.get("content_profile")=="fictional_simulation"
    people={c["cast_id"]:c for c in sb.get("cast",[])}
    for sc in sb.get("scenes",[]):
        if sc.get("shot_type","reconstruction_3d")!="reconstruction_3d":
            continue
        st=sc.get("staging") or {};sid=sc["scene_id"];recipe=st.get("recipe_id")
        route=_route(st)
        reason=legacy_reason(sc)
        if reason:
            sc["_kit3d"]={"composition":"legacy","reason":reason}
            report.append({"scene_id":sid,"composition":"legacy","reason":reason})
            continue
        if not route:raise ValueError(f"{sid}: unsupported kit layout")
        comp,kind,_=route;d=float(durations.get(sid,sc["duration_s"]))
        layout,authored=_layout(st) if kind=="authored" else ({},None)
        anim=sc.get("animation") or {}
        planned=(sc.get("visual_requirements") or {}).get("actions") or []
        delivered={a.get("type") for a in anim.get("actions",[]) if isinstance(a,dict)}
        missing=set(planned)-delivered
        if missing:raise ValueError(f"{sid}: required actions absent from director: {sorted(missing)}")
        actual={}
        for a in anim.get("actions",[]):
            if a.get("cast_id") and (a.get("type") in ACTIONS or _instrument(st,a.get("type"))):
                actual.setdefault(a["cast_id"],[]).append(a)
                if a.get("partner_cast_id") and a["type"] in ("actor_handshake","actor_exchange","actor_meet"):
                    partner={**a,"cast_id":a["partner_cast_id"],"partner_cast_id":a["cast_id"],"_partner":True}
                    actual.setdefault(partner["cast_id"],[]).append(partner)
        cast=[];figures=st.get("figures",[])
        visible={f.get("cast_id") for f in figures}
        if set(actual)-visible:raise ValueError(f"{sid}: directed actor absent from cast: {sorted(set(actual)-visible)}")
        ordered=sorted(figures,key=lambda f:f.get("start",[0,0])[0])
        for i,f in enumerate(ordered):
            cid=f["cast_id"];acts=actual.get(cid,[])
            # A named secondary figure may observe a single actor action.
            # Do not require everyone to duplicate the primary gesture.
            # Explicit group locomotion, however, must be delivered for each.
            if not acts and set(planned)&{"actor_walk","actor_run"}:
                raise ValueError(f"{sid}: directed movement missing for {cid}")
            acts=sorted(acts or [{"type":"actor_idle","at":0}],key=lambda a:float(a.get("at",0)))
            x=(-3.1+i*1.05) if kind=="approach" else (-2.10+i*1.05) if kind=="discovery" else (-.95+i*1.8)
            z=.35+(i%2)*.32
            paired=any(a["type"] in ("actor_handshake","actor_exchange","actor_meet") for a in acts)
            if paired and len(ordered)==2:x=(-.46 if i==0 else .46);z=.5
            origin=[x,0,z];pos=origin[:];track=[];held_resource=None;held_kind=None
            for a in acts:
                instrument=_instrument(st,a["type"])
                typ="operate" if instrument else ACTIONS[a["type"]]
                fixture_kinds=_opening_fixture(st,a["type"])
                if fixture_kinds:typ="open_fixture"
                if typ=="write" and _typing(st,a):typ="type"
                if typ=="give" and a.get("_partner"):typ="receive"
                if typ=="talk" and a.get("_partner"):typ="listen"
                at=max(0,min(float(a.get("at",0)),max(0,d-.35)))
                dur=max(.1,min(float(a.get("dur",.8)),d-at))
                # Sustained fictional dialogue/attention should not stop mid-sentence.
                # Do not stretch physical contact, locomotion or real-case gestures.
                if fiction and typ in ("talk","listen","look") and len(acts)==1:
                    dur=max(dur,d-at-.08)
                action={"type":typ,"at":at,"duration":dur}
                if typ in ("walk","run"):
                    dx=float(a.get("x2",0))-float(a.get("x",0))
                    if abs(dx)<.025:raise ValueError(f"{sid}: movement absent for {cid}")
                    action["to"]=[pos[0]+dx*7,0,pos[2]]
                if typ in ("enter_vehicle","exit_vehicle"):
                    if len(layout.get("vehicles",[]))!=1:
                        raise ValueError(f"{sid}: boarding needs an identified sedan")
                    if any(x["type"] not in ("actor_enter_vehicle","actor_exit_vehicle","actor_idle") for x in acts):
                        raise ValueError(f"{sid}: author walking or other activity in separate shots from boarding")
                    v=layout["vehicles"][0]
                    if dur<1.2:raise ValueError(f"{sid}: boarding duration too short")
                    occupants=v.setdefault("occupants",[])
                    heading=v.get("heading",0)
                    occupant=next((o for o in occupants if o["actorId"]==cid),None)
                    if occupant is None:
                        near=("driver","rear_left","passenger","rear_right") if math.sin(heading)>=0 else ("passenger","rear_right","driver","rear_left")
                        seat=next((s for s in near if not any(o["seat"]==s for o in occupants)),None)
                        if seat is None:raise ValueError(f"{sid}: sedan seat capacity exceeded")
                        occupant={"actorId":cid,"seat":seat}
                        occupants.append(occupant)
                    seat=occupant["seat"]
                    side=-1 if seat in ("driver","rear_left") else 1
                    row="rear" if seat.startswith("rear") else "front"
                    phase="enter" if typ=="enter_vehicle" else "exit"
                    if phase in occupant or (phase=="enter" and "exit" in occupant):
                        raise ValueError(f"{sid}: repeated boarding requires separate shot")
                    occupant[phase]={"at":at,"duration":dur}
                    v.setdefault("doors",[]).append({"side":side,"row":row,"at":at,"duration":dur*.24,"closeAt":at+dur*.76,"closeDuration":dur*.24})
                    vx,vy,vz=v["position"];lx=side*1.48;lz=-.80 if row=="rear" else .19
                    anchor=[vx+lx*math.cos(heading)+lz*math.sin(heading),vy,vz-lx*math.sin(heading)+lz*math.cos(heading)]
                    if not track:origin=anchor;pos=anchor
                    elif track[-1]["type"] not in ("enter_vehicle","exit_vehicle") and math.dist(pos,anchor)>.4:
                        raise ValueError(f"{sid}: actor needs approach to vehicle")
                    action["resourceId"]=v["id"];action["target"]=v["position"]
                    action["facing"]=1 if v["position"][0]>=origin[0] else -1
                if typ=="open_fixture":
                    pieces=[p for p in (authored or {}).get("pieces",[]) if p["kind"] in fixture_kinds]
                    if len(pieces)!=1:raise ValueError(f"{sid}: ambiguous fixture opening")
                    p=pieces[0]
                    closing=bool(re.search(r"\b(?:clos(?:ed|ing|es)|shut|lowered the lid)\b",str((st.get("visual_action") or {}).get("trigger","")),re.I))
                    action["closing"]=closing
                    if closing and not p.get("openingActions"):p["initialOpen"]=True
                    px,py,pz=p["position"];scale=p.get("scale",1)
                    k=p["kind"]
                    offset={"filing_cabinet":(0,1.18,.282),"rustic_chest":(0,.50,.24),
                            "window":(.51,0,.09),"shutter_window":(.51,0,.09)}[k]
                    target=[px+offset[0]*scale,py+offset[1]*scale,pz+offset[2]*scale]
                    side=1 if pos[0]<target[0] else -1
                    # Stand beside, not directly inside the opening mechanism.
                    approach=[target[0]-side*.27,0,target[2]+(.50 if k=="filing_cabinet" else .38)]
                    action.update(resourceId=p["id"],target=target,facing=side)
                    if k=="rustic_chest":action["fixtureLow"]=True
                    if not track:origin=approach;pos=approach
                    elif math.dist(pos,approach)>.35:raise ValueError(f"{sid}: fixture requires authored approach")
                    p.setdefault("openingActions",[]).append(action)
                    mechanism=next((m for m in layout["mechanisms"] if m["id"]==p["id"]),None)
                    if mechanism is None:
                        mechanism={"id":p["id"],"kind":k,"position":p["position"],"scale":scale,"actorId":cid,"actions":p["openingActions"],"initialOpen":p.get("initialOpen",False)}
                        layout["mechanisms"].append(mechanism)
                if typ in ("point","look","inspect"):
                    if recipe=="hollow_woodland":action["target"]=[2.15,1.66,-.25]
                    else:
                        # Resolve explicit physical evidence in the spoken phrase.
                        # Do not project legacy 2D coordinates onto an unrelated depth.
                        cues=[e for e in sc.get("narration_choreography",[]) if e.get("kind")=="prop" and abs(float(e["at"])-at)<=.65]
                        names={e["id"] for e in cues}
                        if len(names)==1:
                            geo=kit3d_direction._prop_geometry(sc,layout,authored,next(iter(names)))
                            if geo:action["target"]=geo[0]
                        if "target" not in action:
                            primary=(st.get("brief") or {}).get("primary_subject")
                            geo=kit3d_direction._prop_geometry(sc,layout,authored,primary) if isinstance(primary,str) else None
                            if geo:action["target"]=geo[0]
                        if "target" not in action and a["type"]=="actor_window":
                            windows=[p for p in (authored or {}).get("pieces",[]) if p["kind"] in ("window","shutter_window")]
                            if len(windows)==1:action["target"]=windows[0]["position"]
                        if typ=="inspect" and a.get("kind") in ("papers","paper","printout","lib"):
                            # Bind the real paper on its real tabletop, not a
                            # screen-space guess. The same resource is lifted,
                            # read, and returned by CardActor/InteractionStage.
                            papers=[o for o in layout.get("objects",[]) if o["kind"] in ("paper","book")]
                            if len(papers)==1 and authored is not None:
                                paper=papers[0];target=paper.get("grip") or paper["position"]
                                side=1 if pos[0]<=target[0] else -1
                                approach=[target[0]-side*.20,0,target[2]+.62]
                                if not track or math.dist(pos,approach)<.40:
                                    if not track:
                                        origin=approach[:];pos=approach[:]
                                    action.update(target=target,resourceId=paper["id"],prop=paper["kind"],facing=side,paperReview=True)
                                    paper["actorId"]=cid
                                    # Let the investigation continue until the
                                    # next authored action or the end of the shot.
                                    if len(acts)==1:
                                        action["duration"]=max(dur,d-at-.08)
                                        if at>.25:
                                            track.append({"type":"look","at":0.,"duration":at,"target":target,"facing":side})
                        if "target" not in action and fiction and st.get("fiction_target_cast_id") in visible and st["fiction_target_cast_id"]!=cid:
                            action["partnerId"]=st["fiction_target_cast_id"]
                            action["target"]=[0,1.6,.5]  # resolved to actual cast position below
                        if "target" not in action and typ=="inspect":
                            objects=layout.get("objects",[])
                            if len(objects)==1:action["target"]=objects[0]["position"]
                        if "target" not in action and a.get("ox") is not None:
                            action["target"]=[(float(a["ox"])-.5)*7,1.45,-1.0]
                        if "target" not in action:raise ValueError(f"{sid}: no authored 3D target")
                if typ in ("talk","listen","handshake","give","receive"):
                    partner_id=a.get("partner_cast_id")
                    if not partner_id and len(ordered)==2:partner_id=next(f["cast_id"] for f in ordered if f["cast_id"]!=cid)
                    if typ in ("handshake","give","receive") and not partner_id:raise ValueError(f"{sid}: paired contact needs identified partner")
                    if partner_id:action["partnerId"]=partner_id
                    action["target"]=[0,1.26,.5] if typ not in ("talk","listen") else [pos[0],1.5,pos[2]]
                    action["facing"]=1 if i==0 else -1
                    if typ in ("give","receive"):
                        if a.get("kind") not in (None,"papers","paper","envelope"):
                            raise ValueError(f"{sid}: unsupported exchange object {a.get('kind')!r}")
                        action["prop"]=held_kind or ("envelope" if a.get("kind")=="envelope" else "paper")
                        action["resourceId"]=held_resource or f"{sid}_handoff_{at:.3f}"
                if typ=="read":action["prop"]="paper"
                if typ=="operate":
                    tools=[p for p in (authored or {}).get("pieces",[]) if p["kind"]==instrument]
                    if len(tools)!=1:raise ValueError(f"{sid}: instrument needs one physical model")
                    m=tools[0];px,py,pz=m["position"];scale=m.get("scale",1)
                    mode="scope" if instrument=="microscope" else "register";rate=1.8 if mode=="scope" else 3.5
                    m["machine"]={"kind":mode,"at":at,"duration":dur,"rate":rate}
                    action.update(machine={"position":m["position"],"scale":scale,"rate":rate,"kind":mode},target=[px,py+.24*scale,pz])
                    approach=[px-.20,0,pz+.54]
                    action["facing"]=1
                    if not track:origin=approach;pos=approach
                    elif math.dist(pos,approach)>.4:raise ValueError(f"{sid}: instrument needs authored approach")
                if typ=="type":
                    machines=[p for p in (authored or {}).get("pieces",[]) if p["kind"]=="typewriter"]
                    if len(machines)!=1:raise ValueError(f"{sid}: typing needs exactly one physical typewriter")
                    m=machines[0]
                    if m.get("machine"):raise ValueError(f"{sid}: typewriter already bound")
                    rate=4.5
                    m["machine"]={"kind":"type","at":at,"duration":dur,"rate":rate}
                    action["machine"]={"position":m["position"],"scale":m["scale"],"rate":rate}
                    action["target"]=m["position"];action["seatHeight"]=.49
                    approach=[m["position"][0],0,m["position"][2]+.54]
                    if not track:origin=approach;pos=approach
                    elif math.dist(pos,approach)>.4:raise ValueError(f"{sid}: typing requires authored approach")
                    if not any(math.dist(ch["spec"]["position"],approach)<.35 for ch in layout["chairs"]):
                        layout["chairs"].append({"id":m["id"]+"_seat","actorId":cid,"spec":{"position":approach,"seatHeight":.49}})
                if typ=="stash":
                    chests=[p for p in (authored or {}).get("pieces",[]) if p["kind"]=="rustic_chest"]
                    if len(chests)!=1 or dur<2.7:raise ValueError(f"{sid}: chest deposition needs one chest and sufficient time")
                    p=chests[0];px,py,pz=p["position"];s=p.get("scale",1)
                    prop=held_kind or {"paper":"paper","papers":"paper","book":"book","envelope":"envelope","briefcase":"briefcase"}.get(a.get("kind"))
                    if not prop:raise ValueError(f"{sid}: unsupported deposited object")
                    resource=held_resource or f"{sid}_{cid}_stored_{at:.3f}"
                    if track and not held_resource:raise ValueError(f"{sid}: container deposition requires carried object")
                    side=1 if pos[0]<px else -1
                    approach=[px-side*.24,0,pz+.24*s+.38]
                    if not track:origin=approach;pos=approach
                    elif math.dist(pos,approach)>.45:raise ValueError(f"{sid}: chest needs authored approach")
                    handle=[px,py+.50*s,pz+.24*s]
                    op={"type":"open_fixture","at":at,"duration":dur*.32,"target":handle,"facing":side,"resourceId":p["id"],"fixtureLow":True}
                    place=[px,py+.09*s,pz]
                    deposit={"type":"place","at":at+dur*.32,"duration":dur*.36,"resourceId":resource,"prop":prop,"placement":place,"target":[px,py+.12*s,pz],"contained":True,"containerId":p["id"],"fixtureLow":True,"facing":side}
                    close={**op,"at":at+dur*.68,"duration":dur*.32,"closing":True}
                    if p.get("openingActions"):raise ValueError(f"{sid}: chest already has a separate action")
                    p["openingActions"]=[op,close]
                    layout["mechanisms"].append({"id":p["id"],"kind":p["kind"],"position":p["position"],"scale":s,"actorId":cid,"actions":p["openingActions"]})
                    if not held_resource:layout["objects"].append({"id":resource,"kind":prop,"position":place,"initiallyHeld":True})
                    if track and at<track[-1]["at"]+track[-1]["duration"]-.01:raise ValueError(f"{sid}: overlapping container actions")
                    track.extend((op,deposit,close));held_resource=None;held_kind=None
                    continue
                if typ=="place":
                    # The surface, not the actor's old position, owns the final object.
                    surfaces=[(q["spec"]["position"],q["spec"].get("height",.8),q["spec"].get("width",1.6)) for q in layout.get("desks",[])]
                    for p in (authored or {}).get("pieces",[]):
                        if p["kind"] in SPECIAL_SURFACES:
                            w,h,_=SPECIAL_SURFACES[p["kind"]];scale=p.get("scale",1)
                            surfaces.append((p["position"],h*scale,w*scale))
                    if not surfaces:raise ValueError(f"{sid}: deposit lacks supported surface")
                    desired=(float(a["ox"])-.5)*7 if a.get("ox") is not None else pos[0]
                    if len(surfaces)>1 and a.get("ox") is None:raise ValueError(f"{sid}: ambiguous deposit surface")
                    (px,py,pz),h,w=min(surfaces,key=lambda q:abs(q[0][0]-desired))
                    px=max(px-w/2+.17,min(px+w/2-.17,desired))
                    place=[px,py+h,pz+.08]
                    prop=held_kind or {"papers":"paper","paper":"paper","book":"book","envelope":"envelope","briefcase":"briefcase","cup":"cup"}.get(a.get("kind"))
                    if not prop:raise ValueError(f"{sid}: deposit needs a known carried object")
                    resource=held_resource or f"{sid}_{cid}_placed_{at:.3f}"
                    action.update(prop=prop,resourceId=resource,placement=place,target=[place[0],place[1]+.03,place[2]])
                    side=1 if pos[0]<px else -1
                    action["facing"]=side
                    approach=[px-side*.22,0,pz+.62]
                    if not track:origin=approach;pos=approach
                    elif math.dist(pos,approach)>.5:raise ValueError(f"{sid}: deposit needs authored approach")
                    if not held_resource:
                        if track:raise ValueError(f"{sid}: depositing an object not held")
                        layout["objects"].append({"id":resource,"kind":prop,"position":place,"initiallyHeld":True})
                if typ in ("phone","take","write","open_door","sit"):
                    bucket={"phone":"phones","take":"objects","write":"objects","open_door":"doors","sit":"chairs"}[typ]
                    candidates=layout.get(bucket,[])
                    if not candidates:raise ValueError(f"{sid}: {typ} lacks bound {bucket}")
                    bound=min(candidates,key=lambda q:abs((q.get("position") or q["spec"].get("position",q["spec"].get("hinge")))[0]-pos[0]))
                    if bound.get("actorId") not in (None,"",cid):raise ValueError(f"{sid}: shared object already bound")
                    bound["actorId"]=cid
                    action["resourceId"]=bound["id"]
                    if typ=="take":
                        if held_resource:raise ValueError(f"{sid}: pickup requires a free hand")
                        action["prop"]=bound["kind"]
                        held_resource=bound["id"];held_kind=bound["kind"]
                    if typ=="write":action["prop"]="pen"
                    target=bound.get("grip") or bound.get("position") or bound["spec"].get("position",bound["spec"].get("hinge"))
                    if typ=="open_door":
                        # The door state belongs to the bound object, not a
                        # one-shot gesture. Closing requires a sourced cue.
                        cue=st.get("visual_action") or {}
                        closing=bool(cue.get("source_checked") and re.search(r"\b(?:clos(?:ed|ing|es)|shut)\b",str(cue.get("trigger","")),re.I))
                        spec_d=bound["spec"]
                        previous=bound.setdefault("actions",[])
                        if not previous and closing:spec_d["initialOpen"]=True
                        initial=not previous[-1].get("closing",False) if previous else bool(spec_d.get("initialOpen"))
                        action["closing"]=closing
                        action["initialOpen"]=initial
                        previous.append(action)
                        offset=spec_d["width"]-.10
                        target=[target[0]+(0 if initial else offset),spec_d["handleHeight"],target[2]+(offset if initial else 0)]
                    if typ=="phone":target=[target[0],target[1]+.17,target[2]]
                    if typ=="sit":target=[target[0],0,target[2]]
                    action["target"]=target
                    side=1 if pos[0]<target[0] else -1
                    approach=[target[0]-side*.22,0,target[2]+(.54 if typ in ("take","write","phone") else .22)] if typ!="sit" else list(target)
                    action["facing"]=side
                    if not track:origin=approach;pos=approach
                    elif math.dist(pos,approach)>.5:raise ValueError(f"{sid}: {typ} target needs an authored approach")
                if track and at < track[-1]["at"]+track[-1]["duration"]-.01:
                    raise ValueError(f"{sid}: overlapping actions for {cid}")
                track.append(action)
                if typ in ("give","place"):held_resource=None;held_kind=None
                elif typ=="receive":held_resource=action.get("resourceId");held_kind=action.get("prop")
                if action.get("to"):pos=action["to"]
            card={"id":cid,"seed":zlib.crc32(cid.encode())%997,"start":origin,"look":_look(people[cid],list(people).index(cid)),"action":track[0]}
            # Replay even single-action tracks consistently for grip and posture.
            card["track"]=track
            card["expressions"]=kit3d_direction.reactions(card)
            cast.append(card)
        # Pair both halves of each exchange by source cast IDs and time. The
        # receiver inherits the actual object ID and kind, not a second copy.
        by_id={c["id"]:c for c in cast}
        for giver in cast:
            for action in giver.get("track") or [giver["action"]]:
                if action["type"]!="give":continue
                receiver=by_id.get(action.get("partnerId"))
                if receiver is None:raise ValueError(f"{sid}: exchange partner missing")
                mate=next((a for a in receiver.get("track") or [receiver["action"]] if a["type"]=="receive" and abs(a["at"]-action["at"])<.02),None)
                if mate is None:raise ValueError(f"{sid}: exchange receiver cue missing")
                old_id=mate.get("resourceId")
                mate.update(resourceId=action["resourceId"],prop=action["prop"],duration=action["duration"],target=action["target"])
                for later in receiver.get("track") or [receiver["action"]]:
                    if later["at"]>mate["at"] and later.get("resourceId")==old_id:
                        later.update(resourceId=action["resourceId"],prop=action["prop"])
                if authored is not None and not any(o["id"]==action["resourceId"] for o in layout["objects"]):
                    layout["objects"].append({"id":action["resourceId"],"kind":action["prop"],"position":action["target"],"initiallyHeld":True})
        if authored is not None:
            kit3d_paths.choreograph(cast,layout,authored)
        kit3d_people.coordinate(cast)
        for card in cast:
            card["expressions"]=kit3d_direction.reactions(card, cinematic=cinematic, others=cast)
            if fiction:
                # Original fictional performance, not inferred real emotions.
                for act in card.get("track") or [card["action"]]:
                    if act["type"]=="look" and act.get("partnerId"):
                        partner=next((other for other in cast if other["id"]==act["partnerId"]),None)
                        if partner:
                            q=kit3d_paths.actor_position(partner,act["at"])
                            act["target"]=[q[0],q[1]+1.67*partner["look"].get("size",1),q[2]]
                expression=(st.get("fiction_expressions") or {}).get(card["id"])
                if expression in ("neutral","smile","stern","shock","nervous","think"):
                    at=max(0.,float(card["action"]["at"]))
                    card["expression"]=expression if at<.2 else "neutral"
                    card["expressions"]=[{"at":at,"duration":.24,"expression":expression}]
        props={"duration_s":d,"cast":cast}
        if comp=="WoodlandKitPilot":
            props["mode"]="tree" if recipe=="hollow_woodland" and not cast else kind
        else:
            props["set"]=kind
            if authored is not None:
                props["authored"]=authored;props["layout"]=layout
                props["night"]=(st.get("spec") or {}).get("time")=="night"
            if kind=="brick_wall":
                graffiti=next((p for p in (st.get("spec") or {}).get("items",[]) if p.get("type")=="graffiti"),None)
                if not graffiti or not graffiti.get("text"):raise ValueError(f"{sid}: inscription missing")
                props["inscription"]=graffiti["text"]
        sc["_kit3d"]={"composition":comp,"props":props}
        spec=st.get("spec") or {}
        events=events_for_cast(cast,d,comp=="WoodlandKitPilot",floor=(spec.get("floor") or {}).get("style"),weather=spec.get("weather"))
        if "vehicle_pass" in planned:
            cues=[a for a in anim.get("actions",[]) if a.get("type")=="vehicle_pass"]
            if len(cues)!=1 or not authored:raise ValueError(f"{sid}: missing unambiguous transport cue")
            a=cues[0]
            moving=[(p,p["kind"]) for p in authored["pieces"] if p["kind"] in ("train_carriage","city_bus")]
            moving.extend((v,"car_sedan") for v in layout["vehicles"])
            if len(moving)!=1:raise ValueError(f"{sid}: expected one vehicle")
            v,model=moving[0]
            at=max(0.,float(a.get("at",0)));duration=min(float(a.get("dur",2.6)),d-at)
            if duration<.4:raise ValueError(f"{sid}: transport cue too short")
            direction=-1 if a.get("kind")=="left" else 1
            x,y,z=v["position"]
            distance=min(6.,duration*1.8)
            v["travel"]={"at":at,"duration":duration,"to":[x+direction*distance,y,z]}
            if model=="car_sedan":
                if v.get("occupants") and abs(v.get("heading",0)-direction*math.pi/2)>.1:
                    raise ValueError(f"{sid}: boarding and travel headings disagree")
                for o in v.get("occupants",[]):
                    enter=o.get("enter");leave=o.get("exit")
                    if enter and enter["at"]+enter["duration"]>at+.001:
                        raise ValueError(f"{sid}: departure precedes completed boarding")
                    if leave and leave["at"]<at+duration-.001:
                        raise ValueError(f"{sid}: exit precedes vehicle stop")
                v["heading"]=direction*math.pi/2
            elif model=="city_bus":v["heading"]=0 if direction>0 else math.pi
            if model=="train_carriage":
                rails=[p for p in authored["pieces"] if p["kind"]=="rail_tracks"]
                rail={"position":[x+direction*distance/2,0,z],"scale":1,"railLength":max(12.,distance+8.2*v.get("scale",1)+1),"railGauge":1.66*v.get("scale",1)}
                if not rails:authored["pieces"].append({"id":v["id"]+"_rails","kind":"rail_tracks",**rail})
                else:rails[0].update(rail)
                v["position"]=[x,.165,z];v["travel"]["to"]=[x+direction*distance,.165,z]
            events.append({"sound":{"train_carriage":"train_roll","city_bus":"bus_roll","car_sedan":"car_pass"}[model],
                           "at":at,"duration":duration,"gain_db":-18,"pan_from":.25 if direction>0 else .75,"pan_to":.75 if direction>0 else .25})
            events.sort(key=lambda e:e["at"])
        if comp=="KitScene" or comp=="WoodlandKitPilot":
            if "vehicle_pass" in planned:
                camera=kit3d_direction.transit_plan(layout,authored,d,cast)
            elif any(v.get("occupants") for v in layout.get("vehicles",[])):
                camera=kit3d_direction.boarding_plan(layout,d)
            else:
                base=kit3d_direction.plan(cast,layout,authored,d,sc) if cast else kit3d_direction.object_plan(sc,layout,authored,d)
                if comp=="WoodlandKitPilot" and props["mode"]=="discovery" and base:
                    # The cavity is itself a visible subject of the discovery.
                    base=kit3d_direction.discovery_plan(cast,d)
                camera=kit3d_direction.phrase_plan(sc,cast,layout,authored,d,base)
            camera=kit3d_direction.rhythmic_camera(sc,cast,layout,authored,d,camera)
            if cinematic and camera:
                camera=kit3d_direction.cinematic_camera(sc,cast,layout,authored,d,camera)
            if camera:props["camera"]=camera
            if cinematic and comp in ("KitScene","WoodlandKitPilot"):
                props["direction"]=kit3d_direction.cinematic_lens(sc,cast,layout,authored,d,camera or [])
                props["cinematicFear"]=True
                for card in cast:card["cinematicFear"]=True
        # Reuse the actual authored time/weather. Do not imply that it
        # rained, was smoky or dark simply because a story is unsettling.
        spec=st.get("spec") or {}
        weather=spec.get("weather")
        if comp=="KitScene":
            mood={"night":"night","dusk":"dusk","evening":"dusk","day":"day"}.get(spec.get("time"))
            if mood and (not authored or authored.get("exterior") or mood in ("night","dusk")):
                props["lightMood"]=mood
            if authored and recipe=="cinema_interior":
                # A cinema is a lit interior even at night. Keep its seats
                # and performers readable; projector light belongs to the set.
                props["lightMood"]="interior"
                props["practicals"]=[{"position":[0,2.1,-2.65],"color":"#d9e4fa","intensity":4.5,"distance":6.0}]
            if weather=="rain" and authored and authored.get("exterior"):
                props["effects"]=[{"kind":"rain","density":.55,"seed":zlib.crc32(sid.encode())%997}]
                sc.setdefault("animation",{})["bed"]="rain_bed"
            elif weather in ("fog","mist") and authored and authored.get("exterior"):
                props["effects"]=[{"kind":"mist","density":.42,"seed":zlib.crc32(sid.encode())%997}]
                if not props.get("night"):props["lightMood"]="overcast"
        # Ambient depth adds motion without fabricating an event or weather.
        if comp=="KitScene" and not props.get("effects"):
            props["effects"]=[{"kind":"dust","density":.12 if not (authored or {}).get("exterior") else .08,
                               "origin":[0,1.8,-.8],"size":[8,3.4,6],"seed":zlib.crc32(sid.encode())%997}]
        if cinematic and comp=="KitScene" and authored:
            # Match real fixtures in world coordinates; no arbitrary
            # floating light or new historical source of illumination.
            practicals=props.setdefault("practicals",[])
            dark=props.get("lightMood") in ("night","moonlight","dusk")
            for piece in authored.get("pieces",[]):
                model=piece["kind"]
                x,y,z=piece["position"];scale=piece.get("scale",1)
                if model in ("streetlamp","gas_streetlamp") and dark:
                    practicals.append({"position":[x,y+2.86*scale,z],"color":"#ffd5a1",
                                       "intensity":3.2,"distance":4.0,"flicker":model=="gas_streetlamp"})
                elif model=="oil_lantern":
                    practicals.append({"position":[x,y+.39*scale,z],"color":"#ffca88",
                                       "intensity":1.5,"distance":2.6,"flicker":True})
            if not practicals:props.pop("practicals",None)
        if cinematic and comp=="KitScene":
            # A living world is atmospheric, not an invented historical event.
            # Keep rain/mist tied to the authored weather; use subtle dust otherwise.
            for fx in props.get("effects",[]):
                fx["physical"]=True
                if fx["kind"]=="dust":fx["density"]=max(.18,float(fx.get("density",0)))
        # Short editorial accents at actual phrase-driven changes, not
        # arbitrary per-second noises. Physical contact always takes priority.
        for i,e in enumerate(sc.get("narration_choreography",[])):
            at=float(e.get("at",0))
            if e.get("kind")!="prop" or i%3!=0 or not .15<=at<d-.15:continue
            if any(abs(at-float(s["at"]))<.22 for s in events):continue
            if kit3d_direction._prop_geometry(sc,layout,authored,e.get("id")):
                events.append({"sound":"reveal_hit","at":round(at,4),"gain_db":-24,"pan":.5})
        if cinematic:
            # Music accents tied to meaningful camera motion, not syllables.
            keys=props.get("camera",[])
            for previous, current in zip(keys,keys[1:]):
                at=current["f"]/30
                if not .25<at<d-.15 or current["f"]-previous["f"]>18:continue
                shift=math.dist(previous["pos"],current["pos"])
                if shift<.24 or any(abs(at-float(e["at"]))<.35 for e in events):continue
                events.append({"sound":"tension_swell","at":round(max(0,at-.28),4),"gain_db":-27,"pan":.5})
                if len([e for e in events if e.get("sound")=="tension_swell"])>=2:break
        events.sort(key=lambda e:e["at"])
        # Replace the old rig's contact timings with the actual new rig's.
        audio=sc.setdefault("animation",{})
        audio["sfx"]=kit3d_direction.spatialize(events,props.get("camera",[]))
        audio["acoustic_space"]="dry" if comp=="WoodlandKitPilot" or (authored or {}).get("exterior") or kind=="brick_wall" else "wood" if (spec.get("floor") or {}).get("style")=="wood" else "room"
        if audio["acoustic_space"]=="dry":
            audio["bed"]="rain_bed" if spec.get("weather")=="rain" else "wind_bed"
        else:
            audio["bed"]="room_tone"
        audio["kit3d_sound_owned"]=True
        report.append({"scene_id":sid,"composition":comp,"cast":[c["id"] for c in cast],"sound_events":len(events),"camera_keys":len(props.get("camera",[]))})
    return report
