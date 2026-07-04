import { create } from "zustand";
import type {
  Player,
  CultivationState,
  InventoryState,
  CaveState,
  SkillState,
  Ghost,
  LogEntry,
  LogType,
  SpiritRootType,
  SaveData,
} from "../types";
import { REALMS } from "../data/realms";
import { SPIRIT_ROOT_MAP } from "../data/spiritRoots";
import { PILL_MAP } from "../data/pills";
import { ITEM_MAP } from "../data/items";
import { METHOD_MAP } from "../data/methods";
import { REGION_MAP } from "../data/regions";
import { generateGhostPool } from "../data/ghosts";
import { advanceTime } from "../engine/time";
import { performBreakthrough, calculateBreakthroughRate } from "../engine/cultivation";
import { calculateExplorationReward, rollPVEncounter, exchangeStones } from "../engine/exploration";
import { calculateOfflineProgress } from "../engine/offline";
import { loadGame, saveGame, clearSave } from "../utils/storage";
import { uid, randInt, chance } from "../utils/random";

interface GameState {
  // 存档状态
  player: Player | null;
  cultivation: CultivationState;
  inventory: InventoryState;
  cave: CaveState;
  skills: SkillState;
  ghostPool: Ghost[];
  log: LogEntry[];
  currentExploreRegion: string | null;
  newbieProtectionUntil: number;
  lastPVPAt: number; // 上次PVP遭遇时间戳（防止连续遭遇）
  lastTick: number;
  loaded: boolean;
  isDead: boolean;

  // 离线收益待领取
  pendingOffline: {
    gameDays: number;
    cultivationGain: number;
    lifespanConsumed: number;
    realSeconds: number;
    efficiency: number;
  } | null;

  // 动作
  init: () => void;
  createCharacter: (name: string, spiritRoot: SpiritRootType, physique: string | null) => void;
  tick: (realSeconds: number) => void;
  breakthrough: (usePill: boolean) => { success: boolean; message: string };
  explore: (regionId: string) => void;
  stopExplore: () => void;
  triggerExploreEvent: () => {
    reward?: ReturnType<typeof calculateExplorationReward>;
    encounter?: Ghost;
    regionId?: string;
    nothing?: boolean;
  };
  buyItem: (itemId: string, count: number) => boolean;
  sellItem: (itemId: string, count: number) => boolean;
  usePill: (pillId: string) => boolean;
  learnMethod: (methodId: string) => boolean;
  doAlchemy: (pillId: string) => { success: boolean; message: string };
  upgradeCave: (facility: "spiritVein" | "gatherArray" | "alchemyRoom" | "storage" | "defenseArray") => boolean;
  exchangeStones: (from: "low" | "mid" | "high", count: number) => boolean;
  addGhostToPool: (ghost: Ghost) => void;
  updatePlayer: (player: Player) => void;
  updateInventory: (inv: InventoryState) => void;
  applyBattleResult: (result: {
    playerHp: number;
    playerMp: number;
    ghostDefeated: boolean;
    stonesGained: number;
    itemsGained: string[];
    reputationChange: number;
    ghost?: Ghost;
  }) => void;
  resetGame: () => void;
  addLog: (type: LogType, title: string, description: string) => void;
  collectOffline: () => void;
  save: () => void;
}

const initialCultivation: CultivationState = {
  mainMethod: null,
  subMethods: [],
  secretArts: [],
  bodyMethodLevel: 0,
  senseMethodLevel: 0,
};

const initialInventory: InventoryState = {
  items: {},
  equipment: [],
  lifeTreasure: null,
};

const initialCave: CaveState = {
  spiritVein: 1,
  gatherArray: 0,
  alchemyRoom: 1,
  storage: 1,
  defenseArray: 0,
};

const initialSkills: SkillState = {
  alchemy: 1,
  forge: 1,
  talisman: 1,
  array: 1,
  alchemyExp: 0,
  forgeExp: 0,
  talismanExp: 0,
  arrayExp: 0,
};

