import type { PhysiqueConfig } from "../types";

export const PHYSIQUES: PhysiqueConfig[] = [
  {
    id: "longxue",
    name: "龙血体质",
    probability: 0.008,
    effects: {
      cultSpeedBonus: 0.2,
      bodyDefenseBonus: 0.5,
      breakthroughBonus: 0.05,
      lifespanBonus: 50,
    },
    description: "血脉中藏有真龙之力，肉身强横，修炼速度提升20%。",
  },
  {
    id: "bingpo",
    name: "寒灵体质",
    probability: 0.01,
    effects: {
      cultSpeedBonus: 0.15,
      breakthroughBonus: 0.08,
      senseBonus: 0.1,
    },
    description: "天生亲和冰属性灵气，修炼冰系功法事半功倍。",
  },
  {
    id: "fengsui",
    name: "通玉体质",
    probability: 0.012,
    effects: {
      cultSpeedBonus: 0.1,
      senseBonus: 0.3,
      breakthroughBonus: 0.05,
    },
    description: "神识天生强横，远超同阶修士，识人探物无往不利。",
  },
  {
    id: "jianling",
    name: "剑灵体质",
    probability: 0.01,
    effects: {
      cultSpeedBonus: 0.15,
      bodyDefenseBonus: 0.2,
      breakthroughBonus: 0.1,
    },
    description: "天生剑心，御剑之术威力倍增，剑修之上佳根骨。",
  },
];

// 普通体质
export const NORMAL_PHYSIQUE = {
  id: "normal",
  name: "凡人体质",
  probability: 0.96,
  effects: {},
  description: "寻常凡人之躯，无特殊之处。",
};

// 抽取体质
export function rollPhysique(): PhysiqueConfig | null {
  const roll = Math.random();
  let acc = 0;
  for (const p of PHYSIQUES) {
    acc += p.probability;
    if (roll < acc) return p;
  }
  return null; // 无特殊体质
}
