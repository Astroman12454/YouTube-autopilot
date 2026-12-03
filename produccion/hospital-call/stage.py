"""North Ward with an authored hospital bed, corridor and continuous POV arms."""
import argparse
import json
import math
from pathlib import Path
import subprocess
import sys
from types import SimpleNamespace

import bpy
from mathutils import Quaternion, Vector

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


def swivel_wheel(name,at,steel,rubber,parent):
    axis=empty(name,at,parent)
    disk=loft("Solid rubber caster", [(-.019,.063,.063,0),(-.012,.075,.075,0),
                                     (.012,.075,.075,0),(.019,.063,.063,0)],rubber,20)
    attach(disk,axis).rotation_euler.y=math.pi/2
    ball("Outer steel hub",(.022,0,0),(.008,.025,.025),steel,axis)
    pipe("Wheel casting witness mark",[(.025,0,-.021),(.025,.027,.039)],.004,steel,axis)
    return axis


class Ward:
    raster_interior=True
    raster_hall_mask=0.
    raster_exposure=1.07
    found_footage=True

    def __init__(self):
        bpy.ops.object.select_all(action="SELECT")
        bpy.ops.object.delete()
        camera=bpy.data.cameras.new("Patient eye")
        camera.sensor_fit="VERTICAL"
        self.camera=bpy.data.objects.new("POV North Ward",camera)
        bpy.context.collection.objects.link(self.camera)
        bpy.context.scene.camera=self.camera
        self.air=SimpleNamespace(default_value=.14)
        self.assets={}
        self.materials()
        self.room()
        self.corridor()
        self.practicals()
        self.lights()

    def materials(self):
        def mat(name,color,rough=.75,metal=0.,finish="concrete",e=0.):
            return material(name,color,roughness=rough,metallic=metal,texture=(5,136,.006),finish=finish,emission=e)
        self.wall=mat("Discolored acoustic plaster",(.262,.336,.282))
        self.green=mat("Washed green enamel dado",(.118,.228,.206),.50)
        self.floor=mat("Linoleum with subdued mineral fleck",(.170,.205,.186),.44,finish="terrazzo")
        self.base=mat("Rubber cove board",(.046,.065,.060))
        self.joint=mat("Welded hospital floor joint",(.086,.119,.110))
        self.cloth=mat("Sage hospital blanket",(.256,.383,.333),.84,finish="fabric")
        self.sheet=mat("Creased ivory washed linen",(.350,.402,.350),.80,finish="fabric")
        self.foam=mat("Medical cushion vinyl",(.213,.282,.242),.72)
        self.steel=mat("Brushed surgical stainless",(.291,.350,.327),.30,.65,"metal")
        self.dark_metal=mat("Powder-coated bed side rail",(.185,.251,.227),.37,.35,"metal")
        self.paper=mat("Printed wriststock",(.575,.589,.476),.87,finish="fabric")
        self.ink=mat("Ward control lettering",(.024,.043,.039),.78,finish="uniform")
        self.white=mat("Enameled bright labels",(.659,.775,.682),.61,finish="uniform",e=.50)
        self.amber=mat("Warm observation lamp",(.785,.446,.173),.53,finish="lamp",e=1.25)
        self.cold=mat("Ice fluorescent diffuser",(.322,.594,.615),.45,finish="lamp",e=.71)
        self.red=mat("Crimson bedside alarm face",(.532,.042,.034),.38)
        self.redlit=mat("Live call diode",(.68,.031,.018),.48,finish="uniform",e=2.1)
        self.rubber=mat("Black plastic and damp rubber",(.034,.046,.048),.52)
        self.screen=mat("Pale blue glass of the phone",(.039,.126,.159),.31,finish="uniform",e=.62)
        self.scrubs=mat("Navy hospital scrubs",(.057,.117,.192),.84,finish="fabric")
        self.sleeve=mat("Muted patient scrub sleeve",(.155,.232,.203),.84,finish="fabric")
        self.skin=mat("Chilled skin under practical light",(.301,.190,.141),.65)
        self.pale=mat("Subtle translucence on blue-gray fingers",(.136,.194,.179),.43)
        self.shadow=mat("Near-invisible cloth under the bed",(.037,.061,.061),.85,finish="fabric")
        self.glove=mat("Hospital exam glove",(.262,.351,.429),.67)

    def room(self):
        room=empty("Room one")
        box("Patient ward floor",(0,-1.07,-.10),(4.38,4.24,.20),self.floor)
        box("Acoustic ceiling",(0,-1.10,2.77),(4.38,4.27,.13),self.wall)
        for side in (-1,1):
            x=side*2.15
            box("Plaster wall",(x,-1.08,1.34),(.13,4.30,2.68),self.wall)
            box("Green dado",(x-side*.07,-1.08,.54),(.027,4.30,1.07),self.green)
            box("Rubber skirting",(x-side*.086,-1.08,.076),(.034,4.30,.15),self.base)
        box("Behind the patient",(0,-3.18,1.34),(4.30,.10,2.68),self.wall)
        for y in (-2.89,-2.14,-1.41,-.66,.08,.82):
            box("Floor lino weld",(0,y,.003),(4.31,.009,.004),self.joint,edge=0)
        box("Door wall left",(-1.33,.945,1.34),(1.72,.126,2.67),self.wall)
        box("Door wall right",(1.68,.945,1.34),(.96,.126,2.67),self.wall)
        box("Transom beyond the room door",(.415,.945,2.455),(1.82,.126,.441),self.wall)
        for x in (-.43,1.14):
            box("Steel lined door jamb",(x,.90,1.085),(.108,.20,2.17),self.dark_metal)
        box("Dry room threshold",(.368,.921,.048),(1.58,.117,.052),self.steel)
        self.door=empty("Latching hospital privacy door",(.36,1.014,0))
        box("Windowless room door",(0,0,1.105),(1.461,.089,2.19),self.green,self.door)
        for x in (-.66,.66):
            box("Door face stiffener",(x,-.049,1.07),(.018,.017,2.04),self.base,self.door)
        label("ROOM 1",(.28,-.056,1.80),.106,self.white,self.door)
        glyphs("1","Corridor side room number",(.30,.064,.148),self.white,.120,self.door,outward=True)
        port=box("Privacy glass viewer",(.34,-.053,1.45),(.258,.023,.276),self.rubber,self.door)
        box("Translucent border of viewing panel",(.34,-.068,1.45),(.220,.007,.231),self.screen,self.door)
        self.latch=empty("Shuddering interior thumb latch",(.37,-.061,1.104),self.door)
        box("Lock backplate",(0,0,0),(.131,.038,.213),self.steel,self.latch)
        ball("Thumb turn",(.012,-.038,.017),(.036,.024,.044),self.rubber,self.latch)
        pipe("Inside lever",[(.0,-.023,-.053),(-.014,-.085,-.055),(-.143,-.090,-.061)],.019,self.steel,self.latch)
        self.assets.update(room_door=self.door,latch=self.latch,door_number=port,door_sill=room)
        bed=empty("Complete bed deck and linoleum contacts")
        for x in (-1.20,-.041):
            for y in (-1.52,.40):
                box("Stainless chassis leg",(x,y,.337),(.042,.051,.47),self.steel,bed)
                swivel_wheel("Stationary brake caster",(x,y,.079),self.steel,self.rubber,bed)
        box("Joined lower bed chassis",(-.62,-.51,.521),(1.23,1.96,.122),self.dark_metal,bed)
        box("Bed pan",(-.62,-.52,.627),(1.27,2.11,.085),self.steel,bed)
        box("Smooth mattress",(-.62,-.51,.743),(1.20,2.05,.192),self.foam,bed,edge=.047)
        box("Fitted bottom sheet",(-.62,-.57,.839),(1.19,1.99,.052),self.sheet,bed,edge=.018)
        box("Pillow by the head",(-.66,-1.37,.937),(.89,.38,.153),self.sheet,bed,edge=.057)
        # One continuous raised blanket with an asymmetrical fold, open at the rail.
        blanket=loft("Continuous blanket over sleeping legs",[(0,.52,.52,0),(.074,.548,.515,.008),
                     (.10,.49,.48,.022),(.155,.405,.41,.054),(.185,.29,.26,.061)],self.cloth,28,subdiv=1)
        blanket.location=(-.62,-.065,.824)
        blanket.scale.y=1.27
        attach(blanket,bed)
        for x in (-1.225,-.024):
            pipe("Integral curved side rail",[(x,-1.45,.64),(x,-1.40,.924),(x,-1.22,1.042),
                 (x,.26,1.042),(x,.42,.90),(x,.46,.64)],.031,self.steel,bed)
            for y in (-1.25,-.70,-.15,.22):
                pipe("Rail support strut",[(x,y,.868),(x,y+.07,1.036)],.016,self.dark_metal,bed)
        box("Bedhead molded panel",(-.62,-1.596,1.038),(1.24,.082,.55),self.green,bed,edge=.030)
        box("Hospital equipment trunk",(-.62,-1.85,1.49),(1.95,.244,.33),self.green)
        for x,c in ((-1.11,self.cold),(-.84,self.amber),(-.42,self.rubber)):
            ball("Medical wall connector",(x,-1.715,1.47),(.046,.027,.043),c)
        self.assets.update(bed=bed,headwall=bed,rail=bed,undercarriage=bed)
        self.bed_sheet=empty("Hanging loose sheet edge",(-.015,-.24,.827))
        box("Soft side drop",(.0,.0,-.198),(.018,1.07,.42),self.sheet,self.bed_sheet,edge=.016)
        # A continuous curtain with creased fabric rather than a rigid slab.
        self.curtain=empty("Hanging cubicle curtain",(.594,-.086,0))
        self.assets["curtain"]=self.curtain
        pts=[]
        steps=37
        for z in (.37,.42,.73,1.16,1.54,1.99,2.331):
            for i in range(steps):
                f=i/(steps-1)
                pts.append((.054*math.sin(11*math.tau*f)+.018*math.sin(5.1*math.tau*f+z*2),
                            -.73+1.47*f,z+.019*math.sin(f*9+z)))
        quads=[(i+j*steps,i+(j+1)*steps,i+1+(j+1)*steps,i+1+j*steps) for i in range(steps-1) for j in range(6)]
        panel=mesh("Pleated curtain",pts,quads,self.cloth,smooth=True)
        attach(panel,self.curtain)
        solid=panel.modifiers.new("Curtain lining","SOLIDIFY")
        solid.thickness=.008
        pipe("Ceiling-mounted privacy track",[(.594,-.92,2.415),(.594,.82,2.415)],.026,self.steel)
        for i in range(8):
            ball("Curtain carrier",(.594,-.80+i*.21,2.377),(.014,.013,.046),self.steel,self.curtain)
        self.clock=empty("Clock readout at foot of bed",(-.58,.40,1.64))
        box("Clock housing",(0,0,0),(.43,.079,.153),self.rubber,self.clock,edge=.026)
        label("2:17 AM",(0,-.046,0),.087,self.redlit,self.clock)
        box("Window deep rebate",(-2.075,-.48,1.641),(.038,1.46,1.04),self.rubber)
        for y in (-1.15,-.48,.19):
            box("Window mullion",(-2.042,y,1.65),(.045,.044,.98),self.steel)
        box("Obscured window pane",(-2.066,-.48,1.67),(.018,1.33,.94),self.screen)
        self.assets["clock"]=self.clock

    def corridor(self):
        box("Matching corridor floor",(.04,6.70,-.105),(3.16,11.46,.21),self.floor)
        box("Corridor panel ceiling",(.04,6.70,2.778),(3.15,11.42,.19),self.wall)
        for x in (-1.51,1.60):
            box("Long ward plaster wall",(x,6.70,1.34),(.103,11.51,2.66),self.wall)
            face=x+.059 if x<0 else x-.059
            box("Long green padded wall", (face,6.70,.47),(.020,11.48,.93),self.green)
            box("Continuous skirting",(face,6.70,.059),(.028,11.5,.117),self.base)
            pipe("Handrail with low-profile rest",[(face,1.11,1.032),(face,12.28,1.032)],.032,self.dark_metal)
        box("Hospital hallway far end",(.02,12.42,1.35),(3.14,.11,2.70),self.green)
        for j in range(23):
            box("Corridor floor seams",(.02,1.18+j*.49,.005),(3.03,.013,.005),self.joint,edge=0)
        for y in (1.42,3.54,5.67,7.77,9.87,11.87):
            box("Fluorescent edge housing",(.05,y,2.644),(1.30,.19,.075),self.rubber)
            box("Green corridor light strip",(.05,y,2.601),(1.18,.13,.014),self.cold)
        self.sign_lights=[]
        for number,y in ((2,4.46),(3,6.49),(4,8.58)):
            root=empty("Room recess",(1.40,y,0))
            box("Medical room side jamb",(0,0,1.10),(.111,1.31,2.20),self.dark_metal,root)
            box("Side leaf inset",(-.067,-.02,1.065),(.042,1.12,2.10),self.cloth,root)
            plate=empty("Plaque",(-.28,-.08,1.598),root)
            box("Room plate body",(0,0,0),(.475,.078,.161),self.rubber,plate)
            label(f"ROOM {number}",(.020,-.047,.015),.084,self.white,plate)
            orb=ball("Resting amber lamp",(-.161,-.047,-.044),(.023,.011,.013),self.amber,plate)
            led=ball("Alarm that follows the gurney",(-.161,-.057,-.044),(.026,.010,.015),self.redlit,plate)
            self.sign_lights.append((number,orb,led))
            self.assets[f"sign_{number}"]=root
        self.assets["room_lamps"]=tuple(self.sign_lights)
        self.shadow_marker=empty("Low shadow passing the ward footlights")
        box("Indistinct line at the base of the wall",(0,0,0),(.142,.802,.130),self.shadow,self.shadow_marker,edge=.027)
        self.assets["rolling_shadow"]=self.shadow_marker
        self.iv=empty("Stainless IV rack",(1.06,6.17,0))
        pipe("IV upright",[(0,0,.117),(0,0,1.979)],.018,self.steel,self.iv)
        pipe("IV crosspiece",[(-.17,0,1.92),(-.11,0,2.),(.12,0,2.),(.17,0,1.91)],.012,self.steel,self.iv)
        box("Half-full muted saline bag",(-.127,0,1.72),(.158,.064,.276),self.screen,self.iv,edge=.042)
        pipe("Hanging saline feed",[(-.127,-.007,1.60),(-.101,-.027,1.32),(.053,-.07,1.14),(.081,-.104,.99)],.006,self.sheet,self.iv)
        for i in range(3):
            a=math.tau*i/3
            pipe("IV wheeled foot",[(0,0,.12),(.25*math.cos(a),.25*math.sin(a),.066)],.022,self.steel,self.iv)
        self.assets["iv"]=self.iv
        sill_number=glyphs("1","Low hospital door protector number",(1.518,1.700,.278),self.white,.115)
        sill_number.rotation_euler.z=-math.pi/2
        self.gurney=empty("Wheeled metal stretcher")
        self.wheels=[]
        for x in (-.35,.35):
            for y in (-.67,.67):
                pipe("Stretcher leg",[(x,y,.11),(x*.95,y,.48),(x,y*.70,.60)],.027,self.steel,self.gurney)
                self.wheels.append(swivel_wheel("Moving stretcher caster",(x,y,.078),self.steel,self.rubber,self.gurney))
        box("Long trough of gurney",(.0,0,.65),(.84,1.94,.091),self.dark_metal,self.gurney)
        box("Empty stretcher mattress",(.0,0,.724),(.77,1.83,.08),self.sheet,self.gurney,edge=.038)
        for x in (-.424,.424):
            pipe("Foldable stretcher rail",[(x,-.88,.59),(x,-.69,.794),(x,.69,.794),(x,.85,.58)],.023,self.steel,self.gurney)
        self.gurney_sheet=empty("Hanging fabric that touches the casters",(.392,.053,.68),self.gurney)
        box("Uneven hanging side of sheet",(.0,.0,-.272),(.031,1.464,.544),self.sheet,self.gurney_sheet,edge=.020)
        ball("Concealed shoe toe under the side sheet",(.385,.27,.15),(.073,.092,.043),self.rubber,self.gurney)
        self.assets.update(stretcher=self.gurney,wheel=tuple(self.wheels),sheet=(self.gurney_sheet,self.bed_sheet))
        station=empty("Open nursing station",(-1.60,3.95,0))
        box("Nurse station countertop",(0,0,1.02),(.944,1.32,.100),self.green,station)
        box("Cabinet pedestal",(-.225,.24,.50),(.40,.79,1.0),self.wall,station)
        box("Low black monitor",(-.19,.25,1.281),(.417,.16,.34),self.rubber,station)
        box("Clipped chart on counter",(-.027,-.179,1.078),(.23,.29,.018),self.paper,station)
        self.chair=empty("Vacant station chair",(-1.14,3.122,0))
        ball("Vinyl chair seat",(0,0,.497),(.243,.217,.066),self.foam,self.chair)
        box("Square wraparound chair back",(.0,.161,.83),(.401,.07,.29),self.green,self.chair,edge=.043)
        pipe("Post behind vacant chair",[(0,0,.10),(0,0,.51),(0,.164,.81)],.035,self.steel,self.chair)
        for j in range(3):
            a=math.tau*j/3
            pipe("Rolling foot of chair",[(0,0,.132),(.257*math.cos(a),.257*math.sin(a),.048)],.024,self.steel,self.chair)
        self.assets.update(chair=self.chair,station=station)

    def practicals(self):
        self.pendant=empty("Call pendant with flexible cable",(.087,-.61,1.095))
        box("Cradle clipped to rail",(.047,-.593,1.061),(.151,.169,.029),self.dark_metal,edge=.016)
        box("White call pendant housing",(0,0,0),(.136,.224,.057),self.paper,self.pendant,edge=.025)
        box("Ribbed charcoal lower edge",(0,.072,-.025),(.110,.035,.021),self.rubber,self.pendant)
        ball("Soft red unpressed call switch",(0,-.029,.026),(.050,.057,.020),self.red,self.pendant)
        self.call_led=ball("Self-triggering red call source",(0,-.029,.037),(.048,.053,.014),self.redlit,self.pendant)
        label("CALL",(0,.058,.031),.041,self.ink,self.pendant,flat=True)
        pipe("Pendant cable crosses foam rail",[(.048,.070,-.009),(.081,.116,-.036),(.077,.202,-.116),(.059,.224,-.191),(.11,.199,-.238)],.008,self.rubber,self.pendant)
        self.assets.update(pendant=self.pendant,call_led=self.call_led)
        self.pa=empty("Lena's overhead PA speaker",(-.74,-1.816,1.895))
        box("Dull molded wall speaker",(0,0,0),(.353,.116,.308),self.rubber,self.pa,edge=.024)
        for j in range(9):
            box("Recessed slit",(-.018,.066,-.042+j*.017),(.229,.006,.007),self.steel,self.pa)
        self.pa_led=ball("Amber voice signal",(.129,.067,.111),(.019,.013,.016),self.amber,self.pa)
        self.assets.update(pa=self.pa,pa_led=self.pa_led)
        tray=empty("Rolling instrument tray",(.50,-.606,.989))
        box("Lip of stainless tray",(0,0,0),(.471,.58,.039),self.steel,tray,edge=.029)
        for x in (-.206,.206):
            box("Rubber bumper",(x,0,.029),(.034,.54,.026),self.dark_metal,tray)
        pipe("Curved height-adjustable post",[(.227,.153,-.918),(.227,.153,-.31),(.218,.107,-.072)],.036,self.steel,tray)
        self.badge=empty("Nurse Lena badge with no face photograph",(.5,-.59,1.032))
        box("Dark blue laminated ID",(0,0,0),(.146,.224,.019),self.scrubs,self.badge,edge=.008)
        box("White badge name panel",(0,-.016,.013),(.128,.098,.006),self.paper,self.badge)
        label("LENA",(0,-.011,.020),.052,self.ink,self.badge,flat=True)
        label("NURSE",(0,.061,.013),.029,self.white,self.badge,flat=True)
        box("Name badge metal slip clip",(0,.115,.008),(.054,.045,.014),self.steel,self.badge)
        self.assets.update(tray=tray,badge=self.badge)

        self.patient=ContactArm("Patient's right arm",self.sleeve,self.green,self.skin,upper_extension=.13)
        self.nurse=ContactArm("Nurse Lena's exam-gloved left arm",self.scrubs,self.dark_metal,self.glove,side=-1,upper_extension=.13)
        self.figure=ContactArm("Arm uncoiling from under the bed",self.shadow,self.shadow,self.pale,upper_extension=.12)
        self.figure.root.scale=(1.34,2.12,1.45)
        self.band=empty("Hospital band wraps the wrist",parent=self.patient.root)
        coords=[]
        for i in range(32):
            a=math.tau*i/32
            circle=(.033*math.cos(a),.023*math.sin(a))
            coords.extend(((circle[0],-.032,circle[1]),(circle[0],.006,circle[1])))
        faces=[(2*i,2*((i+1)%32),2*((i+1)%32)+1,2*i+1) for i in range(32)]
        cuff=mesh("Part printed band around wrist",coords,faces,self.paper,smooth=True)
        attach(cuff,self.band)
        thick=cuff.modifiers.new("Paper stock thickness","SOLIDIFY")
        thick.thickness=.0016
        self.band_tab=empty("Loose tab rotates flat into its closure",(.034,-.020,.008),self.band)
        box("Loose wristband end",(.017,.000,.000),(.039,.034,.002),self.paper,self.band_tab)
        box("Printed field on top of the wrist",(-.006,-.013,.024),(.079,.044,.003),self.paper,self.band,edge=.005)
        self.band_one=label("ROOM 1",(-.006,-.013,.027),.020,self.ink,self.band,flat=True)
        self.band_zero=label("ROOM 0",(-.006,-.013,.0271),.020,self.ink,self.band,flat=True)
        self.assets.update(patient=self.patient,nurse=self.nurse,figure_arm=self.figure,band=self.band,band_zero=self.band_zero)
        self.mobile=empty("Patient's phone in a real grip")
        box("Metal phone rim",(0,0,0),(.160,.030,.310),self.rubber,self.mobile,edge=.016)
        box("Blue OLED",(0,-.017,0),(.146,.008,.279),self.screen,self.mobile,edge=.009)
        self.phone_arm=ContactArm("Left hand wraps around the phone",self.sleeve,self.green,self.skin,
                                  side=-1,parent=self.mobile)
        self.phone_arm.root.location=(.096,.006,-.107)
        self.phone_arm.root.rotation_mode="QUATERNION"
        self.phone_arm.root.rotation_quaternion=Quaternion((1,0,0),math.pi/2) @ Quaternion((0,1,0),math.pi)
        self.phone_arm.pose(grip=.46,wrist=.14,forearm=(.025,.11),thumb=.93)
        self.cctv=empty("Hall monitor panel",parent=self.mobile)
        label("HALL CAM",(0,-.025,.102),.019,self.white,self.cctv)
        panel=[(-.059,-.030,-.056),(.059,-.030,-.056),(.059,-.030,.068),(-.059,-.030,.068)]
        attach(mesh("Hall camera screen",panel,[(0,1,2,3)],self.green),self.cctv)
        for side in (-1,1):
            pipe("Perspective converging rail",[(side*.049,-.034,-.053),(side*.013,-.034,.037)],.0024,self.white,self.cctv)
            pipe("Near door jamb",[(side*.051,-.034,-.035),(side*.049,-.034,.061)],.0019,self.steel,self.cctv)
        box("Almost invisible corner of a shoe in the feed",(.034,-.038,.004),(.012,.002,.006),self.rubber,self.cctv,edge=0)
        self.live=label("LIVE",(0,-.028,-.096),.018,self.white,self.cctv)
        self.msg=empty("Lena's incoming message",parent=self.mobile)
        for text,z,size in (("LENA",.092,.023),("I'M OUTSIDE.",.041,.018),("KEEP IT",-.008,.018),("LOCKED.",-.042,.020)):
            label(text,(0,-.026,z),size,self.white,self.msg)
        self.assets.update(mobile=self.mobile,hall_screen=self.cctv,message=self.msg,choice_overlay=bpy.context.scene)

    def lights(self):
        fill=light("Motivated cool POV fill","SPOT",(.60,.82,.78),25,(-.5,-1.45,2.25),target=(.24,.85,1.12))
        fill.data.spot_size=1.63
        hall=light("Fluorescent hall practical","SPOT",(.39,.73,.77),40,(.21,6.0,2.55),target=(0,5.9,.45))
        win=light("Blue spill through patient room window","SPOT",(.44,.67,.83),34,(-1.90,-.55,2.26),target=(.81,-.65,.58))
        head=light("Warm soft lamp at headwall","SPOT",(.91,.67,.38),36,(-.75,-1.60,2.40),target=(-.64,-.55,.61))
        alarm=light("Door call relay reflects off frame","POINT",(.85,.25,.16),8,(.26,.55,1.87))
        self.raster_lights=[fill,hall,win,head,alarm]
        box("Amber bed lamp diffuser",(-.75,-1.814,2.37),(.63,.197,.080),self.amber)

    def pose(self,role,frame,first):
        n=(frame-first)/30
        time=frame/30
        eye,target,lens,delta,_=COVERAGE[role]
        progress=.61*ease(n/.76)+.39*ease(n/2.5)
        bump=.06*math.sin((n-.41)*30)*math.exp((.41-n)*5) if role=="rail_grab" and n>.41 else 0.
        wobble=(.008*math.sin(time*8),.007*math.cos(time*7.1),.011*math.sin(time*5)+bump)
        self.camera.location=tuple(a+d*progress+w for a,d,w in zip(eye,delta,wobble))
        aim(self.camera,(target[0]+math.sin(n*4)*.009,target[1],target[2]+math.sin(n*4.4)*.014+bump))
        self.camera.rotation_euler.rotate_axis("Z",.010*math.sin(time*4.5)+bump*.26)
        self.camera.data.lens=lens
        self.tape_frame=float(frame)
        self.tape=(.12*(1-ease((n-.42)/.55)) if role=="rail_grab" else 0.,.20 if role=="hall_feed" and 12<=frame-first<=14 else 0.,1. if role=="choice" else 0.,.96)
        self.raster_lamp_output=.86+.13*math.sin(time*2.2)+.07*math.sin(time*15)
        fill,hall,win,warm,alarm=self.raster_lights
        fill.location=self.camera.location+Vector((-.20,-.08,.22))
        aim(fill,target)
        fill.data.energy=28 if role in {"bed_overview","room_4","iv_pole","empty_station","room_2","stretcher","stopping_wheel"} else 20
        fill.data.color=(.58,.82,.80) if frame>=15*30 else (.83,.77,.57)
        if role=="rail_grab":
            fill.data.energy=35
        if role=="stopping_wheel":
            fill.data.energy=36
        hall.location=(0,self.camera.location.y+.96,2.58) if self.camera.location.y>=1. else (.10,2.1,2.58)
        aim(hall,(1.,hall.location.y,.1))
        hall.data.energy=31+4*math.sin(n*9)
        warm.data.energy=27 if 35*30<=frame else 43
        alarm.data.energy=(19 if role in ("stopping_wheel","door_latch","rail_grab") else 7)

        self.curtain.location=(.594-.115*ease((n-.32)/.94) if role=="curtain" else .594,.33 if role=="bed_overview" else -.086,0)
        self.curtain.rotation_euler.z=.12*math.sin(time*2.1)+(.30*ease(n/.88) if role=="curtain" else 0.)
        # Keep the outline of the curtain out of close-up contacts.
        show(self.curtain,role in ("bed_overview","curtain","under_bed"))
        self.pa_led.hide_render=role!="nurse_pa" or math.sin(n*23)<-.61
        pendant_shift=.081*ease((n-34/30)/.54) if role=="reach_button" else 0.
        self.pendant.location=(.087,-.598+pendant_shift,1.098+.006*math.sin(n*26) if role=="call_light" else 1.098)
        self.pendant.rotation_euler=(.031*math.sin(n*58)*math.exp(-n*.46) if role=="call_light" else 0.,-.17,-.16+1.64*pendant_shift)
        self.call_led.hide_render=role not in ("call_light","reach_button","rail_grab") or (math.sin(n*12)<-.46 and role!="reach_button")
        show(self.bed_sheet,role=="under_bed")
        self.bed_sheet.location=(.018+.047*math.sin(n*13)*math.exp(-n*.41),-.24,.827)
        self.bed_sheet.rotation_euler.y=.07*math.sin(n*16)*math.exp(-n*.45)
        self.patient.visible(role in ("wristband","wristband_zero","reach_button"))
        show(self.band,role in ("wristband","wristband_zero","reach_button"))
        self.band_one.hide_render=role!="wristband"
        self.band_zero.hide_render=role not in ("wristband_zero","reach_button")
        self.nurse.visible(role in ("wristband","nurse_badge"))
        if role in ("wristband","wristband_zero"):
            self.patient.root.location=(-.505,-.854,1.075+.008*math.sin(n*5))
            self.patient.root.rotation_euler=(.12,-.09+.18*math.sin(n*3),-.13)
            self.patient.pose(grip=.16,wrist=.10+.14*ease(n/.83),forearm=(-.035,.069),thumb=.39)
        if role=="wristband":
            close=ease((n-.27)/.51)
            away=ease((n-.96)/.94)
            self.band_tab.rotation_euler.y=-1.24*(1-close)+.03
            self.nurse.root.location=(-.357+.241*away,-.872-.030*close,1.106+.075*away)
            self.nurse.root.rotation_euler=(.19,-.37,math.pi/2+.11*close)
            self.nurse.pose(grip=.33+.39*close-.53*away,wrist=-.11+.18*away,forearm=(.052,.063),thumb=.78-.27*away)
        if role=="nurse_badge":
            slide=ease((n-.30)/.49)
            away=ease((n-1.0)/.69)
            self.badge.location=(.51+.105*(1-slide),-.614+.16*(1-slide),1.032)
            self.nurse.root.location=(.568+.12*(1-slide)+.113*away,-.477+.16*(1-slide)+.18*away,1.09+.05*away)
            self.nurse.root.rotation_euler=(.01,-.14,math.pi-.17)
            self.nurse.pose(grip=.31-.21*away,wrist=-.17,forearm=(.028,.052),thumb=.58)
        else:
            self.badge.location=(.51,-.614,1.032)
        self.badge.rotation_euler.z=(-.23+.07*ease((n-.23)/.77) if role=="nurse_badge" else
                                   -.16+.038*math.sin(n*39)*math.exp(-n*.8) if role=="badge_return" else -.16)
        if role=="reach_button":
            reach=ease(n/.91)
            self.patient.root.location=(-.205+.168*reach,-.956+.204*reach,1.115+.014*math.sin(n*3))
            self.patient.root.rotation_euler=(-.06,.22,-.89)
            self.patient.pose(grip=.62,wrist=-.11+.18*reach,forearm=(-.083,.056),thumb=.42,index_extension=.93*reach)
        self.mobile.location=(-.572+.011*math.sin(n*6),-1.054+.013*math.sin(n*4),1.449+.011*math.sin(n*5))
        self.mobile.rotation_euler=(.071,-.069+.033*math.sin(n*5.2),.021*math.sin(n*4.7))
        show(self.mobile,role in ("hall_feed","lena_text"))
        show(self.cctv,role=="hall_feed")
        show(self.msg,role=="lena_text")
        self.live.hide_render=role!="hall_feed" or math.sin(n*10)<-.48
        self.msg.location.z=-.032*(1-ease((n-.18)/.40))

        gurney_positions={"stretcher":(.29,8.9-1.8*ease(n/2.0)),"room_4":(.53,8.48-1.64*ease(n/2.0)),
                          "iv_pole":(.61,6.95-1.43*ease(n/1.82)),"stopping_wheel":(.59,1.69-.39*ease((n-.08)/1.12))}
        gx,gy=gurney_positions.get(role,(0.,0.))
        show(self.gurney,role in gurney_positions)
        # The lower camera at the door sees the nearest caster, not the full gurney.
        self.gurney.location=(gx,gy,.0)
        self.gurney.rotation_euler.z=.13*math.sin(n*3.2)*math.exp(-n*.68)
        for wheel in self.wheels:
            wheel.rotation_euler.x=(9*n if role!="stopping_wheel" else (.39/.075)*ease(n/1.25))
        self.gurney_sheet.rotation_euler.y=.035*math.sin(n*6.2)
        show(self.shadow_marker,role in ("room_4","iv_pole"))
        self.shadow_marker.location=(1.528,gy-.75,.093)
        for number,amber,red in self.sign_lights:
            alert=role==f"room_{number}" and n>.49 and math.sin(n*17)>-.69
            amber.hide_render=alert
            red.hide_render=not alert
        self.iv.rotation_euler.z=.113*math.sin(n*7.2)*math.exp(-n*.85) if role=="iv_pole" else 0.
        self.chair.rotation_euler.z=.71+2.01*ease(n/2.25) if role=="empty_station" else .55
        self.door.rotation_euler.z=.014*math.sin(n*26)*math.exp(-abs(n-.76)*4.1) if role=="door_latch" else 0.
        self.latch.rotation_euler.y=.19*ease((n-.62)/.30)-.17*ease((n-1.0)/.35) if role=="door_latch" else 0.
        self.figure.visible(role=="rail_grab")
        if role=="rail_grab":
            catch=ease((n-.41)/.36)
            self.figure.root.location=(.031+.018*math.sin(n*2),-.394-.086*catch,.54+.49*catch)
            self.figure.root.rotation_mode="QUATERNION"
            self.figure.root.rotation_quaternion=(Quaternion((0,0,1),-.29) @
                Quaternion((1,0,0),math.pi/2+.97*catch) @ Quaternion((0,1,0),2.70*catch))
            self.figure.pose(grip=.12+.73*catch,wrist=.15-.18*catch,forearm=(.097,.09),thumb=.24+.70*catch)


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
    stage=Ward()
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
            if encoder.wait():raise RuntimeError("Hospital encoder failed")


if __name__=="__main__":
    main()
