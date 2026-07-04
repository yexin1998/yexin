import type { SpiritRootConfig, SpiritRootType } from "../types";

export const SPIRIT_ROOTS: SpiritRootConfig[] = [
  {
    type: "tianling",
    name: "天灵根",
    rarity: "legendary",
    probability: 0.05,
    cultSpeedMultiplier: 2.0,
    breakthroughBonus: 0.15,
    bottleneckFree: true,
    difficulty: "easy",
    description: "单属性灵根，结丹前无瓶颈，修炼极速，万里挑一之资。",
  },
  {
    type: "zhenling",
    name: "真灵根",
    rarity: "uncommon",
    probability: 0.25,
    cultSpeedMultiplier: 1.5,
    breakthroughBonus: 0.05,
    bottleneckFree: false,
    difficulty: "normal",
    description: "双灵根或三灵根，修炼较快，有瓶颈可突破。",
  },
  {
    type: "weiling",
    name: "伪灵根",
    rarity: "common",
    probability: 0.6,
    cultSpeedMultiplier: 1.0,
    breakthroughBonus: 0,
    bottleneckFree: false,
    difficulty: "hard",
    description: "四灵根或五灵根，修炼极慢，处处瓶颈。凡人流之常态。",
  },
  {
    type: "bianyi",
    name: "变异灵根",
    rarity: "legendary",
    probability: 0.05,
    cultSpeedMultiplier: 2.5,
    breakthroughBonus: 0.2,
    bottleneckFree: true,
    difficulty: "easy",
    description: "雷、冰、风、暗等异变灵根，修炼速度约为天灵根两到三倍，附带特殊能力。",
    element: "雷",
  },
  {
    type: "wuling",
    name: "无灵根",
    rarity: "common",
    probability: 0.05,
    cultSpeedMultiplier: 0,
    breakthroughBonus: 0,
    bottleneckFree: false,
    difficulty: "hard",
    description: "凡人根骨，无法修炼。终老山林。",
  },
];

export const SPIRIT_ROOT_MAP: Record<SpiritRootType, SpiritRootConfig> =
  SPIRIT_ROOTS.reduce(
    (acc, root) => {
      acc[root.type] = root;
      return acc;
    },
    {} as Record<SpiritRootType, SpiritRootConfig>
  );

// 抽取灵根
export function rollSpiritRoot(): SpiritRootConfig {
  const roll = Math.random();
  let acc = 0;
  for (const root of SPIRIT_ROOTS) {
    acc += root.probability;
    if (roll < acc) return root;
  }
  return SPIRIT_ROOTS[2]; // 默认伪灵根
}