export const useGameStore = create<GameState>((set, get) => ({
  player: null,
  cultivation: initialCultivation,
  inventory: initialInventory,
  cave: initialCave,
  skills: initialSkills,
  ghostPool: [],
  log: [],
  currentExploreRegion: null,
  newbieProtectionUntil: 0,
  lastPVPAt: 0,
  lastTick: Date.now(),
  loaded: false,
  isDead: false,
  pendingOffline: null,

  init: () => {
    const save = loadGame();
    if (save) {
      // 计算离线收益
      const now = Date.now();
      const player = save.player;
      const realSeconds = Math.max(0, Math.floor((now - save.lastSeen) / 1000));
      if (realSeconds > 5) {
        const offline = calculateOfflineProgress(player, save.cultivation, save.cave, now);
        if (offline.gameDays > 0) {
          set({
            player: save.player,
            cultivation: save.cultivation,
            inventory: save.inventory,
            cave: save.cave,
            skills: save.skills,
            ghostPool: save.ghostPool ?? [],
            log: save.log ?? [],
            currentExploreRegion: save.currentExploreRegion ?? null,
            newbieProtectionUntil: save.newbieProtectionUntil ?? 0,
            lastPVPAt: save.lastPVPAt ?? 0,
            loaded: true,
            pendingOffline: {
              gameDays: offline.gameDays,
              cultivationGain: offline.cultivationGain,
              lifespanConsumed: offline.lifespanConsumed,
              realSeconds: offline.realSeconds,
              efficiency: offline.efficiency,
            },
            isDead: offline.isDead,
            lastTick: now,
          });
          return;
        }
      }
      set({
        player: save.player,
        cultivation: save.cultivation,
        inventory: save.inventory,
        cave: save.cave,
        skills: save.skills,
        ghostPool: save.ghostPool ?? [],
        log: save.log ?? [],
        currentExploreRegion: save.currentExploreRegion ?? null,
        newbieProtectionUntil: save.newbieProtectionUntil ?? 0,
        lastPVPAt: save.lastPVPAt ?? 0,
        loaded: true,
        lastTick: now,
      });
    } else {
      set({ loaded: true });
    }
  },

  createCharacter: (name, spiritRoot, physique) => {
    const realm = REALMS[0];
    const player: Player = {
      id: uid("player"),
      name: name || "无名修士",
      spiritRoot,
      physique,
      tier: "lianqi",
      tierIndex: 0,
      stage: 0,
      cultivation: 0,
      lifespanYears: realm.lifespanMax,
      lifespanMax: realm.lifespanMax,
      lowStones: 100,
      midStones: 0,
      highStones: 0,
      topStones: 0,
      reputation: 0,
      gameDay: 0,
      createdAt: Date.now(),
      lastSeen: Date.now(),
      hp: Math.floor(realm.manaBase * 3),
      maxHp: Math.floor(realm.manaBase * 3),
      mp: realm.manaBase,
      maxMp: realm.manaBase,
    };
    // 初始物品
    const inventory: InventoryState = {
      items: { mat_lingcao: 5, pill_huanglong: 2 },
      equipment: [],
      lifeTreasure: null,
    };
    const ghostPool = generateGhostPool(0, 0, 0, 8);
    set({
      player,
      cultivation: { ...initialCultivation, mainMethod: "method_qixing" },
      inventory,
      cave: { ...initialCave },
      skills: { ...initialSkills },
      ghostPool,
      log: [
        {
          id: uid("log"),
          day: 0,
          timestamp: Date.now(),
          type: "system",
          title: "踏入修仙",
          description: `${name}以${SPIRIT_ROOT_MAP[spiritRoot].name}之资，踏上修仙之路。寿元上限${realm.lifespanMax}年。`,
        },
      ],
      currentExploreRegion: null,
      newbieProtectionUntil: Date.now() + 7 * 24 * 3600 * 1000, // 7现实天
      isDead: false,
      loaded: true,
      lastTick: Date.now(),
    });
    get().save();
  },

  tick: (realSeconds) => {
    const { player, cultivation, cave, isDead } = get();
    if (!player || isDead) return;
    if (realSeconds <= 0) return;
    const result = advanceTime(player, cultivation, cave, realSeconds);
    if (result.gameDayDelta <= 0) return;
    const newPlayer: Player = {
      ...player,
      gameDay: player.gameDay + result.gameDayDelta,
      cultivation: player.cultivation + result.cultivationGain,
      lifespanYears: Math.max(0, player.lifespanYears - result.lifespanConsumed),
    };
    if (newPlayer.lifespanYears <= 0) {
      // 角色陨落
      get().addLog("death", "寿元已尽", `${player.name}寿元耗尽，溘然陨落。`);
      set({ player: newPlayer, isDead: true });
      return;
    }
    set({ player: newPlayer, lastTick: Date.now() });
  },

  breakthrough: (usePill) => {
    const { player, cultivation, inventory } = get();
    if (!player) return { success: false, message: "无角色" };
    const result = performBreakthrough({ player, cultivation, inventory, usePill });
    if (result.newPlayer === player && !result.success && result.reason) {
      return { success: false, message: result.reason };
    }
    const log = { ...result.logEntry, day: player.gameDay };
    set({
      player: result.newPlayer,
      inventory: result.newInventory,
      log: [log, ...get().log].slice(0, 100),
    });
    get().save();
    return { success: result.success, message: result.success ? "突破成功！" : "突破失败，损失部分修为。" };
  },

  explore: (regionId) => {
    set({ currentExploreRegion: regionId });
    get().addLog("explore", "开始探索", `你前往${REGION_MAP[regionId]?.name ?? "未知"}探索。`);
  },

  stopExplore: () => {
    set({ currentExploreRegion: null });
  },

  triggerExploreEvent: () => {
    const { player, currentExploreRegion, newbieProtectionUntil, lastPVPAt } = get();
    if (!player || !currentExploreRegion) return { nothing: true };
    const region = REGION_MAP[currentExploreRegion];
    if (!region) return { nothing: true };

    const newbieProtected = Date.now() < newbieProtectionUntil;
    // PVP遭遇冷却：上次遭遇后60秒内不再触发，避免连续遭遇破坏体验
    const PVP_COOLDOWN_MS = 60_000;
    const inCooldown = Date.now() - lastPVPAt < PVP_COOLDOWN_MS;
    // PVP 遭遇判定（已调低概率：1.5%~15%，且非冷却中）
    if (!inCooldown && rollPVEncounter(region, player, newbieProtected)) {
      // 生成遭遇的幽魂
      const ghost = generateGhostPool(player.tierIndex, player.stage, player.gameDay, 1)[0];
      set({ lastPVPAt: Date.now() });
      get().addLog(
        "pvp",
        "遭遇修士",
        `你在${region.name}遭遇了${ghost.name}（${REALMS[ghost.tierIndex].shortName}${REALMS[ghost.tierIndex].stageNames[ghost.stage]}）！`
      );
      return { encounter: ghost, regionId: currentExploreRegion };
    }
    // 正常收益
    const reward = calculateExplorationReward(region, player);
    const newPlayer = { ...player };
    newPlayer.lowStones += reward.lowStones;
    newPlayer.midStones += reward.midStones;
    newPlayer.highStones += reward.highStones;
    const newInventory: InventoryState = {
      ...get().inventory,
      items: { ...get().inventory.items },
    };
    for (const item of reward.items) {
      newInventory.items[item.itemId] = (newInventory.items[item.itemId] ?? 0) + item.count;
    }
    set({ player: newPlayer, inventory: newInventory });
    get().addLog("explore", "探索收获", reward.description);
    get().save();
    return { reward };
  },

  buyItem: (itemId, count) => {
    const { player, inventory } = get();
    if (!player) return false;
    const item = ITEM_MAP[itemId] ?? PILL_MAP[itemId];
    if (!item) return false;
    const totalCost = item.price * count;
    if (player.lowStones < totalCost) return false;
    const newPlayer = { ...player, lowStones: player.lowStones - totalCost };
    const newInventory: InventoryState = {
      ...inventory,
      items: { ...inventory.items, [itemId]: (inventory.items[itemId] ?? 0) + count },
    };
    set({ player: newPlayer, inventory: newInventory });
    get().addLog("market", "购入物品", `花费${totalCost}灵石，购入${count}×${item.name}。`);
    get().save();
    return true;
  },

  sellItem: (itemId, count) => {
    const { player, inventory } = get();
    if (!player) return false;
    const have = inventory.items[itemId] ?? 0;
    if (have < count) return false;
    const item = ITEM_MAP[itemId] ?? PILL_MAP[itemId];
    if (!item) return false;
    const gain = Math.floor(item.price * 0.5 * count);
    const newPlayer = { ...player, lowStones: player.lowStones + gain };
    const newItems = { ...inventory.items };
    newItems[itemId] = have - count;
    if (newItems[itemId] <= 0) delete newItems[itemId];
    set({ player: newPlayer, inventory: { ...inventory, items: newItems } });
    get().addLog("market", "售出物品", `售出${count}×${item.name}，获得${gain}灵石。`);
    get().save();
    return true;
  },

  usePill: (pillId) => {
    const { player, inventory } = get();
    if (!player) return false;
    const have = inventory.items[pillId] ?? 0;
    if (have <= 0) return false;
    const pill = PILL_MAP[pillId];
    if (!pill) return false;
    const newPlayer = { ...player };
    if (pill.effects.cultivationGain) {
      newPlayer.cultivation += pill.effects.cultivationGain;
    }
    if (pill.effects.healHp) {
      newPlayer.hp = Math.min(newPlayer.maxHp, newPlayer.hp + pill.effects.healHp);
    }
    if (pill.effects.healMp) {
      newPlayer.mp = Math.min(newPlayer.maxMp, newPlayer.mp + pill.effects.healMp);
    }
    if (pill.effects.lifespanGain) {
      newPlayer.lifespanYears = Math.min(
        newPlayer.lifespanMax,
        newPlayer.lifespanYears + pill.effects.lifespanGain
      );
    }
    const newItems = { ...inventory.items };
    newItems[pillId] = have - 1;
    if (newItems[pillId] <= 0) delete newItems[pillId];
    set({ player: newPlayer, inventory: { ...inventory, items: newItems } });
    get().addLog("cultivation", "服用丹药", `服下${pill.name}。${pill.description}`);
    get().save();
    return true;
  },

  learnMethod: (methodId) => {
    const { player, cultivation, inventory } = get();
    if (!player) return false;
    const method = METHOD_MAP[methodId];
    if (!method) return false;
    if (player.lowStones < method.price) return false;
    if (player.tierIndex < (method.learnRealm ?? 0)) return false;
    const newPlayer = { ...player, lowStones: player.lowStones - method.price };
    const newCultivation = { ...cultivation };
    if (method.type === "main") {
      newCultivation.mainMethod = methodId;
    } else if (method.type === "sub") {
      if (!newCultivation.subMethods.includes(methodId)) {
        newCultivation.subMethods = [...newCultivation.subMethods, methodId];
      }
    } else if (method.type === "secret") {
      if (!newCultivation.secretArts.includes(methodId)) {
        newCultivation.secretArts = [...newCultivation.secretArts, methodId];
      }
    } else if (method.type === "body") {
      newCultivation.bodyMethodLevel += 1;
    } else if (method.type === "sense") {
      newCultivation.senseMethodLevel += 1;
    }
    set({ player: newPlayer, cultivation: newCultivation });
    get().addLog("cultivation", "习得功法", `习得${method.name}。${method.description}`);
    get().save();
    return true;
  },

  doAlchemy: (pillId) => {
    const { player, inventory, skills, cave } = get();
    if (!player) return { success: false, message: "无角色" };
    const pill = PILL_MAP[pillId];
    if (!pill || !pill.recipe) return { success: false, message: "无效丹方" };
    if (skills.alchemy < pill.recipe.alchemyLevel) {
      return { success: false, message: `炼丹等级不足，需${pill.recipe.alchemyLevel}级` };
    }
    // 检查材料
    for (const mat of pill.recipe.materials) {
      if ((inventory.items[mat.itemId] ?? 0) < mat.count) {
        const matName = ITEM_MAP[mat.itemId]?.name ?? mat.itemId;
        return { success: false, message: `材料不足：${matName}` };
      }
    }
    // 消耗材料
    const newItems = { ...inventory.items };
    for (const mat of pill.recipe.materials) {
      newItems[mat.itemId] -= mat.count;
      if (newItems[mat.itemId] <= 0) delete newItems[mat.itemId];
    }
    // 成功率：基础60% + 等级加成 - 丹方难度
    const levelDiff = skills.alchemy - pill.recipe.alchemyLevel;
    let successRate = 0.6 + levelDiff * 0.05 + cave.alchemyRoom * 0.02;
    successRate = Math.max(0.2, Math.min(0.95, successRate));
    const success = chance(successRate);
    if (success) {
      newItems[pillId] = (newItems[pillId] ?? 0) + 1;
      const newSkills = { ...skills, alchemyExp: skills.alchemyExp + pill.recipe.alchemyLevel * 10 };
      set({
        inventory: { ...inventory, items: newItems },
        skills: newSkills,
      });
      get().addLog("alchemy", "炼丹成功", `炼制${pill.name}成功！品质判定中...`);
      get().save();
      return { success: true, message: `炼制${pill.name}成功！` };
    } else {
      // 失败：废丹
      if (chance(0.3)) {
        // 炸炉：损失气血
        const newPlayer = { ...player, hp: Math.max(1, player.hp - 50) };
        set({ player: newPlayer, inventory: { ...inventory, items: newItems } });
        get().addLog("alchemy", "炸炉", `炼制${pill.name}时炸炉！损失50气血。`);
        get().save();
        return { success: false, message: "炸炉！损失气血。" };
      }
      set({ inventory: { ...inventory, items: newItems } });
      get().addLog("alchemy", "炼丹失败", `炼制${pill.name}失败，得废丹一枚。`);
      get().save();
      return { success: false, message: "炼丹失败，材料损失。" };
    }
  },

  upgradeCave: (facility) => {
    const { player, cave } = get();
    if (!player) return false;
    const currentLevel = cave[facility];
    const cost = Math.floor(100 * Math.pow(2, currentLevel));
    if (player.lowStones < cost) return false;
    const newPlayer = { ...player, lowStones: player.lowStones - cost };
    const newCave = { ...cave, [facility]: currentLevel + 1 };
    set({ player: newPlayer, cave: newCave });
    const facilityNames: Record<string, string> = {
      spiritVein: "灵脉",
      gatherArray: "聚灵阵",
      alchemyRoom: "丹房",
      storage: "库房",
      defenseArray: "防御阵法",
    };
    get().addLog("cultivation", "洞府升级", `${facilityNames[facility]}升至${currentLevel + 1}级，花费${cost}灵石。`);
    get().save();
    return true;
  },

  exchangeStones: (from, count) => {
    const { player } = get();
    if (!player) return false;
    const result = exchangeStones(player, from, count);
    if (!result.success) return false;
    set({ player: result.player });
    get().save();
    return true;
  },

  addGhostToPool: (ghost) => {
    set({ ghostPool: [ghost, ...get().ghostPool].slice(0, 20) });
  },

  updatePlayer: (player) => {
    set({ player });
    get().save();
  },

  updateInventory: (inv) => {
    set({ inventory: inv });
    get().save();
  },

  applyBattleResult: (result) => {
    const { player, inventory, ghostPool } = get();
    if (!player) return;
    const newPlayer: Player = {
      ...player,
      hp: result.playerHp,
      mp: result.playerMp,
      lowStones: player.lowStones + result.stonesGained,
      reputation: player.reputation + result.reputationChange,
    };
    const newItems = { ...inventory.items };
    for (const item of result.itemsGained) {
      newItems[item] = (newItems[item] ?? 0) + 1;
    }
    let newGhostPool = ghostPool;
    if (result.ghost && result.ghostDefeated) {
      newGhostPool = ghostPool.map((g) =>
        g.id === result.ghost!.id ? { ...g, isAlive: false } : g
      );
    }
    set({
      player: newPlayer,
      inventory: { ...inventory, items: newItems },
      ghostPool: newGhostPool,
    });
    get().save();
  },

  resetGame: () => {
    clearSave();
    set({
      player: null,
      cultivation: initialCultivation,
      inventory: initialInventory,
      cave: initialCave,
      skills: initialSkills,
      ghostPool: [],
      log: [],
      currentExploreRegion: null,
      newbieProtectionUntil: 0,
      lastPVPAt: 0,
      isDead: false,
      pendingOffline: null,
      loaded: true,
    });
  },

  addLog: (type, title, description) => {
    const { player, log } = get();
    const entry: LogEntry = {
      id: uid("log"),
      day: player?.gameDay ?? 0,
      timestamp: Date.now(),
      type,
      title,
      description,
    };
    set({ log: [entry, ...log].slice(0, 100) });
  },

  collectOffline: () => {
    const { pendingOffline, player, isDead } = get();
    if (!pendingOffline || !player) return;
    const newPlayer: Player = {
      ...player,
      gameDay: player.gameDay + pendingOffline.gameDays,
      cultivation: player.cultivation + pendingOffline.cultivationGain,
      lifespanYears: Math.max(0, player.lifespanYears - pendingOffline.lifespanConsumed),
    };
    if (newPlayer.lifespanYears <= 0) {
      get().addLog("death", "寿元已尽", `${player.name}寿元耗尽，溘然陨落。`);
      set({ player: newPlayer, pendingOffline: null, isDead: true });
      return;
    }
    set({ player: newPlayer, pendingOffline: null });
    get().addLog(
      "system",
      "离线收益",
      `离线${pendingOffline.gameDays}日，修炼得${pendingOffline.cultivationGain}修为，消耗寿元${pendingOffline.lifespanConsumed.toFixed(2)}年。`
    );
    get().save();
  },

  save: () => {
    const { player, cultivation, inventory, cave, skills, ghostPool, log, currentExploreRegion, newbieProtectionUntil, lastPVPAt } = get();
    if (!player) return;
    const saveData: SaveData = {
      version: 1,
      player,
      cultivation,
      inventory,
      cave,
      skills,
      ghostPool,
      log,
      lastSeen: Date.now(),
      currentExploreRegion,
      newbieProtectionUntil,
      lastPVPAt,
    };
    saveGame(saveData);
  },
}));

// 突破率计算便捷导出
export { calculateBreakthroughRate };
