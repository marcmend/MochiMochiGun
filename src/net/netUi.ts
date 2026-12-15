import Phaser from 'phaser';
import { ASSET_SCALE, CSS, FONT, PALETTE } from '../config/constants';
import type { Cat } from '../game/Cat';
import { washiPanel } from '../ui/widgets';

/**
 * Bandeau de début de tour du mode en ligne (dessiné dans la scène HUD).
 * Contrairement au Pass & Play, il n'attend pas qu'on touche l'écran : il disparaît seul.
 */
export function showNetBanner(hud: Phaser.Scene, cat: Cat, mine: boolean, onDone: () => void, ms = 1500) {
  const W = hud.scale.width;
  const H = hud.scale.height;
  const o = hud.add.container(0, 0).setDepth(90);
  const band = hud.add.graphics();
  band.fillStyle(PALETTE.ink, 1);
  band.fillRect(0, H / 2 - 92, W, 184);
  band.fillStyle(cat.player.color, 1);
  band.fillRect(0, H / 2 - 84, W, 168);
  const portrait = hud.add.image(W / 2 - 330, H / 2 + 80, `cat-${cat.def.id}`).setScale(ASSET_SCALE * 1.8).setOrigin(0.5, 224 / 256);
  const jp = hud.add
    .text(W / 2 + 40, H / 2 - 30, mine ? 'あなたの番！' : `${cat.player.name}の番`, {
      fontFamily: FONT.brush, fontSize: '56px', color: CSS.washi, stroke: CSS.ink, strokeThickness: 8,
    })
    .setOrigin(0.5);
  const fr = hud.add
    .text(W / 2 + 40, H / 2 + 30, mine ? `À toi de jouer, ${cat.player.name} !` : `Au tour de ${cat.player.name} (${cat.def.name})`, {
      fontFamily: FONT.ui, fontSize: '24px', color: CSS.washi, fontStyle: 'bold', stroke: CSS.ink, strokeThickness: 5,
    })
    .setOrigin(0.5);
  o.add([band, portrait, jp, fr]);
  o.setX(-W);
  hud.tweens.add({ targets: o, x: 0, duration: 260, ease: 'Cubic.easeOut' });
  hud.time.delayedCall(ms, () => {
    hud.tweens.add({ targets: o, x: W, duration: 200, ease: 'Cubic.easeIn', onComplete: () => o.destroy() });
    onDone();
  });
  return o;
}

/** Petit bandeau non bloquant (en haut de l'écran). */
export function netToast(scene: Phaser.Scene, jp: string, fr: string, ms = 2600) {
  const W = scene.scale.width;
  const o = scene.add.container(W / 2, 128).setDepth(200);
  const bg = scene.add.graphics();
  bg.fillStyle(PALETTE.ink, 0.85);
  const t = scene.add
    .text(0, -20, jp, { fontFamily: FONT.title, fontSize: '28px', color: CSS.gold })
    .setOrigin(0.5);
  const f = scene.add
    .text(0, 20, fr, { fontFamily: FONT.ui, fontSize: '26px', color: CSS.washi, fontStyle: 'bold' })
    .setOrigin(0.5);
  const bw = Math.max(660, f.width + 60, t.width + 60);
  bg.fillRoundedRect(-bw / 2, -50, bw, 100, 18);
  bg.lineStyle(4, PALETTE.gold, 1).strokeRoundedRect(-bw / 2, -50, bw, 100, 18);
  o.add([bg, t, f]);
  scene.time.delayedCall(ms, () => scene.tweens.add({ targets: o, alpha: 0, duration: 300, onComplete: () => o.destroy() }));
  return o;
}

/** Panneau d'attente plein écran (ex. « En attente de l'hôte »). */
export function waitingPanel(scene: Phaser.Scene, jp: string, fr: string) {
  const W = scene.scale.width;
  const H = scene.scale.height;
  const o = scene.add.container(0, 0).setDepth(150).setScrollFactor(0);
  o.add(scene.add.rectangle(W / 2, H / 2, W, H, PALETTE.ink, 0.5).setScrollFactor(0));
  o.add(washiPanel(scene, W / 2, H / 2, 560, 200).setScrollFactor(0));
  const a = scene.add.text(W / 2, H / 2 - 28, jp, { fontFamily: FONT.title, fontSize: '36px', color: CSS.ink }).setOrigin(0.5).setScrollFactor(0);
  const b = scene.add.text(W / 2, H / 2 + 34, fr, { fontFamily: FONT.ui, fontSize: '28px', color: CSS.ink, fontStyle: 'bold' }).setOrigin(0.5).setScrollFactor(0);
  o.add([a, b]);
  scene.tweens.add({ targets: a, alpha: 0.65, yoyo: true, repeat: -1, duration: 600 });
  return o;
}

