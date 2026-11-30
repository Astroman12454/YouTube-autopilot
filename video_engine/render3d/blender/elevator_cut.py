"""Action-driven POV coverage built on the existing elevator and actor geometry."""
import math

from elevator_cut_plan import cue_marks, ranges
from geometry import aim, attach, empty, ellipsoid, loft, material, tube
from second_passenger import Stage as Elevator
from second_passenger_plan import ease


def mix(a, b, weight):
    return tuple(x+(y-x)*weight for x,y in zip(a,b))


def blend(u,start=0.,stop=1.):
    return ease(u,start,stop)


class Stage(Elevator):
    raster_exposure=1.28

    def __init__(self,view):
        super().__init__(view)
        mask=material("Elevator figure's face in deep shadow",(.107,.081,.063),roughness=.85,
                      texture=(5,81,.004),finish="concrete")
        wool=material("Unlit hall silhouette cloth",(.037,.045,.042),roughness=.87,
                      texture=(7,118,.005),finish="fabric")
        self.reply_figure=empty("Passenger in the hallway blind spot",(.22,4.35,0.))
        attach(loft("Uneven narrow hallway shoulders",[(.41,.138,.113,.034),(.86,.161,.13,0),
            (1.17,.169,.115,0),(1.43,.231,.113,.028),(1.57,.14,.085,.032),
            (1.63,.068,.060,.019)],wool,24,subdiv=1),self.reply_figure)
        attach(ellipsoid("Hall silhouette back of neck",(.016,.039,1.644),(.064,.061,.099),mask),self.reply_figure)
        attach(loft("Narrow forehead inside the shadow",[(1.61,.043,.049,.004),(1.634,.068,.065,0),
            (1.69,.087,.078,.008),(1.78,.089,.092,.017),(1.85,.073,.080,.036),
            (1.891,.047,.051,.041)],mask,28,subdiv=1),self.reply_figure)
        attach(tube("Far arm hanging behind its torso",[(.137,.038,1.44),(.192,-.004,1.23),
            (.210,.018,1.02),(.174,-.017,.80)],.054,wool),self.reply_figure)

        socket=material("Deep pupil shadow",(.021,.017,.013),roughness=.92)
        wet=material("Faint eye reflection",(.211,.199,.161),roughness=.31,emission=.31)
        for side in (-1,1):
            x=.008+side*.033
            z=1.766+side*.005
            attach(ellipsoid("Narrow eye shadow",(x,-.071,z),(.011,.005,.006),socket),self.reply_figure)
            attach(ellipsoid("Single wet catchlight",(x+.001,-.078,z+.002),(.0024,.0018,.0018),wet),self.reply_figure)

        for side in (-1,1):
            x=side*.098
            attach(loft("Grounded hall trouser leg",[(.018,.043,.044,0),(.18,.059,.054,.008),
                (.43,.067,.067,0),(.67,.084,.075,.014),(.84,.088,.083,.01)],wool,12),
                empty("Hall hip line",(x,0.,0.),self.reply_figure))

    def configure_timeline(self,boundaries):
        self.cues=cue_marks(boundaries)
        self.ranges=ranges(boundaries)

    def frame(self,role,u,frame):
        m=self.cues
        t=frame/30.
        def at(name,index):
            return self.ranges[name][index]

        door_open=(.29*(1.-ease(frame,0,at("seam",1)-2))
                   + ease(frame,m["open"],at("open",1)-2)*(1.-ease(frame,m["close"],m["closed"])))
        for side,door in self.doors:
            door.location=(side*.785*door_open,1.202,0)
        damage=ease(frame,m["tap2"],m["tap2"]+10)
        dips=sum(math.exp(-((frame-m[name])/2.3)**2) for name in ("tap1","tap2"))
        flash=math.exp(-((frame-m["reveal"])/4.3)**2)
        broken=.55*damage
        light_output=max(.10,1.-.73*dips-broken)+.48*flash
        self.fixture.rotation_euler.y=.273*damage+.082*math.exp(-((frame-m["tap2"]-3)/4.6)**2)
        self.ceiling.data.energy=31.*light_output
        self.fixture_emission.default_value=.95*light_output
        self.raster_lamp_output=light_output
        self.raster_lights[2].data.energy=12.+8.*flash
        self.raster_lights[3].data.energy=53.*(1.-.78*ease(frame,at("whip",0),m["final_hit"]+3))
        edge_light=self.raster_lights[4]
        if frame>=m["closed"]:
            edge_light.location=(-.83,3.98,2.12)
            aim(edge_light,(.08,3.94,1.72))
            glint=math.exp(-((frame-(m["final_hit"]+2))/7.5)**2)
            edge_light.data.energy=4.+62.*glint
        else:
            edge_light.location=(-.09,.12,1.48)
            aim(edge_light,(.44,.57,2.06))
            edge_light.data.energy=4.+11.*flash
        self.floor_3.hide_render=frame>=m["tap2"]
        self.floor_4.hide_render=True
        self.car_1.hide_render=m["two"]<=frame<m["one"]
        self.car_2.hide_render=not self.car_1.hide_render
        self.hall_1.hide_render=frame<m["one"]
        self.hall_2.hide_render=not self.hall_1.hide_render
        drop=ease(frame,m["tap2"]+4,m["reveal"]+5)
        release=ease(frame,m["recoil"]+8,m["open"]+26)
        strike=math.exp(-((frame-(m["reveal"]+3))/6.7)**2)
        self.person.location=(.89-.44*drop+.21*release,.69-.48*strike+.10*release,
                              2.71-.50*drop+.34*release-.10*strike)
        self.person.rotation_euler=(.11*strike,.18*strike,.18*strike)
        self.head.rotation_euler=(.18+.16*strike,.42-.28*strike,-.29*strike)
        approach=ease(frame,m["reply"],m["final_hit"]+6)
        self.reply_figure.location=(1.87-1.68*approach,3.98-.32*approach,0.)
        self.reply_figure.rotation_euler=(.075*approach,-.038*approach,.05*approach)

        eye=(.01,-.81,1.58)
        focal=(.02,1.12,2.38)
        lens=29.
        roll=.004*math.sin(t*4.1)
        if role=="seam":
            eye=(.01,-.33,1.44)
            focal=(0,1.24,1.45)
            lens=44.
        elif role=="count_two":
            eye=mix((.018,-.53,1.68),(.009,-.49,1.68),blend(u))
            lens=39.+1.8*blend(u)
        elif role=="hold":
            eye=(-.14,-.88,1.60)
            focal=mix((-.73,.21,1.22),(-.57,.27,1.29),blend(u))
            lens=29.
        elif role=="listen":
            eye=(-.14,-.76,1.61)
            focal=mix((.71,-.32,1.45),(.74,-.06,1.78),blend(u,.18,.81))
            lens=25.
            roll-=.011*blend(u,.40,.83)
        elif role=="tap":
            eye=(.04,-.55,1.56)
            focal=(.06,-.018,2.48)
            lens=39.
        elif role=="cover":
            eye=(-.24,-.36,1.77)
            focal=(.32,.08,2.50)
            lens=43.
            roll+=.035*math.exp(-((frame-m["tap2"])/4.3)**2)
        elif role=="drop":
            eye=mix((.002,-.57,1.55),(-.12,-.70,1.53),blend(u,.20,.89))
            focal=mix((.20,.42,2.23),(.25,.36,2.02),blend(u,.13,.61))
            lens=34.
            roll=.043*blend(u,.10,.53)
        elif role=="recoil":
            eye=mix((-.28,-.45,1.62),(-.11,-.94,1.45),blend(u,.01,.77))
            focal=mix((.43,.45,2.10),(.036,1.13,1.52),blend(u,.21,.94))
            lens=24.
            roll=.073*(1.-blend(u,.14,.84))
        elif role=="open":
            eye=(-.10,-.94,1.48)
            focal=(.03,1.72,1.40)
            lens=22.
        elif role=="sill":
            eye=mix((-.10,-.94,1.48),(-.10,-.86,1.39),blend(u))
            focal=(.01,1.36,.15)
            lens=28.
            roll=.015*blend(u)
        elif role in ("bolt","threshold"):
            route=ease(frame,m["bolt"],m["hallway"])
            eye=mix((-.10,-.94,1.48),(.18,2.87,1.61),route)
            focal=(.14,4.62,1.39)
            lens=19. if role=="bolt" else 24.
            if role=="threshold":
                focal=mix((.14,4.62,1.39),(-.79,4.16,1.28),blend(u,.57,.97))
            roll=.012
        elif role=="count_one":
            eye=(.18,2.87,1.58)
            focal=(0,1.535,2.43)
            lens=37.
        elif role=="closing":
            eye=(.18,2.87,1.60)
            focal=(.03,1.24,1.56)
            lens=25.
        elif role=="quiet":
            eye=(.16,2.91,1.60)
            focal=(.09,1.47,1.38)
            lens=27.
            roll-=.013*blend(u,.75,.98)
        elif role=="whip":
            eye=(.11,2.95,1.61)
            angle=math.radians(-175.+169.*blend(u,.01,.98))
            focal=(eye[0]+math.sin(angle),eye[1]+math.cos(angle),1.72)
            lens=21.
            roll=-.042*(1.-blend(u,.64,1.))
        elif role=="dark":
            eye=(.11,2.97,1.63)
            focal=(.14,3.76,1.72)
            lens=31.+4.*blend(u)
            roll=-.016*(1.-blend(u))
        impact=sum(math.exp(-((frame-s)/2.8)**2) for s in m["steps"])
        sway=sum((-1)**i*math.exp(-((frame-s)/4.4)**2) for i,s in enumerate(m["steps"]))
        self.camera.location=(eye[0]+sway*.022,eye[1],eye[2]-.033*impact+.003*math.sin(t*5.4))
        self.camera.data.lens=lens
        aim(self.camera,focal)
        self.camera.rotation_euler.rotate_axis("Z",roll+sway*.02)
