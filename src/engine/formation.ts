import type { FormationConfig, Ghost, Player, CultivationState } from "../types";
import { getAvailableFormations } from "../data/formations";
import { SPIRIT_ROOT_MAP } from "../data/spiritRoots";
import { REALMS } from "../data/realms";
import { chance } from "../utils/random";

// 神识计算（受功法、灵根、境界影响）
export function calculateSense(player: Player, cultivation: CultivationState): number {
  const realm = REALMS[player.tierIndex];
  if (!realm) return 0;
  let sense = realm.manaBase * 0.3;
  sense *= 1 + player.stage * 0.1;
  // 神识功法
  if (cultivation.senseMethodLevel > 0) {
    sense *= 1 + cultivation.senseMethodLevel * 0.3;
  }
  return Math.floor(sense);
}

// 估算战力
export function estimateCombatPower(
  player: Player,
  cultivation: CultivationState
): number {
  const realm = REALMS[player.tierIndex];
  if (!realm) return 0;
  const root = SPIRIT_ROOT_MAP[player.spiritRoot];
  const rootMult = root ? root.cultSpeedMultiplier : 1;
  const base = realm.manaBase * 2 * (1 + player.stage * 0.15) * rootMult;
  const methodBonus = cultivation.mainMethod ? 1.1 : 1.0;
  return Math.floor(base * methodBonus);
}

// 战力描述（三档模糊）
export function powerDescription(myPower: number, theirPower: number): string {
  const ratio = myPower / theirPower;
  if (ratio > 1.5) return "远逊于己";
  if (ratio > 1.1) return "略逊于己";
  if (ratio > 0.9) return "伯仲之间";
  if (ratio > 0.66) return "略强于己";
  return "深不可测";
}

// 获取玩家可用法阵（基于阵法等级）
export function getPlayerFormations(
  arrayLevel: number,
  inventory: Record<string, number>
): FormationConfig[] {
  const available = getAvailableFormations(arrayLevel);
  // 检查材料
  return available.filter((f) =>
    f.materials.every((m) => (inventory[m.itemId] ?? 0) >= m.count)
  );
}

// 布阵成功率
export function calculatePlantSuccessRate(
  defender: Player,
  defenderCultivation: CultivationState,
  attacker: Ghost
): { successRate: number; detectRate: number } {
  const defenderSense = calculateSense(defender, defenderCultivation);
  // 基础成功率
  let base = 0.6;
  // 阵法等级加成
  const skillBonus = (defenderCultivation.senseMethodLevel > 0 ? 0.05 : 0) +
    Math.min(0.2, (defender.tierIndex * 0.03));
  base += skillBonus;
  // 神识压制惩罚
  const sensePenalty = attacker.sense > defenderSense ? 0.2 : 0;
  base -= sensePenalty;

  // 被识破率
  const detectRate = attacker.sense > defenderSense ? 0.3 : 0.05;

  return {
    successRate: Math.max(0.2, Math.min(0.9, base)),
    detectRate,
  };
}

// 执行布阵判定
export function rollPlantFormation(
  defender: Player,
  defenderCultivation: CultivationState,
  attacker: Ghost
): { success: boolean; detected: boolean } {
  const { successRate, detectRate } = calculatePlantSuccessRate(
    defender,
    defenderCultivation,
    attacker
  );
  return {
    success: chance(successRate),
    detected: chance(detectRate),
  };
}
