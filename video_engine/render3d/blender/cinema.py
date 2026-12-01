"""A native cinema set where the projector casts a real moving shadow."""
import math
from types import SimpleNamespace

import bpy
from mathutils import Vector

from cinema_plan import marks
from geometry import aim, attach, block, ellipsoid, empty, light, loft, material, place_segment, tube
from last_bus_camera import curve, sightline
from second_passenger import glyphs
from second_passenger_plan import ease


class Passenger:
    def __init__(self, wool, lining, skin):
        self.root=empty("Passenger walking in the projector beam")
        self.chest=empty("Overcoat and hips",parent=self.root)
        attach(loft("Tailored coat body",[(.77,.146,.121,0),(.86,.167,.134,0),(1.08,.167,.121,0),
            (1.24,.185,.118,0),(1.39,.222,.105,.013),(1.45,.177,.088,.015),
            (1.51,.072,.062,.007)],wool,22,subdiv=1),self.chest)
        attach(tube("Heavy coat's collar",[(-.086,-.043,1.441),(0,-.076,1.465),(.073,-.049,1.47)],
                    .024,lining),self.chest)
        self.head=empty("Passenger's head", (0,.018,1.658),self.chest)
        attach(ellipsoid("Continuous neck inside the coat collar",(0,.007,-.146),(.053,.056,.084),skin),self.head)
        face=attach(loft("Head with narrow asymmetrical temple",[(-.116,.046,.054,.003),(-.088,.071,.070,.003),
            (-.051,.083,.086,-.005),(.029,.098,.086,.001),(.081,.081,.077,.012),
            (.130,.042,.049,.022)],skin,30,subdiv=1),self.head)
        for v in face.data.vertices:
            x,y,z=v.co
            if y<-.02:
                v.co.y-=.036*math.exp(-(x/.021)**2-((z+.014)/.036)**2)
                v.co.y+=.018*math.exp(-((abs(x)-.042)/.021)**2-((z-.026)/.014)**2)
        attach(loft("Greasy cropped hair",[(.067,.088,.083,.021),(.094,.089,.082,.022),
            (.13,.053,.063,.029),(.145,.027,.039,.028)],lining,24,subdiv=1),self.head)
        attach(ellipsoid("Dark ear catching the side light",(.085,-.005,-.003),(.012,.017,.031),skin),self.head)
        for side in (-1,1):
            attach(ellipsoid("Eye inside deep socket",(side*.042,-.075,.023),(.012,.006,.0037),lining),self.head)
        attach(tube("Closed uneven lips",[(-.027,-.078,-.060),(.002,-.087,-.064),(.025,-.079,-.055)],
                    .0027,lining),self.head)
        self.arms=[]
        self.legs=[]
        for side in (-1,1):
            arm=empty("Sleeve pivot",(side*.17,.018,1.405),self.chest)
            attach(tube("Heavy sleeve over bent elbow",[(0,0,0),(side*.067,.014,-.15),(side*.052,-.026,-.298),
                       (side*.037,-.085,-.42)],.056,wool),arm)
            attach(ellipsoid("Resting knuckles",(side*.035,-.086,-.464),(.035,.035,.068),skin),arm)
            self.arms.append((side,arm))
            thigh=attach(loft("Tapered trouser thigh",[(-.08,.073,.072,0),(.13,.092,.084,0),
                         (.60,.075,.069,0),(1.10,.057,.063,0)],lining,14),self.root)
            shin=attach(loft("Tapered trouser shin",[(-.04,.060,.062,0),(.24,.065,.062,0),
                         (.68,.057,.056,0),(1.10,.046,.045,0)],lining,14),self.root)
            shoe=attach(block("Dark leather toe",(0,0,0),(.125,.24,.080),lining,.022),self.root)
            self.legs.append((side,thigh,shin,shoe))

    def pose(self, pos, yaw, walk, stride, sit, turn, t):
        self.root.location=pos
        self.root.rotation_euler.z=yaw
        self.chest.location=(0,.13*sit,-.43*sit+.013*walk*math.sin(stride*2))
        self.chest.rotation_euler.x=.023*math.sin(t*1.94)+.071*sit
        self.head.rotation_euler=(.041+.12*turn,-.05-.084*turn,-.13+1.53*turn)
        for side,arm in self.arms:
            arm.rotation_euler.x=side*math.sin(stride)*walk*.26-.55*sit
        for side,thigh,shin,shoe in self.legs:
            phase=stride+(math.pi if side<0 else 0)
            foot=Vector((side*.102,-.26*sit+math.cos(phase)*.24*walk,
                         .079+.10*max(0.,math.sin(phase))*walk))
            knee=Vector((side*.100,-.25*sit-.083+.074*math.cos(phase)*walk,.432-.013*sit))
            hip=Vector((side*.099,.018+.16*sit,.87-.39*sit))
            place_segment(thigh,hip,knee)
            place_segment(shin,knee,foot)
            shoe.location=(foot.x,foot.y-.052,foot.z-.036)


