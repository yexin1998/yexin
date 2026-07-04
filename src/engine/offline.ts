import type { Player, CultivationState, CaveState } from "../types";
import { calculateCultivationRate } from "./time";
import { DAYS_PER_YEAR } from "./time";

export interface OfflineResult {
  realSeconds: number;
  gameDays: number;
  lifespanConsumed: number;
  cultivationGain: number;
  efficiency: number;
  isDead: boolean;
}

// 离线结算：8小时内100%，8-24小时50%，超过24小时25%，上限48小时
export function calculateOfflineProgress(
  player: Player,
  cultivation: CultivationState,
  cave: CaveState,
  now: number
): OfflineResult {
  const realSeconds = Math.max(0, Math.floor((now - player.lastSeen) / 1000));
  if (realSeconds < 1) {
    return {
      realSeconds: 0,
      gameDays: 0,
      lifespanConsumed: 0,
      cultivationGain: 0,
      efficiency: 1,
      isDead: false,
    };
  }

  // 上限48小时
  const cappedSeconds = Math.min(realSeconds, 48 * 3600);
  const gameDays = cappedSeconds; // 1秒=1天
  const years = gameDays / DAYS_PER_YEAR;

  // 效率衰减
  const hours = cappedSeconds / 3600;
  let efficiency: number;
  if (hours <= 8) efficiency = 1.0;
  else if (hours <= 24) efficiency = 0.5;
  else efficiency = 0.25;

  const rate = calculateCultivationRate(player, cultivation, cave);
  const cultivationGain = Math.floor(rate * gameDays * efficiency);

  // 寿元消耗
  const lifespanConsumed = years;
  const newLifespan = player.lifespanYears - lifespanConsumed;
  const isDead = newLifespan <= 0;

  return {
    realSeconds,
    gameDays,
    lifespanConsumed,
    cultivationGain,
    efficiency,
    isDead,
  };
}
