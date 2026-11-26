"""Original atmospheric horror score using generated tones and the repo's CC0 samples."""
from pathlib import Path
import subprocess
import wave
import numpy as np

RATE=48000

def write_horror_score(duration, destination, cues=()):
    n=round(duration*RATE)
    t=np.arange(n,dtype=np.float64)/RATE
    rng=np.random.default_rng(582)
    # Slow inharmonic beating, audible even on small speakers, no repetitive pop rhythm.
    envelope=np.minimum(1,t/.9)*np.minimum(1,np.maximum(0,duration-t)/.7)
    base=(.105*np.sin(2*np.pi*(59*t+.17*np.sin(.49*t)))+
          .062*np.sin(2*np.pi*(62.2*t+.23*np.sin(.34*t)))+
          .038*np.sin(2*np.pi*(91.7*t+.4*np.sin(.21*t)))+
          .023*np.sin(2*np.pi*121.7*t))*(.64+.36*np.sin(.23*t)**2)
    # Band-limited breath-like noise. Deterministic phase and smooth envelope.
    spectrum=np.fft.rfft(rng.normal(size=n))
    freq=np.fft.rfftfreq(n,1/RATE)
    shape=np.minimum(1,freq/120)*np.exp(-freq/650)*np.minimum(1,850/np.maximum(freq,1))
    noise=np.fft.irfft(spectrum*shape,n)
    noise=noise/(np.std(noise)+1e-9)*.021
    # Grow tension before a reveal, then release; upper harmonics remain audible on phones.
    tension=np.full(n,.68)
    for cue in cues:
        tension+=.40*np.exp(-((t-cue+.55)/1.2)**2)
    tension=np.minimum(1.35,tension)
    partial=(.036*np.sin(2*np.pi*(182.2*t+.11*np.sin(t)))+
             .021*np.sin(2*np.pi*(193.8*t+.16*np.sin(.4*t))))*(.3+.7*tension)
    left=(base*tension+partial+noise)*envelope
    right=(base*tension+partial+np.roll(noise,43)*.84)*envelope
    root=Path(__file__).resolve().parents[2]/"assets"/"audio"/"vcsl"
    def sample(name, start, gain, pitch):
        source=root/name
        if not source.is_file(): return
        raw=subprocess.check_output(["ffmpeg","-v","error","-i",str(source),"-af",f"asetrate={int(RATE*pitch)},aresample={RATE}","-ar",str(RATE),"-ac","1","-f","f32le","-"],timeout=25)
        sig=np.frombuffer(raw,dtype="<f4").astype(float)
        i=max(0,round(start*RATE)); m=min(len(sig),n-i)
        if m<=0:return
        sig=sig[:m];fade=np.minimum(1,np.arange(m)/max(1,.05*RATE))*np.minimum(1,np.arange(m-1,-1,-1)/max(1,.2*RATE))
        sig=sig*fade*gain/(np.max(np.abs(sig))+1e-9)
        left[i:i+m]+=sig*.90;right[i:i+m]+=sig
    sample("Vibes_bowed_A2_rr1_Main.flac",.5,.13,.74)
    for i,start in enumerate(cues):
        sample("susCymb1_cresc_2s.flac",max(0,start-1.6),.12+.02*(i%3),.72)
        sample("Vibes_bowed_E3_rr1_Main.flac",max(0,start-.4),.12,.91)
    pcm=np.stack([left,right],axis=1)
    pcm=np.clip(pcm,-.90,.90)
    with wave.open(str(destination),"wb") as out:
        out.setnchannels(2);out.setsampwidth(2);out.setframerate(RATE);out.writeframes((pcm*32767).astype("<i2").tobytes())
    return destination
