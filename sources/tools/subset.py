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
annex = (src/'annexe-a.txt').read_text()
game = set((src/'jeu.txt').read_text(encoding="utf-8").strip())
# Indexer aussi les noms des Hissatsu, la signalétique et les libellés de Phaser.
pattern = r'[　-ヿ㐀-鿿！？]'
jp = set(re.findall(pattern,annex))
for file in sorted((base/'sources/art').rglob('*.mjs')):
    jp.update(re.findall(pattern,file.read_text(encoding="utf-8")))
# Les textes du HTML et les pictogrammes du canvas dépassent le seul bloc japonais.
# jeu.txt permet de reconstruire les quatre fontes aussi dans le kit sans code du jeu.
inputs = [base/'index.html', *(base/'src').rglob('*.ts'), *(base/'src').rglob('*.tsx')]
for file in inputs:
    if file.is_file():
        game.update(c for c in file.read_text(encoding="utf-8") if ord(c) >= 0x2000)
jp.update(re.findall(pattern,''.join(game)))
latin = ''.join(map(chr, range(32,127)))+'ÀÂÄÆÇÉÈÊËÎÏÔÖŒÙÛÜŸàâäæçéèêëîïôöœùûüÿŌō«»°’‘“”–—…·×−  '
chars=''.join(sorted(set(latin)|jp|game))
families=[('DelaGothicOne-Regular','dela-gothic-one','Dela Gothic One',400),('MPLUSRounded1c-Regular','m-plus-rounded-1c-regular','M PLUS Rounded 1c',400),('MPLUSRounded1c-Bold','m-plus-rounded-1c-bold','M PLUS Rounded 1c',700),('YujiSyuku-Regular','yuji-syuku','Yuji Syuku',400)]
css=''
for orig,name,family,weight in families:
    f=TTFont(src/(orig+'.ttf'),recalcTimestamp=False)
    available=set(f.getBestCmap())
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
    lost=[c for c in missing if ord(c) in available]
    if lost:
        raise ValueError(f"{name} · glyphes perdus pendant la conversion {lost}")
    print(name,len(cmap),'caractères',out.stat().st_size,'octets. Absents',repr(missing))
    css+=f'@font-face {{ font-family: "{family}"; font-weight: {weight}; font-style: normal; font-display: swap; src: url("./{name}.woff2") format("woff2"); }}\n'
(dst/'fonts.css').write_text(css)
(src/'glyphes.txt').write_text(chars+'\n')
