"""WOFF2 bornés au français, à l'annexe A et aux titres effectivement dessinés."""
from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont
import os,re,shutil
base = Path(__file__).resolve().parents[2]
src = base / 'sources/fonts'
dst = Path(os.environ.get('ART_OUTPUT',base/'assets'))/'fonts'
dst.mkdir(parents=True,exist_ok=True)
shutil.copytree(src/'LICENSES',dst/'LICENSES',dirs_exist_ok=True)
annex = (src/'annexe-a.txt').read_text() + (src/'glyphes.txt').read_text()
# Indexer aussi les noms des Hissatsu, la signalétique et les libellés de Phaser.
pattern = r'[　-ヿ㐀-鿿！？]'
jp = set(re.findall(pattern,annex))
for root, ext in [(base/'sources/art','*.mjs'),(base/'src','*.ts')]:
    for file in sorted(root.rglob(ext)):
        jp.update(re.findall(pattern,file.read_text(encoding="utf-8")))
latin = ''.join(map(chr, range(32,127)))+'ÀÂÄÆÇÉÈÊËÎÏÔÖŒÙÛÜŸàâäæçéèêëîïôöœùûüÿŌō«»°’‘“”–—…·×−  '
chars=''.join(sorted(set(latin)|jp))
families=[('DelaGothicOne-Regular','dela-gothic-one','Dela Gothic One',400),('MPLUSRounded1c-Regular','m-plus-rounded-1c-regular','M PLUS Rounded 1c',400),('MPLUSRounded1c-Bold','m-plus-rounded-1c-bold','M PLUS Rounded 1c',700),('YujiSyuku-Regular','yuji-syuku','Yuji Syuku',400)]
css=''
for orig,name,family,weight in families:
    f=TTFont(src/(orig+'.ttf'),recalcTimestamp=False)
    options=subset.Options()
    options.flavor='woff2'
    options.hinting=False
    sub=subset.Subsetter(options=options)
    sub.populate(text=chars)
    sub.subset(f)
    f.flavor='woff2'
    out=dst/(name+'.woff2')
    f.save(out)
    cmap=TTFont(out).getBestCmap()
    missing=''.join(c for c in chars if ord(c) not in cmap)
    assert not set(missing)&jp,(name,missing)
    print(name,len(cmap),'caractères',out.stat().st_size,'octets. Absents',repr(missing))
    css+=f'@font-face {{ font-family: "{family}"; font-weight: {weight}; font-style: normal; font-display: swap; src: url("./{name}.woff2") format("woff2"); }}\n'
(dst/'fonts.css').write_text(css)
(src/'glyphes.txt').write_text(chars+'\n')
