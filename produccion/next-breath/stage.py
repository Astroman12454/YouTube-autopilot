"""Original ORYNAX dubbing booth, rendered by the native raster."""
import argparse
import json
import math
from pathlib import Path
import subprocess
import sys
from types import SimpleNamespace

import bpy
from mathutils import Vector

HERE=Path(__file__).resolve().parent
sys.path[:0]=[str(HERE),str(HERE.parents[1]/"video_engine/render3d/blender")]
from cobertura import COVERAGE
from contact_arm import ContactArm
from geometry import aim, attach, block, ellipsoid, empty, light, loft, material, mesh, tube
from second_passenger import glyphs


def ease(value):
    t=min(1.,max(0.,value))
    return t*t*(3-2*t)


def part(method,name,*args,parent=None,**kwargs):
    obj=method(name,*args,**kwargs)
    return attach(obj,parent) if parent else obj


def box(name,at,size,mat,parent=None,edge=.007):
    return part(block,name,at,size,mat,bevel=edge,parent=parent)


def pipe(name,coords,radius,mat,parent=None):
    return part(tube,name,coords,radius,mat,parent=parent)


def ball(name,at,size,mat,parent=None):
    return part(ellipsoid,name,at,size,mat,parent=parent)


def label(text,at,size,mat,parent=None,flat=False):
    obj=glyphs(text,text,at,mat,size,parent)
    if flat:
        obj.rotation_euler.x=0.
    return obj


def show(parent,visible):
    for obj in parent.children_recursive:
        if obj.type in ("MESH","CURVE"):
            obj.hide_render=not visible


