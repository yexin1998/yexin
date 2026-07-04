import { create } from "zustand";
import type { Ghost, PlayerAction, FormationConfig } from "../types";
import { resolvePVEncounter } from "../engine/pvp";
import { getPlayerFormations } from "../engine/formation";
import { useGameStore } from "./gameStore";

interface PVPStoreState {
  encounter: Ghost | null;
  regionId: string | null;
  playerIsPassive: boolean; // 玩家是否为被动方
  selectedFormation: FormationConfig | null;
  availableFormations: FormationConfig[];
  phase: "choice" | "surrender_confirm" | "resolved" | "battle";
  lastResultText: string;
  formationTriggered: boolean;
  formationDetected: boolean;
  ghostBetrayed: boolean;
  pendingBattleFormation: FormationConfig | null; // 战斗中要触发的法阵
  pendingCounterAmbush: boolean; // 是否反向埋伏

  startEncounter: (ghost: Ghost, regionId: string, playerIsPassive: boolean) => void;
  chooseFormation: (formation: FormationConfig | null) => void;
  resolveAction: (action: PlayerAction) => void;
  exit: () => void;
  refreshFormations: () => void;
}

export const usePVPStore = create<PVPStoreState>((set, get) => ({
  encounter: null,
  regionId: null,
  playerIsPassive: true,
  selectedFormation: null,
  availableFormations: [],
  phase: "choice",
  lastResultText: "",
  formationTriggered: false,
  formationDetected: false,
  ghostBetrayed: false,
  pendingBattleFormation: null,
  pendingCounterAmbush: false,

  startEncounter: (ghost, regionId, playerIsPassive) => {
    const gameStore = useGameStore.getState();
    const formations = getPlayerFormations(
      gameStore.skills.array,
      gameStore.inventory.items
    );
    set({
      encounter: ghost,
      regionId,
      playerIsPassive,
      selectedFormation: null,
      availableFormations: formations,
      phase: "choice",
      lastResultText: "",
      formationTriggered: false,
      formationDetected: false,
      ghostBetrayed: false,
      pendingBattleFormation: null,
      pendingCounterAmbush: false,
    });
  },

  chooseFormation: (formation) => {
    set({ selectedFormation: formation });
  },

  resolveAction: (action) => {
    const state = get();
    const gameStore = useGameStore.getState();
    const { player, cultivation, inventory } = gameStore;
    if (!player || !state.encounter) return;

    const hasStealthArt = cultivation.secretArts.includes("secret_yinni");

    const result = resolvePVEncounter({
      player,
      cultivation,
      inventory,
      ghost: state.encounter,
      playerAction: action,
      playerIsPassive: state.playerIsPassive,
      plantedFormation: state.selectedFormation,
      hasStealthArt,
    });

    // 应用玩家状态变更（灵石、物品、声望）
    const newPlayer = { ...result.newPlayer };
    const newInventory = result.newInventory;
    gameStore.updatePlayer(newPlayer);
    gameStore.updateInventory(newInventory);

    // 添加遭遇日志
    gameStore.addLog("pvp", "遭遇结果", result.logText);

    if (result.needBattle) {
      // 进入战斗
      set({
        phase: "battle",
        lastResultText: result.logText,
        formationTriggered: result.formationTriggered,
        formationDetected: result.formationDetected,
        ghostBetrayed: result.ghostBetrayed,
        pendingBattleFormation: result.formationTriggered ? state.selectedFormation : null,
        pendingCounterAmbush: action === "ambush",
      });
    } else {
      set({
        phase: "resolved",
        lastResultText: result.logText,
        formationTriggered: result.formationTriggered,
        formationDetected: result.formationDetected,
        ghostBetrayed: result.ghostBetrayed,
      });
    }
  },

  exit: () => {
    set({
      encounter: null,
      regionId: null,
      selectedFormation: null,
      availableFormations: [],
      phase: "choice",
      lastResultText: "",
      formationTriggered: false,
      formationDetected: false,
      ghostBetrayed: false,
      pendingBattleFormation: null,
      pendingCounterAmbush: false,
    });
  },

  refreshFormations: () => {
    const gameStore = useGameStore.getState();
    const formations = getPlayerFormations(
      gameStore.skills.array,
      gameStore.inventory.items
    );
    set({ availableFormations: formations });
  },
}));
