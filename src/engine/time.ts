import type { Player, CaveState } from "../types";
import { REALMS } from "../data/realms";
import { SPIRIT_ROOT_MAP } from "../data/spiritRoots";
import type { CultivationState, SkillState } from "../types";

// 时间换算：1 现实秒 = 1 游戏日；1 现实小时 = 360 游戏日 ≈ 1 游戏年
export const SECONDS_PER_DAY = 1;
export const DAYS_PER_YEAR = 360;

// 计算修炼速度（每游戏日修为）
export function calculateCultivationRate(
  player: Player,
  cultivation: CultivationState,
  cave: CaveState
): number {
  const realm = REALMS[player.tierIndex];
  if (!realm) return 0;

  const rootConfig = SPIRIT_ROOT_MAP[player.spiritRoot];
  if (!rootConfig || rootConfig.cultSpeedMultiplier === 0) return 0;

  // 基础 × 灵根倍率 × 灵脉加成 × 聚灵阵加成
  const base = realm.cultPerDay * rootConfig.cultSpeedMultiplier;
  const spiritVeinBonus = 1 + cave.spiritVein * 0.1; // 每级+10%
  const gatherArrayBonus = 1 + cave.gatherArray * 0.15; // 每级+15%
  const mainMethodBonus = cultivation.mainMethod ? 1.1 : 1.0; // 有主修功法+10%

  return Math.floor(base * spiritVeinBonus * gatherArrayBonus * mainMethodBonus);
}

// 计算每日消耗（基础灵石消耗等）
export function calculateDailyCost(player: Player): number {
  // 洞府日常维护消耗灵石（极少量）
  return 0;
}

// 时间推进核心：每 tick（1秒）调用
export interface TickResult {
  gameDayDelta: number;
  cultivationGain: number;
  lifespanConsumed: number; // 年
  isDead: boolean;
}

export function advanceTime(
  player: Player,
  cultivation: CultivationState,
  cave: CaveState,
  realSeconds: number
): TickResult {
  const gameDays = Math.floor(realSeconds / SECONDS_PER_DAY);
  if (gameDays <= 0) {
    return { gameDayDelta: 0, cultivationGain: 0, lifespanConsumed: 0, isDead: false };
  }

  const rate = calculateCultivationRate(player, cultivation, cave);
  const cultivationGain = rate * gameDays;
  const lifespanConsumed = gameDays / DAYS_PER_YEAR; // 年

  const newLifespan = player.lifespanYears - lifespanConsumed;
  const isDead = newLifespan <= 0;

  return {
    gameDayDelta: gameDays,
    cultivationGain,
    lifespanConsumed,
    isDead,
  };
}

// 游戏日 -> 年（用于显示）
export function gameDayToYear(day: number): number {
  return day / DAYS_PER_YEAR;
}

// 年 -> 游戏日
export function yearToGameDay(year: number): number {
  return Math.floor(year * DAYS_PER_YEAR);
}
