export interface CatDef {
  id: string;
  breed: string;
  name: string;
  nameJp: string;
  weightLabel: string;
  /** Multiplicateur de masse : divise le recul reçu. */
  weight: number;
  /** Distance de marche par tour (px). */
  ki: number;
  walkSpeed: number;
  jumpPower: number;
  doubleJump: boolean;
  /** Plane quand il tombe (oreilles de l'Oriental). */
  glide: boolean;
  /** Part de la trajectoire affichée à la visée (0..1). */
  aimPreview: number;
  /** Hauteur affichée (px), sert aussi au placeholder. */
  height: number;
  signature: string;
  ultimate: string;
  passive: string;
  /** Couleurs du placeholder. */
  fur: number;
  furDark: number;
  eye: number;
  earScale: number;
}

export const CATS: CatDef[] = [
  {
    id: 'maine-coon', breed: 'Maine Coon', name: 'Taiga', nameJp: '大河', weightLabel: 'Lourd',
    weight: 1.6, ki: 170, walkSpeed: 70, jumpPower: 330, doubleJump: false, glide: false, aimPreview: 0.25,
    height: 90, signature: 'bazooka-pelote', ultimate: 'gatling-avalanche',
    passive: 'Très dur à éjecter, mais lent.',
    fur: 0xb5652b, furDark: 0x6e3a17, eye: 0xf2c14e, earScale: 1.05,
  },
  {
    id: 'siamese', breed: 'Siamois', name: 'Kuro-mimi', nameJp: '黒耳', weightLabel: 'Léger',
    weight: 0.85, ki: 230, walkSpeed: 95, jumpPower: 400, doubleJump: false, glide: false, aimPreview: 0.55,
    height: 78, signature: 'sniper-laser', ultimate: 'railgun-miaou',
    passive: 'Œil de sniper : voit la trajectoire bien plus loin.',
    fur: 0xf3e3c8, furDark: 0x4a3426, eye: 0x6ec6ff, earScale: 1.0,
  },
  {
    id: 'oriental', breed: 'Oriental', name: 'Kōmori', nameJp: 'コウモリ', weightLabel: 'Léger',
    weight: 0.78, ki: 240, walkSpeed: 100, jumpPower: 410, doubleJump: false, glide: true, aimPreview: 0.25,
    height: 76, signature: 'canon-sonique', ultimate: 'mega-nyaa-boom',
    passive: 'Oreilles géantes : plane en tombant.',
    fur: 0x6b3f2a, furDark: 0x3d2216, eye: 0x3ddc84, earScale: 1.9,
  },
  {
    id: 'bengal', breed: 'Bengal', name: 'Tora', nameJp: '虎', weightLabel: 'Léger',
    weight: 0.82, ki: 260, walkSpeed: 110, jumpPower: 470, doubleJump: true, glide: false, aimPreview: 0.25,
    height: 80, signature: 'smg-griffes', ultimate: 'akimbo-sauvage',
    passive: 'Double saut, bondit très haut.',
    fur: 0xe0a33a, furDark: 0x5b3a12, eye: 0x9be15d, earScale: 0.95,
  },
];

export const catById = (id: string): CatDef => {
  const c = CATS.find((c) => c.id === id);
  if (!c) throw new Error(`Chat inconnu : ${id}`);
  return c;
};
