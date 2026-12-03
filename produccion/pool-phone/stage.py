"""ORYNAX's Blender raster backend with an authored municipal pool and reception."""
import argparse
import json
import math
from pathlib import Path
import subprocess
import sys
from types import SimpleNamespace

import bpy
from mathutils import Vector

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE), str(HERE.parents[1]/"video_engine/render3d/blender")]
from cobertura import COVERAGE
from geometry import aim, attach, block, ellipsoid, empty, light, loft, material, mesh, tube
from second_passenger import glyphs


def ease(value):
    t = min(1.0, max(0.0, value))
    return t*t*(3-2*t)


def box(name, at, size, mat, parent=None, edge=.007):
    ob=block(name,at,size,mat,edge)
    return attach(ob,parent) if parent else ob


def pipe(name, points, radius, mat, parent=None):
    ob=tube(name,points,radius,mat)
    return attach(ob,parent) if parent else ob


def orb(name, at, size, mat, parent=None):
    ob=ellipsoid(name,at,size,mat)
    return attach(ob,parent) if parent else ob


def texts(label, at, size, mat, parent=None, floor=False):
    ob=glyphs(label,label,at,mat,size,parent)
    if floor: ob.rotation_euler.x=0.
    return ob


def show(parent, active):
    for ob in parent.children_recursive:
        if ob.type in ("MESH","CURVE"): ob.hide_render=not active


ASSETS = ("phone","ring","tiled_desk","copper_ends","basin","lane_ropes","gate","pool_fixtures","maya",
          "brass_key","whistle","mobile","cctv_diagram","ladder","water","splash","plate_4","plate_3",
          "stand","towel","plate_2","plate_1","wet_reflection","drain_grate","message","drain","latch",
          "speaker","speaker_led","pov_hand","arm","fingers","choice_overlay")


