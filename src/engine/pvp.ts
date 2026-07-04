import type {
  Player,
  Ghost,
  CultivationState,
  InventoryState,
  PlayerAction,
  GhostAction,
  EncounterResult,
  FormationConfig,
} from "../types";
import { ghostDecide, ghostDecideBetrayal } from "./ghost";
import { rollPlantFormation } from "./formation";
import { calculateFleeRate } from "./exploration";
import { chance, uid } from "../utils/random";

export interface PVPResolveInput {
  player: Player;
  cultivation: CultivationState;
  inventory: InventoryState;
  ghost: Ghost;
  playerAction: PlayerAction;
  playerIsPassive: boolean; // 玩家是否为被动方
  plantedFormation: FormationConfig | null; // 玩家布的法阵（仅被动方交物时）
  hasStealthArt: boolean;
}

export interface PVPResolveOutput {
  result: EncounterResult;
  newPlayer: Player;
  newInventory: InventoryState;
  updatedGhost: Ghost;
  formationTriggered: boolean;
  formationDetected: boolean;
  ghostBetrayed: boolean;
  needBattle: boolean;
  logText: string;
}

// 解析遭遇：根据双方选择返回结果
export function resolvePVEncounter(input: PVPResolveInput): PVPResolveOutput {
  const {
    player,
    cultivation,
    inventory,
    ghost,
    playerAction,
    playerIsPassive,
    plantedFormation,
    hasStealthArt,
  } = input;

  // 幽魂决策
  const ghostAction = ghostDecide(ghost, player, cultivation, !playerIsPassive);
  // 如果玩家是被动方，幽魂是主动方，反之亦然
  const ghostIsPassive = playerIsPassive ? false : true;
  const ghostActionFinal = ghostDecide(ghost, player, cultivation, ghostIsPassive);

  const newPlayer = { ...player };
  const newInventory: InventoryState = {
    ...inventory,
    items: { ...inventory.items },
  };
  const updatedGhost: Ghost = { ...ghost, lastEncounterDay: player.gameDay };

  const playerAct = playerAction;
  const ghostAct = ghostActionFinal;

  // ===== 博弈矩阵 =====
  // 玩家主动方
  if (!playerIsPassive) {
    return resolvePlayerActive({
      player: newPlayer,
      cultivation,
      inventory: newInventory,
      ghost: updatedGhost,
      playerAction: playerAct,
      ghostAction: ghostAct,
      plantedFormation,
      hasStealthArt,
    });
  } else {
    // 玩家被动方
    return resolvePlayerPassive({
      player: newPlayer,
      cultivation,
      inventory: newInventory,
      ghost: updatedGhost,
      playerAction: playerAct,
      ghostAction: ghostAct,
      plantedFormation,
      hasStealthArt,
    });
  }
}

