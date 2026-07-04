import type { Player, Ghost, RegionConfig } from "../types";
import { chance, randInt, pick } from "../utils/random";

export interface ExplorationReward {
  lowStones: number;
  midStones: number;
  highStones: number;
  items: { itemId: string; count: number }[];
  description: string;
}

// PVP 遭遇判定
export function rollPVEncounter(
  region: RegionConfig,
  player: Player,
  newbieProtected: boolean
): boolean {
  if (newbieProtected) return false;
  const baseRate = region.pvpRate;
  return chance(baseRate);
}

// 计算探索奖励
export function calculateExplorationReward(
  region: RegionConfig,
  player: Player
): ExplorationReward {
  const baseStones = randInt(region.rewards.stones[0], region.rewards.stones[1]);
  const multipliedStones = Math.floor(baseStones * region.rewardMultiplier);

  // 灵石分级：根据玩家境界给对应等级灵石
  let lowStones = 0;
  let midStones = 0;
  let highStones = 0;
  if (player.tierIndex <= 0) {
    lowStones = multipliedStones;
  } else if (player.tierIndex === 1) {
    midStones = Math.floor(multipliedStones / 100);
    lowStones = multipliedStones % 100;
  } else if (player.tierIndex === 2) {
    highStones = Math.floor(multipliedStones / 10000);
    midStones = Math.floor((multipliedStones % 10000) / 100);
    lowStones = multipliedStones % 100;
  } else {
    highStones = Math.floor(multipliedStones / 10000);
    midStones = Math.floor((multipliedStones % 10000) / 100);
    lowStones = multipliedStones % 100;
  }

  // 物品掉落
  const items: { itemId: string; count: number }[] = [];
  for (const mat of region.rewards.materials) {
    if (chance(mat.chance)) {
      items.push({ itemId: mat.itemId, count: randInt(1, 3) });
    }
  }
  if (region.rewards.pills) {
    for (const pillDrop of region.rewards.pills) {
      if (chance(pillDrop.chance)) {
        items.push({ itemId: pillDrop.pillId, count: 1 });
      }
    }
  }

  const descriptions: string[] = [];
  if (lowStones > 0) descriptions.push(`${lowStones}低阶灵石`);
  if (midStones > 0) descriptions.push(`${midStones}中阶灵石`);
  if (highStones > 0) descriptions.push(`${highStones}高阶灵石`);
  for (const item of items) {
    descriptions.push(`${item.count}×${item.itemId}`);
  }

  return {
    lowStones,
    midStones,
    highStones,
    items,
    description:
      descriptions.length > 0
        ? `探索${region.name}，收获${descriptions.join("、")}。`
        : `探索${region.name}，一无所获。`,
  };
}

// 逃跑成功率
export function calculateFleeRate(
  player: Player,
  opponent: Ghost,
  hasStealthArt: boolean
): number {
  let rate = 0.5;
  // 速度差
  const playerSpeed = 50 + player.tierIndex * 20 + player.stage * 8;
  const speedDiff = playerSpeed - opponent.speed;
  rate += speedDiff * 0.005;
  // 隐匿术加成
  if (hasStealthArt) rate += 0.2;
  // 神识压制（对方神识强则难逃）
  const sensePenalty = opponent.sense > 100 ? 0.15 : 0;
  rate -= sensePenalty;
  // 元婴期神识笼罩广，逃跑极难
  if (opponent.tierIndex >= 3) rate -= 0.2;
  return Math.max(0.1, Math.min(0.9, rate));
}

// 估算玩家战力描述用于模糊显示
export function powerLevelDescription(myPower: number, theirPower: number): string {
  const ratio = myPower / Math.max(1, theirPower);
  if (ratio > 1.5) return "远逊于己";
  if (ratio > 1.1) return "略逊于己";
  if (ratio > 0.9) return "伯仲之间";
  if (ratio > 0.66) return "略强于己";
  return "深不可测";
}

// 灵根模糊描述
export function spiritRootVagueDescription(rootType: string): string {
  if (rootType === "tianling" || rootType === "bianyi") return "修为浑厚";
  if (rootType === "zhenling") return "修为寻常";
  return "修为单薄";
}

// 灵石兑换
export function exchangeStones(
  player: Player,
  from: "low" | "mid" | "high",
  count: number
): { player: Player; success: boolean; message: string } {
  const newPlayer = { ...player };
  if (from === "low") {
    // 低->中
    if (newPlayer.lowStones < count * 100) {
      return { player, success: false, message: "低阶灵石不足" };
    }
    newPlayer.lowStones -= count * 100;
    newPlayer.midStones += count;
  } else if (from === "mid") {
    if (newPlayer.midStones < count * 100) {
      return { player, success: false, message: "中阶灵石不足" };
    }
    newPlayer.midStones -= count * 100;
    newPlayer.highStones += count;
  } else {
    if (newPlayer.highStones < count) {
      return { player, success: false, message: "高阶灵石不足" };
    }
    newPlayer.highStones -= count;
    newPlayer.midStones += count * 100;
  }
  return {
    player: newPlayer,
    success: true,
    message: "兑换成功",
  };
}
