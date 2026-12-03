"""Close-range forearm used to set a physical marker down in SCP-970."""
import math

from contact_arm import ContactArm
from geometry import material


class PlacementArm:
    def __init__(self):
        jacket=material("Sleeve · canvas jacket cuffs",(.158,.112,.070),texture=(6,141,.004),finish="fabric")
        edge=material("Rib-knit inner cuff",(.060,.047,.034),texture=(9,124,.004),finish="fabric")
        leather=material("Work glove · weathered seams",(.105,.088,.074),texture=(10,171,.002),finish="fabric")
        self.rig=ContactArm("First-person placement arm",jacket,edge,leather,upper_extension=.22)

    def pose(self,wrist,open_amount,visible):
        self.rig.visible(visible)
        if not visible:
            return
        self.rig.root.location=wrist
        self.rig.root.rotation_euler=(0.,0.,math.pi-.36-.12*open_amount)
        self.rig.pose(grip=.72*(1-open_amount),wrist=-.27+.11*open_amount,
                      forearm=(-.145,.147),thumb=.86-.73*open_amount)