// 玩家为主动方
function resolvePlayerActive(args: {
  player: Player;
  cultivation: CultivationState;
  inventory: InventoryState;
  ghost: Ghost;
  playerAction: PlayerAction;
  ghostAction: GhostAction;
  plantedFormation: FormationConfig | null;
  hasStealthArt: boolean;
}): PVPResolveOutput {
  const { player, inventory, ghost, playerAction, ghostAction, plantedFormation, hasStealthArt } = args;

  // 玩家：直接出手
  if (playerAction === "attack") {
    if (ghostAction === "fight") {
      return makeResult({
        result: { type: "battle", stonesGained: 0, itemsGained: [], reputationChange: 0, battleTriggered: true, description: "双方正面交锋！" },
        player, inventory, ghost, needBattle: true, logText: `${ghost.name}选择迎战，战斗一触即发！`,
      });
    }
    if (ghostAction === "surrender") {
      // 一击制胜
      const stones = ghost.stones;
      const items = ghost.inventory.slice(0, 2);
      player.lowStones += stones;
      for (const it of items) inventory.items[it] = (inventory.items[it] ?? 0) + 1;
      return makeResult({
        result: { type: "battle", stonesGained: stones, itemsGained: items, reputationChange: -5, battleTriggered: false, description: `${ghost.name}卸甲受降，你一击制胜。` },
        player, inventory, ghost: { ...ghost, isAlive: false }, needBattle: false, logText: `你出手之际，${ghost.name}竟未反抗，被你一击毙命。收获${stones}灵石。`,
      });
    }
    if (ghostAction === "flee") {
      const fleeRate = calculateFleeRate(player, ghost, hasStealthArt);
      if (chance(fleeRate)) {
        return makeResult({
          result: { type: "flee_success", stonesGained: 0, itemsGained: [], reputationChange: 0, battleTriggered: false, description: `${ghost.name}遁走。` },
          player, inventory, ghost, needBattle: false, logText: `${ghost.name}身形一闪，消失在夜色中。`,
        });
      }
      return makeResult({
        result: { type: "flee_fail", stonesGained: 0, itemsGained: [], reputationChange: 0, battleTriggered: true, description: `${ghost.name}逃跑失败，被迫迎战。` },
        player, inventory, ghost, needBattle: true, logText: `${ghost.name}试图逃跑，却被你拦下，战斗开始！`,
      });
    }
    if (ghostAction === "counterAmbush") {
      // 反向埋伏：幽魂假装不备，实则引爆
      return makeResult({
        result: { type: "double_ambush", stonesGained: 0, itemsGained: [], reputationChange: 0, battleTriggered: true, description: `${ghost.name}早有埋伏，反将你一军！` },
        player, inventory, ghost, needBattle: true, logText: `${ghost.name}看似不备，却在出手瞬间引爆符箓！你被反埋伏！`,
      });
    }
  }

  // 玩家：索要物品
  if (playerAction === "demand") {
    if (ghostAction === "fight") {
      return makeResult({
        result: { type: "battle", stonesGained: 0, itemsGained: [], reputationChange: 0, battleTriggered: true, description: `${ghost.name}拒绝交物，反而出手！` },
        player, inventory, ghost, needBattle: true, logText: `${ghost.name}冷哼一声，拒绝交出物品，反而出手攻来！`,
      });
    }
    if (ghostAction === "surrender") {
      // 幽魂交出物品（可能暗布法阵——但此处玩家是主动方，幽魂作为被动方可能布阵）
      // 注：此分支下幽魂被动方交物，幽魂可能布阵。当前逻辑中 plantedFormation 由玩家传入，
      // 此处幽魂布阵随机判定。
      const stones = ghost.stones;
      const items = [...ghost.inventory];
      player.lowStones += stones;
      for (const it of items) inventory.items[it] = (inventory.items[it] ?? 0) + 1;

      // 二次选择：玩家是否背信出手（这里返回让 UI 处理二次选择）
      // 简化：直接判断玩家是否背信由调用方决定，这里返回 surrender 让 UI 弹二次选择
      return makeResult({
        result: { type: "surrender", stonesGained: stones, itemsGained: items, reputationChange: 5, battleTriggered: false, description: `${ghost.name}交出所有物品，你可选择放行或背信出手。` },
        player, inventory, ghost, needBattle: false, logText: `${ghost.name}低头交出${stones}灵石与全部物品。`,
      });
    }
    if (ghostAction === "flee") {
      return makeResult({
        result: { type: "flee_success", stonesGained: 0, itemsGained: [], reputationChange: 0, battleTriggered: false, description: `${ghost.name}不理会你的索要，直接遁走。` },
        player, inventory, ghost, needBattle: false, logText: `你的索要之言未落，${ghost.name}已遁走。`,
      });
    }
    if (ghostAction === "counterAmbush") {
      // 幽魂假交物实则反埋伏
      const stones = ghost.stones;
      const items = [...ghost.inventory];
      player.lowStones += stones;
      for (const it of items) inventory.items[it] = (inventory.items[it] ?? 0) + 1;
      return makeResult({
        result: { type: "double_ambush", stonesGained: stones, itemsGained: items, reputationChange: 0, battleTriggered: true, description: `${ghost.name}假意交物，实则埋伏陷阱！` },
        player, inventory, ghost, needBattle: true, logText: `${ghost.name}假意交物，你刚接过物品，便觉神识一紧——中计了！`,
      });
    }
  }

  // 玩家：悄然撤离
  if (playerAction === "flee") {
    return makeResult({
      result: { type: "disengage", stonesGained: 0, itemsGained: [], reputationChange: 0, battleTriggered: false, description: "你悄然撤离，未起冲突。" },
      player, inventory, ghost, needBattle: false, logText: "你敛息退去，未起波澜。",
    });
  }

  // 玩家：假装离去（埋伏）
  if (playerAction === "ambush") {
    if (ghostAction === "fight") {
      // 埋伏失败
      return makeResult({
        result: { type: "battle", stonesGained: 0, itemsGained: [], reputationChange: 0, battleTriggered: true, description: `${ghost.name}识破你的埋伏，主动出击！` },
        player, inventory, ghost, needBattle: true, logText: `你假装离去，${ghost.name}却识破你的心思，先下手为强！`,
      });
    }
    if (ghostAction === "surrender" || ghostAction === "flee") {
      // 偷袭成功
      const stones = ghost.stones;
      const items = ghost.inventory.slice(0, 2);
      player.lowStones += stones;
      for (const it of items) inventory.items[it] = (inventory.items[it] ?? 0) + 1;
      return makeResult({
        result: { type: "battle", stonesGained: stones, itemsGained: items, reputationChange: -10, battleTriggered: false, description: `你偷袭得手，${ghost.name}重伤！` },
        player, inventory, ghost: { ...ghost, isAlive: false, hp: 0 }, needBattle: false, logText: `你假装离去后偷袭${ghost.name}，一击得手！收获${stones}灵石。声望-10。`,
      });
    }
    if (ghostAction === "counterAmbush") {
      return makeResult({
        result: { type: "double_ambush", stonesGained: 0, itemsGained: [], reputationChange: 0, battleTriggered: true, description: "双方互埋伏，拼运气！" },
        player, inventory, ghost, needBattle: true, logText: `你假装离去埋伏，${ghost.name}亦在埋伏——双方互埋伏，正面交锋！`,
      });
    }
  }

  // 默认脱离
  return makeResult({
    result: { type: "disengage", stonesGained: 0, itemsGained: [], reputationChange: 0, battleTriggered: false, description: "双方脱离。" },
    player, inventory, ghost, needBattle: false, logText: "双方各自退去。",
  });
}

