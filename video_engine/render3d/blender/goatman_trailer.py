"""A rainbound trailer with a fixed seating chart and a late, human-scale reveal."""
import math
import random
from types import SimpleNamespace

import bpy
from mathutils import Euler, Vector

from character import face_shell
from geometry import aim, attach, block, ellipsoid, empty, light, loft, material, mesh, tube
from goatman_plan import KNOCKS, QUOTE_FRAMES, QUOTE_LEAD, QUOTE_SPEECH


def ease(x):
    x = max(0., min(1., x))
    return x*x*(3.-2.*x)


def mix(a, b, k):
    return tuple(x+(y-x)*k for x,y in zip(a,b))


class Passenger:
    """Build the seated silhouette around the seat and continuous jacket shoulders."""
    def __init__(self, name, pos, heading, jacket, skin, hair, trousers, details, *, size=1., hood=False):
        self.root = empty(name, pos)
        self.root.rotation_euler.z = heading
        self.root.scale = (size, size, size)
        self.body = empty(name+" torso", parent=self.root)
        attach(loft(name+" jacket", [
            (.45,.17,.10,0),(.52,.21,.12,0),(.77,.22,.12,.018),(.98,.24,.108,.04),
            (1.07,.185,.092,.041),(1.135,.086,.076,.037)], jacket, 22, subdiv=1), self.body)
        attach(tube("Collar", [(-.083,-.042,1.074),(0,-.065,1.057),(.084,-.041,1.08)], .022, jacket), self.body)
        attach(tube("Jacket closure", [(0,-.107,.52),(.008,-.123,.70),(.002,-.112,.94),(0,-.067,1.05)], .005, details), self.body)
        for side in (-1,1):
            attach(tube("Sleeve seam over bent elbow",
                [(side*.188,.01,.95),(side*.229,-.01,.80),(side*.239,-.078,.66),
                 (side*.219,-.19,.616),(side*.144,-.298,.60)], .064, jacket), self.body)
            attach(ellipsoid("Resting hand", (side*.115,-.323,.582), (.048,.064,.029), skin), self.body)
            attach(ellipsoid("Thigh over seat", (side*.105,-.14,.48), (.109,.226,.102), trousers), self.root)
            calf=attach(ellipsoid("Seated shin", (side*.119,-.30,.248), (.069,.080,.225), trousers), self.root)
            calf.rotation_euler.x=.19
            attach(block("Boot planted in aisle", (side*.12,-.402,.056), (.137,.245,.110), details, .023), self.root)
        self.head = empty(name+" head", (0,.036,1.255), self.body)
        attach(ellipsoid("Neck", (0,.005,-.133), (.055,.053,.083), skin), self.head)
        face=attach(face_shell(name+" face",skin),self.head)
        face.modifiers[0].levels=face.modifiers[0].render_levels=0
        attach(ellipsoid("Hair crown", (0,.029,.075), (.102,.088,.067), hair), self.head)
        attach(ellipsoid("Hair at nape", (0,.054,.014), (.095,.058,.103 if hood else .067), hair), self.head)
        self.eyes=[]
        for side in (-1,1):
            attach(ellipsoid("Ear", (side*.096,.009,-.018), (.014,.021,.031), skin), self.head)
            x=side*.046
            attach(tube("Brow",[(x-.014,-.075,.043),(x,-.080,.045),(x+.014,-.074,.041)],.0026,hair),self.head)
            eye=attach(ellipsoid("Low visible iris", (x,-.078,.025), (.010,.005,.0044), details), self.head)
            self.eyes.append(eye)
        if hood:
            attach(tube("Loose side-swept fringe",[(-.087,-.016,.060),(-.067,-.053,.085),
                        (-.028,-.068,.098),(.029,-.057,.092)],.017,hair),self.head)
        self.mouth=attach(ellipsoid("Mouth", (.004,-.082,-.062), (.022,.006,.0025), details), self.head)

    def pose(self, seconds, rhythm, *, turn=0., lean=0., speech=0.):
        pitch=lean+.009*math.sin(seconds*1.76+rhythm)
        hips=Vector((0.,0.,.47))
        self.body.location=hips-Euler((pitch,0.,0.)).to_matrix()@hips
        self.body.rotation_euler.x=pitch
        blink=math.exp(-(((seconds+rhythm)%4.63-2.1)/.057)**2)
        for eye in self.eyes:
            eye.scale.z=.0044*(1-.87*blink)
        self.head.rotation_euler=(.04+.024*math.sin(seconds*1.43+rhythm), .018*math.sin(seconds), turn)
        self.mouth.scale.z=.0025+.010*speech
        self.mouth.location.z=-.062-.007*speech


