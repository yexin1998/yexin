import type { RealmConfig, RealmTier } from "../types";

// 境界配置（截止元婴后期）
export const REALMS: RealmConfig[] = [
  {
    tier: "lianqi",
    tierIndex: 0,
    name: "炼气期",
    shortName: "炼气",
    stages: 13,
    stageNames: Array.from({ length: 13 }, (_, i) => `${i + 1}层`),
    lifespanMax: 120,
    manaBase: 10,
    senseRange: "数十丈",
    cultPerDay: 1,
    breakthrough: {
      cultivationNeeded: 100,
      lowStones: 50,
      pillId: "pill_zhuji",
      pillEffect: 0.2,
      baseSuccessRate: 0.85,
    },
    description: "凡人初踏修仙，引气入体，寿元微延。",
  },
  {
    tier: "zhuji",
    tierIndex: 1,
    name: "筑基期",
    shortName: "筑基",
    stages: 3,
    stageNames: ["初期", "中期", "后期"],
    lifespanMax: 240,
    manaBase: 500,
    senseRange: "千丈",
    cultPerDay: 8,
    breakthrough: {
      cultivationNeeded: 800,
      lowStones: 500,
      pillId: "pill_jiedan",
      pillEffect: 0.25,
      baseSuccessRate: 0.7,
    },
    description: "筑基成而真修始，寿元翻倍，可御器飞行。",
  },
  {
    tier: "jiedan",
    tierIndex: 2,
    name: "结丹期",
    shortName: "结丹",
    stages: 3,
    stageNames: ["初期", "中期", "后期"],
    lifespanMax: 500,
    manaBase: 5000,
    senseRange: "数里",
    cultPerDay: 40,
    breakthrough: {
      cultivationNeeded: 5000,
      highStones: 5,
      pillId: "pill_yuanying",
      pillEffect: 0.3,
      baseSuccessRate: 0.55,
    },
    description: "金丹已成，寿元大增，可催动本命法宝。",
  },
  {
    tier: "yuanying",
    tierIndex: 3,
    name: "元婴期",
    shortName: "元婴",
    stages: 3,
    stageNames: ["初期", "中期", "后期"],
    lifespanMax: 1000,
    manaBase: 50000,
    senseRange: "数十里",
    cultPerDay: 200,
    breakthrough: {
      cultivationNeeded: 30000,
      highStones: 50,
      pillId: null,
      pillEffect: 0,
      baseSuccessRate: 0.4,
    },
    description: "元婴出窍，寿元质变，神识可笼罩一方。当前版本上限为元婴后期。",
  },
];

export const REALM_TIER_NAMES: Record<RealmTier, string> = {
  lianqi: "炼气期",
  zhuji: "筑基期",
  jiedan: "结丹期",
  yuanying: "元婴期",
};

// 获取境界与阶段名
export function getRealmDisplay(
  tierIndex: number,
  stage: number
): { realmName: string; stageName: string; full: string } {
  const realm = REALMS[tierIndex];
  if (!realm) return { realmName: "未知", stageName: "", full: "未知" };
  const stageName = realm.stageNames[stage] ?? "";
  return {
    realmName: realm.name,
    stageName,
    full: `${realm.shortName}${stageName}`,
  };
}

// 判断是否已达到当前版本上限（元婴后期）
export function isAtVersionCap(tierIndex: number, stage: number): boolean {
  return tierIndex >= 3 && stage >= 2;
}

// 判断是否可以突破
export function canBreakthrough(tierIndex: number, stage: number): boolean {
  if (isAtVersionCap(tierIndex, stage)) return false;
  const realm = REALMS[tierIndex];
  if (stage < realm.stages - 1) return true; // 小境界突破
  // 大境界突破
  return tierIndex < REALMS.length - 1;
}

// 获取突破目标
export function getBreakthroughTarget(
  tierIndex: number,
  stage: number
): { tierIndex: number; stage: number } | null {
  if (!canBreakthrough(tierIndex, stage)) return null;
  const realm = REALMS[tierIndex];
  if (stage < realm.stages - 1) {
    return { tierIndex, stage: stage + 1 };
  }
  return { tierIndex: tierIndex + 1, stage: 0 };
}