class Stage:
    raster_interior=True
    raster_hall_mask=0.
    raster_exposure=1.38

    def __init__(self,view):
        if view!="pov":
            raise ValueError("This episode uses a continuous aisle eyeline")
        data=bpy.data.cameras.new("Cinema aisle viewpoint")
        data.sensor_fit="VERTICAL"
        data.clip_start=.026
        self.camera=bpy.data.objects.new("Cinema aisle viewpoint",data)
        bpy.context.collection.objects.link(self.camera)
        bpy.context.scene.camera=self.camera
        bpy.context.scene.view_settings.exposure=.29
        self.air=SimpleNamespace(default_value=.010)
        self.build()
        self.lighting()

    def build(self):
        carpet=material("Carpet worn along the aisle",(.153,.087,.063),texture=(6,148,.009),finish="fabric")
        edge=material("Darker edge around the carpet",(.079,.045,.040),texture=(7,131,.006),finish="fabric")
        wall=material("Green-blue acoustic wall panels",(.117,.170,.164),texture=(5,104,.008),finish="concrete")
        upper=material("Muted plaster over the acoustic treatment",(.167,.202,.170),texture=(3,115,.010),finish="concrete")
        wood=material("Stained oak rail and blackened seat frame",(.094,.074,.051),texture=(5,129,.006),roughness=.54)
        fabric=material("Worn oxblood mohair seats",(.242,.065,.052),texture=(4,131,.012),finish="fabric")
        ridge=material("Seat seam piping",(.161,.064,.045),texture=(7,150,.004),finish="fabric")
        curtain=material("Deep crimson curtain",(.103,.030,.025),texture=(5,121,.007),finish="fabric")
        screen=material("Matte cinema screen",(.535,.541,.460),roughness=.9,texture=(5,143,.002))
        console=material("Old projector casing",(.129,.142,.135),roughness=.58,metallic=.21,texture=(5,100,.004))
        glass=material("Port glass with a blue-green edge",(.239,.305,.263),roughness=.20,metallic=.56)
        silk=material("Dull gold auditorium signage",(.356,.279,.145),roughness=.68,emission=.13)
        lamp=material("Yellow aisle fixture optics",(.68,.37,.128),roughness=.56,emission=.58)
        block("Floor slab",(0,2.14,-.095),(7.81,12.95,.18),edge)
        block("Central aisle carpet",(0,2.14,.005),(1.58,12.8,.014),carpet,.004)
        for side in (-1,1):
            block("Fabric sidewall",(side*3.93,2.14,1.32),(.126,12.91,2.63),wall)
            block("Upper wall",(side*3.93,2.14,3.54),(.124,12.91,1.84),upper)
            block("Continuous picture molding",(side*3.853,2.14,2.60),(.049,12.83,.083),wood,.008)
            block("Seat row skirting",(side*3.849,2.14,.138),(.052,12.83,.268),wood,.008)
            block("Aisle hem",(side*.794,2.14,.012),(.053,12.9,.012),edge,.003)
            for i in range(8):
                y=-3.83+i*1.66
                block("Sound panel with beveled lining",(side*3.846,y,1.47),(.072,1.52,1.69),wall,.022)
                block("Wall guide light housing",(side*3.79,y,.396),(.092,.123,.114),wood,.008)
                block("Guide light slit",(side*3.74,y,.389),(.014,.089,.030),lamp,.004)
        block("Back wall acoustic baffle",(0,-4.33,2.12),(7.90,.12,4.24),wall)
        block("Rear projection shelf",(0,-2.62,1.334),(1.39,.36,.069),wood,.013)
        for side in (-1,1):
            block("Rear shelf brackets",(side*.51,-2.69,.67),(.069,.092,1.33),wood)
        block("Portable projector",(0,-2.63,1.458),(.34,.23,.19),console,.019)
        ellipsoid("Projector port",(0,-2.503,1.48),(.064,.033,.062),glass)
        for i in range(8):
            block("Vent stamped in projector",(-.13,-2.69+i*.020,1.555),(.099,.006,.003),wood)
        block("Ceiling above the beam",(0,2.14,4.29),(7.92,12.96,.14),upper)
        for y in (-2.3,.28,2.79,5.31,7.82):
            block("Felt ceiling cross beam",(0,y,4.174),(7.79,.188,.150),wall,.009)
        block("Cinema screen frame",(0,8.44,2.272),(5.09,.154,2.868),wood,.025)
        block("Screen surface",(0,8.336,2.271),(4.87,.033,2.634),screen,.006)
        block("Stage fascia below the screen",(0,8.075,.23),(6.92,.56,.45),wood,.013)
        for side in (-1,1):
            for i in range(12):
                x=side*(2.55+i*.105)
                pipe=[(x+.035*math.sin(j*.52+i),8.163+.039*math.cos(i),.48+j*.39) for j in range(10)]
                tube("Velvet folds beside the screen",pipe,.067,curtain)
        for row,y in enumerate((-1.51,-.03,1.58,3.26,4.89,6.42),4):
            for side in (-1,1):
                for i in range(4):
                    x=side*(1.105+i*.647)
                    block("Fixed auditorium seat back",(x,y,1.00),(.583,.16,.723),fabric,.075)
                    block("Piping around seat back",(x,y+.089,1.268),(.516,.012,.014),ridge,.006)
                    block("Side seat cast leg",(x+side*.26,y+.10,.255),(.062,.371,.48),wood,.008)
                    block("Polished hardwood armrest",(x+side*.285,y+.21,.738),(.083,.454,.058),wood,.020)
                    if row==7 and side==1 and i==0:
                        self.pivot=empty("Spring hinge for the seat beside the aisle",(x,y+.085,.535))
                        attach(block("Folding Row Seven seat pad",(0,.255,.033),(.559,.488,.123),fabric,.053),self.pivot)
                        attach(block("Seat piping over leading edge",(0,.455,.056),(.507,.015,.020),ridge,.008),self.pivot)
                    else:
                        pad=block("Unoccupied folding pad",(x,y+.183,.749),(.527,.151,.416),fabric,.047)
                        pad.rotation_euler.x=.18
            plaque=empty("Aisle row label")
            attach(block("Milled seat row badge",(.813,y+.10,.753),(.040,.116,.058),wood,.007),plaque)
            if row==7:
                glyphs("ROW 7","Row Seven brass letters",(.835,y+.154,.762),silk,.032,plaque,outward=True)
        wool=material("Charcoal coat soaked at its edges",(.052,.059,.052),texture=(5,123,.005),finish="fabric")
        lining=material("Old coat lining and hair",(.033,.039,.034),texture=(6,111,.004),finish="fabric")
        skin=material("Pale contour from the screen",(.104,.094,.069),roughness=.78,texture=(5,120,.005))
        self.presence=Passenger(wool,lining,skin)

    def lighting(self):
        self.projector=light("Projector with physical cast shadows","SPOT",(.81,.91,.86),0.,(0,-2.49,1.48),
                              target=(0,8.33,2.18),size=.09)
        self.projector.data.spot_size=.54
        self.projector.data.spot_blend=.46
        fill=light("Faint aisle reflection","AREA",(.72,.63,.48),53.,(-1.97,-.66,2.40),
                        target=(0,1.78,.52),size=1.32)
        side=light("Exit glow near the front","AREA",(.52,.74,.72),48.,(-3.1,5.62,2.87),
                        target=(0,4.2,1.12),size=1.21)
        ceiling=light("Dim indirect glow from the side wall","AREA",(.51,.68,.74),38.,(.42,6.78,3.67),
                           target=(0,3.29,.49),size=1.93)
        self.seat_light=light("Reflected screen edge near row seven","AREA",(.70,.79,.69),21.,(2.26,5.06,2.27),
                              target=(1.03,3.45,1.16),size=.68)
        self.raster_lights=(self.projector,fill,side,ceiling,self.seat_light)

    def configure_timeline(self,boundaries):
        self.cues=m=marks(boundaries)
        start=(.008,.36,1.65)
        stop=(.024,3.54,1.65)
        end=(-.12,3.46,1.63)
        forward=sightline(stop,(0,8.33,2.22))
        right=sightline(stop,(1.119,3.64,.53))
        dark=sightline(end,(1.13,3.58,1.18))
        self.eyes=((0,start),(m["walk_start"],start),(m["stop"],stop),(m["turn"]-6,stop),
                   (m["turn"]+19,end))
        looks=((0,(-.29,.041)),(m["light"]-9,(-.08,.064)),(m["light"]+24,forward),
               (m["shadow_start"],forward),(m["shadow_stop"]-3,(.131,.074)),
               (m["seat"]-28,(.131,.064)),(m["seat"]+15,right),
               (m["pan"]+7,right),(m["reveal"],dark),(m["turn"]+8,dark))
        self.looks=tuple(sorted(dict(looks).items()))

    def frame(self,role,u,frame):
        t=frame/30.
        m=self.cues
        def step_wave(strikes,wide,signed=False):
            return sum(((-1)**i if signed else 1.)*math.exp(-((frame-f)/wide)**2)
                       for i,f in enumerate(strikes))
        impact=step_wave(m["steps"],3.4)
        sway=step_wave(m["steps"],6.2,True)
        x,y,z=curve(self.eyes,frame)
        yaw,pitch=curve(self.looks,frame)
        self.camera.location=(x+.023*sway,y,z-.027*impact+.003*math.sin(t*2.15))
        inspect=ease(frame,m["seat"]-24,m["seat"]+20)*(1.-ease(frame,m["reveal"]-42,m["reveal"]))
        self.camera.data.lens=25.+5.*inspect-4.*ease(frame,m["reveal"]-45,m["reveal"])
        aim(self.camera,(self.camera.location.x+math.sin(yaw),self.camera.location.y+math.cos(yaw),
                         self.camera.location.z+math.tan(pitch)))
        self.camera.rotation_euler.rotate_axis("Z",.016*sway+.006*math.sin(t*1.77))
        shimmer=1.+.037*math.sin(t*16.1)+.022*math.sin(t*27.)
        beam=ease(frame,m["light"],m["light"]+11)
        fade=.89*ease(frame,m["seat"]-8,m["seat"]+24)
        self.projector.data.energy=1030.*beam*shimmer*(1.-fade)
        sit=ease(frame,m["seat"]-5,m["seat"]+15)
        self.pivot.rotation_euler.x=1.40*(1.-ease(frame,m["seat"],m["seat"]+12))
        cross=ease(frame,m["shadow_start"]-13,m["shadow_stop"])
        lane=ease(frame,m["shadow_stop"]-8,m["seat"]-6)
        # The shadow is cast by the same geometry that reaches the seat.
        root=(-.77+1.28*cross+.60*lane,1.19+2.51*lane,0.)
        turn=ease(frame,m["turn"],m["turn"]+15)
        walk=max(0.,ease(frame,m["shadow_start"],m["shadow_start"]+9)-
                 ease(frame,m["seat"]-18,m["seat"]-3))
        stride=math.pi*(frame-m["other"][0])/max(1.,(m["other"][-1]-m["other"][0])/5)
        rotation=1.10*(1.-lane)+math.pi*lane
        self.presence.pose(root,rotation,walk,stride,sit,turn,t)
        self.seat_light.data.energy=10.+17.*ease(frame,m["reveal"],m["turn"]+5)
