"""Exports web à 48 kHz. Les têtes et fins sont vérifiées après décodage."""
import json, os, subprocess
from pathlib import Path
import numpy as np
from synthesis import SR, rms
ROOT=Path(__file__).resolve().parents[2]
BASE=Path(os.environ.get('ART_OUTPUT',ROOT/'assets'))/'audio'
CACHE=ROOT/'.cache/art/sound'
CACHE.mkdir(exist_ok=True,parents=True)
def command(args,data=None):
    return subprocess.run(['ffmpeg','-hide_banner','-v','error','-nostdin',*map(str,args)],input=data,stdout=subprocess.PIPE,check=True).stdout

def decode(file):
    return np.frombuffer(command(['-i',file,'-ac','2','-ar',SR,'-f','f32le','-']),dtype='<f4').reshape(-1,2)

def levels(x):
    return {'peak':round(float(np.max(np.abs(x))),6),'rmsDb':round(float(20*np.log10(1.e-10+rms(x))),2),
            'seam':round(float(np.abs(x[0]-x[-1]).max()),6)}

def encode(family,key,name,x,loop=False,**metadata):
    stereo=family=='score'
    if not loop and len(x)%96:
        # Les queues de jingles rejoignent une limite de 2 ms pour les petits blocs MP3.
        x=np.pad(x,((0,-len(x)%96),(0,0)))
    row={'id':key,'name':name,'family':family,'loop':loop,'samples':len(x),'duration':round(len(x)/SR,7),**metadata}
    fmt={'ogg':['-c:a','libopus','-vbr','on','-b:a','112k' if stereo else '72k','-application','audio','-frame_duration','20'],
         'mp3':['-c:a','libmp3lame','-b:a','160k' if stereo else '96k','-write_xing','1']}
    raw=x.astype('<f4').tobytes()
    for ext,codecs in fmt.items():
        path=BASE/family/(key+'.'+ext)
        path.parent.mkdir(parents=True,exist_ok=True)
        args=['-y','-f','f32le','-ar',SR,'-ac',2,'-i','-','-ac',2 if stereo else 1,'-fflags','+bitexact',*codecs,
              '-metadata','title='+name,'-metadata','album=Moshi Moshi Gun','-metadata','artist=Atelier Moshi']
        if loop:args+=['-metadata','LOOPSTART=0','-metadata','LOOPEND='+str(len(x))]
        command(args+[path],raw)
        row[ext]=path.relative_to(BASE).as_posix()
    print(f'{family:7} {key:27} {len(x)/SR:7.3f}s  {levels(x)}',flush=True)
    (CACHE/(family+'_'+key+'.json')).write_text(json.dumps(row,ensure_ascii=False))
    return row

def catalog():
    rows=[json.loads(f.read_text()) for f in sorted(CACHE.glob('*.json')) if '_' in f.stem]
    groups={item:[] for item in ('score','toys','foley','cats','moshi')}
    for row in rows:
        if row.get('family') in groups:
            assert all((BASE/row[k]).exists() for k in ('ogg','mp3'))
            groups[row['family']].append(row)
    doc={'sampleRate':SR,'codecs':{'ogg':'opus','mp3':'mp3'},'pathBase':'audio/','groups':groups}
    (BASE/'catalog.json').write_text(json.dumps(doc,ensure_ascii=False,indent=2)+'\n')
    print({k:len(v) for k,v in groups.items()})
