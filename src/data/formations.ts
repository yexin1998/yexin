import type { FormationConfig } from "../types";

// 法阵配置
export const FORMATIONS: FormationConfig[] = [
  {
    id: "formation_mizong",
    name: "迷踪阵",
    level: 1,
    effect: {
      type: "debuff",
      target: "attacker",
      duration: 3,
      value: 0.3,
      description: "对方命中率-30%，持续3回合。",
    },
    baseSuccessRate: 0.6,
    materials: [{ itemId: "mat_zhenqi", count: 3 }],
    description: "学徒级法阵，可迷乱对手神识，降低其命中率。",
  },
  {
    id: "formation_chanrao",
    name: "缠绕阵",
    level: 3,
    effect: {
      type: "trap",
      target: "attacker",
      duration: 5,
      value: 1,
      description: "对方无法逃跑，被困5回合。",
    },
    baseSuccessRate: 0.55,
    materials: [
      { itemId: "mat_zhenqi", count: 5 },
      { itemId: "mat_yincao", count: 2 },
    ],
    description: "熟手级法阵，藤蔓缠绕，困敌于阵中。",
  },
  {
    id: "formation_shafa",
    name: "杀伐阵",
    level: 5,
    effect: {
      type: "damage",
      target: "attacker",
      duration: 4,
      value: 50,
      description: "每回合造成50点伤害，对方减速。",
    },
    baseSuccessRate: 0.5,
    materials: [
      { itemId: "mat_zhenqi", count: 8 },
      { itemId: "mat_jinsha", count: 3 },
    ],
    description: "大师级法阵，蕴含杀机，入阵者每回合受创。",
  },
  {
    id: "formation_kuntian",
    name: "困天阵",
    level: 7,
    effect: {
      type: "freeze",
      target: "attacker",
      duration: 3,
      value: 1,
      description: "对方完全无法行动，逃跑必成。",
    },
    baseSuccessRate: 0.45,
    materials: [
      { itemId: "mat_zhenqi", count: 12 },
      { itemId: "mat_danxin", count: 2 },
      { itemId: "mat_yaodan", count: 1 },
    ],
    description: "宗师级法阵，天地困锁，对手动弹不得，逃跑必成。",
  },
];

export const FORMATION_MAP: Record<string, FormationConfig> = FORMATIONS.reduce(
  (acc, f) => {
    acc[f.id] = f;
    return acc;
  },
  {} as Record<string, FormationConfig>
);

// 根据阵法等级返回可用法阵
export function getAvailableFormations(arrayLevel: number): FormationConfig[] {
  return FORMATIONS.filter((f) => f.level <= arrayLevel);
}
