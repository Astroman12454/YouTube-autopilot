"""Continuous first-person blocking for the street and shelter."""
from bisect import bisect_right
import math

if __package__:
    from .last_bus_plan import BREATH, REVEAL, SCRAPE, beat_frame, beat_ranges, walking_contacts
else:
    from last_bus_plan import BREATH, REVEAL, SCRAPE, beat_frame, beat_ranges, walking_contacts

START = (.28, -5.49, 1.71)
STOP = (.28, -2.14, 1.71)
SHELTER = (.41, 4.39, 1.71)
RECOIL = (.54, 4.23, 1.735)
FAR_HEAD = (-5.84, 7.02, 1.62)
NEAR_HEAD = (-.31, 5.34, 1.77)


def sightline(eye, point):
    x,y,z = (b-a for a,b in zip(eye,point))
    return math.atan2(x,y), math.atan2(z,math.hypot(x,y))


def curve(keys, frame):
    index = bisect_right(keys, frame, key=lambda key: key[0]) - 1
    if index < 0:
        return keys[0][1]
    if index == len(keys)-1:
        return keys[index][1]
    a,p = keys[index]
    b,q = keys[index+1]
    u = (frame-a)/(b-a)
    weight = u*u*u*(10+u*(-15+6*u))
    return tuple(x+(y-x)*weight for x,y in zip(p,q))


class StreetCamera:
    def __init__(self, boundaries):
        self.beats = beat_ranges(boundaries)
        self.contacts = walking_contacts(self.beats)
        self.scrape = beat_frame(self.beats, "extra_step", SCRAPE)
        self.breath = beat_frame(self.beats, "near_breath", BREATH)
        self.reveal = beat_frame(self.beats, "near_face", REVEAL)
        at = lambda role,u: beat_frame(self.beats, role, u)

        self.eyes = (
            (0, START),
            (at("walking",1), STOP),
            (at("hurry",0), STOP),
            (at("hurry",1), SHELTER),
            (at("near_face",.36),SHELTER),
            (at("near_face",.48),RECOIL),
        )
        forward = sightline(START,(.25,7.25,1.42))
        man = sightline(STOP,FAR_HEAD)
        lamp = sightline(SHELTER,FAR_HEAD)
        shoes = sightline(SHELTER,(-5.84,7.02,.62))
        bench = sightline(SHELTER,(1.77,5.91,.73))
        hold = sightline(SHELTER,(.98,6.14,1.30))
        close = sightline(RECOIL,NEAR_HEAD)
        both = sightline(RECOIL,(-2.76,6.91,1.45))
        # The near figure reaches its mark while the camera is on the bench.
        self.stranger = (
            (0,(2.58,5.95,.16)),
            (at("lamp_again",.52),(2.58,5.95,.16)),
            (at("still_shoes",.53),(2.56,3.30,.16)),
            (at("extra_step",.53),(.03,3.32,.16)),
            (at("extra_step",.77),(-.31,3.42,.16)),
            (at("empty_bench",.44),(-.31,3.42,.16)),
            (at("near_breath",.38),(-.31,5.38,.16)),
        )
        self.looks = (
            (0,forward),
            (at("stop",.23),forward),
            (at("look_across",.91),man),
            (at("under_lamp",.78),man),
            (at("hurry",.34),sightline((.35,.25,1.71),(.58,7.20,1.42))),
            (at("hurry",.82),sightline(SHELTER,(.76,7.03,1.42))),
            (at("lamp_again",.85),lamp),
            (at("still_shoes",.62),shoes),
            (self.scrape-5,shoes),
            (at("empty_bench",.42),bench),
            (at("empty_bench",.88),bench),
            (at("near_breath",.62),hold),
            (at("near_face",.14),hold),
            (at("near_face",.42),close),
            (at("near_face",.76),close),
            (at("two_men",.72),both),
        )
        self.lens = (
            (0,(22.,)),
            (at("look_across",.43),(22.,)),
            (at("under_lamp",.31),(41.,)),
            (at("under_lamp",.81),(41.,)),
            (at("hurry",.32),(23.,)),
            (at("hurry",.81),(23.,)),
            (at("still_shoes",.53),(48.,)),
            (self.scrape-8,(48.,)),
            (at("empty_bench",.36),(23.,)),
            (at("near_face",.14),(23.,)),
            (at("near_face",.42),(30.,)),
            (at("near_face",.76),(30.,)),
            (at("two_men",.76),(16.5,)),
        )
        self.impact_frames = tuple(frame for stride in self.contacts.values() for frame in stride)

    def pose(self, frame):
        x,y,z = curve(self.eyes,frame)
        yaw,pitch = curve(self.looks,frame)
        (lens,) = curve(self.lens,frame)
        impact,sway = 0.,0.
        for i,contact in enumerate(self.impact_frames):
            distance=frame-contact
            if abs(distance)<18:
                impact+=math.exp(-(distance/3.1)**2)
                sway+=(-1)**i*math.exp(-(distance/6.4)**2)
        t=frame/30
        eye=(x+.021*sway,y,z-.026*impact+.004*math.sin(t*2.15))
        target=(eye[0]+math.sin(yaw),eye[1]+math.cos(yaw),eye[2]+math.tan(pitch))
        roll = curve(((self.reveal,(0.,)),(self.reveal+20,(.019,))),frame)[0]
        roll+=.018*sway+.0032*math.sin(t*2.13)
        return eye,target,lens,roll
