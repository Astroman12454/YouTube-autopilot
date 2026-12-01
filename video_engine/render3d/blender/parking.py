"""A concrete garage with three sensor lights and handheld first-person optics."""
import math
import random
from types import SimpleNamespace

import bpy
from geometry import aim, attach, block, ellipsoid, empty, light, loft, material, tube
from last_bus_camera import curve
from parking_plan import marks
from second_passenger import glyphs
from second_passenger_plan import ease


class Stage:
    raster_interior=True
    raster_hall_mask=0.
    raster_exposure=1.27
    found_footage=True
    raster_only=True

    def __init__(self,view):
        if view!="pov":
            raise ValueError("Level B2 uses a handheld POV")
        data=bpy.data.cameras.new("Low-light handheld camera")
        data.sensor_fit="VERTICAL"
        data.clip_start=.024
        self.camera=bpy.data.objects.new("Low-light handheld camera",data)
        bpy.context.collection.objects.link(self.camera)
        bpy.context.scene.camera=self.camera
        self.air=SimpleNamespace(default_value=.025)
        self.build()
        self.creature()
        self.lights()

    def build(self):
        cold=material("Wet unsealed aggregate",(.179,.191,.175),roughness=.61,texture=(5,127,.010),finish="concrete")
        wall=material("Damp retaining-wall concrete",(.147,.164,.151),roughness=.8,texture=(5,117,.017),finish="concrete")
        dark=material("Crushed tar in construction seams",(.045,.054,.047),roughness=.89)
        pipe=material("Painted fire service pipe",(.131,.072,.054),roughness=.70,metallic=.35,texture=(6,116,.006),finish="metal")
        paint=material("Yellow lines worn through to aggregate",(.264,.229,.136),roughness=.80,texture=(7,147,.007),finish="concrete")
        stripe=material("Faded low olive stripe",(.125,.186,.153),roughness=.82,texture=(5,100,.012),finish="concrete")
        black=material("Stained steel around sensors",(.067,.080,.072),roughness=.61,metallic=.46)
        self.cover=material("Translucent cover with lamp off",(.13,.16,.13),roughness=.67)
        lit_cover=material("Patch of light inside the cover",(.49,.58,.47),roughness=.53,emission=1.6,finish="lamp")
        self.trays=[]
        dirty_water=material("Wet track film",(.168,.198,.191),roughness=.34,metallic=.25,texture=(5,132,.002),finish="concrete")
        exit_marker=material("Faded wall number",(.302,.340,.239),roughness=.70,emission=.13)
        block("Floor",(.04,4.0,-.091),(9.05,15.92,.17),cold)
        block("Ceiling with molded formwork",(.04,4.0,2.742),(9.1,15.90,.145),wall)
        for side in (-1,1):
            x=4.46*side
            block("Concrete side retaining wall",(x,4.0,1.34),(.18,15.88,2.68),wall)
            block("Low painted stripe",(x-side*.096,4.0,.62),(.017,15.80,.46),stripe)
            tube("Suspended pipe in the lane",[(side*3.79,-3.78,2.467),(side*3.76,9.3,2.467),
                       (side*3.47,11.38,2.467)],.032,pipe)
        block("Far wall",(0,11.89,1.33),(9.02,.16,2.66),wall)
        for i in range(10):
            y=-3.6+i*1.52
            block("Floor expansion joint",(0,y,.000),(8.88,.013,.004),dark)
            block("Uneven ceiling join",(0,y,2.665),(8.89,.018,.009),dark)
        rng=random.Random(926)
        for bay,y in enumerate((.17,4.14,8.67)):
            block("Beam above the motion sensor",(0,y,2.567),(8.91,.37,.242),wall,.008)
            for side in (-1,1):
                x=side*1.50
                block("Shuttered concrete column",(x,y,1.336),(.526,.629,2.674),cold,.013)
                block("Scraped painted band",(x,y-.321,.79),(.514,.015,.37),stripe,.006)
                for z in (.85,1.73):
                    block("Recessed column formwork seam",(x,y-.319,z),(.515,.011,.007),dark)
                block("Paint where bumper touched",(x,y-.321,.281),(.495,.014,.11),paint,.003)
                block("Small stop for a parked car",(side*3.03,y+.29,.054),(1.23,.20,.106),cold,.017)
                block("Parking bay paint at the edge",(side*2.00,y+.13,.001),(.051,2.86,.003),paint)
            block("Fluorescent tray in bay "+str(bay),(0,y-.20,2.408),(.422,.669,.064),black,.015)
            block("Sodium lamp cover in bay "+str(bay),(0,y-.20,2.370),(.346,.546,.032),self.cover,.011)
            lit=empty("Illuminated cover at bay "+str(bay),(0,y-.20,2.343))
            self.trays.append(attach(block("Light behind dirty glass",(0,0,0),(.313,.504,.017),lit_cover,.006),lit))
        for i in range(31):
            x=rng.uniform(-2.2,2.3); y=rng.uniform(-1.6,10.6)
            spot=ellipsoid("Shallow dull wet patches",(x,y,.000),(rng.uniform(.09,.36),rng.uniform(.22,.62),.003),dirty_water)
            spot.rotation_euler.z=rng.uniform(-.4,.4)
        glyphs("B2","Garage level on the column",(1.50,-.152,1.995),exit_marker,.203)
        block("Shallow drain",(-.40,2.34,.005),(.26,.26,.007),black,.009)
        for i in range(7):
            block("Wet service drain rib",(-.40,2.231+i*.033,.010),(.224,.009,.006),pipe,.003)
        # A second pair of fingertips holds the roof of the nearest pillar in the opening.
        egg=material("Pale marks hidden on the underside",(.207,.195,.145),roughness=.86)
        for x,z in ((1.302,2.428),(1.348,2.451)):
            p=ellipsoid("Two fingertip ridges above the level number",(x,-.179,z),(.019,.007,.039),egg)
            p.rotation_euler.y=-.32

    def creature(self):
        cloth=material("Filthy raincoat on the other side of the light",(.048,.051,.041),
                       roughness=.87,texture=(6,126,.008),finish="fabric")
        flesh=material("Pitted gray skin in the shadows",(.109,.098,.075),roughness=.89,
                       texture=(8,155,.008),finish="concrete")
        hole=material("An eye hidden below its brow",(.021,.017,.014),roughness=.94)
        sheen=material("Single cold reflection in the eye",(.282,.307,.246),roughness=.33,emission=.49)
        self.entity=empty("Passenger from beyond the sensor lights")
        attach(loft("Very narrow shoulders with sloping sides",[(.87,.108,.107,.026),(1.08,.124,.131,0),
            (1.39,.141,.129,.001),(1.62,.174,.094,-.01),(1.79,.187,.079,-.036),
            (1.88,.069,.061,-.058)],cloth,25,subdiv=1),self.entity)
        self.head=empty("Impossible tilt below a stretched neck",(.016,-.105,2.080),self.entity)
        attach(tube("Stretched neck joining the shoulder",[(-.013,.018,-.217),(-.012,.013,-.139),
                    (.005,.008,-.099)],.048,flesh),self.head)
        face=attach(loft("Incomplete asymmetrical pale face",[(-.129,.026,.037,-.023),(-.088,.057,.055,-.019),
            (-.036,.075,.069,-.010),(.038,.098,.073,-.010),(.113,.078,.058,.012),
            (.154,.026,.028,.027)],flesh,34,subdiv=1),self.head)
        for v in face.data.vertices:
            x,y,z=v.co
            v.co.x += .017*(z/.15)**2
            if y<-.03:
                v.co.y += .023*math.exp(-((x+.036)/.023)**2-((z-.032)/.019)**2)
                v.co.y -= .028*math.exp(-(x/.019)**2-((z+.004)/.024)**2)
        attach(ellipsoid("Occluded eye socket",(-.045,-.080,.032),(.018,.009,.008),hole),self.head)
        attach(ellipsoid("Unblinking point in the socket",(-.047,-.089,.032),(.0038,.0032,.004),sheen),self.head)
        attach(tube("Narrow mouth pulling to one side",[(-.041,-.068,-.052),(-.006,-.079,-.065),
                     (.023,-.067,-.057)],.0046,hole),self.head)
        attach(tube("Coat sleeve below the knee",[(.128,.01,1.73),(.197,-.002,1.17),
                       (.172,-.033,.78),(.201,-.066,.50)],.057,cloth),self.entity)
        self.grip=empty("Hook: long fingers along the concrete edge",(1.267,-.16,1.54))
        attach(loft("Thin palm of the unseen arm",[(0.,.042,.024,0),(.09,.044,.026,0),
             (.143,.028,.021,0)],flesh,16,subdiv=1),self.grip)
        for i in range(4):
            x=(i-1.5)*.021
            attach(tube("Hooked long finger on concrete",[(x,-.005,.071),(x-.014,-.014,.028),
                         (x-.036,-.02,-.043-(i%2)*.018)],.0095,flesh),self.grip)

        self.claw=empty("Arm that reaches out of the pillar's occlusion")
        dirty=material("Split blackened cuffs",(.057,.053,.038),roughness=.92,
                       texture=(5,117,.010),finish="fabric")
        scar=material("Wet split skin on knuckles",(.144,.122,.082),roughness=.75,
                      texture=(7,140,.008),finish="concrete")
        attach(tube("Long flattened wrist in the torn cuff",[(.32,.16,-.06),(.19,.084,-.014),
                     (.095,.024,.002),(.012,0,.001)],.031,dirty),self.claw)
        palm=attach(ellipsoid("Narrow palm bent against the aris",(0.,-.015,.002),(.061,.030,.044),scar),
                    self.claw)
        palm.rotation_euler.y=-.32
        self.fingers=[]
        for i,z in enumerate((.031,.010,-.014,-.036)):
            base=empty("Knuckle curling at the light boundary",(-.032,-.023,z),self.claw)
            length=(.113,.148,.154,.118)[i]
            attach(tube("First bent phalanx",[(0,0,0),(-length*.35,-.021,-.013),
                     (-length*.68,-.040,-.024)],.009,scar),base)
            tip=empty("Terminal finger curl",(-length*.68,-.039,-.024),base)
            attach(tube("Terminal phalanx wrapping the concrete",[(0.,0.,0.),(-length*.31,-.008,-.020),
                       (-length*.41,.008,-.039)],.0067,scar),tip)
            self.fingers.append((base,tip))
        attach(tube("Thumb kept beneath the column",[(.043,-.004,.003),(.011,-.032,-.044),
                    (-.017,-.052,-.057)],.012,scar),self.claw)

    def lights(self):
        self.sensor=light("Physically projected sensor light","SPOT",(.71,.81,.65),0.,(0,8.39,2.334),
                          target=(.96,8.29,.50),size=.28)
        self.sensor.data.spot_size=.99
        self.sensor.data.spot_blend=.74
        self.key=light("Weak green egress spill","AREA",(.43,.69,.50),31.,(-.62,-.69,2.08),
                       target=(1.03,.19,1.10),size=.62)
        # Fill-free negative space. The unused lights keep the shared raster contract.
        self.raster_lights=(self.sensor,self.key,
            light("No side wash","AREA",(.5,.5,.5),0.,(0,8.2,2.1),target=(0,8.1,.2)),
            light("No distant wash","AREA",(.5,.5,.5),0.,(0,2.2,2.1),target=(0,2.1,.2)),
            light("No arch wash","AREA",(.5,.5,.5),0.,(0,4.2,2.1),target=(0,4.1,.2)))

    def configure_timeline(self,boundaries):
        self.c=marks(boundaries)
        self.end=boundaries[-1]
        m=self.c
        self.eye=((0,(.015,-1.69,1.58)),(m["stop"],(.054,-1.08,1.59)),
                   (m["strike"]-2,(.054,-1.08,1.59)),(m["cut"],(-.053,-1.24,1.50)))
        self.yaw=tuple(sorted(dict(((0,(.435,.095)),(m["stop"],(.05,.024)),
                  (m["ring"]+19,(-.178,-.042)),(m["far"]+8,(.073,.022)),
                  (m["mid"]-10,(.026,-.008)),(m["mid"]+26,(.171,.037)),
                  (m["near"]+18,(.461,-.017)),(m["hush"]+3,(.339,-.005)),
                  (m["reveal"]-3,(.339,-.005)),(m["strike"]-4,(.707,.106)),
                  (m["cut"],(.685,.115)))).items()))

    def frame(self,role,u,frame):
        t=frame/30.
        m=self.c
        def wave(mark,width):
            return math.exp(-((frame-m[mark])/width)**2)
        dip=max(wave("far_flicker",2.4),wave("first_step",2.8)*.6,wave("second_step",2.0)*.62)
        pulse=.87+.065*math.sin(23.4*t)+.050*math.cos(40.9*t+.8)
        bay,energy=8.38,0.
        if m["far"]<=frame<m["mid"]:
            energy=155.*ease(frame,m["far"],m["far"]+4)*(1.-ease(frame,m["mid"]-14,m["mid"]-4))
        elif m["mid"]<=frame<m["near"]:
            bay=4.03
            energy=133.*ease(frame,m["mid"],m["mid"]+4)*(1.-ease(frame,m["near"]-16,m["near"]-3))
        elif m["near"]<=frame<m["hush"]:
            bay=.07
            energy=86.*ease(frame,m["near"],m["near"]+5)*(1.-ease(frame,m["hush"]-9,m["hush"]))
        elif frame>=m["reveal"]:
            bay=.06
            energy=41.*ease(frame,m["reveal"],m["reveal"]+5)*(1.-.78*ease(frame,m["strike"],m["cut"]))
        self.sensor.location=(.09,bay-.20,2.338)
        if frame>=m["reveal"]:
            self.sensor.location=(.03,-.83,2.41)
            aim(self.sensor,(1.23,-.27,1.76))
        else:
            aim(self.sensor,(1.13,bay-.26,1.21))
        active=energy*pulse*(1.-.89*dip)
        self.sensor.data.energy=active
        self.sensor.data.spot_size=.67 if frame>=m["reveal"] else .99
        slot=2 if bay>7 else 1 if bay>2 else 0
        for index,tray in enumerate(self.trays):
            tray.hide_render=active<4 or index!=slot
        self.raster_lamp_output=.13+.33*min(1.,active/133.)
        hook=1.-ease(frame,3,14)
        self.key.data.energy=(30.+77.*hook)*(1.-.77*ease(frame,m["hush"]-7,m["hush"]+3))
        self.grip.location=(1.178+.27*(1.-hook),-.195,1.58-.22*(1.-hook))
        # The body changes bays under the unlit portions of the take.
        root_keys=(
            (0,(1.665,8.64,0.)),(m["far"]+7,(1.515,8.51,0.)),
            (m["mid"]-5,(1.488,4.11,0.)),(m["mid"]+10,(1.350,4.11,0.)),
            (m["near"]-4,(1.487,.296,0.)),(m["hush"],(1.468,.296,0.)),
            (m["reveal"],(1.437,.295,0.)),(m["strike"],(1.70,.57,0.)),
        )
        self.entity.location=curve(root_keys,frame)
        twist=ease(frame,m["reveal"]+4,m["strike"]-2)
        self.entity.rotation_euler=(.035,.013+.065*twist,-.25-.20*twist)
        self.head.rotation_euler=(.12+.27*twist,-.31+.67*twist,-.181-.26*twist)
        reach=ease(frame,m["reveal"]+2,m["strike"]-3)
        jab=ease(frame,m["strike"]-3,m["cut"]-1)
        self.claw.location=(1.68-.45*reach-.27*jab,.20-.42*reach-.27*jab,
                            1.65+.083*reach+.12*jab)
        self.claw.rotation_euler=(-.08+.51*jab,.03-.38*reach,-.04-.66*jab)
        for i,(base,tip) in enumerate(self.fingers):
            curl=ease(frame,m["reveal"]+8+i*2,m["strike"]-2+i)
            base.rotation_euler.y=(.12+.09*i)*curl+.14*jab
            tip.rotation_euler.y=(.65+.12*(i%2))*curl-.42*jab
        x,y,z=curve(self.eye,frame)
        yaw,pitch=curve(self.yaw,frame)
        impact=sum(math.exp(-((frame-f)/2.8)**2) for f in m["steps"])
        breath=math.sin(t*2.42)*.006
        shake=wave("strike",6.1)*.025
        self.camera.location=(x+.006*math.sin(t*9.5)+shake*math.cos(t*62.),
                              y,z+breath-.025*impact)
        yaw+=.006*math.sin(t*12.)+shake*math.sin(t*71.)
        pitch+=.006*math.cos(t*10.6)+shake*math.cos(t*68.)
        self.camera.data.lens=22.5+3.1*ease(frame,m["mid"]+25,m["near"])-2.5*ease(frame,m["reveal"],m["strike"])
        aim(self.camera,(self.camera.location.x+math.sin(yaw),self.camera.location.y+math.cos(yaw),
                         self.camera.location.z+math.tan(pitch)))
        self.camera.rotation_euler.rotate_axis("Z",.012*math.sin(t*4.9)+.006*math.sin(t*13.9)+shake)
        search=.63*wave("far",7)+.40*wave("far_flicker",6)+.70*wave("near",7)+.91*wave("reveal",8)
        drop=float(any(0<=frame-p<3 for p in (1,m["far_flicker"],m["near"]+2,m["strike"]-2)))
        self.tape=(min(1.,search),drop,float(frame>=m["cut"]),.98+.045*pulse)
        self.tape_frame=float(frame)
