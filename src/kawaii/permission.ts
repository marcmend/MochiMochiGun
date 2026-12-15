/**
 * Écran 21 « Autorisation caméra » (ART_BRIEF.md) : Moshi explique la Kawaii Cam et le chat
 * vocal avant la demande du navigateur. Overlay DOM au-dessus du jeu (sous l'overlay portrait).
 * Le choix « Activer » est mémorisé : l'écran ne revient pas aux fois suivantes.
 */

const CONSENT_KEY = 'mmg-media-consent';

export function hasMediaConsent(): boolean {
  try {
    return localStorage.getItem(CONSENT_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveMediaConsent() {
  try {
    localStorage.setItem(CONSENT_KEY, '1');
  } catch {
    /* navigation privée */
  }
}

const asset = (p: string) => new URL(`assets/${p}`, document.baseURI).href;

let open: Promise<boolean> | null = null;

/** Affiche l'écran d'autorisation ; résout true (Activer) ou false (Plus tard). */
export function askMediaPermission(kind: 'cam' | 'mic'): Promise<boolean> {
  if (hasMediaConsent()) return Promise.resolve(true);
  if (open) return open;
  open = new Promise<boolean>((resolve) => {
    const root = document.createElement('div');
    root.className = 'kc-perm';
    root.id = 'kc-permission';
    root.innerHTML = `
      <div class="kc-perm-left">
        <img class="kc-perm-title" src="${asset('ui/screens/permission/title_jp.png')}" alt="反応" />
        <div class="kc-perm-ribbon">Kawaii Cam</div>
        <div class="kc-perm-art">
          <img src="${asset('kawaii-cam/permission.png')}" alt="Avant / après : visage détouré avec oreilles de chat" />
          <span class="kc-perm-tag kc-before">Avant</span>
          <span class="kc-perm-tag kc-after">Après</span>
        </div>
        <p class="kc-perm-foot">Sans caméra, ton chat réagit à ta place.</p>
      </div>
      <div class="kc-perm-card">
        <h2>カメラとマイク<br /><span>Caméra et micro</span></h2>
        <p>Ton visage (détouré, filtré kawaii) et ta voix pendant les temps forts du match.</p>
        <hr />
        <h3>En local</h3>
        <p><b>Tout reste sur ton téléphone.</b> Le détourage et le filtre sont calculés ici : rien n'est enregistré.</p>
        <h3>En ligne</h3>
        <p>Seule ta réaction filtrée (et ta voix si tu ouvres le micro) est partagée avec les joueurs du salon, de téléphone à téléphone.</p>
        <div class="kc-perm-btns">
          <button type="button" class="kc-btn kc-later">あとで<small>Plus tard</small></button>
          <button type="button" class="kc-btn kc-enable" id="kc-enable">${kind === 'cam' ? '📷' : '🎤'} 有効にする<small>Activer</small></button>
        </div>
      </div>`;
    const done = (ok: boolean) => {
      if (ok) saveMediaConsent();
      root.remove();
      open = null;
      resolve(ok);
    };
    root.querySelector('.kc-later')!.addEventListener('click', () => done(false));
    root.querySelector('.kc-enable')!.addEventListener('click', () => done(true));
    // Les touchers ne doivent pas traverser jusqu'au jeu
    root.addEventListener('pointerdown', (e) => e.stopPropagation());
    document.body.appendChild(root);
  });
  return open;
}
