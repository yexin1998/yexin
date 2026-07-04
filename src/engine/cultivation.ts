import type { Player, CultivationState, InventoryState, LogEntry } from "../types";
import { REALMS, canBreakthrough, getBreakthroughTarget, isAtVersionCap } from "../data/realms";
import { SPIRIT_ROOT_MAP } from "../data/spiritRoots";
import { PILL_MAP } from "../data/pills";
import { METHOD_MAP } from "../data/methods";
import { uid, chance } from "../utils/random";

export interface BreakthroughInput {
  player: Player;
  cultivation: CultivationState;
  inventory: InventoryState;
  usePill: boolean;
}

export interface BreakthroughResult {
  success: boolean;
  newPlayer: Player;
  newInventory: InventoryState;
  logEntry: LogEntry;
  costStones: number;
  pillUsed: string | null;
  reason?: string;
}

// 计算突破成功率
export function calculateBreakthroughRate(
  player: Player,
  cultivation: CultivationState,
  usePill: boolean
): { rate: number; pillId: string | null; pillEffect: number; costStones: number } {
  if (!canBreakthrough(player.tierIndex, player.stage)) {
    return { rate: 0, pillId: null, pillEffect: 0, costStones: 0 };
  }

  const target = getBreakthroughTarget(player.tierIndex, player.stage);
  if (!target) return { rate: 0, pillId: null, pillEffect: 0, costStones: 0 };

  // 当前境界配置（小境界突破用当前；大境界突破用目标境界配置的突破消耗）
  const currentRealm = REALMS[player.tierIndex];
  const targetRealm = REALMS[target.tierIndex];
  const isMajorBreakthrough = target.tierIndex !== player.tierIndex;

  // 大境界突破用目标境界配置；小境界突破用当前境界配置但消耗减半
  const breakthroughConfig = isMajorBreakthrough
    ? targetRealm.breakthrough
    : {
        ...currentRealm.breakthrough,
        lowStones: Math.floor(currentRealm.breakthrough.lowStones * 0.5),
        highStones: currentRealm.breakthrough.highStones
          ? Math.floor(currentRealm.breakthrough.highStones * 0.5)
          : undefined,
      };

  // 基础成功率
  let rate = breakthroughConfig.baseSuccessRate;

  // 灵根加成
  const rootConfig = SPIRIT_ROOT_MAP[player.spiritRoot];
  if (rootConfig) {
    rate += rootConfig.breakthroughBonus;
    // 天灵根/变异灵根结丹前无瓶颈
    if (rootConfig.bottleneckFree && target.tierIndex <= 1) {
      rate = Math.min(0.99, rate + 0.1);
    }
  }

  // 辅修功法加成
  for (const subId of cultivation.subMethods) {
    const method = METHOD_MAP[subId];
    if (method && method.type === "sub") {
      rate += method.breakthroughBonus ?? 0;
    }
  }

  // 丹药加成
  let pillEffect = 0;
  let pillId: string | null = null;
  if (usePill && breakthroughConfig.pillId) {
    const pill = PILL_MAP[breakthroughConfig.pillId];
    if (pill) {
      pillEffect = breakthroughConfig.pillEffect;
      pillId = pill.id;
      rate += pillEffect;
    }
  }

  rate = Math.max(0.05, Math.min(0.95, rate));

  // 灵石消耗
  const costStones = isMajorBreakthrough
    ? breakthroughConfig.lowStones // 大境界突破用对应灵石
    : breakthroughConfig.lowStones;

  return { rate, pillId, pillEffect, costStones };
}