class Pool:
    raster_interior=True
    raster_hall_mask=0.
    raster_exposure=1.00
    found_footage=True

    def __init__(self):
        bpy.ops.object.select_all(action="SELECT")
        bpy.ops.object.delete()
        self.assets={}
        self.air=SimpleNamespace(default_value=.14)
        camera=bpy.data.cameras.new("POV · pool hall")
        camera.sensor_fit="VERTICAL"
        self.camera=bpy.data.objects.new("Pool attendant eye",camera)
        bpy.context.collection.objects.link(self.camera)
        bpy.context.scene.camera=self.camera
        self.materials()
        self.hall()
        self.props()
        self.light_rig()

    def materials(self):
        def mat(name,c,rough=.72,metal=0.,finish="concrete",emission=0.):
            return material(name,c,roughness=rough,metallic=metal,texture=(5,136,.006),finish=finish,emission=emission)
        self.tile=mat("Wet porcelain deck",(.286,.310,.278),.39,finish="terrazzo")
        self.porcelain=mat("Chalky blue basin tile",(.117,.246,.253),.44,finish="terrazzo")
        self.mosaic=mat("Frost white pool ceramic",(.384,.436,.389),.40)
        self.navy=mat("Fired blue mosaic stripe",(.042,.096,.112),.47)
        self.grout=mat("Dark damp grout",(.089,.126,.118))
        self.plaster=mat("Old glazed pool hall wall",(.230,.300,.258))
        self.steel=mat("Brushed pool stainless",(.291,.352,.328),.32,.68,"metal")
        self.brass=mat("Scuffed brass key",(.48,.302,.111),.31,.48,"metal")
        self.pipeblack=mat("Rubber and black relay shells",(.035,.045,.045),.62)
        self.rust=mat("Dark oxide on steel fasteners",(.208,.100,.062),.75)
        self.red=mat("Dull red Bakelite",(.375,.054,.037),.31,.12)
        self.redtag=mat("Vermilion lifeguard whistle",(.51,.092,.057),.35)
        self.white=mat("Painted white numerals",(.68,.76,.69),emission=.39,finish="uniform")
        self.green=mat("Muted backlit sea green",(.155,.404,.34),emission=.85,finish="uniform")
        self.redlight=mat("Steady red call diode",(.68,.058,.022),emission=2.2,finish="uniform")
        self.cream=mat("Aged fluorescent diffuser",(.67,.785,.743),emission=.9,finish="lamp")
        self.lamp=mat("Amber safety lamp",(.71,.39,.18),emission=1.18,finish="lamp")
        self.glass=mat("Dark mobile display",(.032,.118,.141),.34,finish="uniform",emission=.64)
        self.bluecloth=mat("Water-stained navy lifeguard jacket",(.076,.124,.173),.78,finish="fabric")
        self.towelmat=mat("Damp ochre terry cloth",(.315,.262,.18),.94,finish="fabric")
        self.handmat=mat("Worn canvas glove",(.294,.235,.139),.85,finish="fabric")
        self.skin=mat("Maya hand",(.317,.208,.150),.61)
        self.figure=mat("Drowned charcoal fabric",(.055,.078,.073),.79,finish="fabric")
        self.dead_skin=mat("Gray wet skin on stretched fingers",(.128,.175,.157),.39)
        self.watermat=material("Rippling pool surface",(.028,.135,.164),roughness=.14,metallic=.16,finish="pool-water")
        self.foam=mat("Droplets from a cold pool",(.214,.468,.49),.23,.12,"metal",.12)

    def hall(self):
        # The pool measures 9.7 × 4.65 m. Reception and open deck share one level.
        deck=[
            ((0,-.96,-.095),(7.22,4.21,.18)),((-3.05,6.0,-.095),(1.09,10.02,.18)),
            ((2.85,6.0,-.095),(1.53,10.02,.18)),((0,11.56,-.095),(7.22,1.50,.18))
        ]
        for at,size in deck:box("Wet deck ceramic",at,size,self.tile,edge=0)
        # Bridge the material boundaries precisely at the coping, with visible grout.
        for j in range(32):
            y=-2.9+j*.46
            for x,width in ((-3.1,1.0),(2.84,1.42)):
                box("Deck transverse grout",(x,y,.001),(width,.011,.002),self.grout,edge=0)
        for j in range(28):
            x=-3.51+j*.26
            box("Reception grout",(x,-1.06,.002),(.012,4.08,.003),self.grout,edge=0)
        for j in range(9):
            y=-2.85+j*.45
            box("Reception cross seam",(0,y,.003),(7.09,.010,.003),self.grout,edge=0)
        tub=empty("Basin anatomy")
        box("Painted basin floor",(-.185,6.,-1.329),(4.65,9.70,.12),self.porcelain,tub)
        for x in (-2.51,2.14):
            box("Basin tiled side wall",(x,6.,-.677),(.11,9.68,1.25),self.porcelain,tub)
            box("Glazed porcelain coping",(x,6.,.013),(.23,9.69,.035),self.mosaic,tub)
            box("Waterline mosaic band",(x+(.057 if x<0 else -.057),6.,-.164),(.013,9.66,.08),self.navy,tub,edge=0)
        for y in (1.14,10.86):
            box("Basin end wall",(-.185,y,-.68),(4.65,.112,1.28),self.porcelain,tub)
            box("White non slip transverse coping",(-.185,y,.012),(4.70,.25,.034),self.mosaic,tub)
        for i in range(4):
            x=-1.94+i*1.14
            box("Lap stripe across ceramic", (x,6.,-1.263),(.08,9.32,.004),self.navy,tub,edge=0)
        for i in range(15):
            y=1.23+i*.67
            box("Dry pool floor caulk line",(-.185,y,-1.260),(4.58,.013,.004),self.grout,edge=0)
        self.assets["basin"]=tub
        self.assets["drain"]=box("Square bottom service drain",(1.13,3.12,-1.236),(.47,.32,.022),self.steel)
        for x in range(8):
            box("Deep drain slot",( .949+x*.053,3.12,-1.222),(.021,.263,.004),self.pipeblack,edge=0)
        for x in (-3.61,3.61):
            box("Full-height municipal pool side wall",(x,4.78,1.51),(.15,15.34,3.02),self.plaster)
            box("Glazed blue dado",(x-(.084 if x>0 else -.084),4.78,.53),(.023,15.34,1.02),self.navy)
            for i in range(22):
                y=-2.7+i*.69
                box("Masonry joint",(x-(.097 if x>0 else -.097),y,1.56),(.008,.010,2.96),self.grout,edge=0)
        box("Pool far wall",(0,12.41,1.55),(7.25,.17,3.10),self.plaster)
        box("Reception rear wall",(0,-3.04,1.55),(7.25,.13,3.10),self.plaster)
        box("Low sound-insulated ceiling",(0,4.62,3.10),(7.30,15.75,.16),self.grout)
        fixtures=empty("Practical lights")
        for y in (1.3,4.7,8.0,11.40):
            box("Crossbeam",(0,y,2.90),(7.19,.19,.26),self.navy)
            box("Watertight fluorescent housing",(0,y+.12,2.77),(1.33,.16,.108),self.steel,fixtures)
            box("Pool fluorescent",(0,y+.12,2.708),(1.205,.11,.015),self.cream,fixtures)
        for x in (-3.31,3.31):
            pipe("Exposed rainwater conduit",[(x,-2.79,2.77),(x,11.85,2.77),(x,12.19,2.46)],.042,self.steel)
        for x in (-1.88,-.62,.65,1.93):
            box("Dark window inset",(x,12.31,2.18),(1.10,.068,.62),self.pipeblack)
            for dx in (-.52,.52):
                box("Mullion",(x+dx,12.27,2.18),(.028,.028,.64),self.steel)
        texts("NORTH POOL",(0,12.24,2.86),.26,self.white)
        texts("NO DIVING",(2.22,12.24,1.30),.115,self.white)
        self.assets["pool_fixtures"]=fixtures
        self.water=empty("Water switchable for the photograph",(-.18,6.,-.245))
        box("Pool surface",(0,0,0),(4.52,9.52,.009),self.watermat,self.water,edge=0)
        self.assets["water"]=self.water
        ropes=empty("Lane separators")
        self.buoys=[]
        for j,x in enumerate((-1.37,-.23,.91)):
            line=empty("Flexible lane rope",parent=ropes)
            self.buoys.append(line)
            pipe("Steel lane cable",[(x,1.25,-.190),(x,10.74,-.190)],.009,self.steel,line)
            for red in (False,True):
                points,faces=[],[]
                for i in range(24):
                    if ((i+j)%3==0)!=red:continue
                    y=1.39+i*.388
                    start=len(points)
                    for v,r in ((-.088,.038),(-.057,.053),(.057,.053),(.088,.038)):
                        for k in range(10):
                            angle=math.tau*k/10
                            points.append((x+r*math.cos(angle),y+v,-.20+r*math.sin(angle)))
                    for v in range(3):
                        for k in range(10):
                            nxt=(k+1)%10
                            faces.append(tuple(start+index for index in (v*10+k,v*10+nxt,(v+1)*10+nxt,(v+1)*10+k)))
                    faces.extend((tuple(start+k for k in range(10)),tuple(start+30+k for k in range(9,-1,-1))))
                attach(mesh("Scuffed float collars",points,faces,self.red if red else self.mosaic,smooth=True),line)
        self.assets["lane_ropes"]=ropes
        for n,x in {4:-1.84,3:-.78,2:.51,1:1.62}.items():
            at=(x,1.13,.046)
            self.assets[f"plate_{n}"]=box(f"Lane {n} tile",at,(.45,.20,.028),self.navy)
            texts(f"{n:02}",(x,1.135,.067),.145,self.white,floor=True)
        ladder=empty("Stainless ladder at the east lip",(1.92,2.64,0))
        for y in (-.275,.275):
            pipe("Continuous hooked ladder rail",[(.41,y,.015),(.36,y,.69),(.18,y,.81),(-.07,y,.68),
                (-.16,y,.35),(-.16,y,-1.00)],.032,self.steel,ladder)
        for z in (-.26,-.52,-.78):
            pipe("Wet ladder rung",[(-.17,-.278,z),(-.17,.278,z)],.028,self.steel,ladder)
        self.assets["ladder"]=ladder

    def props(self):
        desk=empty("Counter geometry",(-1.58,-1.05,0))
        box("Glazed front of lifeguard desk",(0,0,.512),(1.87,.75,1.012),self.navy,desk)
        box("Tiled desk cap",(0,0,1.04),(1.96,.81,.065),self.porcelain,desk)
        for x in (-.83,-.42,0,.42,.83):
            box("Desk tile joint",(x,0,1.074),(.009,.80,.002),self.grout,desk,edge=0)
        self.assets["tiled_desk"]=desk
        self.phone=empty("Reception telephone",(-1.64,-1.025,1.076))
        box("Red sloped telephone base",(0,0,.051),(.395,.321,.104),self.red,self.phone,edge=.028)
        box("Black face inset",(0,-.056,.106),(.231,.127,.013),self.pipeblack,self.phone,edge=.017)
        for x in (-.173,.173):
            box("Receiver saddle",(x,.069,.118),(.072,.116,.067),self.red,self.phone,edge=.014)
        pipe("Curved red handset",[(-.179,.053,.166),(-.128,.074,.192),(0,.085,.202),(.129,.074,.192),(.179,.053,.166)],
             .034,self.red,self.phone)
        for x in (-.176,.176):
            orb("Handset mouthpiece",(x,.052,.156),(.064,.062,.047),self.red,self.phone)
        for j in range(3):
            for i in range(4):
                box("Rubber keypad",((i-1.5)*.043,-.102+j*.031,.120),(.021,.016,.009),self.steel,self.phone,edge=.002)
        texts("POOL", (0,-.166,.047), .044,self.white,self.phone)
        self.ring_led=orb("Flashing line indicator",(.126,-.090,.122),(.027,.016,.009),self.redlight,self.phone)
        self.assets["ring"]=self.ring_led
        self.assets["phone"]=self.phone
        self.cable=empty("Severed rubber line",(-1.435,-1.101,1.086))
        pipe("Cable runs out of the jack then stops",[(0,.025,.039),(.04,.023,.023),(.086,-.012,.003),(.145,-.079,0)],.015,self.pipeblack,self.cable)
        pipe("Loose cut cable segment",[(.271,-.143,0),(.349,-.151,0),(.426,-.095,.008),(.466,-.145,.002)],.014,self.pipeblack,self.cable)
        for dx in (-.008,.003,.010):
            pipe("Exposed copper at the cut",[(.142+dx,-.078,.002),(.163+dx,-.097,.007),(.174+dx,-.100,.004)],.0031,self.brass,self.cable)
            pipe("Copper on disconnected end",[(.276+dx,-.142,.000),(.245+dx,-.137,.005),(.239+dx,-.131,.006)],.0026,self.brass,self.cable)
        self.assets["copper_ends"]=self.cable
        self.key=empty("Identifiable brass key and yellow tag")
        box("Flat brass key blade",(0,.05,.009),(.032,.095,.010),self.brass,self.key)
        for i in range(3):
            box("Milled tooth",(.018,.021+i*.025,.011),(.016,.012,.008),self.brass,self.key)
        orb("Key bow",(0,-.014,.011),(.036,.039,.008),self.brass,self.key)
        box("Square yellow gate tag",(0,-.060,.013),(.069,.07,.012),self.towelmat,self.key,edge=.009)
        texts("GATE",(0,-.062,.023),.022,self.pipeblack,self.key,floor=True)
        self.assets["brass_key"]=self.key
        self.whistle=empty("Maya's red whistle",(-1.99,-1.20,1.081))
        box("Red whistle mouthpiece",(0,.047,.013),(.042,.075,.026),self.redtag,self.whistle)
        orb("Empty cylindrical resonator",(0,-.001,.022),(.031,.040,.026),self.redtag,self.whistle)
        box("Air opening on the whistle",(0,.044,.027),(.021,.015,.005),self.pipeblack,self.whistle)
        pipe("Red lanyard on desk",[(.021,-.015,.009),(.064,-.048,.013),(.089,-.118,.014),(.056,-.164,.012),
            (-.033,-.156,.009),(-.070,-.090,.010),(-.024,-.024,.010)],.006,self.redtag,self.whistle)
        self.assets["whistle"]=self.whistle

        def hand(name, sleeve, skin):
            root=empty(name)
            pipe("Tapered cuff and forearm",[(0,-.24,-.03),(0,-.10,-.018),(0,-.006,-.009)],.044,sleeve,root)
            orb("Palm",(0,.022,-.002),(.041,.032,.019),skin,root)
            for j in range(4):
                x=(j-1.5)*.017
                pipe("Bent joint of a working hand",[(x,.031,.008),(x,.057,.006),(x+.003,.078-j*.005,-.009)],.0082,skin,root)
            pipe("Thumb is opposed",[(-.037,.017,.007),(-.049,.045,.001),(-.032,.060,-.010)],.013,skin,root)
            return root
        self.maya=hand("Maya's hand in a navy cuff",self.bluecloth,self.skin)
        self.pov=hand("POV canvas glove",self.bluecloth,self.handmat)
        self.assets.update(maya=self.maya,pov_hand=self.pov)
        self.mobile=empty("Smartphone and left hand")
        box("Mobile rounded metal body",(0,0,0),(.165,.033,.310),self.pipeblack,self.mobile,edge=.014)
        box("Fluorescent phone glass",(0,-.018,0),(.149,.010,.278),self.glass,self.mobile,edge=.009)
        orb("Left thumb holding the case",(.074,-.028,-.08),(.019,.011,.027),self.handmat,self.mobile)
        pipe("Cuff below the phone",[(-.08,.013,-.238),(-.059,.024,-.144),(-.046,.023,-.117)],.043,self.bluecloth,self.mobile)
        self.assets["mobile"]=self.mobile
        self.cctv=empty("CCTV shows empty tiled basin",parent=self.mobile)
        texts("POOL CAM",(0,-.025,.105),.020,self.white,self.cctv)
        basin=[(-.059,-.031,-.055),(.059,-.031,-.055),(.040,-.031,.066),(-.040,-.031,.066)]
        attach(mesh("Perspective pool graphic",basin,[(0,1,2,3)],self.porcelain),self.cctv)
        for j in range(4):
            x=(j-1.5)*.025
            pipe("Bare tile lane marker on camera",[(x,-.034,-.045),(x*.60,-.034,.058)],.0019,self.white,self.cctv)
        self.live=texts("LIVE",(0,-.028,-.092),.017,self.green,self.cctv)
        self.assets["cctv_diagram"]=self.cctv
        self.msg=empty("Message from Maya",parent=self.mobile)
        for line,z,size in (("MAYA",.094,.021),("I'M OUTSIDE.",.050,.016),("POOL'S BEEN",.008,.016),
                            ("DRY ALL WEEK.",-.020,.016),("PHOTO ATTACHED",-.086,.013)):
            texts(line,(0,-.027,z),size,self.white,self.msg)
        self.assets["message"]=self.msg

        self.chair=empty("Elevated lifeguard stand",(2.86,3.92,0))
        for side in (-1,1):
            x=side*.22
            pipe("Tubular lifeguard stand feet",[(x,-.36,0),(x,-.20,.88),(x,.09,1.38),(x,.25,1.46)],.028,self.steel,self.chair)
            pipe("Rear legs",[(x,.36,0),(x,.28,.84),(x,.23,1.33)],.026,self.steel,self.chair)
        box("Molded ochre lookout seat",(0,.10,1.26),(.43,.39,.071),self.towelmat,self.chair)
        box("Back plate of empty chair",(0,.29,1.48),(.43,.051,.38),self.navy,self.chair)
        for z in (.23,.49,.74,.98):
            pipe("Steps up to lifeguard chair",[(-.22,-.31+z*.13,z),(.22,-.31+z*.13,z)],.023,self.steel,self.chair)
        self.towel=empty("Wet folded towel falling off lookout chair",parent=self.chair)
        box("Towel body",(.068,.015,0),(.28,.29,.035),self.towelmat,self.towel,edge=.014)
        box("Fold hanging from edge",(.072,-.137,-.04),(.26,.021,.111),self.towelmat,self.towel,edge=.006)
        self.assets.update(stand=self.chair,towel=self.towel)
        self.gate=empty("Municipal pool access gate",(.72,.453,0))
        for x in (-.74,.74):
            box("Square socket at side of safety gate",(x+.72,.453,.095),(.15,.16,.190),self.steel)
            box("Gate receiver post",(x+.72,.453,1.04),(.085,.11,2.07),self.navy)
        box("Round-topped vertical gate frame",(0,0,1.0),(1.398,.043,.046),self.steel,self.gate)
        for j in range(11):
            x=-.653+j*.131
            pipe("Tubular vertical gate bar",[(x,0,.075),(x,0,1.72)],.018,self.steel,self.gate)
        for z in (.12,1.71):
            pipe("Horizontal rail on pool gate",[(-.684,0,z),(.684,0,z)],.028,self.steel,self.gate)
        box("Latch mounting plate",(.635,-.024,1.076),(.15,.044,.164),self.rust,self.gate)
        self.latch=empty("Spring latch",(.641,-.057,1.112),self.gate)
        box("Spring bolt",(.042,0,0),(.168,.050,.038),self.brass,self.latch)
        orb("Round latch knob",(-.024,-.036,0),(.039,.032,.041),self.steel,self.latch)
        self.assets.update(gate=self.gate,latch=self.latch)
        self.speaker=empty("Old pool intercom above gate",(1.76,.46,2.12))
        box("Housing around the speaker",(0,0,0),(.35,.133,.28),self.navy,self.speaker,edge=.016)
        for y in range(9):
            box("Speaker aperture",(-.018,-.073,-.015+y*.014),(.215,.009,.006),self.pipeblack,self.speaker)
        texts("POOL PA",(0,-.081,-.091),.035,self.white,self.speaker)
        self.speaker_led=orb("Active intercom diode",(.131,-.082,.071),(.016,.009,.016),self.redlight,self.speaker)
        self.assets.update(speaker=self.speaker,speaker_led=self.speaker_led)
        self.assets["drain_grate"]=box("Deck runoff drain",(.73,.755,.012),(.38,.24,.014),self.steel)
        for i in range(8):
            box("Slot in exterior drain",(.575+i*.044,.755,.023),(.015,.185,.006),self.pipeblack,edge=0)
        self.wet=empty("Wet runoff under gate")
        # A low-profile ellipse intersects the grout as it widens towards camera.
        theta=[math.tau*i/32 for i in range(32)]
        flat=[(.54*math.cos(t),.67*math.sin(t),.010) for t in theta]
        attach(mesh("Reflective film across tiles",flat,[tuple(range(32))],self.watermat),self.wet)
        self.assets["wet_reflection"]=self.wet
        self.splash=empty("Stage splash motion")
        self.drops=[]
        for i in range(8):
            self.drops.append(orb("Arc of pool droplets",(0,0,0),(.014,.014,.026),self.foam,self.splash))
        self.assets["splash"]=self.splash

        self.arm=empty("Only an oversized wet arm, coming from beyond the gate")
        pipe("Soaked sleeve extends above the rail",
             [(.19,.12,1.06),(.17,.18,.79),(.065,.14,.53),(.008,.06,.29),(0,0,.093)],.074,self.figure,self.arm)
        orb("Back of long knuckled hand",(0,-.006,.032),(.061,.039,.098),self.dead_skin,self.arm)
        self.fingers=[]
        for i in range(4):
            root=empty("Finger curl joint",((i-1.5)*.031,-.031,-.03),self.arm)
            pipe("Segmented pale finger",[(0,0,.012),(.009,-.021,-.111),(.009,-.008,-.199-i*.011),(-.007,.043,-.267)],
                 .012,self.dead_skin,root)
            self.fingers.append(root)
        pipe("Hooked thumb on near side",[(-.051,-.004,.042),(-.085,-.037,-.047),(-.067,-.056,-.129)],.019,self.dead_skin,self.arm)
        self.assets.update(arm=self.arm,fingers=tuple(self.fingers),choice_overlay=bpy.context.scene)

    def light_rig(self):
        ambient=light("Motivated reception bounce","SPOT",(.69,.86,.81),38,(0,-1.3,2.52),target=(0,3,1))
        ambient.data.spot_size=1.9
        pool=light("Strip reflection from far practical","SPOT",(.35,.68,.78),39,(0,7.8,2.66),target=(0,5,-.4))
        side=light("Blue spill through blocked skylight","SPOT",(.36,.63,.74),38,(-2.87,4.5,2.68),target=(1.34,5,-.1))
        desk=light("Amber reception task practical","SPOT",(.90,.58,.32),35,(-1.85,-1.1,2.44),target=(-1.5,-1.05,.9))
        gate=light("Safety light next to the gate","POINT",(.36,.65,.56),14,(1.02,.54,2.25))
        self.raster_lights=[ambient,pool,side,desk,gate]
        box("Desk warm bulb",(-1.86,-1.08,2.49),(.28,.14,.084),self.lamp)
        box("Safety marker above the gate",(1.07,.54,2.29),(.14,.11,.14),self.green)

    def pose(self, role, frame, start):
        n=(frame-start)/30
        t=frame/30
        eye, target, lens, travel,_=COVERAGE[role]
        progress=.61*ease(n/.7)+.39*ease(n/2.5)
        hit=(math.sin(n*58)*math.exp(-n*5)*.019 if role=="ringing_phone" else
             math.sin((n-.30)*49)*math.exp(-(n-.30)*7)*.043 if role=="hand_over_gate" and n>=.30 else 0.)
        jitter=(.009*math.sin(t*7.2),.006*math.cos(t*7.1),.012*math.sin(t*4.9)+hit)
        self.camera.location=tuple(a+d*progress+w for a,d,w in zip(eye,travel,jitter))
        aim(self.camera,(target[0]+math.sin(n*5)*.013,target[1],target[2]+.012*math.cos(n*4)+hit))
        self.camera.rotation_euler.rotate_axis("Z",.008*math.sin(t*4.1)+.14*hit)
        self.camera.data.lens=lens
        self.tape_frame=float(frame)
        self.tape=(.14*max(0.,1-n*2) if role=="hand_over_gate" else 0.,0.,1. if role=="choice" else 0.,1.)
        self.raster_lamp_output=.82+.17*math.sin(t*2.7)+.09*math.sin(t*14.1)
        close=role not in ("pool_overview","empty_pool_photo","lane_4","lane_3","lane_2","lane_1","shaking_ladder","empty_chair")
        main,pool,side,desk,gate=self.raster_lights
        main.location=self.camera.location+Vector((-.20,-.08,.15))
        aim(main,target)
        reception=role in ("ringing_phone","cut_cable","key_handover","whistle_on_desk","whistle_return")
        main.data.energy=16 if close else 23
        main.data.color=(.93,.74,.57) if reception else (.44,.74,.81)
        if role=="empty_pool_photo":
            main.data.energy=36
            main.data.color=(.76,.81,.70)
        pool.data.energy=28+5*math.sin(t*2.8)
        side.data.energy=29
        desk.data.energy=35 if reception else 22
        gate.data.energy=23 if role=="hand_over_gate" else 11
        gate.data.color=(.93,.44,.28) if role in ("gate_latch","hand_over_gate") else (.42,.73,.60)

        dial = role in ("ringing_phone","cut_cable","whistle_return")
        self.phone.rotation_euler.z=.022*math.sin(n*48)*math.exp(-n*.34) if dial else 0.
        self.ring_led.hide_render=not dial or math.sin(n*11)<-.22
        self.cable.rotation_euler.z=.026*math.sin(n*18)*math.exp(-n*.55) if dial else 0.
        self.key.location=(-.78,-1.044-.15*ease(n/.71),1.085)
        self.key.rotation_euler=(0,0,-.28+.32*ease(n/.8))
        self.maya.location=(-.791,-.948-.15*ease(n/.7)+.24*ease((n-1.09)/.9),1.106)
        self.maya.rotation_euler.z=math.pi+.12
        if role=="key_in_hand":
            self.key.location=(.991+.012*math.sin(n*6),-.070,1.196+.016*math.sin(n*5))
            self.key.rotation_euler=(1.26,.44*math.sin(n*3),-.14)
            self.pov.location=(.988,-.098,1.149+.016*math.sin(n*5))
            self.pov.rotation_euler=(.53,.1,-.28)
        show(self.key,role in ("key_handover","key_in_hand","whistle_on_desk"))
        show(self.maya,role=="key_handover")
        show(self.pov,role=="key_in_hand")
        self.whistle.rotation_euler.y=.10*math.sin(n*13)*math.exp(-n*1.8) if role=="whistle_on_desk" else .031*math.sin(n*16)
        self.mobile.location=(-.49+.009*math.sin(n*6),-1.358+.016*math.sin(n*3.1),1.47+.018*math.sin(n*2.6))
        self.mobile.rotation_euler=(.046,-.057+.026*math.sin(n*5),.016+.044*math.sin(n*2.7))
        show(self.mobile,role in ("security_feed","maya_message"))
        show(self.cctv,role=="security_feed")
        show(self.msg,role=="maya_message")
        self.msg.location.z=-.024*(1-ease((n-.16)/.33))
        self.live.hide_render=role!="security_feed" or math.sin(n*8)<-.42
        show(self.water,role!="empty_pool_photo")
        show(self.assets["lane_ropes"],role!="empty_pool_photo")
        for i,line in enumerate(self.buoys):
            incident=("lane_4","lane_3","lane_2")[i]
            local=max(0.,n-22/30)
            line.location.z=-.048*math.sin(local*12)*math.exp(-local*3) if role==incident else 0.
        self.towel.location=(.035,-.042-.212*ease((n-.24)/1.45),1.307-.19*ease((n-.44)/1.43))
        self.towel.rotation_euler.x=-.69*ease((n-.27)/1.31)
        self.assets["ladder"].rotation_euler.z=.011*math.sin((n-.42)*29)*math.exp(-n*1.8) if role=="shaking_ladder" else 0.
        self.gate.rotation_euler.z=.036*math.sin((n-.54)*26)*math.exp(-abs(n-.57)*4.1) if role=="gate_latch" else 0.
        self.latch.location.x=.641+(.025*ease((n-.42)/.24) if role=="gate_latch" else 0.)
        self.speaker_led.hide_render=role!="speaker" or math.sin(n*25)<-.49
        show(self.wet,role in ("water_at_gate","gate_latch","speaker","key_in_hand","hand_over_gate"))
        self.wet.location=(.73,.92-.68*ease((n-.24)/.78),.002)
        self.wet.scale=(.69,.34+.61*ease(n/.70),1.)
        splat={"lane_4":(-1.62,2.28),"lane_3":(-.74,2.06),"lane_2":(.51,1.82),"lane_1":(1.56,1.51),
               "shaking_ladder":(1.73,2.58)}
        show(self.splash,role in splat)
        x,y=splat.get(role,(0.,0.))
        splash_beat=22 if role!="shaking_ladder" else 15
        moment=n-splash_beat/30
        for j,obj in enumerate(self.drops):
            vertex=moment-j*.011
            bearing=1.6*j+.37*math.sin(j*3.1)
            if role in splat:
                obj.hide_render=not 0.<=vertex<=.51
            obj.location=(x+(.18+j*.096)*math.cos(bearing)*vertex,y+(.28+j*.041)*math.sin(bearing)*vertex,
                          -.234+max(0.,(1.2+j*.092)*vertex-3.84*vertex*vertex))
        show(self.arm,role=="hand_over_gate")
        self.arm.location=(.715+.033*math.sin(n*3),.569-.11*ease((n-.13)/.46),2.18-.539*ease((n-.26)/.46))
        self.arm.rotation_euler=(.13+.16*math.sin(n*4),-.095,.077*math.sin(n*5))
        for j,finger in enumerate(self.fingers):
            finger.rotation_euler.x=.58*ease((n-.59-j*.032)/.48)+.10*math.sin(n*7+j)


