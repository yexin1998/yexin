import type { PillConfig } from "../types";

export const PILLS: PillConfig[] = [
  // ============ 精进修为 ============
  {
    id: "pill_huanglong",
    name: "黄龙丹",
    category: "cultivation",
    grade: "low",
    price: 50,
    effects: { cultivationGain: 30 },
    recipe: {
      materials: [{ itemId: "mat_lingcao", count: 3 }],
      alchemyLevel: 1,
    },
    description: "低阶修为丹药，服之可增30修为。炼气期常用。",
  },
  {
    id: "pill_qixue",
    name: "气血丹",
    category: "cultivation",
    grade: "low",
    price: 100,
    effects: { cultivationGain: 80 },
    recipe: {
      materials: [
        { itemId: "mat_lingcao", count: 2 },
        { itemId: "mat_xuezhu", count: 1 },
      ],
      alchemyLevel: 2,
    },
    description: "补气养血，增80修为，炼气后期常用。",
  },
  {
    id: "pill_peiyuan",
    name: "培元丹",
    category: "cultivation",
    grade: "mid",
    price: 800,
    effects: { cultivationGain: 500 },
    recipe: {
      materials: [
        { itemId: "mat_lingcao", count: 5 },
        { itemId: "mat_xuezhu", count: 2 },
        { itemId: "mat_yincao", count: 1 },
      ],
      alchemyLevel: 4,
    },
    description: "中阶修为丹药，筑基期适用，增500修为。",
  },
  // ============ 辅助突破 ============
  {
    id: "pill_zhuji",
    name: "筑基丹",
    category: "breakthrough",
    grade: "mid",
    price: 1500,
    effects: { breakthroughBonus: 0.2 },
    recipe: {
      materials: [
        { itemId: "mat_lingcao", count: 10 },
        { itemId: "mat_xuezhu", count: 3 },
        { itemId: "mat_yincao", count: 2 },
      ],
      alchemyLevel: 3,
    },
    description: "筑基必备丹药，突破成功率+20%。",
  },
  {
    id: "pill_jiedan",
    name: "结丹丹",
    category: "breakthrough",
    grade: "high",
    price: 12000,
    effects: { breakthroughBonus: 0.25 },
    recipe: {
      materials: [
        { itemId: "mat_yincao", count: 8 },
        { itemId: "mat_jinsha", count: 3 },
        { itemId: "mat_danxin", count: 1 },
      ],
      alchemyLevel: 5,
    },
    description: "结丹辅助丹药，突破成功率+25%。",
  },
  {
    id: "pill_yuanying",
    name: "凝元护心丹",
    category: "breakthrough",
    grade: "high",
    price: 80000,
    effects: { breakthroughBonus: 0.3 },
    recipe: {
      materials: [
        { itemId: "mat_jinsha", count: 10 },
        { itemId: "mat_danxin", count: 3 },
        { itemId: "mat_yaodan", count: 1 },
      ],
      alchemyLevel: 6,
    },
    description: "元婴突破丹药，增进结婴几率，减心魔，成功率+30%。",
  },
  // ============ 疗伤恢复 ============
  {
    id: "pill_huichun",
    name: "回春丹",
    category: "healing",
    grade: "low",
    price: 80,
    effects: { healHp: 100, healMp: 30 },
    recipe: {
      materials: [{ itemId: "mat_lingcao", count: 2 }],
      alchemyLevel: 1,
    },
    description: "疗伤丹药，恢复100气血与30法力。",
  },
  {
    id: "pill_qingling",
    name: "清灵散",
    category: "healing",
    grade: "mid",
    price: 600,
    effects: { healHp: 800, healMp: 200 },
    recipe: {
      materials: [
        { itemId: "mat_lingcao", count: 4 },
        { itemId: "mat_yincao", count: 1 },
      ],
      alchemyLevel: 3,
    },
    description: "中阶疗伤丹，恢复800气血与200法力。",
  },
  // ============ 延寿增元 ============
  {
    id: "pill_zengshou",
    name: "增寿丹",
    category: "lifespan",
    grade: "high",
    price: 50000,
    effects: { lifespanGain: 50 },
    recipe: {
      materials: [
        { itemId: "mat_danxin", count: 2 },
        { itemId: "mat_yaodan", count: 1 },
        { itemId: "mat_jinsha", count: 5 },
      ],
      alchemyLevel: 6,
    },
    description: "延寿50年，但不超过当前境界寿元上限。",
  },
  {
    id: "pill_yanshou_low",
    name: "延寿散",
    category: "lifespan",
    grade: "mid",
    price: 5000,
    effects: { lifespanGain: 10 },
    recipe: {
      materials: [
        { itemId: "mat_yincao", count: 3 },
        { itemId: "mat_xuezhu", count: 2 },
      ],
      alchemyLevel: 4,
    },
    description: "延寿10年，寿元紧张时之救命稻草。",
  },
];

export const PILL_MAP: Record<string, PillConfig> = PILLS.reduce(
  (acc, p) => {
    acc[p.id] = p;
    return acc;
  },
  {} as Record<string, PillConfig>
);
