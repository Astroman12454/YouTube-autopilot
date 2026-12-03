"""A skinned silhouette from upper sleeve to fingertip for native close shots."""
import math

import bmesh
from mathutils import Vector

from geometry import empty, mesh


class ContactArm:
    """Wrist at the origin, fingers toward +Y and palm facing -Z."""

    # Length, half-width and half-depth for the tapered sleeve and hand dorsum.
    PROFILE = (
        (-.49,.072,.062),(-.38,.066,.059),(-.29,.055,.049),(-.255,.054,.047),
        (-.15,.044,.036),(-.072,.035,.027),(-.041,.033,.026),(-.025,.030,.023),
        (-.014,.027,.019),(.001,.028,.017),(.016,.036,.019),(.030,.040,.021),
        (.046,.042,.020),(.064,.041,.016),
    )
    DIGITS = ((.024,.016,.014),(.030,.020,.014),(.029,.019,.013),(.023,.015,.011))

    def __init__(self, name, sleeve, cuff, hand, *, parent=None, side=1, upper_extension=0.):
        self.root=empty(name,parent=parent)
        self.side=side
        self.upper_extension=upper_extension
        self.mesh,self.rings,self.fingers,self.thumb=self._build(name,sleeve,cuff,hand)
        self.rest_pose=None
        self.pose()

    def _build(self,name,sleeve,cuff,hand):
        points,faces,materials=[],[],[]
        def vertices(count):
            indices=tuple(range(len(points),len(points)+count))
            points.extend([(0.,0.,0.)]*count)
            return indices
        def face(ids,material):
            faces.append(ids)
            materials.append(material)
        def bridge(a,b,material,skip=()):
            for j in range(len(a)):
                k=(j+1)%len(a)
                if j not in skip:
                    face((a[j],a[k],b[k],b[j]),material)

        section=[vertices(20) if j!=11 else (*vertices(19),None) for j in range(len(self.PROFILE))]
        for j,(a,b) in enumerate(zip(section,section[1:])):
            # The two strips on the palm's thumb side remain open for the thumb.
            skip=(18,19) if j in (10,11) else ()
            bridge(a,b,0 if j<6 else 1 if j<8 else 2,skip)
        face(tuple(reversed(section[0])),0)

        last=section[-1]
        bottom=lambda column:last[18-column]
        side_midpoints={0:last[19],8:last[9]}
        for column in (2,4,6):
            side_midpoints[column]=vertices(1)[0]
        fingers=[]
        for i in range(4):
            j=2*i
            port=(last[j],last[j+1],last[j+2],side_midpoints[j+2],
                  bottom(j+2),bottom(j+1),bottom(j),side_midpoints[j])
            rings=[vertices(8) for _ in range(5)]
            for a,b in zip([port,*rings],rings):
                bridge(a,b,2)
            face(rings[-1],2)
            fingers.append((port,rings))
        thumb_port=(section[10][0],section[11][0],section[12][0],section[12][19],
                    section[12][18],section[11][18],section[10][18],section[10][19])
        thumb=[vertices(8) for _ in range(5)]
        for a,b in zip([thumb_port,*thumb],thumb):
            bridge(a,b,2)
        face(thumb[-1],2)

        obj=mesh(name+" · continuous skin",points,faces,sleeve,smooth=True)
        for mat in (cuff,hand):
            obj.data.materials.append(mat)
        for polygon,index in zip(obj.data.polygons,materials):
            polygon.material_index=index
        obj.parent=self.root
        obj["orynax_deform"]=True
        # The port profiles share edges at the finger web. Subdivision softens
        # knuckles, thenar eminence and wrist without rounding away the grip.
        self._surface_size=len(points)
        self._web_centers=side_midpoints
        mod=obj.modifiers.new("Smooth continuous silhouette","SUBSURF")
        mod.levels=1
        mod.render_levels=1
        return obj,section,fingers,thumb

    def pose(self, *, grip=0., wrist=0., forearm=(0.,0.), thumb=0., index_extension=0.):
        """Close the grip in flexion. The elbow and wrist remain connected."""
        state=(grip,wrist,*forearm,thumb,index_extension)
        if state==self.rest_pose:
            return
        self.rest_pose=state
        points=[None]*self._surface_size
        def put(indices,positions):
            for index,position in zip(indices,positions):
                if index is not None:
                    points[index]=position
        for j,(section,(y,width,depth)) in enumerate(zip(self.rings,self.PROFILE)):
            back=max(0.,-y/.49)
            bend=max(0.,(back-.45)/.55)
            x=forearm[0]*back**1.4
            z=forearm[1]*back**1.35+.042*bend**1.25
            y-=self.upper_extension*bend
            xs=[width*(column/4-1) for column in range(9)]
            if j>=9:
                # Palm is fuller towards the thumb, with tapered outer knuckles.
                z+=.003
                x-=.002
            high=[(a+x,y,z+depth*(.72+.28*math.sqrt(max(0.,1-(a/width)**2)))) for a in xs]
            low=[(a+x,y,z-depth*(.69+.31*math.sqrt(max(0.,1-(a/width)**2)))) for a in xs]
            put(section,[*high,(x+width,y,z),*reversed(low),(x-width,y,z)])
        for k,index in self._web_centers.items():
            if k not in (0,8):
                a=Vector(points[self.rings[-1][k]])
                b=Vector(points[self.rings[-1][18-k]])
                points[index]=tuple((a+b)*.5)

        for i,(port,rings) in enumerate(self.fingers):
            origin=sum((Vector(points[k]) for k in port),Vector())/len(port)
            lengths=self.DIGITS[i]
            curl=min(1.,max(0.,grip+(i-1.5)*.045))
            splay=(i-1.5)*(.071-.052*curl)
            # Each turn flexes toward the palm. Distal joints close in sequence.
            bend=(.19+.95*curl,.27+1.48*curl,.32+1.89*curl)
            if i==0:
                extension=min(1.,max(0.,index_extension))
                bend=tuple(ang*(1-extension)+.07*extension for ang in bend)
            self._digit(points,rings,origin,lengths,bend,splay,(.010,.0096,.0091,.0080)[i],.0083)
        thumb_origin=sum((Vector(points[k]) for k in (
            self.rings[10][0],self.rings[11][0],self.rings[12][0],self.rings[12][19],
            self.rings[12][18],self.rings[11][18],self.rings[10][18],self.rings[10][19]
        )),Vector())/8
        self._digit(points,self.thumb,thumb_origin,(.021,.020,.015),
                    (.14+.37*thumb,.32+.44*thumb,.57+.42*thumb),-.84+.54*thumb,.013,.010)

        coordinates=[]
        for x,y,z in points:
            amount=max(0.,min(1.,(y+.066)/.090))
            angle=wrist*amount*amount*(3-2*amount)
            coordinates.extend((x*self.side,y*math.cos(angle)-z*math.sin(angle),y*math.sin(angle)+z*math.cos(angle)))
        self.mesh.data.vertices.foreach_set("co",coordinates)
        if not hasattr(self,"_normals_initialized"):
            bm=bmesh.new()
            bm.from_mesh(self.mesh.data)
            bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
            bm.to_mesh(self.mesh.data)
            bm.free()
            self._normals_initialized=True
        self.mesh.data.update()

    @staticmethod
    def _digit(points,rings,origin,lengths,bends,splay,radius,depth):
        side=Vector((math.cos(splay),-math.sin(splay),0.))
        def direction(angle):
            return Vector((math.sin(splay)*math.cos(angle),math.cos(splay)*math.cos(angle),-math.sin(angle)))
        p0=origin+direction(bends[0])*(lengths[0]*.37)
        p1=origin+direction(bends[0])*lengths[0]
        p2=p1+direction(bends[1])*lengths[1]
        p3=p2+direction(bends[2])*(lengths[2]*.74)
        tip=p2+direction(bends[2])*lengths[2]
        frames=((p0,bends[0],.99),(p1,(bends[0]+bends[1])/2,.94),
                (p2,(bends[1]+bends[2])/2,.78),(p3,bends[2],.70),(tip,bends[2],.33))
        angles=(3*math.pi/4,math.pi/2,math.pi/4,0.,-math.pi/4,-math.pi/2,-3*math.pi/4,math.pi)
        for ring,(center,angle,taper) in zip(rings,frames):
            up=side.cross(direction(angle)).normalized()
            for index,theta in zip(ring,angles):
                points[index]=tuple(center+side*(radius*taper*math.cos(theta))+up*(depth*taper*math.sin(theta)))

    def visible(self, value):
        self.mesh.hide_render=not value