// 执行突破
export function performBreakthrough(input: BreakthroughInput): BreakthroughResult {
  const { player, cultivation, inventory, usePill } = input;

  if (!canBreakthrough(player.tierIndex, player.stage)) {
    if (isAtVersionCap(player.tierIndex, player.stage)) {
      return {
        success: false,
        newPlayer: player,
        newInventory: inventory,
        costStones: 0,
        pillUsed: null,
        logEntry: makeLog("breakthrough", "已达版本上限", "元婴后期乃当前版本之巅，飞升之路尚待开辟。"),
        reason: "版本上限",
      };
    }
    return {
      success: false,
      newPlayer: player,
      newInventory: inventory,
      costStones: 0,
      pillUsed: null,
      logEntry: makeLog("breakthrough", "无法突破", "境界未到，无可突破之处。"),
      reason: "无法突破",
    };
  }

  const target = getBreakthroughTarget(player.tierIndex, player.stage);
  if (!target) {
    return {
      success: false,
      newPlayer: player,
      newInventory: inventory,
      costStones: 0,
      pillUsed: null,
      logEntry: makeLog("breakthrough", "突破失败", "无法确定突破目标。"),
    };
  }

  const calc = calculateBreakthroughRate(player, cultivation, usePill);

  // 检查修为是否足够
  const neededCultivation = REALMS[player.tierIndex].breakthrough.cultivationNeeded;
  if (player.cultivation < neededCultivation) {
    return {
      success: false,
      newPlayer: player,
      newInventory: inventory,
      costStones: 0,
      pillUsed: null,
      logEntry: makeLog("breakthrough", "修为不足", `需修为${neededCultivation}，当前${Math.floor(player.cultivation)}。`),
      reason: "修为不足",
    };
  }

  // 检查灵石
  const isMajorBreakthrough = target.tierIndex !== player.tierIndex;
  const stoneField = isMajorBreakthrough && target.tierIndex >= 2 ? "highStones" : "lowStones";
  const playerStones =
    stoneField === "highStones" ? player.highStones : player.lowStones;
  if (playerStones < calc.costStones) {
    return {
      success: false,
      newPlayer: player,
      newInventory: inventory,
      costStones: 0,
      pillUsed: null,
      logEntry: makeLog(
        "breakthrough",
        "灵石不足",
        `需${stoneField === "highStones" ? "高阶" : "低阶"}灵石${calc.costStones}枚，当前${playerStones}枚。`
      ),
      reason: "灵石不足",
    };
  }

  // 检查丹药
  if (usePill && calc.pillId) {
    const have = inventory.items[calc.pillId] ?? 0;
    if (have <= 0) {
      return {
        success: false,
        newPlayer: player,
        newInventory: inventory,
        costStones: 0,
        pillUsed: null,
        logEntry: makeLog("breakthrough", "丹药不足", `需${PILL_MAP[calc.pillId].name}，背包中无此丹药。`),
        reason: "丹药不足",
      };
    }
  }

  // 扣除消耗
  const newPlayer = { ...player };
  const newInventory = { ...inventory, items: { ...inventory.items } };
  if (stoneField === "highStones") {
    newPlayer.highStones -= calc.costStones;
  } else {
    newPlayer.lowStones -= calc.costStones;
  }
  if (usePill && calc.pillId) {
    newInventory.items[calc.pillId] = (newInventory.items[calc.pillId] ?? 0) - 1;
    if (newInventory.items[calc.pillId] <= 0) {
      delete newInventory.items[calc.pillId];
    }
  }

  // 判定突破
  const success = chance(calc.rate);

  if (success) {
    // 突破成功
    const targetRealm = REALMS[target.tierIndex];
    newPlayer.tier = targetRealm.tier;
    newPlayer.tierIndex = target.tierIndex;
    newPlayer.stage = target.stage;
    newPlayer.cultivation = 0;

    // 大境界突破：寿元刷新为新的上限
    if (isMajorBreakthrough) {
      newPlayer.lifespanMax = targetRealm.lifespanMax;
      newPlayer.lifespanYears = targetRealm.lifespanMax;
      // 法力上限更新
      newPlayer.maxMp = targetRealm.manaBase;
      newPlayer.mp = newPlayer.maxMp;
      // 气血上限更新
      newPlayer.maxHp = Math.floor(targetRealm.manaBase * 3);
      newPlayer.hp = newPlayer.maxHp;
    }

    const targetStageName = targetRealm.stageNames[target.stage];
    return {
      success: true,
      newPlayer,
      newInventory,
      costStones: calc.costStones,
      pillUsed: calc.pillId,
      logEntry: makeLog(
        "breakthrough",
        "突破成功",
        `突破至${targetRealm.name}${targetStageName}！${isMajorBreakthrough ? "寿元上限刷新为" + targetRealm.lifespanMax + "年。" : ""}`
      ),
    };
  } else {
    // 突破失败：损失部分修为
    newPlayer.cultivation = Math.floor(newPlayer.cultivation * 0.7);
    return {
      success: false,
      newPlayer,
      newInventory,
      costStones: calc.costStones,
      pillUsed: calc.pillId,
      logEntry: makeLog(
        "breakthrough",
        "突破失败",
        `突破失败，损失部分修为与所用灵石丹药。成功率曾为${Math.floor(calc.rate * 100)}%。`
      ),
      reason: "突破失败",
    };
  }
}

function makeLog(type: LogEntry["type"], title: string, description: string): LogEntry {
  return {
    id: uid("log"),
    day: 0, // 由调用方填充
    timestamp: Date.now(),
    type,
    title,
    description,
  };
}