// 玩家为被动方
function resolvePlayerPassive(args: {
  player: Player;
  cultivation: CultivationState;
  inventory: InventoryState;
  ghost: Ghost;
  playerAction: PlayerAction;
  ghostAction: GhostAction;
  plantedFormation: FormationConfig | null;
  hasStealthArt: boolean;
}): PVPResolveOutput {
  const { player, cultivation, inventory, ghost, playerAction, ghostAction, plantedFormation, hasStealthArt } = args;

  // 玩家：迎战
  if (playerAction === "attack") {
    if (ghostAction === "attack" || ghostAction === "demand") {
      return makeResult({
        result: { type: "battle", stonesGained: 0, itemsGained: [], reputationChange: 0, battleTriggered: true, description: "你迎战而出！" },
        player, inventory, ghost, needBattle: true, logText: `你选择迎战，${ghost.name}亦出手！`,
        formationTriggered: false, formationDetected: false,
      });
    }
    return makeResult({
      result: { type: "disengage", stonesGained: 0, itemsGained: [], reputationChange: 0, battleTriggered: false, description: `${ghost.name}退去。` },
      player, inventory, ghost, needBattle: false, logText: `${ghost.name}见你迎战，竟退去。`,
    });
  }

  // 玩家：交出物品（被动方，可布阵）
  if (playerAction === "demand") {
    // 这里 demand 在被动方表示"交出物品"
    if (ghostAction === "attack") {
      // 对方直接出手，交物无意义
      return makeResult({
        result: { type: "battle", stonesGained: 0, itemsGained: [], reputationChange: 0, battleTriggered: true, description: "你欲交物，对方却已出手！" },
        player, inventory, ghost, needBattle: true, logText: `你欲交出物品，${ghost.name}却不听劝，直接出手！`,
      });
    }
    if (ghostAction === "demand" || ghostAction === "flee") {
      // 交出物品，可能暗布法阵
      const stones = Math.floor(player.lowStones * 0.3);
      const itemIds = Object.keys(inventory.items).slice(0, 2);
      player.lowStones -= stones;
      for (const it of itemIds) {
        inventory.items[it] = (inventory.items[it] ?? 0) - 1;
        if (inventory.items[it] <= 0) delete inventory.items[it];
      }

      let formationTriggered = false;
      let formationDetected = false;
      if (plantedFormation) {
        const roll = rollPlantFormation(player, cultivation, ghost);
        formationTriggered = roll.success;
        formationDetected = roll.detected;
      }

      // 判定对方是否背信出手（主动方收到物品后偷袭）
      const betrayed = ghostDecideBetrayal(ghost, player);

      if (betrayed) {
        // 对方背信出手——若玩家布阵成功则触发法阵
        if (formationTriggered && !formationDetected) {
          return makeResult({
            result: { type: "betrayal", stonesGained: -stones, itemsGained: [], reputationChange: 0, battleTriggered: true, description: `${ghost.name}背信出手，却踏入你的法阵！` },
            player, inventory, ghost, needBattle: true, formationTriggered: true, formationDetected: false, ghostBetrayed: true, logText: `${ghost.name}收了物品竟背信出手！然你早布法阵，${plantedFormation?.name}将其困住！`,
          });
        } else if (formationDetected) {
          // 法阵被识破
          return makeResult({
            result: { type: "betrayal", stonesGained: -stones, itemsGained: [], reputationChange: 0, battleTriggered: true, description: `${ghost.name}识破你的法阵，背信出手！` },
            player, inventory, ghost, needBattle: true, formationTriggered: false, formationDetected: true, ghostBetrayed: true, logText: `${ghost.name}神识过人，识破你布的法阵！随即背信出手！`,
          });
        } else {
          // 未布阵或布阵失败
          return makeResult({
            result: { type: "betrayal", stonesGained: -stones, itemsGained: [], reputationChange: 0, battleTriggered: true, description: `${ghost.name}背信出手！` },
            player, inventory, ghost, needBattle: true, formationTriggered: false, formationDetected: false, ghostBetrayed: true, logText: `${ghost.name}收了物品竟背信出手！你无埋伏，被迫迎战。`,
          });
        }
      } else {
        // 对方守信放行
        player.reputation += 0; // 玩家无变化
        return makeResult({
          result: { type: "surrender", stonesGained: -stones, itemsGained: [], reputationChange: 0, battleTriggered: false, description: `${ghost.name}守信放你离去。` },
          player, inventory, ghost, needBattle: false, formationTriggered, formationDetected, logText: `${ghost.name}收下物品后竟守信放行，你逃过一劫。`,
        });
      }
    }
  }

  // 玩家：逃离
  if (playerAction === "flee") {
    const fleeRate = calculateFleeRate(player, ghost, hasStealthArt);
    if (chance(fleeRate)) {
      return makeResult({
        result: { type: "flee_success", stonesGained: 0, itemsGained: [], reputationChange: 0, battleTriggered: false, description: "你成功逃离！" },
        player, inventory, ghost, needBattle: false, logText: "你身形一晃，遁入夜色，成功逃离！",
      });
    }
    return makeResult({
      result: { type: "flee_fail", stonesGained: 0, itemsGained: [], reputationChange: 0, battleTriggered: true, description: "逃跑失败，被迫迎战！" },
      player, inventory, ghost, needBattle: true, logText: "你试图逃跑，却被拦下，被迫迎战！",
    });
  }

  // 玩家：反向埋伏
  if (playerAction === "ambush") {
    // 假装交物，引爆符箓
    return makeResult({
      result: { type: "double_ambush", stonesGained: 0, itemsGained: [], reputationChange: 0, battleTriggered: true, description: "你假意交物，引爆埋伏！" },
      player, inventory, ghost, needBattle: true, logText: "你假意交物，趁其不备引爆符箓！战斗开始！",
    });
  }

  return makeResult({
    result: { type: "disengage", stonesGained: 0, itemsGained: [], reputationChange: 0, battleTriggered: false, description: "双方脱离。" },
    player, inventory, ghost, needBattle: false, logText: "双方各自退去。",
  });
}

function makeResult(args: {
  result: EncounterResult;
  player: Player;
  inventory: InventoryState;
  ghost: Ghost;
  needBattle: boolean;
  logText: string;
  formationTriggered?: boolean;
  formationDetected?: boolean;
  ghostBetrayed?: boolean;
}): PVPResolveOutput {
  return {
    result: args.result,
    newPlayer: args.player,
    newInventory: args.inventory,
    updatedGhost: args.ghost,
    formationTriggered: args.formationTriggered ?? false,
    formationDetected: args.formationDetected ?? false,
    ghostBetrayed: args.ghostBetrayed ?? false,
    needBattle: args.needBattle,
    logText: args.logText,
  };
}
