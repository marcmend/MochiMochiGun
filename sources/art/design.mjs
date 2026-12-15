import { R, G, C } from './core.mjs'
// Encre, pelage, ombre, marque, museau, iris, accent, taille canonique et personnalité.
export const cats = [
  [
    'maine-coon',
    'Taiga',
    '大河',
    'Lourd',
    '#DE8542',
    '#AC4E30',
    '#65343B',
    '#FFE6BB',
    '#F6C049',
    R,
    1.08,
    'bazooka-pelote',
    'Bazooka Pelote',
    'gatling-avalanche',
    'Gatling Avalanche',
    'ガトリング雪崩'
  ],
  [
    'siamese',
    'Kuro-mimi',
    '黒耳',
    'Léger',
    '#FFEAC2',
    '#E7AD85',
    '#4B3850',
    '#FCDAAB',
    '#76EAFF',
    '#248ACB',
    0.96,
    'sniper-laser',
    'Sniper Laser',
    'railgun-miaou',
    'Railgun Miaou',
    'レールガン・ニャー'
  ],
  [
    'oriental',
    'Kōmori',
    'コウモリ',
    'Léger',
    '#8B4F40',
    '#5B3038',
    '#482331',
    '#BF7460',
    '#54F5A6',
    '#24CCA9',
    0.94,
    'canon-sonique',
    'Canon Sonique',
    'mega-nyaa-boom',
    'Méga-Nyaa Boom',
    'メガニャーブーム'
  ],
  [
    'bengal',
    'Tora',
    '虎',
    'Léger',
    '#FFB535',
    '#E87530',
    '#552C30',
    '#FFE6A5',
    '#C3ED51',
    '#ED4632',
    0.98,
    'smg-griffes',
    'SMG Griffes',
    'akimbo-sauvage',
    'Akimbo Sauvage',
    '野生アキンボ'
  ],
  [
    'british-shorthair',
    'Kuma',
    '熊',
    'Lourd',
    '#8CA2BA',
    '#596789',
    '#454F72',
    '#C3D0DD',
    '#FF9D35',
    '#394DA5',
    1.1,
    'lance-grenades-croquettes',
    'Lance-grenades Croquettes',
    'canon-sumo',
    'Canon Sumo',
    '相撲砲'
  ],
  [
    'persian',
    'Hime',
    '姫',
    'Moyen',
    '#FFF6E0',
    '#EBD1BC',
    '#BC8F98',
    '#FFFFFF',
    '#C583FF',
    '#FF74A4',
    1.01,
    'pistolets-paillettes',
    'Pistolets jumeaux à paillettes',
    'revolver-imperial',
    'Revolver Impérial',
    '皇帝銃'
  ],
  [
    'ragdoll',
    'Fuwa',
    'ふわ',
    'Moyen',
    '#FFF3D7',
    '#E2C2AE',
    '#956C69',
    '#FFFDF4',
    '#6CCFFF',
    '#DA94C4',
    1,
    'fusil-plumeau',
    'Fusil à pompe Plumeau',
    'harpon-calin',
    'Harpon-Câlin',
    '抱擁の銛'
  ],
  [
    'sphynx',
    'Pharaon',
    'ファラオ',
    'Très léger',
    '#F7A5A2',
    '#D77082',
    '#B35573',
    '#FFCFB1',
    '#69E8CF',
    '#329493',
    0.9,
    'blaster-ankh',
    'Blaster Ankh',
    'canon-des-momies',
    'Canon des Momies',
    '呪いの王砲'
  ]
].map(
  ([id, name, jp, weight, fur, shade, mark, cream, eye, accent, size, gun, gunName, ult, ultName, ultJP], idx) => ({
    id,
    name,
    jp,
    weight,
    fur,
    shade,
    mark,
    cream,
    eye,
    accent,
    size,
    gun,
    gunName,
    ult,
    ultName,
    ultJP,
    idx,
    phase: idx < 4 ? 1 : 4
  })
)
export const basket = [
  'kunai-gun',
  'lance-daruma',
  'canon-tengu',
  'mochi-blaster',
  'shotgun-shuriken',
  'tanuki-launcher',
  'grappin-gun'
]
export const judgments = [
  ['sieste', 'お昼寝', 'Sieste de Moshi', 'Le vent tombe pour un tour de table.'],
  ['neko-punch', '猫パンチ', 'Neko Punch', 'Moshi fait pencher l’île. Tout le monde glisse !'],
  ['vexe', '不機嫌', 'Moshi est vexé', 'Le premier du classement prend 50 % de Furie.'],
  ['faim', '腹ペコ', 'Moshi a faim', 'Attrape le sushi pour remplir ta jauge Sakura.'],
  ['oreilles', '耳が開いた！', 'Les oreilles se déplient !', 'Gravité réduite et tirs doublés pendant un tour.'],
  ['patte', '肉球', 'Patte sur la map', 'Une patte bloque une partie du terrain.']
].map(([id, jp, name, desc], i) => ({ id, jp, name, desc, phase: i < 3 ? 1 : 4 }))
export const arenas = [
  ['shrine-torii', '鳥居', 'Sanctuaire Torii', R],
  ['neo-shibuya', '渋谷', 'Néo-Shibuya', C],
  ['onsen-volcan', '温泉', 'Onsen volcanique', '#7DE1C6'],
  ['moshi-salon', 'モシの部屋', 'Le Salon de Moshi', G]
].map(([id, jp, name, accent], i) => ({ id, jp, name, accent, phase: i === 0 ? 1 : 4 }))
export const anims = [
  ['idle', 6, 8, 1],
  ['walk', 8, 12, 1],
  ['jump-start', 2, 12],
  ['jump-air', 2, 8, 1],
  ['jump-land', 3, 12],
  ['aim', 2, 4, 1],
  ['shoot', 4, 16],
  ['hit', 3, 12],
  ['knockback', 6, 16, 1],
  ['fall', 4, 10, 1],
  ['stuck', 4, 8, 1],
  ['respawn', 6, 12],
  ['taunt', 8, 12],
  ['victory', 10, 12, 1],
  ['defeat', 6, 10, 1],
  ['sleepy', 6, 6, 1],
  ['melee', 6, 16]
].map(([id, count, fps, lp = 0]) => ({ id, count, fps, loop: !!lp }))
export const hidden = ['knockback', 'fall', 'stuck', 'respawn', 'victory', 'defeat', 'sleepy']
export const portraits = ['neutral', 'happy', 'hurt', 'angry', 'panic', 'ko']
export const masks = ['uni', 'tigre', 'tuxedo', 'calico', 'colorpoint']
export const phase = Number(process.env.PHASE || 0)
export function forPhase(objects) {
  return objects.filter((o) => phase === 0 || o.phase === phase)
}
