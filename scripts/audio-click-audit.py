#!/usr/bin/env python3
"""Measure short periodic narrow-band bursts in published MP4 audio, without editing it."""
import json, subprocess, sys
from pathlib import Path
import numpy as np
from scipy.signal import stft, find_peaks
RATE=16000
def analyze(path):
    raw=subprocess.check_output(['ffmpeg','-v','error','-i',str(path),'-map','0:a:0','-ac','1','-ar',str(RATE),'-f','f32le','-'])
    y=np.frombuffer(raw,dtype='<f4')
    f,t,z=stft(y,fs=RATE,nperseg=320,noverlap=256,nfft=640)
    p=np.abs(z)**2
    # Chromium uses 400 Hz square pulses: fundamental plus odd harmonics.
    # Local spectral contrast and 20ms time concentration reject steady music tones.
    bands=[]
    for hz in (400,1200,2000,2800):
        center=np.abs(f-hz)<=25
        side=(np.abs(f-hz)>=75)&(np.abs(f-hz)<=175)
        v=np.mean(p[center],axis=0)
        bg=np.mean(p[side],axis=0)
        bands.append(np.maximum(0,10*np.log10((v+1e-12)/(bg+1e-12))))
    bands=np.array(bands)
    score=np.mean(bands,axis=0)
    # scan periodicity at 0.5s, 1s, and nearest periods, with +/- 16ms jitter
    results=[]
    for period in np.arange(.46,.541,.002):
        for phase in np.arange(0,period,.004):
            centers=np.arange(phase,t[-1],period)
            centers=centers[(centers>.06)&(centers<t[-1]-.06)]
            if len(centers)<8: continue
            idx=np.rint(centers/.004).astype(int)
            peaks=np.max(np.stack([score[idx+k] for k in range(-4,5)]),axis=0)
            sides=np.mean(np.stack([score[idx+k] for k in [-15,-12,12,15]]),axis=0)
            contrasts=peaks-sides
            results.append((float(np.median(contrasts)),float(period),float(phase),float(np.mean(contrasts>5)),len(idx)))
    best=max(results,default=(0,0,0,0,0))
    indices,_=find_peaks(score,height=10,prominence=5,distance=30)
    res={'file':str(path),'duration_s':round(len(y)/RATE,3),'peak_dbfs':round(float(20*np.log10(np.max(np.abs(y))+1e-12)),1),'period_s':round(best[1],3),'phase_s':round(best[2],3),'median_periodic_contrast_db':round(best[0],2),'repeat_fraction_over_5db':round(best[3],2),'periods_examined':best[4],'strong_burst_times_s':[round(float(t[i]),3) for i in indices[:60]],'strong_burst_scores_db':[round(float(score[i]),1) for i in indices[:60]]}
    print(json.dumps(res,ensure_ascii=False),flush=True)
    return res
if __name__=='__main__':
    check='--check' in sys.argv[1:]
    files=[Path(x) for x in sys.argv[1:] if x!='--check']
    results=[analyze(p) for p in files]
    Path('audio-click-audit.json').write_text(json.dumps(results,indent=2))

    if check:
        bad=[r['file'] for r in results if r['median_periodic_contrast_db']>8 and r['repeat_fraction_over_5db']>=.75]
        if bad: raise SystemExit('Periodic test microphone signal: '+', '.join(bad))
        print('AUDIO CLICK GATE PASS',len(results),'files',flush=True)