def profile(name,rings,mat,**options):
    obj=loft(name,[(z,rx,ry,y) for z,x,y,rx,ry in rings],mat,**options)
    sides=options.get("sides",24)
    for vertex in obj.data.vertices:
        vertex.co.x+=rings[vertex.index//sides][1]
    return obj


class Booth:
    raster_interior=True
    raster_hall_mask=0.
    raster_exposure=1.09
    found_footage=True

    def __init__(self):
        bpy.ops.object.select_all(action="SELECT")
        bpy.ops.object.delete()
        camera=bpy.data.cameras.new("Recording engineer eyeline")
        camera.sensor_fit="VERTICAL"
        self.camera=bpy.data.objects.new("Booth POV",camera)
        bpy.context.collection.objects.link(self.camera)
        bpy.context.scene.camera=self.camera
        self.air=SimpleNamespace(default_value=.12)
        self.assets={}
        self.cues=json.loads((HERE/"respiracion.json").read_text())
        self.materials()
        self.room()
        self.props()
        self.lights()
        fixtures=empty("Frame-synchronized practical fixtures")
        for fixture in (*self.meter,self.practical,self.hint,self.talk_led,self.input_led,
                        self.return_led,self.off_led,self.rec_led):
            attach(fixture,fixtures)

    def materials(self):
        def mat(name,color,rough=.7,metal=0.,finish="fabric",emit=0.):
            return material(name,color,roughness=rough,metallic=metal,texture=(5,136,.006),finish=finish,emission=emit)
        self.ash=mat("Faded ash veneer",(.39,.248,.139),finish="metal")
        self.green=mat("Woven petrol acoustic panel",(.109,.201,.194))
        self.dark=mat("Sound-damping felt",(.036,.054,.058))
        self.trim=mat("Anodized black frame",(.080,.111,.117),.42,.34,"metal")
        self.steel=mat("Brushed instrument steel",(.39,.46,.49),.43,.57,"metal")
        self.floor=mat("Dull studio flooring",(.171,.146,.119),.64,finish="concrete")
        self.paper=mat("Off-white legends",(.64,.74,.66),finish="uniform",emit=.46)
        self.diode=mat("LED when dark",(.105,.18,.159),finish="uniform")
        self.amber=mat("Warm practical and amber meter peaks",(.74,.45,.116),finish="lamp",emit=1.12)
        self.red=mat("Recorder red",(.83,.049,.021),finish="lamp",emit=1.2)
        self.lime=mat("Green phosphor",(.25,.79,.42),finish="lamp",emit=.94)
        self.skin=mat("Lightly lit bare skin",(.46,.29,.198),.55,finish="concrete")
        self.sleeve=mat("Blue charcoal cotton",(.078,.132,.183))
        self.ghost=mat("Figure in worn dark coat",(.024,.043,.046))
        self.mist=mat("Condensate in grazing light",(.19,.28,.272),.8,finish="uniform",emit=.12)

    def room(self):
        box("Floor", (0,.87,-.08),(4.30,7.59,.16),self.floor)
        box("Ceiling", (0,.87,2.68),(4.30,7.59,.14),self.dark)
        box("Rear acoustic wall",(0,4.59,1.31),(4.30,.19,2.62),self.green)
        box("Wall behind operator",(0,-2.85,1.31),(4.30,.16,2.62),self.dark)
        for side in (-1,1):
            box("Acoustic wall",(side*2.15,.87,1.31),(.16,7.59,2.62),self.green)
            for i in range(9):
                box("Framed acoustic absorber",(side*2.041,-2.46+i*.80,1.53),(.11,.66,1.67),self.dark,edge=.024)
            box("Skirting",(side*2.05,.87,.10),(.036,7.42,.15),self.ash)
        box("Partition below control glass",(0,.79,.46),(4.22,.19,.92),self.green)
        box("Partition above control glass",(0,.79,2.38),(4.22,.19,.50),self.green)
        for x in (-1.71,1.71):
            box("Partition pillar",(x,.79,1.55),(.8,.19,1.92),self.green)
        for z in (.96,2.13):
            box("Deep double-glazing frame",(0,.735,z),(2.72,.23,.095),self.trim)
            box("Interior steel glazing rail",(0,.60,z+.027),(2.62,.023,.014),self.steel)
        for x in (-1.31,1.31):
            box("Vertical frame",(x,.73,1.55),(.091,.24,1.16),self.trim)
        box("Booth door behind operator",(-1.75,-1.62,1.10),(.111,1.12,2.15),self.ash)
        box("Door threshold",(-1.70,-1.62,.025),(.20,1.12,.036),self.steel)
        box("Door pull",(-1.658,-1.24,1.08),(.092,.16,.039),self.trim)
        for i in range(10):
            box("Control room wood diffuser",(1.40-.30*i,4.43,1.63),(.080,.169,1.62),self.ash)
        box("Control desk",(0,3.54,.91),(2.49,.62,.113),self.ash)
        box("Control dark display",(0,3.80,1.30),(.94,.096,.48),self.trim)
        box("Control monitor green cursor",(-.225,3.743,1.32),(.11,.009,.009),self.diode)
        for x in (-.81,.81):
            box("Control radio",(x,3.55,1.13),(.31,.28,.31),self.dark)
        for x in (-.075,.355):
            for y in (2.02,2.45):
                pipe("Stool legs",[(.14+(x-.14)*.76,2.24+(y-2.24)*.76,.64),(x,y,.03)],.023,self.trim)
        ball("Empty stool, black vinyl",(.14,2.24,.66),(.266,.244,.065),self.dark)
        box("Stool contrast seam",(.14,2.02,.653),(.258,.013,.021),self.steel)
        box("Control practical housing",(.89,2.91,2.45),(.45,.32,.11),self.trim)
        self.practical=box("Control fluorescent diffuser",(.89,2.91,2.39),(.42,.29,.032),self.lime)
        box("Booth reading light shade",(-.69,-.19,2.34),(.65,.35,.08),self.trim)
        box("Warm fluorescent tube",(-.69,-.19,2.293),(.56,.20,.020),self.amber)
        box("Slate board",(-.94,.595,1.912),(.51,.033,.17),self.trim)
        label("TAKE 6",(-.94,.574,1.92),.064,self.paper)
        label("STUDIO B",(.74,.590,2.04),.028,self.paper)
        self.assets.update(room=True,door=True,glass=True,stool=True,practical=True,take=True)

    def props(self):
        box("Recording table",(-.04,-.68,.997),(2.48,1.20,.064),self.ash)
        for x in (-1.14,1.06):
            box("Desk side supports",(x,-.68,.48),(.061,1.05,.96),self.trim)
        box("Leather wrist mat",(-.42,-.95,1.032),(.71,.46,.009),self.dark,edge=.002)
        self.mic()
        self.console()
        self.phones=empty("Headphones")
        for side in (-1,1):
            x=side*.095
            ball("Ear cushion",(x,0,.043),(.022,.050,.060),self.dark,self.phones)
            ball("Ear shell",(x+side*.022,0,.043),(.022,.054,.066),self.trim,self.phones)
            pipe("Yoke",[(x+side*.022,0,.081),(x+side*.036,0,.130),(x+side*.019,0,.185)],.009,self.steel,self.phones)
        band=[(.115*math.cos(step*math.pi/24),0,.105+.137*math.sin(step*math.pi/24)) for step in range(25)]
        pipe("Spring steel headband",band,.014,self.trim,self.phones)
        pipe("Fabric headband liner",[(x,y,z-.013) for x,y,z in band[4:-4]],.014,self.dark,self.phones)
        pipe("Headphone cord",[(-.119,0,.041),(-.135,-.035,.007),(-.16,-.095,.01),(-.21,-.152,.004)],.0046,self.dark,self.phones)
        self.hand=ContactArm("Operator",self.sleeve,self.dark,self.skin,upper_extension=.38)
        self.fog=empty("Condensation across the outer pane")
        for i in range(16):
            angle=i*2.39996
            r=.013+.010*i
            x=math.cos(angle)*r
            z=math.sin(angle)*r*.49
            ball("Trace of fog",(x,0,z),(.040+.010*((i*3)%4),.002,.023+.008*(i%4)),self.mist,self.fog)
        self.hint=ball("An early breath on the outer pane",(-.21,.734,1.65),(.048,.002,.025),self.mist)
        self.figure=empty("Unlit shoulder and hanging hair")
        part(profile,"Contiguous figure in hanging coat",[
            (-.63,0,0,.32,.13),(-.20,-.013,0,.33,.15),
            (.11,0,0,.38,.16),(.25,.04,0,.28,.132),
            (.32,.082,0,.143,.102),(.48,.079,0,.089,.092),
            (.62,.093,.008,.121,.106),(.73,.112,.010,.087,.08),
        ],self.ghost,parent=self.figure,sides=18)
        for i in range(5):
            pipe("Dark hanging fabric and hair",[(.107+i*.021,-.08,.683),(.14+i*.018,-.102,.421),(.14+i*.024,-.092,.27-i*.025)],.010,self.ghost,self.figure)
        self.assets.update(desk=True,headphones=True,hand=True,reflection=True,presence=True,
                           condensation=True,choice_overlay=True)

    def mic(self):
        x,y=-.52,-.19
        ball("Weighted mic base",(x,y,1.065),(.132,.126,.037),self.trim)
        pipe("Mic stand",[(x,y,1.08),(x,y,1.49)],.018,self.steel)
        part(profile,"Rounded microphone cage",[(1.280,x,y,.048,.045),(1.32,x,y,.064,.06),
                   (1.51,x,y,.064,.06),(1.56,x,y,.040,.034),(1.57,x,y,.008,.008)],
             self.steel,sides=24)
        for i in range(11):
            a=math.pi+i*math.pi/10
            px,py=x+.065*math.cos(a),y+.061*math.sin(a)
            pipe("Grille seam",[(px,py,1.317),(px,py,1.518)],.0035,self.dark)
        for z in (1.328,1.36,1.391,1.422,1.453,1.484,1.514):
            pipe("Woven mic grille",[(x+.066*math.cos(math.pi+i*math.pi/15),
                                      y+.062*math.sin(math.pi+i*math.pi/15),z) for i in range(16)],.0024,self.dark)
        ball("Pop filter frame",(x-.027,y-.23,1.442),(.112,.014,.113),self.trim)
        ball("Pop filter mesh",(x-.027,y-.247,1.442),(.102,.005,.102),self.dark)
        pipe("Filter flexible arm",[(x-.13,y-.216,1.42),(x-.18,y-.175,1.24),(x-.11,y-.09,1.109),(x,y,1.11)],.009,self.trim)
        ball("XLR jack",(x,y-.061,1.244),(.042,.035,.038),self.trim)
        self.plug=empty("Detachable XLR and strain relief")
        ball("Plug body",(0,-.021,0),(.032,.036,.030),self.steel,self.plug)
        for dx,dz in ((0,.009),(.010,-.006),(-.010,-.006)):
            pipe("XLR metal pin",[(dx,.003,dz),(dx,.025,dz)],.003,self.amber,self.plug)
        pipe("XLR cord",[(0,-.043,0),(0,-.082,-.011),(-.036,-.147,-.147),(-.16,-.225,-.207)],.007,self.dark,self.plug)
        self.assets.update(mic=True,socket=True,plug=True)

    def console(self):
        box("Level module enclosure",(.252,-.377,1.185),(.77,.18,.306),self.trim)
        box("Worn meter face",(.252,-.472,1.188),(.725,.015,.278),self.dark)
        label("LEVEL",(.040,-.485,1.288),.034,self.paper)
        self.meter=[]
        for i in range(11):
            x=-.041+.046*i
            box("Unlit segment",(x,-.484,1.236),(.033,.011,.036),self.diode,edge=.0016)
            self.meter.append(box("Active segment",(x,-.491,1.236),(.030,.009,.031),
                                  self.lime if i<7 else self.amber if i<9 else self.red,edge=.0016))
        label("INPUT",(.021,-.485,1.164),.030,self.paper)
        label("RETURN",(.229,-.485,1.164),.031,self.paper)
        label("REC",(.435,-.485,1.164),.030,self.paper)
        box("Dark input indicator",(.023,-.490,1.121),(.052,.012,.023),self.diode)
        self.input_led=box("Input present",(.023,-.494,1.121),(.052,.015,.023),self.lime)
        self.return_led=box("Return active",(.228,-.494,1.121),(.051,.015,.023),self.amber)
        self.off_led=box("Return off",(.228,-.494,1.121),(.051,.015,.023),self.red)
        self.rec_led=box("Recording",(.436,-.494,1.121),(.053,.015,.023),self.red)
        box("Talkback speaker",(.83,-.358,1.285),(.27,.11,.25),self.trim)
        for i in range(7):
            box("Slotted aluminum talkback grille",(.83,-.417,1.225+i*.019),(.209,.012,.007),self.steel)
        label("TALKBACK",(.83,-.427,1.39),.030,self.paper)
        self.talk_led=box("Talkback pilot",(.827,-.428,1.175),(.044,.014,.016),self.amber)
        box("Tape machine",(.386,-.70,1.061),(.746,.54,.055),self.trim)
        self.reels=[]
        for x in (.184,.586):
            reel=empty("Open reel")
            reel.location=(x,-.624,1.105)
            ball("Reel flange",(0,0,0),(.133,.133,.010),self.steel,reel)
            ball("Tape pack",(0,0,.012),(.087,.087,.013),self.dark,reel)
            for j in range(3):
                angle=j*math.tau/3
                spoke=box("Brushed metal spoke",(.055*math.cos(angle),.055*math.sin(angle),.026),
                          (.124,.033,.013),self.steel,reel)
                spoke.rotation_euler.z=angle
            ball("Reel spindle",(0,0,.034),(.026,.026,.015),self.trim,reel)
            self.reels.append(reel)
        pipe("Tape passing over head",[(.126,-.740,1.125),(.28,-.783,1.111),(.487,-.783,1.111),(.645,-.735,1.125)],.006,self.dark)
        label("RETURN",(.349,-.895,1.095),.027,self.paper,flat=True)
        self.toggle=empty("Return toggle")
        self.toggle.location=(.349,-.925,1.100)
        pipe("Toggle lever",[(0,0,0),(0,0,.026),(0,0,.05)],.010,self.steel,self.toggle)
        box("Toggle bed",(.349,-.925,1.098),(.083,.067,.012),self.dark)
        box("Red erase key",(.534,-.877,1.109),(.111,.081,.027),self.red)
        label("ERASE",(.535,-.878,1.125),.024,self.paper,flat=True)
        box("Transport key",(.680,-.877,1.109),(.101,.081,.027),self.trim)
        label("REC",(.680,-.878,1.125),.023,self.paper,flat=True)
        self.assets.update(meter=True,signal=True,switch=True,controls=True,reels=True,talkback=True)

    def lights(self):
        warm=light("Practical above the recording desk","SPOT",(.97,.68,.39),39,(-.69,-.28,2.28),target=(-.25,-.72,1.12))
        cool=light("Weak studio bounce","POINT",(.36,.67,.67),22,(1.05,-.30,1.92))
        back=light("Control ceiling practical","SPOT",(.39,.76,.72),50,(.89,2.91,2.37),target=(.13,2.17,.55))
        rim=light("Reflection at glass","SPOT",(.44,.67,.70),27,(-1.17,.42,2.16),target=(.40,-.35,1.50))
        pov=light("Incident spill","SPOT",(.67,.78,.70),10,(0,-1.5,1.90),target=(0,-.39,1.10))
        for lamp in (warm,back,rim,pov):
            lamp.data.spot_size=1.62
        self.raster_lights=[warm,cool,back,rim,pov]

    def level(self,role,frame):
        cue=self.cues.get(role)
        if cue and 0<=frame-cue["frame"]<len(cue["levels"]):
            return cue["levels"][frame-cue["frame"]]
        return 0.

    def pose(self,role,frame,start):
        n=(frame-start)/30
        t=frame/30
        eye,target,lens,delta,_=COVERAGE[role]
        travel=.40*ease(n/.52)+.60*ease(n/2.6)
        startle=ease((n-.65)/.28) if role=="close_presence" else 0.
        turn=ease((n-.42)/.60) if role=="ear" else 0.
        drift=.003 if role=="held_breath" else .011
        wobble=(.008*math.sin(t*7)-.16*startle,.006*math.cos(t*7.7),
                drift*math.sin(t*5)-.085*startle)
        self.camera.location=tuple(a+d*travel+w for a,d,w in zip(eye,delta,wobble))
        aim(self.camera,(target[0]+.10*startle+.64*turn+.009*math.sin(n*4),target[1],target[2]+.012*math.sin(n*4.2)))
        self.camera.rotation_euler.rotate_axis("Z",.012*math.sin(t*5)-.14*startle)
        self.camera.data.lens=lens
        self.tape_frame=float(frame)
        self.tape=(.14*startle,.13 if role=="close_presence" and 21<=frame-start<=23 else 0.,
                   1. if role=="choice" else 0.,.94)
        self.raster_lamp_output=.94+.055*math.sin(t*2.7)+.018*math.sin(t*15)
        warm,cool,back,rim,pov=self.raster_lights
        pov.location=self.camera.location+Vector((-.20,-.09,.21))
        aim(pov,target)
        pov.data.energy=17 if role in {"opening_meter","held_breath","unplug","held_meter","dead_input_meter"} else 12
        if role=="close_presence":
            pov.data.energy=5
        warm.data.energy=(38+4*math.sin(t*4))*(1-.62*startle)
        back.data.energy=39+11*math.sin(t*10) if role=="glass" else 54+4*math.sin(t*4)
        rim.data.energy=49 if role in {"reflection","close_presence"} else 23 if role=="ear" else 13
        self.practical.hide_render=role=="glass" and math.sin(n*19)<-.67
        level=self.level(role,frame)
        if role=="opening_meter" and n<.3:
            level=max(level,.55-.36*ease(n/.3))
        for i,led in enumerate(self.meter):
            led.hide_render=11*level<i+.38
        self.talk_led.hide_render=role!="talkback" or math.sin(n*38)+.58*math.sin(n*71)<-.49
        self.input_led.hide_render=frame>=806
        self.return_led.hide_render=frame>=475
        self.off_led.hide_render=frame<475
        self.rec_led.hide_render=False
        self.toggle.rotation_euler.x=-.43+.94*ease((frame-469)/8)
        for i,reel in enumerate(self.reels):
            reel.rotation_euler.z=t*(2.68+i*.46)
        self.phones.location=(-.70,-.864,1.068)
        self.phones.rotation_euler=(.90,0,-.12)
        self.plug.location=(-.52,-.253,1.244) if frame<825 else (-.72,-.55,1.062)
        self.plug.rotation_euler=(0,0,0)
        self.fog.location=(.04,.735,1.699)
        fog_size=(.11+.53*ease((n-.18)/.69)+level*.31) if role=="condensation" else .58
        self.fog.scale=(fog_size,1.,fog_size*.90)
        show(self.fog,role in {"condensation","empty_control","reflection"})
        self.hint.hide_render=role!="booth" or n<.48
        if role=="ear":
            aim(self.camera,(-1.68+.98*turn,-1.38+2.10*turn,1.15+.47*turn))
        self.figure.location=(.47,.790,1.78)
        self.figure.rotation_euler=(.09,-.24+.03*math.sin(n*3),-.22)
        show(self.figure,role in {"reflection","close_presence"})
        if role=="close_presence":
            approach=ease((n-.40)/.40)
            self.figure.location=(.76-.35*approach,-.08-.32*approach,1.51)
            self.figure.rotation_euler=(.06,-.18,.34-.30*approach)
        self.place_hand(role,n)

    def place_hand(self,role,n):
        self.hand.visible(role in {"headphones","held_breath","cut_return","headphones_down","unplug","armed_rec","erase_controls"})
        if role in {"headphones","headphones_down"}:
            lifting=role=="headphones"
            reach=ease((n-.03)/.62)
            move=ease((n-.70)/.93)
            height=.19*(move if lifting else (1-move))
            self.phones.location.z+=height
            self.phones.location.y-=.11*height
            release=ease((n-1.72)/.39) if not lifting else 1-reach
            grip=Vector(self.phones.location)+self.phones.rotation_euler.to_matrix()@Vector((.008,0,.231))
            self.hand.root.location=grip+Vector((.021+.075*release,-.085-.10*release,.039+.095*release))
            self.hand.root.rotation_euler=(-.12,.15,.15)
            self.hand.pose(grip=.12+.54*(1-release),wrist=-.05,forearm=(.075,.045),thumb=.77-.48*release)
        elif role=="held_breath":
            tense=ease((n-.52)/.67)
            self.hand.root.location=(-.175+.009*tense,-.949,1.081)
            self.hand.root.rotation_euler=(.01,-.11,.25)
            self.hand.pose(grip=.12+.37*tense,wrist=-.10+.16*tense,thumb=.63,forearm=(.08,.055))
        elif role in {"cut_return","armed_rec","erase_controls"}:
            switching=role=="cut_return"
            p=ease((n-.19)/.65)
            x,y=(.349,-.925) if switching else (.534,-.877)
            gap=(0 if switching else .023)+(.065 if switching else .048)*(1-p)
            self.hand.root.location=(x+.023,y-.117-gap,
                                     1.170+.033*(1-p)+.004*math.sin(n*21))
            self.hand.root.rotation_euler=(-.44,.15,.10)
            self.hand.pose(grip=.60,wrist=.08,forearm=(.082,.071),thumb=.52,index_extension=.96)
        elif role=="unplug":
            grip=ease((n-.13)/.60)
            pull=ease((n-.85)/.62)
            self.plug.location.y-=.143*pull
            self.plug.location.z-=.06*pull
            self.plug.rotation_euler.x=.19*pull
            self.hand.root.location=(-.531,-.37-.143*pull-.091*(1-grip),1.274-.06*pull)
            self.hand.root.rotation_euler=(-.14,.25,.08)
            self.hand.pose(grip=.12+.57*grip,wrist=.06,forearm=(.062,.083),thumb=.88*grip)

def grade(raster):
    original=raster.source
    def source(name):
        s=original(name)
        if name=="found_footage.frag":
            return (s.replace("1.-.73*smoothstep(.04,.48,radius)","1.-.38*smoothstep(.06,.50,radius)")
                     .replace("rgb,.44","rgb,.72").replace("float intensity=.050+.027","float intensity=.024+.013"))
        if name=="raster.frag":
            return s.replace("float aggregate=noise3(world*mix(63.,106.,worn_tread));","float aggregate=mix(broad,fine,.34);").replace(
                   "float runoff = noise3(world*vec3(7.5,7.5,1.1)+broad*.58);","float runoff=broad;")
        return s
    raster.source=source


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("output",type=Path)
    parser.add_argument("--width",type=int,default=540)
    parser.add_argument("--gl",type=Path)
    parser.add_argument("--audio",type=Path)
    parser.add_argument("--stills",action="store_true")
    parser.add_argument("--frame",type=int,action="append")
    parser.add_argument("--range",nargs=2,type=int,metavar=("FIRST","STOP"))
    args=parser.parse_args(sys.argv[sys.argv.index("--")+1:])
    if args.gl:
        sys.path.insert(0,str(args.gl))
    if args.frame and not args.stills:
        parser.error("--frame only selects stills")
    if not (args.stills or args.range or (args.audio and args.audio.is_file())):
        parser.error("Render needs the validated audio")
    import raster
    grade(raster)
    rows=json.loads((HERE/"episodio.json").read_text())["shots"]
    assert tuple(COVERAGE)==tuple(row["role"] for row in rows)
    stage=Booth()
    assert {resource for *_,required in COVERAGE.values() for resource in required}<=set(stage.assets)
    width,height=args.width,round(args.width*16/9)
    bpy.context.scene.render.resolution_x=width
    bpy.context.scene.render.resolution_y=height
    stage.pose(rows[0]["role"],0,0)
    engine=raster.Raster(stage,width,height)
    start,stop=args.range or (0,1575)
    encoder=None
    if args.stills:
        args.output.mkdir(parents=True,exist_ok=True)
    else:
        audio=["-i",str(args.audio)] if args.audio and not args.range else []
        audio_map=["-map","1:a:0","-c:a","copy"] if audio else []
        chain=f"vflip,scale=1080:1920:flags=bicubic,ass={HERE/'subtitulos.ass'}"
        if start:
            chain=f"setpts=PTS+{start},{chain},setpts=PTS-STARTPTS"
        encoder=subprocess.Popen(["ffmpeg","-v","error","-n","-f","rawvideo","-pix_fmt","rgba",
             "-s",f"{width}x{height}","-framerate","30","-i","pipe:0",*audio,"-map","0:v:0",*audio_map,
             "-filter_threads","1","-vf",chain,"-c:v","libx264","-preset","ultrafast","-crf","20",
             "-maxrate","4M","-bufsize","6M","-threads","2","-pix_fmt","yuv420p","-color_primaries","bt709",
             "-color_trc","bt709","-colorspace","bt709","-movflags","+faststart",str(args.output)],stdin=subprocess.PIPE)
    try:
        for i,row in enumerate(rows):
            role,a,b=(row[k] for k in ("role","first","stop"))
            if b<=start or a>=stop:continue
            if args.stills:
                frames=[f for f in (args.frame or [a+31]) if a<=f<b]
            else:
                frames=range(max(a,start),min(b,stop))
            for f in frames:
                stage.pose(role,f,a)
                pixels=engine.render(role)
                if encoder:
                    encoder.stdin.write(pixels)
                else:
                    (args.output/f"{i+1:02}-{f:04}.rgba").write_bytes(pixels)
            if frames:
                print(f"{i+1}/21 {role}",flush=True)
    finally:
        if encoder:
            encoder.stdin.close()
            if encoder.wait():raise RuntimeError("Booth encoder failed")


if __name__=="__main__":
    main()
