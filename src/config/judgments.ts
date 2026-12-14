export type JudgmentId = 'sieste' | 'neko-punch' | 'vexe';

export interface JudgmentDef {
  id: JudgmentId;
  nameJp: string;
  name: string;
  description: string;
  emoji: string;
}

export const JUDGMENTS: JudgmentDef[] = [
  {
    id: 'sieste', nameJp: 'お昼寝', name: 'Sieste de Moshi',
    description: 'Moshi dort. Plus un souffle de vent pendant ce tour de table.', emoji: '😴',
  },
  {
    id: 'neko-punch', nameJp: '猫パンチ', name: 'Neko Punch',
    description: "Moshi tape l'île. Tout le monde glisse !", emoji: '🐾',
  },
  {
    id: 'vexe', nameJp: '不機嫌', name: 'Moshi est vexé',
    description: 'Le leader agace Moshi : il perd 25 PV.', emoji: '😾',
  },
];
