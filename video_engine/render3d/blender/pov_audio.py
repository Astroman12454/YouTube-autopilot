"""Author sound from the explorer's position and state of exertion."""

def position(shots, name, fraction=0):
    _,start,stop,_=shots[name]
    return start+round((stop-start)*fraction)


def breathing(shots, fps):
    """Author complete breaths across cuts from a changing cadence, with room for a hold."""
    def point(name, fraction, bpm, effort, gain):
        return position(shots,name,fraction),bpm,effort,gain

    phases=[
        [point("threshold",.18,16,.12,.37), point("weak_beam",0,19,.21,.42),
         point("thirteen_steps",0,23,.36,.54), point("switchback",0,25,.51,.59),
         point("same_cry",0,26,.46,.54), point("search",0,21,.56,.58),
         point("reveal",0,18,.41,.42)],
        [point("turn_to_run",.58,44,.86,.68), point("retreat",.34,48,.93,.73),
         point("silence",0,36,.70,.61), point("collapse",0,28,.53,.59),
         point("empty_exit",1,22,.32,.45)],
    ]
    events=[]
    for anchors in phases:
        end=anchors[-1][0]
        cursor=anchors[0][0]
        segment=0
        while cursor<end:
            while segment+1<len(anchors)-1 and cursor>=anchors[segment+1][0]:
                segment+=1
            a,b=anchors[segment:segment+2]
            frac=(cursor-a[0])/max(1,b[0]-a[0])
            bpm,effort,gain=(x+(y-x)*frac for x,y in zip(a[1:],b[1:]))
            period=60/bpm
            seconds=min(2.12,period*(.61+.17*effort),(end-cursor)/fps)
            if seconds>=.33:
                events.append(dict(type="listener_breath",frame=cursor,gain=round(gain,3),
                    source="explorer",acoustic="near",durationFrames=round(seconds*fps),
                    performance={"seconds":seconds,"effort":effort}))
            # Respiration continues across cuts. Slight variation keeps it from looping.
            cursor+=max(1,round(fps*period*(.96 if len(events)%2 else 1.04)))
    events.append(dict(type="listener_gasp",frame=position(shots,"lunge",.34),gain=.66,pan=.025,
        source="explorer",acoustic="near",durationFrames=max(1,round(.62*fps)),
        performance={"seconds":.62,"effort":.93}))
    return events


def subjective_score(shots):
    def phrase(kind, energy, start, stop):
        return {"kind":kind,"energy":energy,"from":position(shots,*start),"to":position(shots,*stop)}
    return [
        phrase("unease",.32,("hall_comparison",.78),("switchback",.16)),
        phrase("dread",.37,("search",.28),("reveal",.45)),
        phrase("pressure",.43,("turn_to_run",.72),("retreat",.76)),
    ]


def subjective_ambience(shots, end):
    changes=[
        (0,"tile","campus_quiet",.43),
        (position(shots,"weak_beam"),"concrete","shaft_air",.46),
        (position(shots,"hall_comparison"),"tile","campus_quiet",.36),
        (position(shots,"thirteen_steps"),"concrete","shaft_air",.43),
        (position(shots,"still_face"),"concrete","shaft_hushed",.24),
        (position(shots,"reaction"),"concrete","shaft_hushed",.15),
        (position(shots,"turn_to_run"),"concrete","shaft_air",.41),
        (position(shots,"silence"),"concrete","shaft_hushed",.30),
        (position(shots,"collapse"),"tile","campus_quiet",.28),
    ]
    stops=[entry[0] for entry in changes[1:]]+[end]
    return [{"from":start,"to":stop,"surface":surface,"ambience":tone,"ambientGain":gain}
            for (start,surface,tone,gain),stop in zip(changes,stops)]
