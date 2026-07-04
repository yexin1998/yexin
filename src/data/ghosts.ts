import type { Ghost, GhostPersonality, RealmTier } from "../types";
import { REALMS } from "./realms";

// 幽魂道号池（模拟玩家化名）
export const GHOST_NAMES = [
  "墨衣客",
  "青衫散人",
  "独孤求败",
  "醉道人",
  "白衣秀士",
  "魔影尊者",
  "云中鹤",
  "踏雪无痕",
  "落霞真人",
  "枯木老者",
  "幻面书生",
  "血衣修士",
  "寒月仙子",
  "雷火道人",
  "残阳子",
  "幽冥客",
  "苍狼散人",
  "听雨楼主",
  "无面僧",
  "夜枭",
  "赤练仙子",
  "枯禅老僧",
  "断剑书生",
  "霜刃",
  "烬羽",
  "枕霞旧友",
  "白骨散人",
  "听潮客",
  "逐月者",
  "揽星客",
];

export const PERSONALITIES: GhostPersonality[] = [
  "cautious",
  "neutral",
  "aggressive",
];

// 生成单个幽魂
export function generateGhost(
  playerTierIndex: number,
  playerStage: number,
  gameDay: number,
  isPlayerLike = true
): Ghost {
  // 境界匹配：±1 小阶段
  const tierOffset = Math.random() < 0.5 ? 0 : Math.random() < 0.5 ? -1 : 1;
  let tierIndex = playerTierIndex;
  let stage = playerStage + tierOffset;
  if (stage < 0) {
    if (tierIndex > 0) {
      tierIndex -= 1;
      stage = REALMS[tierIndex].stages - 1;
    } else {
      stage = 0;
    }
  } else if (stage >= REALMS[tierIndex].stages) {
    if (tierIndex < REALMS.length - 1) {
      tierIndex += 1;
      stage = 0;
    } else {
      stage = REALMS[tierIndex].stages - 1;
    }
  }

  const realm = REALMS[tierIndex];
  const personality =
    PERSONALITIES[Math.floor(Math.random() * PERSONALITIES.length)];
  const name = GHOST_NAMES[Math.floor(Math.random() * GHOST_NAMES.length)];

  // 战力计算
  const stageBonus = 1 + stage * 0.15;
  const personalityMultiplier =
    personality === "aggressive" ? 1.1 : personality === "cautious" ? 0.95 : 1;
  const basePower = realm.manaBase * 2 * stageBonus;
  const variance = 0.8 + Math.random() * 0.4; // 0.8-1.2
  const combatPower = Math.floor(basePower * variance * personalityMultiplier);

  // 携带物品
  const inventoryCount = Math.floor(Math.random() * 3) + 1;
  const possibleItems = ["pill_huanglong", "pill_qixue", "pill_huichun"];
  if (tierIndex >= 1) possibleItems.push("pill_peiyuan", "pill_qingling");
  if (tierIndex >= 2) possibleItems.push("pill_jiedan");
  const inventory: string[] = [];
  for (let i = 0; i < inventoryCount; i++) {
    inventory.push(
      possibleItems[Math.floor(Math.random() * possibleItems.length)]
    );
  }

  // 携带灵石
  const stoneBase = realm.tierIndex === 0 ? 50 : realm.tierIndex === 1 ? 5 : 0;
  const stones = stoneBase + Math.floor(Math.random() * stoneBase * 2);

  return {
    id: `ghost_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
    name,
    tier: realm.tier,
    tierIndex,
    stage,
    personality,
    combatPower,
    hp: Math.floor(combatPower * 1.5),
    mp: Math.floor(combatPower * 0.5),
    sense: Math.floor(realm.manaBase * 0.3 * stageBonus),
    speed: Math.floor(50 + tierIndex * 20 + stage * 8),
    inventory,
    stones,
    isAlive: true,
    isPlayerLike,
    lastEncounterDay: gameDay,
  };
}

// 生成幽魂池
export function generateGhostPool(
  playerTierIndex: number,
  playerStage: number,
  gameDay: number,
  count = 8
): Ghost[] {
  return Array.from({ length: count }, () =>
    generateGhost(playerTierIndex, playerStage, gameDay)
  );
}
