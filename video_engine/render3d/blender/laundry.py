"""A basement laundry with a practical dryer, working latch and locked exit."""
import math
import random
from types import SimpleNamespace

import bpy
from geometry import aim, attach, block, ellipsoid, empty, light, loft, material, mesh, tube
from laundry_plan import marks, ranges
from second_passenger import glyphs
from second_passenger_plan import ease


def mix(a,b,u):
    return tuple(x+(y-x)*u for x,y in zip(a,b))


def ring(name, x, y, z, outer, inner, mat, depth=.012, n=56):
    verts=[]
    for r,h in ((outer,0.),(inner,0.),(outer,depth),(inner,depth)):
        verts.extend((x+r*math.cos(math.tau*i/n),y+h,z+r*math.sin(math.tau*i/n)) for i in range(n))
    faces=[]
    for i in range(n):
        j=(i+1)%n
        faces.extend(((i,j,j+n,i+n),(i+2*n,i+3*n,j+3*n,j+2*n),
                      (i,i+2*n,j+2*n,j),(i+n,j+n,j+3*n,i+3*n)))
    return mesh(name,verts,faces,mat,smooth=True)


class Stage:
    raster_interior=True
    raster_hall_mask=0.
    raster_exposure=1.39

    def __init__(self,view):
        if view!="pov":
            raise ValueError("The laundry is staged around a single observer")
        camera=bpy.data.cameras.new("Laundry POV")
        camera.sensor_fit="VERTICAL"
        camera.clip_start=.024
        self.camera=bpy.data.objects.new("Laundry POV",camera)
        bpy.context.collection.objects.link(self.camera)
        bpy.context.scene.camera=self.camera
        bpy.context.scene.view_settings.exposure=.29
        self.air=SimpleNamespace(default_value=.005)
        self.materials()
        self.room()
        self.appliances()
        self.presence()
        self.lighting()

    def materials(self):
        self.tile=material("Wet gray-green linoleum",(.186,.202,.176),roughness=.57,texture=(5,136,.006),finish="terrazzo")
        self.green=material("Painted low masonry",(.126,.184,.146),roughness=.78,texture=(4,89,.011),finish="concrete")
        self.plaster=material("Yellowed limewashed basement walls",(.252,.226,.166),roughness=.8,texture=(4,96,.009),finish="concrete")
        self.enamel=material("Chipped cream appliance enamel",(.322,.329,.261),roughness=.47,metallic=.16,texture=(5,160,.004),finish="metal")
        self.steel=material("Worn steel drum and bolt",(.226,.254,.235),roughness=.43,metallic=.57,texture=(5,135,.005),finish="metal")
        self.black=material("Powdered rubber and service void",(.038,.054,.049),roughness=.80,texture=(4,120,.004))
        self.oxidized=material("Painted iron",(.098,.135,.119),metallic=.45,roughness=.57,texture=(5,111,.006),finish="metal")
        self.rust=material("Oxidized red primer",(.282,.102,.056),roughness=.85,texture=(5,90,.009),finish="concrete")
        self.paper=material("Creased paper",(.354,.332,.234),roughness=.88,texture=(5,90,.003))
        self.ink=material("Old notice lettering",(.066,.065,.051),roughness=.75)
        self.lens=material("Blown glass edge reflection",(.234,.324,.329),roughness=.30,metallic=.45,emission=.18)
        self.glow=material("Warm laundry fluorescent",(.70,.77,.61),emission=1.1,finish="lamp")

    def room(self):
        block("Concrete underneath vinyl", (0,.39,-.08),(4.55,5.08,.16),self.tile)
        for i in range(10):
            block("Long floor tile joint",(-2.20+.49*i,.40,.003),(.008,5.06,.004),self.black)
        for i in range(12):
            block("Crosswise tile joint",(0,-2.14+.47*i,.003),(4.54,.007,.004),self.black)
        block("Low concrete ceiling",(0,.38,2.77),(4.59,5.14,.14),self.plaster)
        block("Appliance wall",(0,2.91,1.35),(4.59,.14,2.70),self.green)
        for side in (-1,1):
            x=side*2.28
            block("Basement side masonry",(x,.38,1.34),(.13,5.08,2.67),self.plaster)
            block("Two tone painted low wall",(x-side*.072,.38,.48),(.026,5.08,.96),self.green)
            block("Scuffed baseboard",(x-side*.085,.38,.087),(.031,5.08,.165),self.black,.008)
        for x,w in ((-1.465,1.46),(1.485,1.47)):
            block("Partition around locked door",(x,-1.986,1.34),(w,.14,2.68),self.plaster)
        block("Doorhead",(0,-1.986,2.449),(1.46,.14,.445),self.green)
        for x in (-.738,.738):
            block("Housing around service door",(x,-1.895,1.095),(.098,.20,2.20),self.steel,.009)
        block("Door lintel",(0,-1.897,2.198),(1.55,.189,.083),self.steel,.012)
        block("Dark floor behind door",(0,-2.55,-.03),(1.50,1.10,.066),self.green)
        block("Poorly lit utility wall beyond",(0,-3.15,1.39),(2.03,.12,2.78),self.black)
        self.exit=empty("Service door hinge axis",(-.696,-1.915,0))
        attach(block("Heavy utility door metal leaf",(.69,0,1.077),(1.387,.080,2.145),self.green,.014),self.exit)
        for x in (.12,1.26):
            attach(block("Reinforcing section",(x,.049,1.02),(.022,.023,1.94),self.oxidized,.004),self.exit)
        attach(block("Bolt anchor welded to door",(1.168,.069,1.238),(.252,.062,.105),self.rust,.008),self.exit)
        self.bolt=empty("Engaged inside slide bolt",(1.214,.111,1.24),self.exit)
        attach(block("Horizontal locking bar",(.027,0,0),(.287,.067,.039),self.steel,.009),self.bolt)
        attach(block("Knob of the slide bolt",(-.036,.04,0),(.047,.079,.065),self.steel,.014),self.bolt)
        block("Fixed receiver at the jamb",(.713,-1.83,1.239),(.087,.096,.125),self.rust,.008)
        attach(ellipsoid("Inside pull on the service door",(1.194,.101,.991),(.053,.038,.058),self.steel),self.exit)
        attach(block("Warning placard above lock",(.668,.046,1.66),(.43,.025,.237),self.paper,.004),self.exit)
        glyphs("SERVICE","Utility warning notice",(.668,.060,1.69),self.ink,.062,self.exit,outward=True)
        for x0 in (-1.,1.):
            tube("Conduit with right angle",[(x0*2.16,-1.69,2.48),(x0*2.16,2.52,2.48),
                 (x0*2.16,2.67,2.42),(x0*2.16,2.67,2.03)],.025,self.oxidized)
        block("Utility work surface",(-1.90,-.72,.92),(.49,1.12,.068),self.oxidized,.013)
        for y in (-1.18,-.22):
            block("Counter support",(-1.93,y,.45),(.057,.062,.923),self.steel,.008)
        block("Dented detergent carton",(-1.91,-.76,1.065),(.20,.15,.23),self.paper,.012)

    def appliance(self,x,hero=False):
        y=2.12
        z=.945
        # The four panels form the cabinet around a real circular recess.
        for xx in (x-.505,x+.505):
            block("Enamel cabinet side",(xx,2.53,.61),(.16,.83,1.20),self.enamel,.018)
        block("Enamel apron",(x,2.50,.286),(1.142,.804,.573),self.enamel,.018)
        block("Top controls housing",(x,2.51,1.468),(1.151,.818,.289),self.enamel,.017)
        block("Recess behind drum",(x,2.888,.976),(.97,.046,.83),self.black,.008)
        ring("Dark annulus behind main window",x,2.164,z,.426,.343,self.black,.348)
        ring("Spun steel lining",x,2.43,z,.337,.308,self.steel,.103)
        for i in range(12):
            angle=math.tau*i/12
            vane=block("Drum perforated rib",(x+.277*math.sin(angle),2.486,z+.277*math.cos(angle)),(.045,.274,.026),self.steel,.004)
            vane.rotation_euler.y=angle
        block("Payment plate",(x-.292,2.085,1.509),(.24,.062,.117),self.oxidized,.006)
        block("Slot in payment plate",(x-.287,2.05,1.516),(.093,.010,.009),self.black,.002)
        ellipsoid("Selector with grime around rim",(x+.31,2.09,1.524),(.056,.026,.057),self.black)
        if hero:
            label=empty("Laundry service label")
            attach(block("Yellowed OUT OF ORDER paper",(x,2.085,1.472),(.306,.020,.128),self.paper,.003),label)
            glyphs("OUT OF ORDER","Out of order paper lettering",(x,2.070,1.473),self.ink,.044,label)
        door=empty("Dryer porthole hinge",(x-.366,2.087,z))
        attach(ring("Dark rubber porthole gasket",.366,0,0,.402,.331,self.black,.039),door)
        attach(ring("Brushed window surround",.366,-.043,0,.396,.364,self.steel,.038),door)
        attach(ring("Glint along convex glass rim",.366,-.039,0,.345,.337,self.lens,.010),door)
        # Thin curved highlights leave the drum and the hand readable in the window.
        for radius,angles in ((.296,(1.83,2.60)),(.311,(1.70,2.19)),(.302,(-1.20,-.77))):
            points=[(.366+radius*math.cos(t),-.021,radius*math.sin(t))
                    for t in (angles[0]+(angles[1]-angles[0])*i/13 for i in range(14))]
            attach(tube("Soft highlight following the window curvature",points,.0023,self.lens),door)
        latch=empty("Porthole tongue",(.744,-.06,.003),door)
        attach(block("Dryer door latch handle",(0,0,0),(.065,.045,.112),self.oxidized,.010),latch)
        attach(block("Rubbed latch edge",(.006,-.028,.002),(.034,.009,.071),self.steel,.008),latch)
        if hero:
            self.laundry_door=door
            self.latch=latch

    def appliances(self):
        for x in (-1.30,0.,1.30):
            self.appliance(x,x==0.)
        tube("Disconnected power cable from machine",[(.491,2.31,.45),(.559,2.18,.25),(.613,1.98,.039),
             (.561,1.79,.019),(.517,1.67,.022),(.610,1.58,.024),(.727,1.54,.039)],.013,self.black)
        plug=empty("Unplugged rubber plug",(.755,1.516,.044))
        plug.rotation_euler.z=-.42
        attach(block("Plug body visible on the tile",(0,0,0),(.083,.112,.063),self.oxidized,.013),plug)
        for x in (-.018,.018):
            attach(block("Exposed metal plug blade",(x,-.069,-.002),(.010,.045,.025),self.steel,.002),plug)
        block("Inactive wall outlet",(.71,2.85,.29),(.115,.021,.148),self.paper,.005)

    def presence(self):
        skin=material("Pale hand behind glass",(.204,.167,.122),roughness=.78,texture=(5,130,.006),finish="concrete")
        nail=material("Dirty fingertips",(.137,.115,.084),roughness=.74)
        self.hand=empty("Hand inside drum",(.009,2.26,.905))
        attach(ellipsoid("Pressed palm and wrist",(.004,0,.025),(.074,.042,.098),skin),self.hand)
        attach(tube("Narrow wrist entering the drum",[(.003,.094,-.126),(.007,.062,-.074),(.003,.007,-.048)],.034,skin),self.hand)
        for i,(x,length) in enumerate(((-.055,.140),(-.022,.171),(.014,.177),(.046,.145))):
            attach(tube("Tapered bent knuckle chain",[(x,-.008,.072),(x*1.14,-.024,.106),
                (x*1.27,-.031,length+.040),(x*1.32,-.017+.003*i,length+.069)],.015-i*.0005,skin),self.hand)
            attach(ellipsoid("Tip of a pale finger",(x*1.32,-.017+.003*i,length+.065),(.011,.013,.024),nail),self.hand)
        attach(tube("Thumb braced across drum",[(.061,.014,.026),(.096,-.012,.059),(.123,-.026,.117)],.019,skin),self.hand)
        shade=material("Figure held in the service opening",(.044,.046,.035),roughness=.77)
        glint=material("Faint reflection at one eye",(.195,.146,.094),emission=.21,roughness=.45)
        self.watcher=empty("Shape just beyond the locked door",(.553,-2.24,0))
        attach(loft("Uneven rising shoulder in service recess",[(.68,.17,.117,.020),(1.18,.196,.137,.018),
                    (1.51,.231,.113,0),(1.63,.081,.065,0)],shade,22,subdiv=1),self.watcher)
        attach(ellipsoid("Head presented in the narrow opening",(.004,.016,1.765),(.098,.084,.144),shade),self.watcher)
        attach(ellipsoid("Off-center glint in the service recess",(-.023,.095,1.791),(.004,.002,.003),glint),self.watcher)

    def lighting(self):
        spot=light("Focused spill onto powered-off dryer","SPOT",(.70,.83,.80),58.,(-.53,1.06,2.55),
                   target=(.05,2.14,.96),size=.14)
        spot.data.spot_size=1.19
        spot.data.spot_blend=.52
        self.ceiling=light("Uneven main fluorescent","AREA",(.76,.87,.70),42.,(0,.31,2.64),
                           target=(0,1.4,.51),size=.90)
        spill=light("Concrete return at the back","AREA",(.69,.79,.69),21.,(-.97,2.00,2.49),
                    target=(.38,1.02,.37),size=.77)
        floor=light("Small sidelight crossing the disconnected plug","AREA",(.73,.81,.81),14.,(1.11,1.17,.47),
                    target=(.70,1.53,.04),size=.35)
        self.return_light=light("Faint amber through the utility door","AREA",(1.,.60,.28),18.,(.54,-2.63,2.06),
                                target=(.48,-1.58,1.55),size=.36)
        block("Ceiling fixture body",(0,.32,2.671),(.29,1.05,.077),self.oxidized,.02)
        block("Main fluorescent cover",(0,.32,2.626),(.235,.94,.045),self.glow,.007)
        self.raster_lights=(spot,self.ceiling,spill,floor,self.return_light)
        self.glow_node=self.glow.node_tree.nodes.get("Principled BSDF").inputs["Emission Strength"]

    def configure_timeline(self,boundaries):
        self.cues=marks(boundaries)
        self.shots=ranges(boundaries)

    def frame(self,role,u,frame):
        m=self.cues
        t=frame/30.
        def wave(mark,width):
            return math.exp(-((frame-m[mark])/width)**2)
        dryer_hits=wave("dryer1",2.4)+wave("dryer2",2.4)
        hall_hits=wave("door1",2.6)+wave("door2",2.5)
        swing=ease(frame,m["swing"],self.shots["empty"][1]-5)
        self.laundry_door.rotation_euler.z=-1.52*swing-.024*dryer_hits
        self.latch.rotation_euler.y=.25*ease(frame,m["latch"],m["latch"]+6)
        fingers=ease(frame,m["hand"]-6,m["hand"]+2)*(1.-ease(frame,m["latch"]-17,m["latch"]-3))
        self.hand.location=(.016-.026*fingers,2.73-.574*fingers,.39+.494*fingers)
        self.hand.rotation_euler=(.06-.18*fingers,.13-.19*fingers,-.04)
        damage=ease(frame,m["door2"]-2,m["bolt"]+8)
        fault=max(.13,1.-.40*hall_hits-.64*damage+.22*wave("crack",5.2))
        self.ceiling.data.energy=42.*fault
        self.raster_lamp_output=fault
        self.glow_node.default_value=1.1*fault
        hall_open=ease(frame,m["crack"],m["final"]+6)
        snap=ease(frame,m["final"]-3,m["final"]+7)
        self.exit.rotation_euler.z=.132*hall_open+.31*snap+.012*hall_hits
        self.bolt.location.x=1.214-.09*ease(frame,m["bolt"],m["bolt"]+7)
        self.watcher.location=(.690,-2.23+.16*snap,0.)
        self.watcher.rotation_euler.y=-.018*hall_open
        self.return_light.data.energy=10.+46.*hall_open

        eye=(.13,.73,1.56)
        focal=(.01,2.13,.96)
        lens=29.
        roll=.004*math.sin(t*5)
        if role=="power":
            eye=(.685,1.01,1.10)
            focal=(.752,1.51,.048)
            lens=44.
        elif role=="dead_dryer":
            eye=(.14,.50,1.55)
            focal=(.03,2.10,1.22)
            lens=28.
        elif role=="first_knock":
            eye=(.22,1.04,1.42)
            focal=(.10,2.09,.98)
            lens=40.
        elif role=="second_knock":
            eye=(-.14,1.26,1.36)
            focal=(.0,2.12,.925)
            lens=48.
        elif role=="lean":
            eye=mix((.10,.85,1.49),(.06,1.43,1.30),ease(u,.07,.94))
            focal=(.009,2.14,.958)
            lens=35.
        elif role=="hand":
            eye=mix((.07,1.30,1.21),(.13,1.12,1.35),ease(u,.26,.81))
            focal=(.02,2.13,1.029)
            lens=39.
        elif role=="latch":
            eye=(.48,1.31,1.22)
            focal=(.368,2.039,.952)
            lens=57.
        elif role=="empty":
            eye=(.12,.95,1.48)
            focal=(0,2.38,.954)
            lens=35.
        elif role=="recoil":
            eye=mix((.12,.93,1.45),(.07,.18,1.54),ease(u,.05,.97))
            focal=(.04,2.14,.99)
            lens=24.
            roll+=.024*wave("retreat",4.1)
        elif role=="look_back":
            eye=(.08,.14,1.54)
            yaw=math.radians(178.*ease(u,.10,.95))
            focal=(eye[0]+math.sin(yaw),eye[1]+math.cos(yaw),1.52)
            lens=22.
            roll=-.045*math.sin(math.pi*u)
        elif role=="door_knocks":
            eye=(.08,.12,1.55)
            focal=(.137,-1.93,1.26)
            lens=30.
        elif role=="bolt":
            eye=(.525,-.93,1.48)
            focal=(.571,-1.813,1.239)
            lens=48.
        elif role=="crack":
            eye=(.62,-.80,1.49)
            focal=(.662,-1.96,1.64)
            lens=40.
        elif role=="inside":
            eye=mix((.70,-.81,1.52),(.72,-.70,1.60),ease(u,.21,.92))
            focal=(.69,-2.13,1.70)
            lens=39.
            roll=.038*ease(u,.18,.81)
        shock=.014*(dryer_hits+hall_hits)+.018*wave("final",3.9)
        self.camera.location=(eye[0]+shock,eye[1],eye[2]+.003*math.sin(t*3)-shock)
        self.camera.data.lens=lens
        aim(self.camera,focal)
        self.camera.rotation_euler.rotate_axis("Z",roll+shock*.6)
