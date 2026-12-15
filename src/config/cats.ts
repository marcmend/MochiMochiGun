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
  /** Multiplicateur des PV perdus (British : encaisse, < 1). Défaut 1. */
  damageTaken?: number;
  /** Multiplicateur du recul subi (Ragdoll : tout mou, < 1). Défaut 1. */
  knockTaken?: number;
  /** Fragilité quand les PV baissent : amplifie la hausse du recul (Sphynx, > 1). Défaut 1. */
  lowHpFragility?: number;
  /** Persan : s'il ne bouge pas de son tour, il tire une seconde fois. */
  doubleShot?: boolean;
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
  {
    id: 'british-shorthair', breed: 'British Shorthair', name: 'Kuma', nameJp: '熊', weightLabel: 'Lourd',
    weight: 1.55, ki: 160, walkSpeed: 66, jumpPower: 285, doubleJump: false, glide: false, aimPreview: 0.25,
    height: 88, signature: 'lance-grenades-croquettes', ultimate: 'canon-sumo',
    passive: 'Encaisse : −20 % de dégâts reçus, mais petits sauts.',
    fur: 0x8a97a8, furDark: 0x4d5868, eye: 0xd9853b, earScale: 0.85,
    damageTaken: 0.8,
  },
  {
    id: 'persian', breed: 'Persan', name: 'Hime', nameJp: '姫', weightLabel: 'Moyen',
    weight: 1.05, ki: 190, walkSpeed: 80, jumpPower: 360, doubleJump: false, glide: false, aimPreview: 0.3,
    height: 82, signature: 'pistolets-paillettes', ultimate: 'revolver-imperial',
    passive: 'Princesse : si elle ne bouge pas, elle tire deux fois.',
    fur: 0xf4ead8, furDark: 0xc9b79a, eye: 0x4fa3e0, earScale: 0.8,
    doubleShot: true,
  },
  {
    id: 'ragdoll', breed: 'Ragdoll', name: 'Fuwa', nameJp: 'ふわ', weightLabel: 'Moyen',
    weight: 1.1, ki: 200, walkSpeed: 82, jumpPower: 370, doubleJump: false, glide: false, aimPreview: 0.25,
    height: 84, signature: 'fusil-plumeau', ultimate: 'harpon-calin',
    passive: 'Tout mou quand touché : recul subi −30 %.',
    fur: 0xf1e8dc, furDark: 0x6f5a4c, eye: 0x5aa9e6, earScale: 0.95,
    knockTaken: 0.7,
  },
  {
    id: 'sphynx', breed: 'Sphynx', name: 'Pharaon', nameJp: 'ファラオ', weightLabel: 'Très léger',
    weight: 0.68, ki: 300, walkSpeed: 128, jumpPower: 440, doubleJump: false, glide: false, aimPreview: 0.25,
    height: 76, signature: 'blaster-ankh', ultimate: 'canon-des-momies',
    passive: 'Très rapide, mais fragile quand ses PV baissent.',
    fur: 0xe9b8a8, furDark: 0xa86e62, eye: 0x7fd3c3, earScale: 1.5,
    lowHpFragility: 1.35,
  },
];

export const catById = (id: string): CatDef => {
  const c = CATS.find((c) => c.id === id);
  if (!c) throw new Error(`Chat inconnu : ${id}`);
  return c;
};
