"""Contrôle des 176 flux livrés et de la durée audio utile."""
import json, hashlib
import numpy as np
from encode import BASE,ROOT,SR,decode,levels
from synthesis import rms
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor

def audit():
    data=json.loads((BASE/'catalog.json').read_text())
    groups=data['groups']
    expected={'score':9,'toys':23,'foley':19,'cats':32,'moshi':5}
    assert {family:len(rows) for family,rows in groups.items()}==expected
    rows=sum(groups.values(),[])
    paths={row[k] for row in rows for k in ('ogg','mp3')}
    assert {f.relative_to(BASE).as_posix() for f in BASE.rglob('*') if f.suffix in ('.mp3','.ogg')}==paths
    assert {r['id'] for r in groups['score']}==set('title menu battle-shrine battle-shibuya battle-onsen battle-salon judgment-sting victory sieste-lofi'.split())
    assert len({r['frame'] for r in groups['toys']})==23
    assert len({r['cat'] for r in groups['cats']})==8
    for cat in {r['cat'] for r in groups['cats']}:
        assert {r['action'] for r in groups['cats'] if r['cat']==cat}=={'hurt','attack','victory','defeat'}
    def check(row):
        result={'id':row['id'],'family':row['family'],'samples':row['samples'],'loop':row['loop']}
        for ext in ['mp3','ogg']:
            x=decode(BASE/row[ext])
            info=levels(x)
            assert np.isfinite(x).all() and .015<info['peak']<.96,(row['id'],ext,info)
            assert len(x)==row['samples'],(row['id'],ext,len(x),row['samples'])
            if row['loop']:
                # Raccord plus petit qu'un pas courant du signal et absence de silence supérieur à 20 ms.
                edge=np.concatenate((x[-960:],x[:960]),axis=0)
                assert rms(edge)>.00026 and info['seam']<.026,(row['id'],ext,info)
                info['boundaryRms']=round(rms(edge),6)
            info['sha256']=hashlib.sha256((BASE/row[ext]).read_bytes()).hexdigest()
            info['pcmSha256']=hashlib.sha256(x.tobytes()).hexdigest()
            result[ext]=info
        return result
    with ThreadPoolExecutor(4) as pool:
        report=list(pool.map(check,rows))
    assert len({r[ext]['pcmSha256'] for r in report for ext in ('mp3','ogg')})==len(rows)*2
    summary={'sampleRate':SR,'groups':expected,'sounds':len(rows),'streams':len(paths),'bytes':sum((BASE/f).stat().st_size for f in paths),
             'loops':len([r for r in report if r['loop']]),'totalSeconds':round(sum(row['samples'] for row in rows)/SR,3),
             'maxPeak':max(r[ext]['peak'] for r in report for ext in ('ogg','mp3')),
             'maxLoopBoundaryStep':max(r[ext]['seam'] for r in report if r['loop'] for ext in ('ogg','mp3')),'durationMismatches':0}
    out=ROOT/'sources/reports/audio.json'
    out.parent.mkdir(parents=True,exist_ok=True)
    out.write_text(json.dumps({**summary,'tracks':report},ensure_ascii=False,indent=2)+'\n')
    print(summary)
if __name__=='__main__':audit()
