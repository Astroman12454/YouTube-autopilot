"""One recorded sequence, with spatial treatments and a picture-clock envelope."""
import numpy as np
from scipy.io.wavfile import read, write
from scipy.signal import butter, sosfilt

from video_engine.illustrated2d.listener_voice import close_breath

RATE=48000
SAMPLES_PER_FRAME=1600
PATTERN={
 "opening_meter":(9,"return",.73),
 "headphones":(14,"return",.75),
 "held_meter":(17,"return",.91),
 "return_off":(18,"glass",.80),
 "glass":(21,"glass",.91),
 "dead_input_meter":(17,"glass",.94),
 "condensation":(17,"glass",.87),
 "ear":(15,"ear",1.01),
 "close_presence":(10,"ear",1.08),
}


def breath():
    clips=[]
    for seconds,effort,seed in ((.66,.47,4921),(.82,.57,1075)):
        samples=np.fromiter(close_breath(RATE,seconds,effort,seed),dtype=np.float32)
        count=round(RATE*(.29 if seed==4921 else .37))
        clip=samples[:count].copy()
        edge=round(.052*RATE)
        clip[-edge:]*=np.linspace(1.,0.,edge)
        clips.append(clip)
    wave=np.concatenate((clips[0],np.zeros(round(.22*RATE)),clips[1]))
    return wave*.23/max(.001,np.max(np.abs(wave)))


def color(source,treatment):
    if treatment=="return":
        band=sosfilt(butter(2,[240,4100],fs=RATE,btype="bandpass",output="sos"),source)
        return band*.86,np.r_[np.zeros(53),band[:-53]]*.65
    if treatment=="glass":
        band=sosfilt(butter(2,[180,1590],fs=RATE,btype="bandpass",output="sos"),source)
        delayed=np.r_[np.zeros(1370),band[:-1370]]
        return .72*band+.17*delayed,.94*band+.23*delayed
    left=np.r_[np.zeros(19),source[:-19]]
    return left*.32,source*.91


def add_pattern(rows, path):
    _, pcm=read(path)
    bus=pcm.astype(np.float32)/32768
    source=breath()
    rms=[float(np.sqrt(np.mean(chunk**2))) for i in range(0,len(source),SAMPLES_PER_FRAME)
         for chunk in (source[i:i+SAMPLES_PER_FRAME],)]
    peak=max(rms)
    curve=[round(x/peak,5) for x in rms]
    control={}
    for row in rows:
        role=row["role"]
        if role not in PATTERN:
            continue
        lead,treatment,gain=PATTERN[role]
        frame=row["first"]+lead
        at=frame*SAMPLES_PER_FRAME
        stereo=np.column_stack(color(source,treatment))
        bus[at:at+len(source)]+=gain*stereo
        control[role]={"frame":frame,"treatment":treatment,"levels":curve}
    write(path,RATE,(bus.clip(-.98,.98)*32767).astype("<i2"))
    return control


def score(path, duration, control):
    t=np.arange(round(RATE*duration),dtype=np.float64)/RATE
    smooth=lambda a: np.clip(a,0,1)**2*(3-2*np.clip(a,0,1))
    fade=smooth(t/.20)*smooth((duration-t)/.11)
    drift=.21*np.sin(t*.83)+.044*np.sin(t*7.2)
    root=2*np.pi*73.42*t
    body=.050*np.sin(root+drift)+.026*np.sin(root*2.013+drift*.61)
    wire=.018*np.sin(root*4.73+np.sin(t*1.17))+.015*np.sin(root*6.02+drift)
    pressure=.56+.44*smooth((t-9)/35)
    crescent=(1+.22*np.exp(-((t-40.5)/4.3)**2))*(1-.56*np.exp(-((t-46.81)/.64)**2))
    clearance=np.ones_like(t)
    for cue in control.values():
        onset=cue["frame"]/30
        clearance-=.40*np.exp(-((t-onset-.45)/.65)**2)
    amount=fade*pressure*crescent*clearance
    stereo=np.column_stack(((body+wire)*amount,(body+.84*wire)*amount))
    write(path,RATE,(stereo.clip(-.94,.94)*32767).astype("<i2"))