def configure_water(raster):
    original_source=raster.source
    original_properties=raster.properties

    def props(mat):
        result=original_properties(mat)
        return (*result[:-1],9) if mat and mat.get("orynax_finish")=="pool-water" else result

    def source(name):
        s=original_source(name)
        if name=="found_footage.frag":
            return (s.replace("1.-.73*smoothstep(.04,.48,radius)","1.-.42*smoothstep(.06,.50,radius)")
                .replace("rgb,.44","rgb,.72").replace("float intensity=.050+.027","float intensity=.025+.012"))
        if name!="raster.frag": return s
        s=s.replace("uniform vec3 eye;","uniform vec3 eye;\nuniform vec4 water_motion;")
        s=s.replace("    vec3 illumination = color", """
    if(pbr.w>8.5) {
        float a=world.x*34.+world.y*16.+water_motion.x*4.2;
        float b=world.x*19.-world.y*31.-water_motion.x*3.7;
        vec2 delta=world.xy-water_motion.yz;
        float d=length(delta);
        float wave=(water_motion.w>=0.0)
            ? .31*sin(d*41.-water_motion.w*18.)*exp(-d*1.8)*exp(-water_motion.w*1.2)
            : 0.;
        n=normalize(vec3(.096*sin(a)+wave*delta.x/max(.08,d),.085*cos(b)+wave*delta.y/max(.08,d),1.));
        float patch=.44+.28*sin(a*.25+b*.12)+.28*cos(b*.29);
        float facing=pow(1.-clamp(dot(n,v),0.,1.),3.);
        color=mix(vec3(.032,.13,.17),vec3(.11,.23,.26),patch*.45+facing*.36);
        rough=.11;
    }
    vec3 illumination = color""")
        return s.replace("    illumination += color * pbr.z", """
    if(pbr.w>8.5) {
        float streak=sin(world.x*10.+world.y*3.+sin(world.y*15.+water_motion.x*2.4)*.36);
        illumination+=vec3(.037,.082,.087)*pow(max(0.,streak),12.);
    }
    illumination += color * pbr.z""")
    raster.source=source
    raster.properties=props


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("output",type=Path)
    parser.add_argument("--width",type=int,default=540)
    parser.add_argument("--gl",type=Path)
    parser.add_argument("--stills",action="store_true")
    parser.add_argument("--audio",type=Path)
    parser.add_argument("--range",nargs=2,type=int,metavar=("START","STOP"),help="Render a silent half-open frame range")
    args=parser.parse_args(sys.argv[sys.argv.index("--")+1:])
    if not args.stills and not args.range and (args.audio is None or not args.audio.is_file()):
        parser.error("Provide the prepared soundtrack as --audio")
    if args.gl:sys.path.insert(0,str(args.gl))
    import raster
    configure_water(raster)
    rows=json.loads((HERE/"episodio.json").read_text())["shots"]
    start_frame,stop_frame=args.range or (0,rows[-1]["stop"])
    if not 0<=start_frame<stop_frame<=rows[-1]["stop"]:
        parser.error("Frame range is outside the episode")
    assert tuple(COVERAGE)==tuple(row["role"] for row in rows)
    stage=Pool()
    assert set(stage.assets)==set(ASSETS)
    width,height=args.width,round(args.width*16/9)
    bpy.context.scene.render.resolution_x=width
    bpy.context.scene.render.resolution_y=height
    stage.pose(rows[0]["role"],0,0)
    engine=raster.Raster(stage,width,height)
    if not args.stills:
        args.output.parent.mkdir(exist_ok=True,parents=True)
        audio=["-i",str(args.audio),"-map","1:a:0","-c:a","copy"] if not args.range else []
        input_audio=audio[:2]
        map_audio=audio[2:]
        # A patch starts its file clock at zero but evaluates ASS on the episode clock.
        video_filter=f"vflip,scale=1080:1920:flags=bicubic,ass={HERE/'subtitulos.ass'}"
        if start_frame:
            video_filter=f"setpts=PTS+{start_frame}, {video_filter},setpts=PTS-STARTPTS"
        cmd=["ffmpeg","-v","error","-n","-f","rawvideo","-pix_fmt","rgba","-s",f"{width}x{height}","-framerate","30","-i","pipe:0",
             *input_audio,"-map","0:v:0",*map_audio,"-filter_threads","1",
             "-vf",video_filter,"-c:v","libx264","-preset","ultrafast",
             "-crf","20","-maxrate","4M","-bufsize","6M","-threads","2","-pix_fmt","yuv420p",
             "-color_primaries","bt709","-color_trc","bt709","-colorspace","bt709","-movflags","+faststart",str(args.output)]
        encoder=subprocess.Popen(cmd,stdin=subprocess.PIPE)
    else:
        args.output.mkdir(exist_ok=True,parents=True)
        encoder=None
    try:
        for i,row in enumerate(rows):
            role,start,stop=(row[k] for k in ("role","first","stop"))
            if stop<=start_frame or start>=stop_frame:continue
            frames=[start+29] if args.stills else range(max(start,start_frame),min(stop,stop_frame))
            for f in frames:
                stage.pose(role,f,start)
                ripple={"lane_4":(-1.62,2.28),"lane_3":(-.74,2.06),"lane_2":(.51,1.82),"lane_1":(1.56,1.51),
                        "shaking_ladder":(1.73,2.58),"water_at_gate":(.71,.62)}.get(role)
                cx,cy=ripple or (0.,0.)
                impulse=(f-start-(15 if role=="shaking_ladder" else 22))/30 if ripple else -1.
                engine.picture["water_motion"].value=(f/30,cx,cy,impulse)
                picture=engine.render(role)
                if encoder:encoder.stdin.write(picture)
                else:(args.output/f"{i+1:02}.rgba").write_bytes(picture)
            print(f"{i+1}/{len(rows)} {role}",flush=True)
    finally:
        if encoder:
            encoder.stdin.close()
            if encoder.wait():raise RuntimeError("Pool picture encoding failed")


if __name__=="__main__":
    main()
