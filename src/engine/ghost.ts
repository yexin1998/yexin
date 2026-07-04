import type { Ghost, Player, CultivationState, GhostAction } from "../types";
import { estimateCombatPower } from "./formation";

// 幽魂 AI 决策
// isPassive: 幽魂是否为被动方（被遭遇）
export function ghostDecide(
  ghost: Ghost,
  player: Player,
  playerCultivation: CultivationState,
  isPassive: boolean
): GhostAction {
  const playerPower = estimateCombatPower(player, playerCultivation);
  // 战力比：>1 表示幽魂强于玩家
  const ratio = ghost.combatPower / Math.max(1, playerPower);
  const personality = ghost.personality;

  if (isPassive) {
    // 被动方决策
    if (ratio > 1.5) {
      // 幽魂远强于玩家
      return personality === "cautious" ? "fight" : "fight";
    }
    if (ratio > 1.0) {
      // 略强
      return personality === "aggressive" ? "fight" : "counterAmbush";
    }
    if (ratio > 0.7) {
      // 伯仲
      return personality === "cautious"
        ? "flee"
        : personality === "neutral"
        ? "surrender"
        : "fight";
    }
    if (ratio > 0.5) {
      // 略弱
      return personality === "cautious"
        ? "surrender"
        : personality === "neutral"
        ? "flee"
        : "counterAmbush";
    }
    // 远弱
    return personality === "cautious"
      ? "surrender"
      : "counterAmbush";
  } else {
    // 主动方决策
    if (ratio > 1.5) {
      return personality === "cautious" ? "demand" : "attack";
    }
    if (ratio > 1.0) {
      return personality === "aggressive" ? "attack" : "demand";
    }
    if (ratio > 0.7) {
      return personality === "aggressive" ? "demand" : "flee";
    }
    return "flee";
  }
}

// 幽魂主动方"索要物品"后，是否背信出手（收到物品后偷袭）
export function ghostDecideBetrayal(ghost: Ghost, player: Player): boolean {
  // 激进型易背信；隐忍型少背信
  if (ghost.personality === "aggressive") return Math.random() < 0.7;
  if (ghost.personality === "neutral") return Math.random() < 0.35;
  return Math.random() < 0.1;
}