/**
 * Champ de saisie HTML posé au-dessus du canvas (Phaser n'a pas de champ texte natif).
 * Coordonnées en pixels logiques du jeu ; suit les redimensionnements ; retiré à la fermeture de la scène.
 */
export function domInput(
  scene: Phaser.Scene,
  x: number,
  y: number,
  w: number,
  h: number,
  opts: { value?: string; placeholder?: string; maxLength?: number; upper?: boolean; onChange?: (v: string) => void; onEnter?: (v: string) => void; id?: string; label?: string },
): HTMLInputElement {
  const el = document.createElement('input');
  el.type = 'text';
  el.classList.add('mmg-input');
  if (opts.label) el.dataset.label = opts.label;
  if (opts.id) el.id = opts.id;
  el.value = opts.value ?? '';
  el.placeholder = opts.placeholder ?? '';
  el.maxLength = opts.maxLength ?? 12;
  el.autocomplete = 'off';
  el.spellcheck = false;
  if (opts.upper) {
    el.setAttribute('autocapitalize', 'characters');
    el.style.textTransform = 'uppercase';
  }
  // Apparence : classe .mmg-input (src/style.css) ; ici seulement la police et la position
  Object.assign(el.style, {
    position: 'fixed',
    zIndex: '20',
    fontFamily: opts.upper ? FONT.title : FONT.ui,
  } satisfies Partial<CSSStyleDeclaration>);
  const place = () => {
    if (el.classList.contains('mmg-editing')) return; // en cours de saisie : c'est l'éditeur qui place le champ
    const r = scene.game.canvas.getBoundingClientRect();
    const sx = r.width / scene.scale.width;
    const sy = r.height / scene.scale.height;
    el.style.left = `${r.left + (x - w / 2) * sx}px`;
    el.style.top = `${r.top + (y - h / 2) * sy}px`;
    el.style.width = `${w * sx}px`;
    el.style.height = `${h * sy}px`;
    el.style.fontSize = `${h * sy * 0.5}px`;
  };
  place();
  el.addEventListener('input', () => {
    if (opts.upper) el.value = el.value.toUpperCase().replace(/[^A-Z]/g, '');
    opts.onChange?.(el.value);
  });
  el.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      el.blur();
      opts.onEnter?.(el.value);
    }
  });
  document.body.appendChild(el);
  attachEditor(el, place);
  scene.scale.on('resize', place);
  const cleanup = () => {
    scene.scale.off('resize', place);
    el.remove();
  };
  scene.events.once('shutdown', cleanup);
  scene.events.once('destroy', cleanup);
  return el;
}

// ---------------------------------------------------------------------------
// Mode saisie mobile : en paysage, le clavier couvre la moitié basse de l'écran.
// Le champ actif remonte donc dans le tiers haut (avec son intitulé, sur fond sombre),
// et une barre en haut à droite propose ▲ / ▼ (champ précédent / suivant) et ✕ (fermer le clavier).
// ---------------------------------------------------------------------------

let editor: { shade: HTMLDivElement; label: HTMLDivElement; bar: HTMLDivElement; prev: HTMLButtonElement; next: HTMLButtonElement } | null = null;

