"""Camera and actor blocking for the opening, pursuit and return in SCP-087."""
import math
import bpy
from mathutils import Vector
from character import Explorer, build_presence
from geometry import aim, light
from pov import hand_targets, optical_pose, ramp, walk_position
from timetable import FPS, POV_DOOR_START, entity_lunge, gait_distance
from stair_gait import STANDARD_TRAVEL, progress, travel_for, transfer
from sets import DROP, LANE, LENGTH, STEP_COUNT, TREAD, build_campus, build_stairwell, flight_point, landing_point, shaft_air

PI=math.pi


def ease(t):
    t=min(1,max(0,t))
    return t*t*(3-2*t)


def interval(t,a,b):
    return ease((t-a)/(b-a))


def mix(a,b,t):
    return a+(b-a)*t


def dolly(a,b,t):
    return Vector(a).lerp(Vector(b),t)


def flat_feet(stride=0, lift=0):
    phase=math.sin(stride)
    return [(-.102,phase*.191,max(0,-math.cos(stride))*lift),
            (.102,-phase*.191,max(0,math.cos(stride))*lift)]


def stairs(flight, t, up=False, travel=STANDARD_TRAVEL):
    stride=progress(t,travel)
    index=math.floor(stride)
    phase=stride-index

    def sample(step):
        return Vector(flight_point(flight,(STEP_COUNT-.5-step if up else step+.5)*TREAD))

    previous,following=sample(index),sample(index+1)
    pos=previous.lerp(following,phase)
    pos.z=mix(previous.z,following.z,.64*phase+.36*ease(phase))+transfer(phase,up)*.60
    feet=[]
    for leg in range(2):
        swing=leg!=index%2
        if swing:
            behind=sample(index-1)
            # Clear the riser before advancing the shoe. Downhill stays high
            # until the foot has passed the nosing, then lowers into contact.
            takeoff=interval(phase,0,.44 if up else .24)
            reach=interval(phase,.17,.86)
            settle=interval(phase,.56,1)
            p=behind.lerp(following,reach)
            clearance=max(behind.z,following.z)+(.095 if up else .068)
            p.z=mix(mix(behind.z,clearance,takeoff),following.z,settle)
            tilt=(-.15 if up else -.08)*math.sin(PI*phase)
        else:
            p=previous
            tilt=0
        local_y=(p.y-pos.y)*(1 if (flight%2==1)!=up else -1)
        feet.append((-.105 if leg==0 else .105,local_y,p.z-pos.z,tilt))
    return pos,PI if (flight%2==0)!=up else 0,feet


