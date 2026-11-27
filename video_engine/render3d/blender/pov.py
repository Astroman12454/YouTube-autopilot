"""Subjective staging for the existing native episode. Metres, seconds and radians."""
import math
from mathutils import Quaternion, Vector

from timetable import FPS, gait_distance
from stair_gait import STAIR_SHOTS, head_response, progress, travel_for

FLOOR_CONTACT = (-1.09,-2.66,.044)
WALKING = {"threshold", "door", "thirteen_steps", "switchback", "deeper_steps", "retreat"}


def clamp(v, lo=0, hi=1):
    return max(lo, min(hi, v))


def ramp(u, a, b):
    t=clamp((u-a)/(b-a))
    return t*t*(3-2*t)


def walk_position(name, u):
    if name=="threshold":
        return -.84, -2.64+1.39*gait_distance(u), 0
    if name=="door":
        approach=ramp(u,0,.24)
        passage=ramp(u,.55,1)
        return -.84+.13*ramp(u,.30,.62)-.14*passage, -1.25+.45*approach+1.04*passage, 0
    if name=="equipment":
        return -.84,-1.25,0
    return None


def hand_targets(name,u,frame,heading,actor,hinge,fall):
    """Reach for the real lever in actor space. The lamp stays in the other hand."""
    left=Vector((-.195,-.36,1.18))
    right=Vector((.168,-.43,1.23))
    if name in STAIR_SHOTS:
        gait_phase=progress(u,travel_for(name,True))*math.tau
    elif name in WALKING:
        gait_phase=gait_distance(u)*math.tau*4
    else:
        gait_phase=frame/FPS*3.2
    left.z+=.012*math.sin(gait_phase)
    right.z+=.013*math.sin(gait_phase+.4)
    camcorder_visible=name in {"equipment","threshold"}
    if name=="equipment":
        inspect=ramp(u,0,.23)*(1-ramp(u,.65,1))
        left=left.lerp(Vector((-.115,-.46,1.42)),inspect)
        right=right.lerp(Vector((.154,-.42,1.32)),inspect)
    if name=="weak_beam":
        right.z+=.17*ramp(u,.06,.22)
    if name=="door":
        grip=ramp(u,.08,.28)*(1-ramp(u,.34,.46))
        lever=hinge.location+Quaternion((0,0,1),hinge.rotation_euler.z)@Vector((.94,-.142,1.06))
        local=Quaternion((0,0,1),-heading)@(lever-actor)
        left=left.lerp(local,grip)
        right.y*=.64
        right.z-=.18
    if name=="turn_to_run":
        right.y+=.08*math.sin(math.pi*u)
        right.z+=.07*math.sin(math.pi*u)
    if name in {"reaction","lunge"}:
        recoil=ramp(u,.29,.50)*(1-.8*ramp(u,.58,1)) if name=="lunge" else ramp(u,0,.24)*(1-ramp(u,.45,1))
        right.z+=.11*recoil
        right.y+=.14*recoil
        left.y-=.10*recoil
        left.z+=.16*recoil
    if name in {"collapse","empty_exit"}:
        # Brace with the off hand. The carried beam drops with the other arm.
        left.y-=.11*fall
        left.z-=.37*fall
        impact=ramp(u,.53,.67) if name=="collapse" else 1
        if impact:
            orientation=Quaternion((0,0,1),heading)@Quaternion((1,0,0),1.69*fall)
            ground=Vector(FLOOR_CONTACT)
            root=actor+Vector((0,0,.18*fall))
            left=left.lerp(orientation.inverted()@(ground-root),impact)
        right.z-=.31*fall
    return {-1:left,1:right},camcorder_visible


def optical_pose(name,u,frame,explorer,focus,fall):
    """Resolve a head-mounted viewpoint, with gaze leading body motion."""
    root=explorer.root.matrix_world
    eye=explorer.head.matrix_world@Vector((0,-.090,.032))
    forward=(root.to_3x3()@Vector((0,-1,0))).normalized()
    t=frame/FPS
    walking=name in WALKING
    stride=gait_distance(u)*math.tau*5
    envelope=ramp(u,0,.13)*(1-ramp(u,.88,1)) if walking else 0
    breathing=.004*math.sin(t*2.7)
    lateral=.010*math.sin(stride*.5)*envelope
    fore=0.
    vertical=.008*math.sin(stride)*envelope
    roll=.007*math.sin(stride*.5)*envelope
    if name in STAIR_SHOTS:
        lateral,fore,vertical,roll=head_response(name,u)
    eye+=root.to_3x3()@Vector((lateral,-fore,breathing+vertical))
    dest=eye+forward*2.5
    dest.z-=.70
    lens=21
    if name in STAIR_SHOTS:
        # Eyes pick up the next few treads, then lead the head into the landing.
        arriving=ramp(u,.63,.98)
        climb=name=="retreat"
        distance=(2.10 if climb else 1.18)+.62*arriving
        drop=(.46 if climb else 1.98)-(.40*arriving)
        dest=eye+forward*distance+Vector((0,0,-drop-vertical*.42))
        lens=18.5 if climb else 19.5
    if name in {"threshold","door"}:
        dest=Vector((-.88,.24,1.46))
        if name=="door":
            dest=dest.lerp(Vector((-.51,-.31,1.11)),.69*ramp(u,.04,.25)*(1-ramp(u,.46,.76)))
    elif name=="equipment":
        dest=eye+forward*1.4+Vector((0,0,-.99*ramp(u,0,.23)*(1-ramp(u,.69,1))))
        lens=19
    elif name in {"weak_beam","hall_comparison","same_cry","search","reveal","still_face","reaction","lunge","silence"}:
        dest=Vector(focus)
        if name=="weak_beam":
            dest.z+=.24
        if name=="same_cry":
            dest.x+=.25*math.sin(math.pi*u)
        if name=="reaction":
            # The listener looks off the face for a moment, then returns.
            dest.x+=.39*math.sin(math.pi*u)**2
            dest.z+=.14*math.sin(math.pi*u)**2
        if name=="lunge":
            response=ramp(u,.30,.51)
            eye-=forward*.14*response
            eye.z+=.055*response
            dest.z+=.12*response
            roll+=.055*response
    elif name=="turn_to_run":
        dest=Vector(focus)
        roll=.045*math.sin(math.pi*u)
    elif name=="switchback":
        # See around the retaining wall before committing the body to the new flight.
        look_ahead=.17*(1-u)
        look=Quaternion((0,0,1),-look_ahead)@forward
        dest=eye+look*1.33+Vector((0,0,-.55))
        lens=19
    elif name in {"collapse","empty_exit"}:
        ground=Vector(FLOOR_CONTACT)+Vector((.045,-.028,.035))
        stair=Vector((-.89,.64,.52))
        eye.z=max(.19,eye.z)
        if name=="collapse":
            dest=(eye+forward*1.2).lerp(ground,fall)
            roll=.16*fall
        else:
            # The post-fall look is from the same body, beside the floor.
            dest=ground.lerp(stair,ramp(u,.02,.60))
            roll=.16
    # The direction can be almost vertical during the fall. Avoid a singular camera roll.
    if (dest-eye).length<.08:
        dest=eye+forward*.08
    return eye,dest,lens,roll
