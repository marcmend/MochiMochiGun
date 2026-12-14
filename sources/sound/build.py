"""Recréer les 88 sons, le catalogue et les contrôles de lecture."""
from score import tracks
from foley import effects, toys
from voices import cat_sounds,moshi_sounds
from encode import catalog
from audit import audit
for compose in tracks.values():
    compose()
toys()
effects()
cat_sounds()
moshi_sounds()
catalog()
audit()