class Stage:
    def __init__(self,view="cinematic"):
        self.subjective=view=="pov"
        concrete, steel = build_stairwell()
        self.hinge,self.hall_light=build_campus(concrete,steel)
        self.air=shaft_air()
        self.explorer=Explorer()
        self.entity=build_presence()
        self.entity_home=Vector((LANE,LENGTH-.22,-4*DROP+.65))
        self.arch_light=light("Cold reflected light in the service shaft","POINT",(.64,.77,.86),17,(-1.41,1.5,-.5),size=.34)
        self.scene=bpy.context.scene
        data=bpy.data.cameras.new("Cinematography · vertically framed")
        self.camera=bpy.data.objects.new("Native 3D camera",data)
        bpy.context.collection.objects.link(self.camera)
        self.scene.camera=self.camera
        data.sensor_fit="VERTICAL"
        data.sensor_height=27
        data.clip_start=.025
        data.clip_end=55
        data.dof.aperture_fstop=4.5

    def frame(self,name,u,global_frame):
        elapsed=global_frame/FPS
        drift=math.sin(elapsed*4.1)
        shake=drift*.23
        actor=Vector((-.83,-1.44,0))
        heading=PI
        feet=flat_feet()
        pitch=turn=crouch=0
        arm=None
        power=80
        cone=.64
        door=1.57 if self.subjective else -1.59
        visible=False
        self.air.default_value=.021 if self.subjective and name not in {"threshold","equipment","door","hall_comparison","collapse","empty_exit"} else 0
        self.arch_light.data.energy=13
        self.arch_light.location=(-1.40,1.16,-.05)
        cam,dest,lens=((-1.89,-2.67,1.49),(-.78,-.71,1.30),30)
        target=Vector((-LANE,2.35,-1.52))
        self.entity.location=self.entity_home
        self.entity.rotation_euler.z=0

        if name in {"threshold","equipment","door","hall_comparison","collapse","empty_exit"}:
            self.hall_light.data.energy=163
            if name=="threshold":
                door=0; power=0
                actor.y=mix(-2.60,-1.84,u)
                feet=flat_feet(u*11,.065)
                cam=dolly((-1.64,-4.18,1.42),(-1.61,-3.77,1.48),u)
                dest=(-.82,-1.04,1.32); lens=31
            if name=="equipment":
                door=0; power=0
                actor.y=-1.84
                cam=dolly((-.03,-1.07,1.65),(-.16,-.98,1.53),u)
                dest=(-.79,-1.86,1.33); lens=35
                turn=-.23
            if name=="door":
                door=-1.57*interval(u,.12,.56)
                actor.y=mix(-1.84,.19,interval(u,.25,1))
                feet=flat_feet(u*20,.085)
                cam=(-.13,-2.85,1.46); dest=(-.86,-.37,1.27); lens=31; power=0
                if u<.55:
                    arm=(-.285,-.31,1.08)
            if name=="hall_comparison":
                actor.y=-.53
                heading=0
                target=Vector((-.79,-4.6,1.22))
                self.hall_light.data.energy=38
                power=210; cone=.66
                cam=(-.68,-.74,1.56); dest=(-.81,-4.60,1.18); lens=24
            if name in {"collapse","empty_exit"}:
                actor.y=mix(-.14,-1.09,interval(u,0,.65)) if name=="collapse" else -1.09
                heading=0
                progress=interval(u,.14,.76) if name=="collapse" else 1
                crouch=.22*progress
                feet=flat_feet(u*10*(1-progress),.08*(1-progress))
                pitch=-.10*progress
                cam=dolly((-1.76,-3.75,1.08),(-1.69,-3.65,.94),u)
                dest=(-.82,mix(-.92,-1.48,progress),mix(1.03,.51,progress)); lens=27
                power=31*(1-progress)
                if name=="empty_exit":
                    cam=dolly((-.2,-2.50,1.65),(-.19,-2.39,1.64),u)
                    dest=(-.93,.75,.91); lens=31
        else:
            self.hall_light.data.energy=120
            if name=="weak_beam":
                actor=Vector((-LANE,.45,-.08)); target=Vector((-.88,mix(1.1,2.15,u),-1.0))
                cam=(-.72,.60,1.49); dest=(-.84,2.80,-.77); lens=24
                power=79*interval(u,.04,.13); cone=.46
            if name in {"thirteen_steps","deeper_steps","retreat"}:
                fl=0 if name!="deeper_steps" else 2
                if name=="retreat":
                    fl=3
                actor,heading,feet=stairs(fl,u,up=name=="retreat",
                    travel=travel_for(name,self.subjective))
                pitch=.109 if name=="retreat" else .042
                facing=1 if heading==PI else -1
                if self.subjective and name=="retreat":
                    target=actor+Vector((.072,1.73*facing,.51+drift*.059))
                    power=65
                    cone=.57
                else:
                    target=actor+Vector((.11,1.61*facing,-.48+drift*.065))
                toward_axis=1 if actor.x<0 else -1
                cam=actor+Vector((.64*toward_axis,-1.30*facing,1.64))
                dest=actor+Vector((.05*toward_axis,.32*facing,.84))
                lens=23 if name=="retreat" else 22
                shake*=2 if name=="retreat" else 1
                self.arch_light.location=actor+Vector((.49*toward_axis,-.61*facing,2.12))
                self.arch_light.data.energy=19
            if name=="switchback":
                actor=Vector(landing_point(0,u))
                heading=PI*(1-u)
                feet=flat_feet(u*19,.085)
                target=actor+Vector((math.sin(heading)*1.6,-math.cos(heading)*1.6,.03))
                cam=(.02,3.79,1.62); dest=(.06,4.40,-2.20); lens=27
                self.arch_light.location=(-.79,4.37,-.82)
                self.arch_light.data.energy=43
            if name in {"same_cry","search","reveal","still_face","reaction","lunge","silence","turn_to_run"}:
                actor=Vector(flight_point(3,.84))
                actor.z-=.07
                heading=0
                target=self.entity_home+Vector((0,0,.03))
                # The face is below the explorer, above the lower landing.
                self.entity.location=Vector((.86,.53,-4*DROP+1.39))
                self.entity.rotation_euler.z=PI
                if name=="same_cry":
                    target=actor+Vector((.14,-2.60,-.65))
                    cam=actor+Vector((.17,-.15,1.58)); dest=target; lens=30
                else:
                    visible=name in {"reveal","still_face","reaction","lunge"}
                    target=self.entity.location.copy()
                    if name=="search":
                        target.x+=mix(-1.12,-.36,u)
                    if name=="reveal":
                        target.x+=mix(-.52,0,interval(u,0,.59))
                        lens=41
                    if name=="still_face":
                        cam=dolly((.70,2.47,-7.08),(.71,2.27,-7.25),u)
                        dest=self.entity.location; lens=63
                    elif name=="reaction":
                        cam=actor+Vector((-.44,-.75,1.59))
                        dest=actor+Vector((-.027,-.005,1.62)); lens=45
                        turn=.12
                    elif name=="lunge":
                        jump=entity_lunge(u)
                        self.entity.location.y+=.53*jump
                        self.entity.location.z+=.33*jump
                        target=self.entity.location+Vector((jump*.50,0,jump*.12))
                        cam=Vector((.76,2.29+.08*jump,-7.24+.15*jump))
                        dest=self.entity.location+Vector((jump*.16,0,0))
                        lens=62; shake*=2
                    elif name=="silence":
                        actor=Vector(flight_point(0,.40))
                        heading=0
                        target=Vector((-LANE,2.22,-1.32))
                        cam=(-.72,.82,1.48); dest=target; lens=28
                    else:
                        cam=actor+Vector((.095,-.071,1.51))
                        dest=self.entity.location
                        lens=30 if name=="search" else lens
                    if name=="reaction":
                        self.arch_light.location=actor+Vector((-.49,-.48,1.86))
                        self.arch_light.data.energy=19
                if name=="turn_to_run":
                    heading=PI*ramp(u,.14,.90)
                    forward=Vector((math.sin(heading),-math.cos(heading),0))
                    target=actor+forward*1.42+Vector((0,0,.48))
                    feet=flat_feet(u*math.pi,.045)
                    shake*=1.6
                    power=96
                if name=="reveal":
                    power=133
                elif name in {"still_face","lunge"}:
                    # Actual narrow bounce at the end of the lamp's throw.
                    power=153
                    cone=.47

        if self.subjective:
            # The beam leads the reveal, weakens during the recoil, then
            # comes back on the treads rather than lighting the whole shaft.
            self.explorer.spot.data.color=(.77,.88,.83)
            if name=="threshold":
                voltage=ramp(u,.39,.47)*(1-ramp(u,.48,.67))
                self.hall_light.data.energy*=1-.32*voltage
            elif name=="search":
                power=44+26*ramp(u,.28,.82)
                cone=.51
            elif name=="reveal":
                power=82+35*ramp(u,.22,.72)
                cone=.46
            elif name=="still_face":
                power=104
                cone=.43
                target.x+=.029*math.sin(2.4*elapsed)
            elif name=="reaction":
                power=62
                cone=.48
            elif name=="lunge":
                power=127*(1-.67*ramp(u,.43,.82))
                cone=.45

        overrides=None
        camcorder_visible=True
        fall=0
        if name in {"collapse","empty_exit"}:
            fall=interval(u,.14,.77) if name=="collapse" else 1
        if self.subjective:
            position=walk_position(name,u)
            if position is not None:
                actor=Vector(position)
            if name=="door":
                door=1.57*ramp(u,POV_DOOR_START,.62)
                feet=flat_feet(gait_distance(u)*math.tau*3,.06)
            if name=="threshold":
                feet=flat_feet(gait_distance(u)*math.tau*3,.065)
            if name=="switchback":
                feet=flat_feet(gait_distance(u)*math.tau*2,.06)
            if name=="silence":
                heading=PI
            if name=="empty_exit":
                # The observer has fallen facing the university corridor.
                # Keep the lens just beyond the ear as the head turns toward the stairs.
                target=Vector((-.89,.84,.68))
            self.hinge.rotation_euler.z=door
            overrides,camcorder_visible=hand_targets(name,u,global_frame,heading,actor,self.hinge,fall)
        self.hinge.rotation_euler.z=door
        fear=interval(u,.2,.8) if name in {"reaction","collapse"} else 0
        blink=max(0,1-abs(global_frame%101-50)/3)
        self.explorer.pose(actor,heading,feet,pitch=pitch,turn=turn,shake=shake,crouch=crouch,
                           arm=arm,blink=blink,fear=fear,hand_overrides=overrides,
                           brace=fall if self.subjective else 0)
        if name in {"collapse","empty_exit"}:
            self.explorer.root.rotation_euler.x=1.69*fall
            self.explorer.root.location.z=.18*fall
        self.explorer.visibility(self.subjective,camcorder_visible)
        self.explorer.beam(target,power,cone)
        for piece in self.entity.children:
            piece.hide_render=not visible
        roll=0
        if self.subjective:
            cam,dest,lens,roll=optical_pose(name,u,global_frame,self.explorer,target,fall)
        self.camera.location=cam
        self.camera.data.lens=lens
        self.camera.data.dof.use_dof=(not self.subjective and name in {"equipment","still_face","reaction","lunge"})
        self.camera.data.dof.focus_distance=max(.30,(Vector(dest)-Vector(cam)).length)
        aim(self.camera,dest)
        if roll:
            self.camera.rotation_euler.rotate_axis("Z",roll)
