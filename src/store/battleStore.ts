import { create } from "zustand";
import type { BattleState, BattleAction, Player, Ghost, CultivationState, FormationConfig } from "../types";
import {
  createBattle,
  resolveTurn,
  ghostBattleAction,
} from "../engine/battle";
import { estimateCombatPower } from "../engine/formation";
import { useGameStore } from "./gameStore";

interface BattleStoreState {
  battle: BattleState | null;
  ghost: Ghost | null;
  ghostPersonality: "cautious" | "neutral" | "aggressive";
  formationUsed: FormationConfig | null;
  pendingReward: {
    stonesGained: number;
    itemsGained: string[];
    reputationChange: number;
  } | null;

  startBattle: (
    player: Player,
    cultivation: CultivationState,
    ghost: Ghost,
    formation?: FormationConfig,
    isCounterAmbush?: boolean
  ) => void;
  playerAct: (action: BattleAction) => void;
  exitBattle: () => void;
}

export const useBattleStore = create<BattleStoreState>((set, get) => ({
  battle: null,
  ghost: null,
  ghostPersonality: "neutral",
  formationUsed: null,
  pendingReward: null,

  startBattle: (player, cultivation, ghost, formation, isCounterAmbush) => {
    let actualFormation = formation;
    // 反向埋伏：玩家假交物引爆，给予玩家额外优势（首回合对方减速）
    const battle = createBattle(player, cultivation, ghost, actualFormation);
    if (isCounterAmbush) {
      battle.ghost = {
        ...battle.ghost,
        statuses: [
          ...battle.ghost.statuses,
          { type: "slowed", duration: 2, value: 0.3 },
        ],
      };
      battle.log.push({
        turn: 0,
        actor: "system",
        text: "反向埋伏成功！对方被符箓所伤，首两回合减速！",
        type: "formation",
      });
    }
    set({
      battle,
      ghost,
      ghostPersonality: ghost.personality,
      formationUsed: formation ?? null,
      pendingReward: null,
    });
  },

  playerAct: (action) => {
    const { battle, ghost, ghostPersonality } = get();
    if (!battle || !ghost || battle.isOver) return;
    const ghostAction = ghostBattleAction(battle.ghost, battle.player, ghostPersonality);
    const newState = resolveTurn(battle, action, ghostAction);
    set({ battle: newState });

    if (newState.isOver) {
      const playerPower = estimateCombatPower(
        useGameStore.getState().player!,
        useGameStore.getState().cultivation
      );
      // 战斗结算奖励
      if (newState.winner === "player") {
        // 玩家获胜：获得对方所有灵石和部分物品
        const stonesGained = ghost.stones;
        const itemsGained = ghost.inventory.slice(0, 2);
        const reputationChange = -10; // 杀人夺宝
        set({
          pendingReward: { stonesGained, itemsGained, reputationChange },
        });
      } else if (newState.winner === "ghost") {
        // 玩家失败：损失部分灵石，重伤
        const player = useGameStore.getState().player!;
        const lostStones = Math.floor(player.lowStones * 0.3);
        useGameStore.getState().applyBattleResult({
          playerHp: 1, // 重伤未死
          playerMp: newState.player.mp,
          ghostDefeated: false,
          stonesGained: -lostStones,
          itemsGained: [],
          reputationChange: 0,
          ghost,
        });
      } else if (newState.winner === "fled") {
        // 逃跑成功
        useGameStore.getState().applyBattleResult({
          playerHp: newState.player.hp,
          playerMp: newState.player.mp,
          ghostDefeated: false,
          stonesGained: 0,
          itemsGained: [],
          reputationChange: 0,
          ghost,
        });
      }
    }
  },

  exitBattle: () => {
    // 战斗结束，结算奖励到 gameStore
    const { battle, ghost, pendingReward } = get();
    if (battle && ghost && pendingReward && battle.winner === "player") {
      useGameStore.getState().applyBattleResult({
        playerHp: battle.player.hp,
        playerMp: battle.player.mp,
        ghostDefeated: true,
        stonesGained: pendingReward.stonesGained,
        itemsGained: pendingReward.itemsGained,
        reputationChange: pendingReward.reputationChange,
        ghost,
      });
      useGameStore.getState().addLog(
        "battle",
        "战斗胜利",
        `你击败了${ghost.name}！获得${pendingReward.stonesGained}灵石，声望${pendingReward.reputationChange}。`
      );
    }
    set({
      battle: null,
      ghost: null,
      formationUsed: null,
      pendingReward: null,
    });
  },
}));
