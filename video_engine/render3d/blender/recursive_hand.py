"""Close-range forearm and glove with variable finger articulation."""
from mathutils import Vector

from geometry import attach, ellipsoid, empty, loft, material, place_segment, tube


class PlacementArm:
    def __init__(self):
        jacket=material("Sleeve · canvas jacket cuffs",(.158,.112,.070),texture=(6,141,.004),finish="fabric")
        edge=material("Rib-knit inner cuff",(.060,.047,.034),texture=(9,124,.004),finish="fabric")
        leather=material("Work glove · weathered seams",(.105,.088,.074),texture=(10,171,.002),finish="fabric")
        seam=material("Glove reinforced seams",(.040,.037,.033))
        self.arm=empty("First-person forearm rig")
        self.sleeve=attach(loft("Tapered forearm",[(0,.052,.047,0),(.16,.056,.049,0),(.52,.048,.042,0),
            (.86,.036,.033,0),(.99,.030,.029,0),(1.025,.027,.027,0)],jacket,22,subdiv=1),self.arm)
        self.upper=attach(loft("Continuous upper sleeve",[(-.72,.078,.071,0),(-.18,.071,.064,0),(.16,.068,.059,0),
            (.57,.061,.055,0),(.90,.053,.047,0),(1.05,.050,.043,0)],jacket,22,subdiv=1),self.arm)
        self.cuff=attach(loft("Ribbed cuff around wrist",[(0,.034,.032,0),(.16,.035,.034,0),(.88,.029,.029,0),
             (1,.027,.027,0)],edge,22,subdiv=1),self.arm)
        self.wrist=empty("Wrist articulated to the placement path",parent=self.arm)
        attach(ellipsoid("Flattened gloved palm",(-.004,-.028,.001),(.035,.045,.016),leather),self.wrist)
        attach(tube("Palm seam",[(-.027,-.007,.010),(-.019,-.030,.014),(-.002,-.046,.014),(.026,-.045,.009)],.0016,seam),self.wrist)
        self.digits=[]
        for i in range(4):
            x=(i-1.5)*.015
            joint=empty("Finger knuckle",(x,-.052,.0),self.wrist)
            length=(.031,.035,.034,.028)[i]
            attach(ellipsoid("Proximal leather finger",(0,-length*.39,0),(.009,length*.62,.010),leather),joint)
            attach(ellipsoid("Rounded fingertip",(0,-length*.89,-.006),(.008,length*.42,.008),leather),joint)
            self.digits.append(joint)
        self.thumb=empty("Opposed thumb",(.029,-.013,-.007),self.wrist)
        attach(ellipsoid("Thumb pad",(.013,-.019,-.007),(.013,.026,.011),leather),self.thumb)
        self.visible_meshes=tuple(o for o in self.arm.children_recursive if o.type in {"MESH","CURVE"})

    def pose(self,wrist,open_amount,visible):
        w=Vector(wrist)
        fore=Vector((.204,.223,.043))
        # Elbow stays outside the main point of attention, with a continuous sleeve to cuff.
        elbow=w+fore
        shoulder=elbow+Vector((.264,.175,.165))
        place_segment(self.upper,shoulder,elbow)
        place_segment(self.sleeve,elbow,w)
        place_segment(self.cuff,w+fore*.14,w+fore*.015)
        self.wrist.location=w
        self.wrist.rotation_euler=(.06-.17*open_amount,-.06,-.22+.13*open_amount)
        for i,finger in enumerate(self.digits):
            finger.rotation_euler=(.68*(1-open_amount),0,(i-1.5)*.084*open_amount)
        self.thumb.rotation_euler=(.24*(1-open_amount),0,-.55-.48*open_amount)
        for obj in self.visible_meshes:
            obj.hide_render=not visible
