import type { RegionConfig } from "../types";

// 探索区域（PVP遭遇率已按用户要求调低：有概率而非频繁遭遇）
export const REGIONS: RegionConfig[] = [
  {
    id: "sect_land",
    name: "宗门领地",
    unlockTierIndex: 0,
    unlockStage: 0,
    pvpRate: 0.02,
    rewardMultiplier: 1.0,
    risk: "low",
    description: "宗门庇护之地，偶有同门切磋，相对安全。",
    rewards: {
      stones: [2, 8],
      materials: [
        { itemId: "mat_lingcao", chance: 0.4 },
        { itemId: "mat_xuezhu", chance: 0.15 },
      ],
      pills: [{ pillId: "pill_huanglong", chance: 0.05 }],
    },
    flavorText: "晨钟暮鼓，灵气微薄，弟子往来其间。",
  },
  {
    id: "wilderness",
    name: "野外荒原",
    unlockTierIndex: 0,
    unlockStage: 6,
    pvpRate: 0.04,
    rewardMultiplier: 1.5,
    risk: "low",
    description: "宗门外的荒原，散修出没，偶有劫修。",
    rewards: {
      stones: [8, 25],
      materials: [
        { itemId: "mat_lingcao", chance: 0.5 },
        { itemId: "mat_xuezhu", chance: 0.3 },
        { itemId: "mat_yincao", chance: 0.1 },
      ],
      pills: [{ pillId: "pill_qixue", chance: 0.08 }],
    },
    flavorText: "荒烟蔓草，妖兽低吼，远处隐现修士遁光。",
  },
  {
    id: "secret_outer",
    name: "秘境外围",
    unlockTierIndex: 1,
    unlockStage: 0,
    pvpRate: 0.07,
    rewardMultiplier: 2.0,
    risk: "mid",
    description: "古修遗迹外围，机缘与杀机并存。",
    rewards: {
      stones: [30, 80],
      materials: [
        { itemId: "mat_yincao", chance: 0.35 },
        { itemId: "mat_jinsha", chance: 0.15 },
        { itemId: "mat_xuezhu", chance: 0.4 },
      ],
      pills: [
        { pillId: "pill_peiyuan", chance: 0.1 },
        { pillId: "pill_qingling", chance: 0.12 },
      ],
    },
    flavorText: "残碑断碣，灵气渐浓，似有上古禁制残留。",
  },
  {
    id: "secret_deep",
    name: "秘境深处",
    unlockTierIndex: 2,
    unlockStage: 0,
    pvpRate: 0.1,
    rewardMultiplier: 3.0,
    risk: "high",
    description: "秘境核心地带，法外之地，杀人夺宝之常态。",
    rewards: {
      stones: [100, 300],
      materials: [
        { itemId: "mat_jinsha", chance: 0.4 },
        { itemId: "mat_danxin", chance: 0.2 },
        { itemId: "mat_yaodan", chance: 0.1 },
      ],
      pills: [
        { pillId: "pill_jiedan", chance: 0.08 },
        { pillId: "pill_zengshou", chance: 0.03 },
      ],
    },
    flavorText: "灵气浓郁如雾，远处传来法宝碰撞之声。",
  },
  {
    id: "forbidden_land",
    name: "禁地",
    unlockTierIndex: 3,
    unlockStage: 0,
    pvpRate: 0.15,
    rewardMultiplier: 5.0,
    risk: "extreme",
    description: "凶险禁地，越界者出没，九死一生。",
    rewards: {
      stones: [300, 1000],
      materials: [
        { itemId: "mat_danxin", chance: 0.4 },
        { itemId: "mat_yaodan", chance: 0.25 },
        { itemId: "mat_jinsha", chance: 0.5 },
      ],
      pills: [
        { pillId: "pill_yuanying", chance: 0.05 },
        { pillId: "pill_zengshou", chance: 0.1 },
      ],
    },
    flavorText: "天雷余韵未散，大地龟裂，强者气息压顶。",
  },
];

export const REGION_MAP: Record<string, RegionConfig> = REGIONS.reduce(
  (acc, r) => {
    acc[r.id] = r;
    return acc;
  },
  {} as Record<string, RegionConfig>
);

// 检查区域是否解锁
export function isRegionUnlocked(
  region: RegionConfig,
  tierIndex: number,
  stage: number
): boolean {
  if (tierIndex > region.unlockTierIndex) return true;
  if (tierIndex < region.unlockTierIndex) return false;
  return stage >= region.unlockStage;
}

export const RISK_LABELS: Record<string, { label: string; class: string }> = {
  low: { label: "低危", class: "risk-low" },
  mid: { label: "中危", class: "risk-mid" },
  high: { label: "高危", class: "risk-high" },
  extreme: { label: "极危", class: "risk-high" },
};
