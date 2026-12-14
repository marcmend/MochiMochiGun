import { makeTutorial } from './tutorial.mjs'
import { makeCameraScreens } from './cam.mjs'
import { makeOnline } from './online.mjs'
import { basics } from './ui.mjs'
import { makeDress } from './dress.mjs'
import { makeEntry } from './entry.mjs'
import { makeSelection, makeArenaSelection } from './selection.mjs'
import { makeMatch } from './battle.mjs'
import { makeIntro, makeHissatsu, makeRing } from './intro.mjs'
import { makeOverlays } from './overlays.mjs'
export async function makeScreens() {
  await basics()
  await makeEntry()
  await makeDress()
  await makeSelection()
  await makeArenaSelection()
  await makeIntro()
  await makeMatch()
  await makeHissatsu()
  await makeRing()
  await makeOverlays()
  await makeCameraScreens()
  await makeOnline()
  await makeTutorial()
}