function ensureEditor() {
  if (editor) return editor;
  const shade = document.createElement('div');
  Object.assign(shade.style, { position: 'fixed', inset: '0', zIndex: '19', background: 'rgba(27,27,47,0.6)', display: 'none' } satisfies Partial<CSSStyleDeclaration>);
  const label = document.createElement('div');
  Object.assign(label.style, {
    position: 'fixed', zIndex: '21', left: '0', right: '0', textAlign: 'center', display: 'none',
    color: CSS.washi, fontFamily: FONT.ui, fontWeight: 'bold', fontSize: '20px', textShadow: '0 2px 0 #1B1B2F, 0 -1px 0 #1B1B2F, 2px 0 0 #1B1B2F, -2px 0 0 #1B1B2F',
  } satisfies Partial<CSSStyleDeclaration>);
  const bar = document.createElement('div');
  Object.assign(bar.style, {
    position: 'fixed', zIndex: '22', top: 'calc(env(safe-area-inset-top, 0px) + 8px)', right: 'calc(env(safe-area-inset-right, 0px) + 10px)',
    display: 'none', gap: '8px',
  } satisfies Partial<CSSStyleDeclaration>);
  const mk = (text: string, title: string, wide = false) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = text;
    b.title = title;
    b.setAttribute('aria-label', title);
    Object.assign(b.style, {
      minWidth: wide ? '96px' : '52px', height: '48px', padding: '0 12px', borderRadius: '12px',
      border: `3px solid ${CSS.ink}`, background: wide ? CSS.vermilion : CSS.washi, color: wide ? CSS.washi : CSS.ink,
      fontFamily: FONT.ui, fontWeight: 'bold', fontSize: wide ? '18px' : '22px', boxShadow: `0 4px 0 ${CSS.ink}`,
    } satisfies Partial<CSSStyleDeclaration>);
    // pointerdown + preventDefault : le champ garde le focus (sinon le clavier se ferme avant le clic)
    b.addEventListener('pointerdown', (e) => e.preventDefault());
    bar.appendChild(b);
    return b;
  };
  const prev = mk('▲', 'Champ précédent');
  const next = mk('▼', 'Champ suivant');
  const close = mk('✕ Fermer', 'Fermer le clavier', true);
  const inputs = () => [...document.querySelectorAll<HTMLInputElement>('input.mmg-input')];
  const move = (d: number) => {
    const list = inputs();
    const i = list.indexOf(document.activeElement as HTMLInputElement);
    list[i + d]?.focus();
  };
  prev.addEventListener('click', () => move(-1));
  next.addEventListener('click', () => move(1));
  close.addEventListener('click', () => (document.activeElement as HTMLElement | null)?.blur());
  shade.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    (document.activeElement as HTMLElement | null)?.blur();
  });
  document.body.append(shade, label, bar);
  editor = { shade, label, bar, prev, next };
  return editor;
}

function attachEditor(el: HTMLInputElement, restore: () => void) {
  el.addEventListener('focus', () => {
    const ed = ensureEditor();
    // Hauteur de référence = écran SANS clavier (le clavier peut déjà réduire innerHeight sur Android)
    const fullH = Math.max(window.innerHeight, screen.availHeight && window.innerWidth > window.innerHeight ? Math.min(screen.availHeight, screen.availWidth) : 0);
    const h = Math.min(64, Math.round(fullH * 0.15));
    const w = Math.min(window.innerWidth * 0.7, 560);
    const top = Math.round(fullH * 0.26); // centre du champ : au-dessus de la moitié de l'écran
    el.classList.add('mmg-editing');
    Object.assign(el.style, {
      zIndex: '21', left: `${(window.innerWidth - w) / 2}px`, top: `${top - h / 2}px`,
      width: `${w}px`, height: `${h}px`, fontSize: `${h * 0.5}px`, boxShadow: `0 6px 0 ${CSS.ink}`,
    } satisfies Partial<CSSStyleDeclaration>);
    ed.label.textContent = el.dataset.label ?? el.placeholder;
    ed.label.style.top = `${Math.max(4, top - h / 2 - 30)}px`;
    const list = [...document.querySelectorAll<HTMLInputElement>('input.mmg-input')];
    const i = list.indexOf(el);
    const several = list.length > 1;
    ed.prev.style.display = several ? '' : 'none';
    ed.next.style.display = several ? '' : 'none';
    ed.prev.disabled = i <= 0;
    ed.next.disabled = i >= list.length - 1;
    ed.prev.style.opacity = ed.prev.disabled ? '0.4' : '1';
    ed.next.style.opacity = ed.next.disabled ? '0.4' : '1';
    el.enterKeyHint = i < list.length - 1 ? 'next' : 'done';
    ed.shade.style.display = 'block';
    ed.label.style.display = 'block';
    ed.bar.style.display = 'flex';
    // Les autres champs passent sous le voile
    for (const o of list) if (o !== el) o.style.zIndex = '18';
  });
  el.addEventListener('blur', () => {
    el.classList.remove('mmg-editing');
    el.style.boxShadow = '';
    restore();
    // Le focus passe-t-il à un autre champ ? On attend un tick avant de tout cacher.
    setTimeout(() => {
      if (document.activeElement instanceof HTMLInputElement && document.activeElement.classList.contains('mmg-input')) return;
      for (const o of document.querySelectorAll<HTMLInputElement>('input.mmg-input')) o.style.zIndex = '20';
      if (!editor) return;
      editor.shade.style.display = 'none';
      editor.label.style.display = 'none';
      editor.bar.style.display = 'none';
    }, 0);
  });
  // Retiré pendant la saisie (changement d'écran) : on range l'éditeur
  const obs = new MutationObserver(() => {
    if (el.isConnected) return;
    obs.disconnect();
    if (editor && !document.querySelector('input.mmg-editing')) {
      editor.shade.style.display = 'none';
      editor.label.style.display = 'none';
      editor.bar.style.display = 'none';
    }
  });
  obs.observe(document.body, { childList: true });
}
