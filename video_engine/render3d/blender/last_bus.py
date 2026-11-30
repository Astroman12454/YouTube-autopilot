"""Wet street and an original first-person bus-shelter horror sequence."""
import math
import random
from types import SimpleNamespace

import bpy

from bedroom import smooth, engage
from character import face_shell
from geometry import aim, attach, block, ellipsoid, empty, light, loft, material, tube
from last_bus_plan import BREATH, CONTACTS, REVEAL, SCRAPE


def mix(a,b,t):
    return tuple(p + (q-p)*t for p,q in zip(a,b))


def contact_motion(role,u):
    contacts=CONTACTS.get(role,())
    if not contacts:
        return 0.,0.
    impact=sum(math.exp(-((u-beat)/.025)**2) for beat in contacts)
    sway=sum((-1)**i * math.exp(-((u-beat)/.058)**2) for i,beat in enumerate(contacts))
    return impact,sway


class Stranger:
    """Grounded adult silhouette whose face is visible only during the turn."""
    def __init__(self,name,position,coat,skin,hair,shoes,mouth):
        self.root=empty(name,position)
        self.body=empty(name+" shoulders",parent=self.root)
        attach(loft("Worn overcoat torso",[(.73,.18,.123,.024),(.94,.181,.120,0),
                    (1.12,.174,.103,.017),(1.35,.232,.121,.018),(1.49,.179,.092,0),
                    (1.54,.063,.063,0)],coat,22,subdiv=1),self.body)
        attach(tube("Double-breasted opening",[(.018,-.095,.85),(.017,-.121,1.07),(.037,-.108,1.34),(.070,-.075,1.48)],
                    .005,hair),self.body)
        attach(tube("Raised collar",[(-.079,-.040,1.496),(0,-.072,1.478),(.077,-.040,1.503)],.014,coat),self.body)
        for side in (-1,1):
            x=side*.136
            attach(loft("Continuous trouser leg",[(.082,.055,.058,-.006),(.33,.068,.063,.007),
                        (.65,.081,.071,0),(.94,.096,.085,.01)],hair,12),empty("Leg", (x,0,0), self.root))
            attach(block("Heavy shoe fixed on wet paving",(x,-.059,.043),(.127,.245,.086),shoes,.023),self.root)
            attach(tube("Sleeve from shoulder to wrist",[(side*.168,.02,1.435),(side*.222,.035,1.262),
                        (side*.232,.008,1.114),(side*.204,-.053,.963)],.058,coat),self.body)
            attach(ellipsoid("Partly hidden hand",(side*.205,-.056,.921),(.041,.032,.061),skin),self.body)
        self.head=empty("Tilted skull", (0,0,1.677), self.body)
        attach(ellipsoid("Neck",(0,.012,-.132),(.056,.052,.078),skin),self.head)
        face=attach(face_shell("Asymmetric jaw and recessed eyes",skin),self.head)
        for vertex in face.data.vertices:
            x,y,z=vertex.co
            vertex.co.x+=.012*(z+.12)/.25
            if y<-.04:
                vertex.co.y-=.012*math.exp(-((abs(x)-.055)/.026)**2-((z+.040)/.027)**2)
        attach(loft("Folded old wool cap",[(.061,.102,.092,.023),(.080,.105,.099,.020),
                    (.117,.091,.087,.023),(.146,.053,.062,.028),(.156,.018,.030,.028)],
                    hair,24,subdiv=1),self.head)
        brim=attach(ellipsoid("Downturned cap peak",(0,-.091,.059),(.094,.054,.013),coat),self.head)
        brim.rotation_euler.x=.145
        attach(ellipsoid("Nasal tip",(0,-.105,-.018),(.014,.016,.014),skin),self.head)
        lid=material(name+" shaded eyelids",(.184,.119,.089),roughness=.78)
        sclera=material(name+" subdued sclera",(.225,.183,.151),roughness=.54)
        for side in (-1,1):
            x=side*.043
            attach(ellipsoid("Deep eye socket",(x,-.079,.019),(.014,.007,.007),lid),self.head)
            attach(ellipsoid("Visible sclera",(x,-.084,.019),(.011,.004,.004),sclera),self.head)
            attach(ellipsoid("Iris and pupil",(x-.002,-.087,.019),(.0045,.003,.0039),hair),self.head)
            attach(tube("Upper eyelid fold",[(x-.010,-.081,.021),(x,-.088,.024),(x+.010,-.081,.021)],.0018,lid),self.head)
            attach(tube("Dark, low eyebrow",[(x-.014,-.077,.033),(x,-.081,.037),(x+.013,-.074,.033)],.0021,hair),self.head)
            attach(ellipsoid("Present ear",(side*.093,.006,-.009),(.013,.019,.032),skin),self.head)
            attach(tube("Corner of the raised cheek",[(side*.047,-.076,-.025),(side*.055,-.074,-.046),
                        (side*.042,-.082,-.071)],.0019,lid),self.head)
        attach(tube("Uneven closed-lip smile",[(-.046,-.073,-.060),(-.024,-.088,-.071),(0,-.093,-.073),
                                  (.026,-.087,-.067),(.048,-.074,-.050)],.0035,mouth),self.head)
        teeth=material(name+" faint upper teeth",(.287,.230,.174),roughness=.69)
        attach(tube("Teeth in the split lip",[(-.021,-.088,-.068),(0,-.095,-.070),(.023,-.087,-.064)],
                    .0017,teeth),self.head)

    def pose(self,t,heading,lean,turn):
        self.root.rotation_euler.z=heading
        self.body.rotation_euler.x=lean+.005*math.sin(t*1.57)
        self.head.rotation_euler=(.06+.021*math.sin(t*1.37),turn*.65, .025*math.sin(t*.91))