class Stage:
    raster_interior = True
    raster_exposure = 1.28
    raster_hall_mask = 0.

    def __init__(self, view):
        if view != "pov":
            raise ValueError("The trailer is staged around the narrator's first-person eyeline")
        scene=bpy.context.scene
        camera_data=bpy.data.cameras.new("Narrator's eyes")
        camera_data.sensor_fit="VERTICAL"
        camera_data.clip_start=.028
        self.camera=bpy.data.objects.new("Narrator's eyes",camera_data)
        bpy.context.collection.objects.link(self.camera)
        scene.camera=self.camera
        scene.view_settings.exposure=.22
        self.air=SimpleNamespace(default_value=.0)
        self.set_materials()
        self.trailer()
        self.forest()
        self.cast()
        self.lighting()

    def set_materials(self):
        self.panel=material("Water-stained golden oak veneer",(.235,.148,.083),texture=(3,65,.008))
        self.plank=material("Worn walnut vinyl flooring",(.172,.108,.063),texture=(6,70,.011),roughness=.57)
        self.trim=material("Darkened rubber and bronze trim",(.101,.076,.058),texture=(6,50,.004),metallic=.26,finish="metal")
        self.roof=material("Smoke-stained ceiling vinyl",(.252,.213,.161),texture=(5,70,.006))
        self.canvas=material("Plaid bench upholstery",(.224,.174,.089),texture=(7,80,.003),finish="fabric")
        self.stripe=material("Bench fabric stripe",(.289,.220,.105),texture=(6,60,.003),finish="fabric")
        self.paint=material("Exterior oxidized aluminum",(.295,.296,.229),texture=(7,70,.006),metallic=.42,finish="metal")
        self.red=material("Cal's brick-red waxed canvas",(.307,.058,.034),texture=(4,80,.003),finish="fabric")
        self.teal=material("Narrator's wet teal jacket",(.051,.239,.221),texture=(7,100,.004),finish="fabric")
        self.tape=material("Ivory repair strip on right shoulder",(.59,.57,.39),texture=(5,60,.003),finish="fabric")

    def trailer(self):
        block("Floor", (0,-.48,-.07), (2.68,6.14,.14), self.plank)
        for i in range(35):
            block("Vinyl plank joint", (0,-3.48+i*.175,.002), (2.61,.003,.003),self.trim)
        block("Camper felt ceiling",(0,-.48,2.05),(2.80,6.15,.115),self.roof)
        for side in (-1,1):
            x=side*1.34
            block("Veneer wall below window",(x,-.48,.56),(.10,6.16,1.12),self.panel)
            block("Veneer wall header",(x,-.48,1.85),(.105,6.16,.39),self.panel)
            for a,b in ((-3.57,-1.73),(.44,2.60)):
                block("Panel beside window",(x,(a+b)/2,1.40),(.10,b-a,.59),self.panel)
            for z in (1.115,1.66):
                block("Black gasket and blind rail",(x-side*.056,-.645,z),(.06,2.22,.061),self.trim,.008)
            for y in (-1.73,-.65,.44):
                block("Window mullion",(x-side*.05,y,1.39),(.067,.047,.58),self.trim,.008)
            for i in range(24):
                y=-3.53+i*.26
                height=1.11 if -1.73<y<.44 else 1.99
                block("Wall panel seam",(x-side*.052,y,height/2),(.005,.004,height),self.trim)
            for y,long in ((-.38,3.53),(1.79,1.38)):
                block("Bench plinth",(side*1.04,y,.202),(.51,long,.40),self.panel,.024)
                block("Upholstered seat",(side*1.005,y,.414),(.566,long,.105),self.canvas,.030)
                block("Padded backrest",(side*1.24,y,.69),(.185,long,.47),self.canvas,.055)
                for dz in (-.12,0,.12):
                    block("Woven stripe on seatback",(side*1.145,y,.69+dz),(.008,long-.075,.018),self.stripe,.002)
            for i in range(4):
                y=-2.71+i*.4
                block("Overhead cupboard",(side*1.11,y,1.79),(.37,.385,.39),self.panel,.018)
                block("Cabinet pull",(side*.909,y,1.67),(.027,.092,.021),self.trim,.005)
        block("Rear exterior endcap",(0,-3.54,1.01),(2.73,.10,2.04),self.panel,.069)
        for x,w in ((-.736,1.15),(1.012,.58)):
            block("Entry bulkhead",(x,2.56,1.01),(w,.13,2.04),self.panel,.011)
        for x,w in ((-.737,1.147),(1.012,.58)):
            for i in range(12):
                block("Exterior siding fold",(x,2.627,.12+i*.156),(w,.014,.009),self.trim)
        self.door = empty("Entry door on fixed hinges",(-.16,2.55,0))
        for cx,width in ((.106,.225),(.659,.25)):
            attach(block("Aluminum door side stile",(cx,0,1.02),(width,.10,2.02),self.paint,.012),self.door)
        for z,h in ((.56,1.11),(1.879,.28)):
            attach(block("Aluminum door panel",(.371,0,z),(.754,.10,h),self.paint,.012),self.door)
        for z in (1.13,1.735):
            attach(block("Slim safety-glass frame",(.373,-.065,z),(.38,.034,.038),self.trim,.005), self.door)
        for y in (-.059,-.077):
            for x in (.224,.533):
                attach(block("Glazing gasket",(x,y,1.428),(.035,.026,.635),self.trim,.006),self.door)
        for z in (.39,1.53):
            block("Visible hinge barrel",(-.176,2.473,z),(.045,.034,.117),self.trim,.012)
        attach(block("Latch plate",(.644,-.071,1.036),(.118,.022,.106),self.trim,.009),self.door)
        attach(block("Latch handle",(.609,-.102,1.043),(.128,.031,.035),self.paint,.008),self.door)
        # Bunk storage and damp everyday objects define the occupied space.
        block("Folded table near narrator",(-.80,-2.77,.74),(.82,.70,.061),self.plank,.019)
        block("Table pedestal",(-.86,-2.77,.37),(.065,.071,.74),self.trim,.009)
        block("Damp road atlas",(-.67,-2.67,.786),(.231,.151,.020),self.tape,.006)
        cup=loft("Enamel camping cup",[(.787,.040,.040,0),(.800,.045,.045,0),(.874,.054,.054,0)],self.paint,20)
        cup.location=(-.99,-2.88,0)
        self.hook = empty("Narrator's coat hook",(.89,2.42,0))
        attach(block("Brass hook plate",(0,0,1.66),(.076,.026,.121),self.trim,.006), self.hook)
        coat=self.coat("Jacket hanging beside door",(0,-.058,.70),self.hook,1.)
        coat.rotation_euler.z=.12

    def coat(self,name,pos,parent,scale):
        root=empty(name,pos,parent)
        root.scale=(scale,scale,scale)
        attach(loft(name+" folded body",[(0,.146,.059,.013),(.12,.164,.068,0),(.46,.175,.074,0),
                  (.66,.220,.071,0),(.75,.146,.07,0),(.80,.075,.061,.004)],self.teal,24,subdiv=1),root)
        for side in (-1,1):
            attach(tube("Sleeve fold",[(side*.155,-.019,.693),(side*.210,-.027,.495),
                                      (side*.209,-.016,.238),(side*.189,-.006,.105)],.058,self.teal),root)
        attach(tube("Repair tape on right shoulder",[(.068,-.056,.740),(.109,-.069,.722),(.154,-.071,.711),(.186,-.070,.698)],.015,self.tape),root)
        attach(tube("Teal jacket zipper",[(0,-.063,.09),(-.012,-.075,.38),(.009,-.078,.68)],.004,self.trim),root)
        return root

    def forest(self):
        rng=random.Random(45)
        loam=material("Rain-dark earth and moss",(.090,.094,.066),texture=(4,70,.014))
        bark=material("Wet pine and birch bark",(.105,.090,.066),texture=(9,60,.018),finish="concrete")
        spruce=material("Pine needles against blue night",(.046,.081,.062),texture=(8,40,.015))
        water=material("Puddles in wheel tracks",(.068,.091,.084),roughness=.19,metallic=.37)
        block("Lower wet forest floor",(0,1,-.39),(31,34,.38),loam)
        for i in range(70):
            x,y=rng.uniform(-12,12),rng.uniform(-10,15)
            if abs(x)<2.25 and -5<y<4.4:
                continue
            h=rng.uniform(4,9); r=rng.uniform(.078,.24)
            trunk=loft("Stocky wet conifer trunk",[(-.22,r*1.24,r,0),(.39,r,r*.91,0),(h*.62,r*.54,r*.45,.12),(h,r*.20,r*.16,.36)],bark,8)
            trunk.location=(x,y,0)
            for z,spread in ((h*.51,1),(h*.66,.77),(h*.83,.58)):
                skirt=loft("Irregular branches against night",[(z,spread*1.20,spread,0),(z+.19,spread*1.25,spread,0),(z+2.4,.06,.056,0)],spruce,9)
                skirt.location=(x,y,0)
                skirt.rotation_euler.z=rng.uniform(0,math.tau)
        for i in range(18):
            x,y=rng.uniform(-6,7),rng.uniform(2.8,9)
            block("Rain puddle",(x,y,-.195),(rng.uniform(.18,.78),rng.uniform(.27,.99),.009),water,.004)
        for side in (-1,1):
            x=side*1.22
            attach(ellipsoid("Trailer tire",(0,0,0),(.162,.41,.41),self.trim),empty("Axle",(x,-.5,-.18)))
        block("Wet first step below door",(.24,2.89,-.11),(.61,.46,.12),self.trim,.015)
        block("Porch light fixture",(.24,2.66,1.923),(.31,.11,.11),self.trim,.02)
        lens=material("Amber porch lamp",(.61,.34,.13),emission=1.1)
        block("Amber porch lens",(.24,2.725,1.91),(.252,.029,.062),lens,.01)
        rain=material("Thin rain in the porch light",(.16,.23,.23),emission=.10,roughness=.35)
        self.rain=[]
        for i in range(36):
            x,y,z=rng.uniform(-2.3,3.5),rng.uniform(2.79,5.8),rng.uniform(.1,3.6)
            anchor=empty("Rain track",(x,y,z))
            attach(tube("Backlit drop",[(-.013,0,.12),(.010,0,-.04)],.0019,rain),anchor)
            self.rain.append((anchor,x,y,z,rng.uniform(5.5,8.2)))

    def cast(self):
        pants=material("Mud-dark blue denim",(.067,.083,.089),texture=(6,95,.003),finish="fabric")
        hair=material("Dark hair and eyes",(.047,.032,.025),roughness=.68)
        light_hair=material("Ash blonde hair",(.266,.169,.088),texture=(8,95,.003))
        colors=((.279,.134,.076),(.372,.206,.129),(.198,.105,.069),(.266,.132,.078))
        skin=[material(f"Skin tone {i}",c,roughness=.62,texture=(8,98,.0028)) for i,c in enumerate(colors)]
        ochre=material("June's faded mustard jacket",(.275,.211,.070),texture=(6,85,.004),finish="fabric")
        green=material("Eli's soaked moss parka",(.116,.149,.081),texture=(6,100,.004),finish="fabric")
        self.june=Passenger("June",(-1.02,-.58,0),1.02,ochre,skin[0],light_hair,pants,hair,size=.94,hood=True)
        self.cal=Passenger("Cal",(1.01,-.27,0),-.87,self.red,skin[1],hair,pants,hair)
        self.eli=Passenger("Eli",(1.005,1.65,0),-1.16,green,skin[2],hair,pants,hair,size=.96)
        self.fourth=Passenger("Extra passenger",(-.98,1.13,0),1.51,self.red,skin[3],hair,pants,hair,hood=True)
        self.outside=empty("Shape on the outside of the glass",(.21,3.,0))
        self.coat("Teal jacket beyond the glass",(0,0,.88),self.outside,1.12)
        attach(face_shell("Obscured head above jacket",skin[3]),empty("Outsider head",(0,.026,1.77),self.outside))
        attach(ellipsoid("Wet cap",(0,.015,1.86),(.111,.115,.044),hair),self.outside)

    def lighting(self):
        self.beam=light("Exterior porch spill","SPOT",(.73,.87,1),15,(.20,3.17,2.18),target=(.23,2.61,1.32),size=.09)
        self.beam.data.spot_size=1.02
        self.beam.data.spot_blend=.62
        self.ceiling=light("Warm trailer practical","AREA",(1.,.72,.43),21,(0,-.72,1.92),target=(0,.82,.99),size=.51)
        door=light("Amber porch practical","AREA",(1.,.64,.35),49,(.24,2.79,1.87),target=(.32,4.4,1.),size=.45)
        rim=light("Cold wet canopy bounce","AREA",(.39,.57,.76),85,(2.8,3.95,4.5),target=(0,2.7,.35),size=2.0)
        window=light("Dim blue through the side glass","AREA",(.45,.65,.87),11,(-1.23,.39,1.52),target=(.65,.12,.90),size=.56)
        diffuser=material("Aged amber dome",(.54,.332,.152),emission=.41)
        block("Interior dome housing",(0,-.23,1.975),(.34,.27,.055),self.trim,.028)
        block("Interior dome diffuser",(0,-.24,1.934),(.281,.209,.057),diffuser,.022)
        self.raster_lights=(self.beam,self.ceiling,door,rim,window)

    def frame(self, role, u, frame):
        t=frame/30
        close=ease((u-.20)/.64)
        for anchor,x,y,z,speed in self.rain:
            anchor.location=(x+(z-speed*t)%3.6*.11,y,(z-speed*t)%3.6-.16)
        self.june.pose(t,.4,turn=-.37)
        # The copied line is heard outside while Cal remains still.
        spoken=u*(QUOTE_FRAMES-1)-QUOTE_LEAD
        mouth=0.
        if role=="inside_voice":
            mouth=(.40+.57*abs(math.sin(spoken*.49)))*ease(spoken/4)*ease((QUOTE_SPEECH-spoken)/5)
        self.cal.pose(t,2.1,turn=.28,speech=mouth)
        self.eli.pose(t,3.5,turn=.56)
        reveal=close if role=="fourth" else float(role not in ("arrival","count","june","cal","eli"))
        turn=close if role=="turn_to_you" else float(role in ("door_glass","your_jacket"))
        self.fourth.pose(t,4.6,lean=.31*reveal,turn=-.13-1.00*turn)
        self.outside.location.y=2.99
        self.outside.location.x=.225
        self.outside.location.z=0 if role in ("door_glass","your_jacket") else -10
        self.outside.rotation_euler.z=-.14
        self.door.rotation_euler.z=.010*sum(math.exp(-((u-k)/.032)**2) for k in KNOCKS) if role=="knocks" else 0.
        self.beam.data.energy=24 if role in ("door_glass","your_jacket") else 8
        self.ceiling.data.energy=21.*(1-.055*math.sin(t*.8))
        eye=(.01,-2.64,1.39)
        focal=(.08,.63,1.02)
        lens=25
        if role=="arrival":
            eye=mix((2.47,7.10,1.47),(1.92,5.66,1.51),ease(u))
            focal=(.64,2.56,1.20)
            lens=21
        elif role=="count":
            focal=mix((-.56,-.25,1.12),(.45,.95,1.08),ease(u))
            lens=16
        elif role in ("june","cal","eli"):
            focal={"june":(-1.01,-.58,1.08),"cal":(1.00,-.23,1.14),"eli":(1.00,1.67,1.13)}[role]
            lens=32
        elif role in ("fourth","turn_to_you"):
            eye=mix((-.12,-1.68,1.37),(-.25,-1.28,1.34),close)
            focal=(-.98,1.11,1.15)
            lens=39
        elif role in ("inside_voice","cal_silent","check_cal"):
            eye=(.10,-1.82,1.36)
            focal=(1.00,-.27,1.19)
            lens=34
        elif role in ("knocks","outside_voice"):
            eye=(.13,-1.13,1.38)
            focal=mix((.43,2.50,1.12),(.22,2.55,1.49),ease(u))
            lens=35 if role=="outside_voice" else 28
        elif role in ("door_glass","your_jacket"):
            eye=mix((.07,.55,1.45),(.14,1.36,1.55),close) if role=="door_glass" else (.14,1.36,1.55)
            focal=(.21,2.83,1.51) if role=="door_glass" else mix((.23,2.82,1.48),(.90,2.41,1.30),ease((u-.14)/.56))
            lens=25
        walk=1. if role in ("arrival","door_glass") else .12
        self.camera.location=(eye[0]+.010*walk*math.sin(t*9),eye[1],eye[2]+.016*walk*math.sin(t*17)+.004*math.sin(t*2.3))
        self.camera.data.lens=lens
        aim(self.camera,focal)
        self.camera.rotation_euler.rotate_axis("Z",.004*math.sin(t*1.41))
