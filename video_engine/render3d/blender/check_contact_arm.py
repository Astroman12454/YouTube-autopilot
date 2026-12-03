"""Run under Blender to check a continuous posed skin on both hands."""
from pathlib import Path
import sys
import unittest

import bmesh
import bpy

sys.path.insert(0,str(Path(__file__).resolve().parent))
from contact_arm import ContactArm


class ContactArmChecks(unittest.TestCase):
    def test_pointing_does_not_open_the_rest_of_the_hand(self):
        sleeve,cuff,skin=(bpy.data.materials.new(name) for name in ("sleeve","cuff","hand"))
        arm=ContactArm("Pointing check",sleeve,cuff,skin)
        tips=[rings[-1][0] for _,rings in arm.fingers]
        arm.pose(grip=.72)
        closed=[arm.mesh.data.vertices[i].co.copy() for i in tips]
        arm.pose(grip=.72,index_extension=1.)
        pointed=[arm.mesh.data.vertices[i].co.copy() for i in tips]
        self.assertGreater(pointed[0].y-closed[0].y,.025)
        self.assertEqual(pointed[1:],closed[1:])

    def test_silhouette_continues_from_cuff_to_each_digit(self):
        for side in (-1,1):
            with self.subTest(side=side):
                sleeve,cuff,skin=(bpy.data.materials.new(name) for name in ("sleeve","cuff","hand"))
                arm=ContactArm("Contact arm check",sleeve,cuff,skin,side=side)
                rest=[v.co.copy() for v in arm.mesh.data.vertices]
                arm.pose(grip=.79,thumb=.88)
                posed=arm.mesh.data
                self.assertEqual(len(posed.vertices),len(rest))
                tip=arm.fingers[1][1][-1][0]
                self.assertGreater((posed.vertices[tip].co-rest[tip]).length,.035)
                closed=posed.vertices[tip].co.copy()
                arm.pose(grip=.79,wrist=.4,forearm=(.10,.06),thumb=.88)
                self.assertGreater((posed.vertices[tip].co-closed).length,.025)
                self.assertEqual({p.material_index for p in posed.polygons},{0,1,2})
                # Every segment meets two faces. The graph includes wrist,
                # thumb and four finger webs, with no disconnected component.
                model=bmesh.new()
                try:
                    model.from_mesh(posed)
                    self.assertTrue(all(e.is_manifold for e in model.edges))
                    reached=set()
                    stack=[next(iter(model.verts))]
                    while stack:
                        vertex=stack.pop()
                        if vertex in reached:continue
                        reached.add(vertex)
                        stack.extend(edge.other_vert(vertex) for edge in vertex.link_edges)
                    self.assertEqual(len(reached),len(model.verts))
                finally:
                    model.free()


if __name__=="__main__":
    result=unittest.TextTestRunner().run(unittest.defaultTestLoader.loadTestsFromTestCase(ContactArmChecks))
    if not result.wasSuccessful():
        raise RuntimeError("Contact arm checks failed")
