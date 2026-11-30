"""An elevator practical, a continuous exit and a figure in the ceiling corner."""
import math
from types import SimpleNamespace

import bpy

from character import face_shell
from geometry import aim, attach, block, ellipsoid, empty, light, loft, material, tube
from last_bus_camera import curve, sightline
from second_passenger_plan import door_opening, ease, light_response, marks


def glyphs(text, name, location, mat, size, parent=None, outward=False):
    """Bake mesh letters so the same diegetic display works in every backend."""
    data=bpy.data.curves.new(name,"FONT")
    data.body=text
    data.align_x="CENTER"
    data.align_y="CENTER"
    data.size=size
    data.extrude=.00025
    obj=bpy.data.objects.new(name,data)
    bpy.context.collection.objects.link(obj)
    obj.rotation_euler=(math.pi/2,0,math.pi if outward else 0)
    obj.location=location
    obj.parent=parent
    obj.data.materials.append(mat)
    bpy.context.view_layer.update()
    raster_mesh=bpy.data.meshes.new_from_object(obj.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    baked=bpy.data.objects.new(name,raster_mesh)
    bpy.context.collection.objects.link(baked)
    baked.parent=parent
    baked.location=obj.location
    baked.rotation_euler=obj.rotation_euler
    bpy.data.objects.remove(obj,do_unlink=True)
    return baked


class Stage:
    raster_interior=True
    raster_hall_mask=0.
    raster_exposure=1.35

    def __init__(self,view):
        if view!="pov":
            raise ValueError("The elevator uses the passenger's eyeline")
        camera=bpy.data.cameras.new("Passenger eyeline")
        camera.sensor_fit="VERTICAL"
        camera.clip_start=.025
        self.camera=bpy.data.objects.new("Passenger eyeline",camera)
        bpy.context.collection.objects.link(self.camera)
        scene=bpy.context.scene
        scene.camera=self.camera
        scene.view_settings.exposure=.25
        self.air=SimpleNamespace(default_value=0.)
        self.materials()
        self.cabin()
        self.corridor()
        self.figure()
        self.lighting()

    def materials(self):
        self.wall=material("Aged brushed nickel",(.226,.237,.220),roughness=.46,metallic=.52,
                           texture=(4,117,.005),finish="metal")
        self.rib=material("Abraded nickel folds",(.296,.308,.286),roughness=.5,metallic=.55,
                          texture=(7,131,.004),finish="metal")
        self.black=material("Greasy rubber trims",(.062,.070,.063),roughness=.82,texture=(8,140,.004))
        self.floor=material("Dark terrazzo with polished traffic",(.112,.119,.104),roughness=.60,
                            texture=(4,145,.010),finish="terrazzo")
        self.floor_warm=material("Yellowed terrazzo tile",(.149,.141,.100),roughness=.61,
                                 texture=(4,151,.010),finish="terrazzo")
        self.plaster=material("Stained ochre painted plaster",(.247,.208,.155),roughness=.85,
                              texture=(4,112,.009),finish="concrete")
        self.amber=material("Amber diode digits",(.73,.31,.065),emission=2.3)
        self.green=material("Pale green passenger display",(.25,.67,.38),emission=2.6)
        self.crimson=material("Red permanent marker stain",(.52,.031,.022),roughness=.71)
        self.label=material("Old silk-screened letters",(.366,.379,.354),roughness=.69,emission=.12)
        self.diffuser=material("Aged translucent light diffuser",(.70,.72,.55),emission=1.3,
                               roughness=.48,finish="lamp")

    def cabin(self):
        block("Lift floor",(0,-.06,-.092),(2.16,2.65,.18),self.floor)
        block("Steel roof",(0,-.06,2.626),(2.13,2.62,.13),self.wall)
        block("Back of car",(0,-1.355,1.31),(2.08,.09,2.62),self.wall)
        for side in (-1,1):
            x=side*1.043
            block("Brushed wall", (x,-.06,1.31),(.10,2.64,2.62),self.wall)
            block("Sidewall lower protection",(x-side*.058,-.065,.153),(.036,2.57,.25),self.black,.008)
            for y in (-1.07,-.26,.52):
                block("Vertical steel join",(x-side*.053,y,1.30),(.007,.013,2.49),self.black)
            tube("Rounded side handrail",[(x-side*.036,-1.16,1.02),(x-side*.132,-1.12,1.02),
                 (x-side*.132,.95,1.02),(x-side*.040,1.01,1.02)],.029,self.rib)
        tube("Rear handrail",[(-.92,-1.24,1.02),(-.81,-1.18,1.02),(.81,-1.18,1.02),(.92,-1.24,1.02)],.029,self.rib)
        for y in (-.81,-.17,.47):
            block("Floor expansion line",(0,y,.003),(2.05,.009,.003),self.black)
        for x in (-.89,.89):
            block("Inner doorway steel jamb",(x,1.228,1.167),(.20,.18,2.32),self.rib,.013)
        block("Doorway header",(0,1.23,2.415),(1.97,.181,.324),self.wall,.016)
        block("Grooved hydraulic sill",(0,1.24,.012),(1.72,.32,.027),self.rib,.004)
        for y in (1.14,1.18,1.22,1.265,1.31):
            block("Sill groove",(0,y,.026),(1.65,.008,.004),self.black)
        self.doors=[]
        for side in (-1,1):
            root=empty("Sliding steel leaf")
            attach(block("Solid steel leaf",(side*.421,0,1.107),(.786,.100,2.205),self.wall,.009),root)
            for x in (side*.04,side*.73):
                attach(block("Brushed vertical stiffener",(x,-.056,1.084),(.012,.012,2.14),self.rib,.002),root)
            self.doors.append((side,root))
        panel=empty("Elevator occupancy and floor display",(0,1.107,2.406))
        attach(block("Recessed amber and green indicator",(0,0,0),(.64,.066,.203),self.black,.013),panel)
        glyphs("PASSENGERS","Occupancy caption",(.13,-.035,.051),self.label,.048,panel)
        glyphs("FLOOR","Floor caption",(-.16,-.035,.051),self.label,.043,panel)
        self.floor_3=glyphs("3","Floor three",(-.154,-.042,-.031),self.amber,.113,panel)
        self.floor_4=glyphs("4","Floor four",(-.154,-.042,-.031),self.amber,.113,panel)
        self.car_1=glyphs("1","One passenger in cabin",(.141,-.041,-.031),self.green,.116,panel)
        self.car_2=glyphs("2","Two passengers in cabin",(.141,-.041,-.031),self.green,.116,panel)
        block("Brushed control plate",(.948,-.10,1.257),(.031,.214,.66),self.rib,.006)
        for i in range(6):
            ellipsoid("Etched floor button",(.924,-.146+(i%2)*.080,1.036+(i//2)*.14),(.010,.025,.024),self.black)
        block("Emergency lamp on control plate",(.924,-.096,1.510),(.010,.061,.037),self.crimson,.004)
        block("Ceiling light steel mount",(.247,-.006,2.526),(.73,.48,.073),self.black,.019)
        self.fixture=empty("Lamp cover at a loose side hinge",(-.09,-.01,2.496))
        attach(block("Tilted light diffuser",(.328,0,-.025),(.653,.402,.040),self.diffuser,.023),self.fixture)
        attach(block("Light cover edge rim",(.328,.209,-.023),(.65,.020,.034),self.rib,.004),self.fixture)
        self.fixture_emission=self.diffuser.node_tree.nodes.get("Principled BSDF").inputs["Emission Strength"]
        block("Vent housing",(-.59,-.053,2.554),(.48,.85,.046),self.wall,.011)
        for i in range(10):
            block("Ceiling ventilation grille",(-.59,-.414+i*.079,2.528),(.42,.029,.007),self.black,.004)

    def corridor(self):
        block("Corridor terrazzo",(0,3.13,-.085),(3.97,3.54,.17),self.floor_warm)
        for i in range(8):
            x=-1.74+.50*i
            block("Exterior grout seam",(x,3.13,.004),(.014,3.53,.006),self.black)
        for i in range(7):
            y=1.52+i*.51
            block("Exterior grout seam",(0,y,.004),(3.95,.012,.006),self.black)
        block("Opposite corridor wall",(0,4.78,1.34),(4.06,.15,2.68),self.plaster)
        for side in (-1,1):
            block("Outer corridor side",(side*2.022,3.17,1.33),(.12,3.29,2.66),self.plaster)
            block("Worn corridor skirting",(side*1.948,3.16,.094),(.031,3.2,.18),self.black,.006)
            block("Lift surround brickwork",(side*1.43,1.37,1.31),(1.06,.28,2.64),self.plaster)
        block("Corridor ceiling",(0,3.11,2.688),(4.02,3.56,.13),self.plaster)
        block("Corridor overhead panel",(0,1.400,2.472),(1.83,.217,.36),self.wall,.008)
        block("Old opposite skirting",(0,4.694,.095),(4.0,.033,.18),self.black,.006)
        tube("Red scuff visible through door seam",[(-.085,4.69,1.56),(-.049,4.69,1.58),(-.016,4.69,1.516),
                    (.049,4.69,1.486)],.020,self.crimson)
        tube("Second red paint drag",[(-.041,4.689,1.58),(-.042,4.689,1.51),(-.015,4.689,1.47)],.009,self.crimson)
        panel=empty("Lobby repeater",(0,1.534,2.431))
        attach(block("Occupancy repeater bezel",(0,0,0),(.563,.068,.154),self.black,.012),panel)
        glyphs("PASSENGERS","Lobby panel label",(.050,.036,0),self.label,.055,panel,outward=True)
        self.hall_1=glyphs("1","One passenger from lobby",(-.179,.038,0),self.green,.112,panel,outward=True)
        self.hall_2=glyphs("2","Two passengers from lobby",(-.179,.038,0),self.green,.112,panel,outward=True)
        block("Lobby call box",(-1.18,1.533,1.086),(.16,.022,.29),self.rib,.012)
        block("Lobby ceiling fluorescent trim",(0,3.18,2.609),(.743,.25,.061),self.black,.008)
        lobby_diffuser=material("Stable lobby fluorescent cover",(.68,.61,.42),emission=.95,roughness=.61)
        block("Lobby ceiling fluorescent",(0,3.18,2.566),(.66,.18,.036),lobby_diffuser,.010)

    def figure(self):
        dark=material("Threadbare charcoal clothes",(.064,.071,.064),roughness=.85,
                      texture=(6,127,.004),finish="fabric")
        skin=material("Cold, dry skin",(.213,.166,.124),roughness=.73,texture=(7,115,.004))
        crease=material("Dark hair and sockets",(.043,.037,.029),roughness=.78)
        self.person=empty("Passenger wedged in top front corner",(.57,.58,2.31))
        torso=attach(loft("Twisted shirt torso",[(-.19,.115,.124,.016),(-.10,.167,.148,0),
                    (.075,.195,.133,0),(.171,.149,.096,.014),(.205,.068,.063,0)],dark,24,subdiv=1),self.person)
        torso.rotation_euler=(.24,.98,.43)
        for points in (
            [(.10,.118,.10),(.29,.18,.187),(.375,.307,.19),(.365,.473,.18),(.246,.506,.151)],
            [(-.13,.114,.105),(-.24,.225,.202),(-.31,.321,.197),(-.20,.425,.193),(-.10,.468,.177)],
        ):
            attach(tube("Folded trouser leg against roof",points,.077,dark),self.person)
        attach(tube("Arm pressed to corner",[(-.089,-.02,.082),(-.21,.092,.171),(-.333,.188,.18),
                    (-.419,.252,.173)],.047,dark),self.person)
        attach(ellipsoid("Hand braced against roof",(-.416,.262,.177),(.052,.081,.028),skin),self.person)
        attach(tube("Downward sleeve",[(.10,-.111,.087),(.191,-.13,-.084),(.229,-.146,-.218),
                    (.209,-.230,-.364)],.052,dark),self.person)
        attach(ellipsoid("Relaxed palm",(.21,-.233,-.401),(.036,.034,.066),skin),self.person)
        for i in range(4):
            x=.185+i*.015
            attach(tube("Uncanny long fingers",[(x,-.238,-.426),(x,-.239,-.473-i*.004),
                        (x-.007,-.245,-.504-i*.006)],.0081,skin),self.person)
        attach(tube("Hanging thumb",[(.182,-.223,-.408),(.168,-.240,-.439),(.170,-.250,-.458)],.011,skin),self.person)
        self.head=empty("Passenger's turning head",(-.166,-.104,-.146),self.person)
        attach(ellipsoid("Neck sunk in raised collar",(0,.019,-.110),(.054,.067,.072),skin),self.head)
        head=attach(face_shell("Angular contorted face",skin),self.head)
        head.scale=(.86,1.03,1.04)
        for v in head.data.vertices:
            x,y,z=v.co
            v.co.x+=.019*(z/.13)**2
            if y<-.04:
                v.co.y-=.006*math.exp(-((x+.05)/.032)**2-((z+.016)/.026)**2)
        attach(loft("Short greasy hair",[(.050,.082,.076,.023),(.084,.094,.086,.021),(.127,.051,.061,.022)],
                    crease,20,subdiv=1),self.head)
        for side in (-1,1):
            x=side*.039
            attach(ellipsoid("Deep-set eyes",(x,-.080,.023),(.012,.008,.005),crease),self.head)
            attach(ellipsoid("Ear in silhouette",(side*.083,.009,-.011),(.014,.015,.028),skin),self.head)
        attach(ellipsoid("Slightly open mouth",(.009,-.086,-.070),(.021,.008,.010),crease),self.head)
        attach(tube("Dry lower lip",[(-.021,-.083,-.070),(.006,-.091,-.079),(.029,-.083,-.075)],.0028,skin),
               self.head)

    def lighting(self):
        leak=light("Passage light through the door gap","SPOT",(1.,.76,.46),.0,(0,3.3,2.48),target=(0,1.17,1.42),size=.07)
        leak.data.spot_size=1.26
        leak.data.spot_blend=.70
        self.ceiling=light("Reactive cabin fluorescent","AREA",(.88,.95,.72),46.,(.25,-.03,2.463),
                           target=(.13,-.24,.53),size=.53)
        rim=light("Diffuse side bounce in the lift","AREA",(.61,.76,.82),22.,(-.83,.51,1.92),
                  target=(.49,.57,1.68),size=.53)
        hall=light("Old lobby light","AREA",(1.,.78,.48),66.,(0,3.11,2.49),target=(0,2.6,.4),size=1.1)
        face=light("Cool glancing light below the figure","AREA",(.59,.79,.71),12.,(-.09,.12,1.48),
                   target=(.44,.57,2.06),size=.40)
        self.raster_lights=(leak,self.ceiling,rim,hall,face)

    def configure_timeline(self,boundaries):
        self.cues=c=marks(boundaries)
        start=(.03,-.82,1.62)
        edge=(.065,.67,1.52)
        outside=(.10,2.67,1.61)
        screen=sightline(start,(-.025,1.095,2.34))
        seam=sightline(start,(.0,4.68,1.53))
        panel=sightline(start,(-.18,1.1,2.38))
        lamp=sightline(start,(.101,.018,2.49))
        creature=sightline(start,(.54,.60,2.08))
        exit_line=sightline(edge,(-.02,3.78,1.45))
        back=sightline(outside,(.07,1.25,1.85))
        indicator=sightline(outside,(0,1.54,2.44))
        final=sightline(outside,(.25,.65,1.99))
        def behind(point):
            yaw,pitch=point
            return (yaw-math.tau if yaw>0 else yaw,pitch)
        self.eye=((0,start),(c["walk"],start),(c["steps"][2],edge),(c["arrival"],outside))
        self.look=((0,screen),(c["breath"]-8,screen),(c["floor_three"]-6,panel),
                   (c["floor_four"]+5,panel),(c["mark"]-12,seam),(boundaries[2]+4,seam),
                   (c["first_tap"]+1,lamp),(c["second_tap"]+10,lamp),
                   (c["look_up"],lamp),(c["reveal"]+7,creature),(c["open"]-7,creature),
                   (c["walk"]+5,exit_line),(c["turn"]-7,exit_line),
                   (c["one"]-7,behind(indicator)),(c["one"]+19,behind(indicator)),
                   (c["close"]-7,behind(back)),(c["close"]+11,behind(final)),(c["shut"],behind(back)))
        self.lens=((0,(33.,)),(c["floor_four"]+5,(31.,)),(c["mark"]-6,(46.,)),
                   (boundaries[2]+5,(39.,)),(c["first_tap"]+3,(29.,)),(c["reveal"]+10,(28.,)),
                   (c["walk"]+6,(23.,)),(c["one"]+15,(27.,)),(c["shut"],(30.,)))

        # Very short voice timings can bring adjacent look marks to the same frame.
        self.look=tuple(sorted(dict(self.look).items()))
        self.lens=tuple(sorted(dict(self.lens).items()))

    def frame(self,role,u,frame):
        c=self.cues
        t=frame/30
        x,y,z=curve(self.eye,frame)
        yaw,pitch=curve(self.look,frame)
        lens=curve(self.lens,frame)[0]
        impact=sum(math.exp(-((frame-step)/2.9)**2) for step in c["steps"])
        sway=sum((-1)**i*math.exp(-((frame-step)/4.8)**2) for i,step in enumerate(c["steps"]))
        recoil=math.exp(-((frame-(c["reveal"]+6))/7.0)**2)
        self.camera.location=(x+.021*sway,y-.025*recoil,z-.030*impact+.004*math.sin(t*2.0))
        self.camera.data.lens=lens
        aim(self.camera,(self.camera.location.x+math.sin(yaw),self.camera.location.y+math.cos(yaw),
                         self.camera.location.z+math.tan(pitch)))
        self.camera.rotation_euler.rotate_axis("Z",.014*sway+.018*recoil+.0031*math.sin(t*1.65))
        amount=door_opening(c,frame)
        for side,door in self.doors:
            door.location=(side*.785*amount,1.202,0)
        intensity,broken=light_response(c,frame)
        self.fixture.rotation_euler.y=.216*broken+.025*broken*math.sin(t*5)
        self.ceiling.data.energy=46.*intensity
        self.fixture_emission.default_value=1.3*intensity
        self.raster_lamp_output=intensity
        self.floor_3.hide_render=frame<c["floor_three"] or frame>=c["floor_four"]
        self.floor_4.hide_render=frame<c["floor_four"]
        self.car_1.hide_render=c["two"]<=frame<c["one"]
        self.car_2.hide_render=not self.car_1.hide_render
        self.hall_1.hide_render=frame<c["one"]
        self.hall_2.hide_render=not self.hall_1.hide_render
        drop=ease(frame,c["look_up"],c["reveal"]+3)
        self.person.location=(.57+.32*(1.-drop),.58+.08*(1.-drop),2.31+.37*(1.-drop))
        turn=ease(frame,c["close"]-17,c["close"]+11)
        self.person.rotation_euler=(.014*math.sin(t*1.97),.012*math.sin(t*2.18),0)
        self.head.rotation_euler=(.06+.18*turn,.37-.64*turn,3.05*turn)