class Stage:
    raster_interior=True
    raster_hall_mask=0.
    raster_exposure=1.52

    def __init__(self,view):
        if view!="pov":
            raise ValueError("The bus shelter uses the walking viewer's eyeline")
        data=bpy.data.cameras.new("Street-level subjective camera")
        data.sensor_fit="VERTICAL"
        data.clip_start=.028
        self.camera=bpy.data.objects.new("Street-level subjective camera",data)
        bpy.context.collection.objects.link(self.camera)
        bpy.context.scene.camera=self.camera
        bpy.context.scene.view_settings.exposure=.36
        self.air=SimpleNamespace(default_value=.006)
        self.street()
        self.shelter()
        coat=material("Dark umber wool with worn elbows",(.106,.087,.073),texture=(4,105,.003),finish="fabric")
        skin=material("Weathered pale skin",(.272,.192,.139),texture=(5,115,.005))
        hair=material("Rain-dark hair and trousers",(.057,.054,.052),texture=(8,115,.003),finish="fabric")
        sole=material("Wet leather",(.042,.048,.051),texture=(7,80,.002),roughness=.57)
        mouth=material("Recesses and lips",(.075,.032,.027),roughness=.63)
        self.far=Stranger("Man beneath streetlight",(-5.84,7.05,.16),coat,skin,hair,sole,mouth)
        self.near=Stranger("Man at the shelter",(-.08,5.17,.16),coat,skin,hair,sole,mouth)
        self.lighting()

    def street(self):
        rng=random.Random(636)
        asphalt=material("Rain-dark aggregate asphalt",(.071,.085,.086),roughness=.46,texture=(7,123,.012),finish="concrete")
        concrete=material("Wet canted sidewalk blocks",(.184,.175,.146),roughness=.63,
                          texture=(3,89,.010),finish="concrete")
        stone=material("Darker joints and curb edge",(.102,.121,.118),roughness=.65,
                       texture=(8,95,.010),finish="concrete")
        yellow=material("Faded road paint",(.252,.215,.125),roughness=.67,texture=(8,110,.003),finish="concrete")
        water=material("Rain-filled road depressions",(.080,.095,.093),roughness=.16,metallic=.48)
        block("Continuous roadway",(-3.45,8,-.075),(5.13,42,.15),asphalt)
        for side,x in ((-1,-6.04),(1,-.86)):
            block("Curb retaining face",(x,7,.075),(.176,38,.16),stone,.013)
            for i in range(30):
                y=-12+i*1.21
                block("Jointed curb top",(x,y,.146),(.193,1.205,.035),concrete,.004)
            width=2.9 if side<0 else 4.35
            center=x+side*width/2
            block("Sidewalk underside",(center,7,.064),(width,39,.153),stone)
            for i in range(27):
                y=-10+i*1.31
                mat=concrete if i%5 else stone
                block("Jointed sidewalk slab",(center,y,.142),(width-.043,1.297,.04),mat,.0035)
                block("Pavement expansion stripe",(center+.25,y,.162),(.005,1.28,.002),stone)
        for i in range(12):
            y=-10+3.4*i
            block("Worn lane dash",(-3.48,y,.003),(.093,1.07,.004),yellow)
        for i in range(34):
            y=rng.uniform(-6,20)
            x=rng.uniform(-5.79,-1.02)
            a=rng.uniform(.08,.41)
            puddle=ellipsoid("Thin wet asphalt patch",(x,y,.001),(a,rng.uniform(.20,1.2),.004),water)
            puddle.rotation_euler.z=rng.uniform(-.14,.14)
        brick=material("Damp rust-colored commercial brick",(.142,.103,.071),texture=(4,89,.008),finish="concrete")
        trim=material("Window stone and lintels",(.122,.121,.105),texture=(5,83,.006),finish="concrete")
        dark=material("Dirty dark storefront glass",(.059,.103,.109),roughness=.34,metallic=.32)
        for side,x in ((-1,-8.47),(1,3.35)):
            for j in range(7):
                y=-7+j*4.64
                block("Dark row building",(x,y,2.63),(1.01,4.57,5.27),brick,.019)
                face=x-side*.53
                for z in (.29,2.15,2.25,3.00,4.52):
                    block("Facade string course",(face,y,z),(.095,4.59,.054),trim,.005)
                for wy in (y-1.05,y+1.10):
                    for z,h in ((1.39,1.31),(3.67,.88)):
                        block("Recessed window trim",(face-side*.033,wy,z),(.08,.98,h+.12),trim,.007)
                        block("Smoke-stained storefront pane",(face-side*.087,wy,z),(.020,.83,h),dark,.009)
                        block("Window sash stile",(face-side*.098,wy,z),(.027,.031,h),trim)
        for y in (-2.0,10.30,16.9):
            post=material("Iron fence finish "+str(y),(.070,.082,.083),metallic=.43,texture=(7,99,.005),finish="metal")
            for i in range(12):
                block("Iron railing upright",(-7.41,y+i*.26,.62),(.026,.026,.94),post,.004)
            for z in (.26,1.05):
                block("Long iron rail",(-7.41,y+1.42,z),(.039,3.04,.043),post,.005)
        self.steel=material("Weathered muted green street steel",(.101,.151,.133),metallic=.52,roughness=.46,
                            texture=(7,104,.004),finish="metal")
        self.lamp_y=7.28
        pole=loft("Cast street lamp pole",[(.15,.095,.095,0),(.39,.085,.085,0),(.53,.058,.058,0),
                  (2.93,.030,.030,0),(3.12,.029,.029,0)],self.steel,14)
        pole.location=(-6.51,self.lamp_y,0)
        tube("Curved streetlight arm",[(-6.51,self.lamp_y,2.98),(-6.46,self.lamp_y,3.16),
             (-6.31,self.lamp_y,3.25),(-6.10,self.lamp_y,3.25),(-5.95,self.lamp_y,3.22)],.035,self.steel)
        block("Streetlight cast head",(-5.92,self.lamp_y,3.23),(.24,.16,.095),self.steel,.027)
        glow=material("Warm sodium diffuser",(.65,.44,.22),roughness=.37,emission=1.2,finish="lamp")
        block("Streetlight diffuser",(-5.92,self.lamp_y,3.177),(.199,.124,.03),glow,.008)

    def shelter(self):
        damp=material("Watermarked translucent shelter panels",(.098,.144,.153),roughness=.48,
                      texture=(5,103,.004),metallic=.28,finish="metal")
        roof=material("Dirty beige composite canopy underside",(.211,.211,.157),texture=(6,115,.004),finish="concrete")
        slat=material("Wet cedar bench slats",(.176,.127,.072),texture=(5,110,.005),roughness=.58)
        for x in (.06,2.17):
            for y in (3.99,7.15):
                block("Shelter square upright",(x,y,1.31),(.085,.089,2.30),self.steel,.009)
        for z in (.42,2.16):
            block("Shelter edge frame",(2.17,5.55,z),(.104,3.24,.085),self.steel,.009)
            block("Shelter side frame",(1.14,7.15,z),(2.12,.091,.088),self.steel,.009)
        for y in (4.47,5.51,6.55):
            block("Smoked back panel with open entrance",(2.215,y,1.28),(.036,1.005,1.71),damp,.003)
            block("Back wall mullion",(2.16,y+.523,1.28),(.064,.047,1.79),self.steel,.008)
        block("Far shelter glass against the city",(1.31,7.185,1.27),(1.62,.035,1.70),damp,.005)
        block("Rain-runoff canopy",(1.09,5.58,2.453),(2.61,3.54,.143),roof,.021)
        for y in (3.84,7.32):
            block("Folded canopy gutter",(1.09,y,2.466),(2.67,.081,.168),self.steel,.014)
        for y in (4.68,6.28):
            block("Bench foot",(1.83,y,.389),(.105,.096,.48),self.steel,.016)
            block("Bench bracket",(1.77,y,.603),(.409,.078,.067),self.steel,.01)
        for x in (1.58,1.69,1.80,1.91,2.02):
            block("Cedar seat",(x,5.48,.659),(.093,2.19,.056),slat,.014)
        for z in (.88,1.00,1.12):
            block("Cedar backrest",(2.045,5.48,z),(.055,2.19,.093),slat,.013)
        block("Old route board",(2.15,5.52,1.58),(.082,.48,.46),self.steel,.012)
        paper=material("Faded route paper",(.294,.296,.212),texture=(8,99,.003))
        block("Pale timetable face",(2.10,5.52,1.58),(.022,.39,.36),paper,.006)
        for j in range(8):
            block("Printed rule", (2.087,5.52,1.435+j*.04),(.004,.325,.003),self.steel)
        block("Stop sign post",(-.09,3.63,1.30),(.050,.054,2.60),self.steel,.007)
        block("Nocturnal stop marker",(-.09,3.63,2.31),(.068,.33,.265),paper,.024)

    def lighting(self):
        primary=light("Streetlight shadow and warm pool","SPOT",(1.,.72,.41),187.,(-5.92,self.lamp_y,3.14),
                      target=(-5.57,7.06,.14),size=.17)
        primary.data.spot_size=1.29
        primary.data.spot_blend=.56
        fill=light("Faint cold canopy bounce","AREA",(.49,.69,.86),31.,(1.79,4.87,2.29),
                   target=(.25,5.30,1.18),size=.69)
        bounce=light("Far shop spill","AREA",(.53,.72,.81),39.,(-6.50,5.04,2.64),target=(-4.13,6.96,.61),size=.95)
        street=light("Wet road cool bounce","AREA",(.53,.69,.85),45.,(-1.33,.53,3.37),target=(-2.92,6.63,.06),size=2.5)
        rim=light("Dim light across curb","AREA",(.54,.68,.75),25.,(-1.54,5.03,1.94),target=(.09,4.82,1.31),size=.97)
        self.rim=rim
        self.raster_lights=(primary,fill,bounce,street,rim)

    def frame(self,role,u,frame):
        t=frame/30
        impact,sway=contact_motion(role,u)
        shelter=(.41,4.39,1.71)
        eye=(.28,-2.14,1.70)
        focal=(.22,6.58,1.30)
        lens=25.
        surprise=0.
        appearance=role in ("near_face","two_men")
        self.far.pose(t,1.12,-.009,.15)
        self.near.root.location=(-.31,5.38,.16 if appearance else -6.)
        close=engage(u,REVEAL-.16,.26) if role=="near_face" else float(role=="two_men")
        self.near.pose(t,.72,-.035+.112*close,-.13-.17*close)
        self.rim.data.energy=21.+6.*close
        if role=="walking":
            eye=(.28,-5.49+3.35*(u+.07*math.sin(math.pi*u)),1.71)
            lens=22.
        elif role=="stop":
            focal=mix((.22,6.58,1.30),(-.96,6.22,1.40),engage(u,.20,.67))
            lens=22.
        elif role=="look_across":
            focal=mix((-.96,6.22,1.40),(-5.81,7.09,1.52),smooth(u))
            lens=26.
        elif role=="under_lamp":
            focal=(-5.82,7.17,1.43)
            eye=(.27,-1.93,1.70)
            lens=44.
        elif role=="hurry":
            eye=mix((.27,-1.93,1.72),shelter,u+.079*math.sin(math.pi*u))
            focal=mix((-.36,6.84,1.31),(.58,6.65,1.39),smooth(u))
            lens=22.
        elif role in ("lamp_again","still_shoes","extra_step"):
            eye=shelter
            focal=(-5.82,7.04,1.15)
            lens=34.
            if role=="still_shoes":
                focal=(-5.84,7.03,.45)
                lens=56.
            elif role=="extra_step":
                focal=mix((-5.82,7.04,1.15),(-3.70,6.88,1.28),engage(u,SCRAPE,.23))
                surprise=engage(u,SCRAPE,.15)*.006
        elif role in ("empty_bench","near_breath"):
            eye=shelter
            focal=(1.78,5.92,.72) if role=="empty_bench" else mix((1.51,5.67,.91),(.95,6.03,1.36),engage(u,BREATH,.41))
            lens=23.
            surprise=engage(u,BREATH,.20)*.013 if role=="near_breath" else 0.
        elif role=="near_face":
            recoil=engage(u,REVEAL+.13,.24)
            eye=(shelter[0]+.11*recoil,shelter[1]-.13*recoil,shelter[2]+.025*recoil)
            focal=mix((.95,6.03,1.36),(-.30,5.30,1.72),engage(u,REVEAL-.19,.29))
            lens=30.
            surprise=.018*recoil
        elif role=="two_men":
            eye=(.50,4.21,1.73)
            focal=(-2.76,6.91,1.45)
            lens=16.5
            surprise=.015
        self.camera.location=(eye[0]+sway*.021,eye[1],eye[2]-.025*impact+.004*math.sin(t*2.15))
        self.camera.data.lens=lens
        aim(self.camera,focal)
        self.camera.rotation_euler.rotate_axis("Z",surprise+.020*sway+.0032*math.sin(t*2.13))
