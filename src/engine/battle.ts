import type {
  BattleAction,
  BattleCombatant,
  BattleLogEntry,
  BattleState,
  FormationConfig,
  Ghost,
  Player,
  CultivationState,
  BattleStatus,
} from "../types";
import { REALMS } from "../data/realms";
import { SPIRIT_ROOT_MAP } from "../data/spiritRoots";
import { randInt, chance, uid } from "../utils/random";
import { estimateCombatPower } from "./formation";

// 构建战斗者
export function buildCombatant(player: Player, cultivation: CultivationState): BattleCombatant {
  const realm = REALMS[player.tierIndex];
  const root = SPIRIT_ROOT_MAP[player.spiritRoot];
  const rootMult = root ? root.cultSpeedMultiplier : 1;
  const power = estimateCombatPower(player, cultivation);
  return {
    name: player.name,
    maxHp: Math.floor(realm.manaBase * 3 * (1 + player.stage * 0.1)),
    hp: player.hp,
    maxMp: realm.manaBase,
    mp: player.mp,
    attack: Math.floor(power * 0.5),
    defense: Math.floor(power * 0.2),
    speed: 50 + player.tierIndex * 20 + player.stage * 8,
    sense: Math.floor(realm.manaBase * 0.3 * (1 + player.stage * 0.1)),
    statuses: [],
  };
}

export function buildGhostCombatant(ghost: Ghost): BattleCombatant {
  return {
    name: ghost.name,
    maxHp: ghost.hp,
    hp: ghost.hp,
    maxMp: ghost.mp,
    mp: ghost.mp,
    attack: Math.floor(ghost.combatPower * 0.5),
    defense: Math.floor(ghost.combatPower * 0.2),
    speed: ghost.speed,
    sense: ghost.sense,
    statuses: [],
  };
}

export function createBattle(
  player: Player,
  cultivation: CultivationState,
  ghost: Ghost,
  formation?: FormationConfig
): BattleState {
  return {
    player: buildCombatant(player, cultivation),
    ghost: buildGhostCombatant(ghost),
    turn: 1,
    log: [
      {
        turn: 0,
        actor: "system",
        text: `遭遇 ${ghost.name}，战斗开始！`,
        type: "info",
      },
      ...(formation
        ? [
            {
              turn: 0,
              actor: "system" as const,
              text: `${formation.name}已悄然布下，等待触发！`,
              type: "formation" as const,
            },
          ]
        : []),
    ],
    formation: formation
      ? { config: formation, triggered: false, remainingTurns: formation.effect.duration }
      : undefined,
    winner: null,
    isOver: false,
  };
}

// 计算伤害
function calcDamage(attacker: BattleCombatant, defender: BattleCombatant, multiplier = 1): number {
  const base = attacker.attack * multiplier;
  const reduced = Math.max(1, base - defender.defense * 0.5);
  // 防御状态减伤
  const shielding = defender.statuses.find((s) => s.type === "shield");
  if (shielding) {
    return Math.floor(reduced * (1 - shielding.value));
  }
  // 减益：weakened
  const weakened = attacker.statuses.find((s) => s.type === "weakened");
  const finalDmg = weakened ? Math.floor(reduced * (1 - weakened.value)) : reduced;
  return Math.max(1, finalDmg + randInt(-5, 5));
}

// 应用法阵效果
function applyFormation(state: BattleState, target: "player" | "ghost"): BattleState {
  if (!state.formation || state.formation.triggered) return state;
  const newState = { ...state, formation: { ...state.formation, triggered: true } };
  const eff = state.formation.config.effect;
  const targetCombatant = target === "ghost" ? "player" : "ghost";
  // 法阵针对攻击者：如果 target 是 ghost（攻击者），则作用于 ghost
  const affected = target === "ghost" ? newState.ghost : newState.player;
  const newStatus: BattleStatus = {
    type:
      eff.type === "debuff"
        ? "weakened"
        : eff.type === "trap"
        ? "slowed"
        : eff.type === "freeze"
        ? "frozen"
        : "bleed",
    duration: eff.duration,
    value: eff.value,
  };
  if (target === "ghost") {
    newState.ghost = {
      ...affected,
      statuses: [...affected.statuses, newStatus],
    };
  } else {
    newState.player = {
      ...affected,
      statuses: [...affected.statuses, newStatus],
    };
  }
  newState.log.push({
    turn: state.turn,
    actor: "system",
    text: `${state.formation.config.name}触发！${eff.description}`,
    type: "formation",
  });
  return newState;
}

// 处理一个回合
export function resolveTurn(
  state: BattleState,
  playerAction: BattleAction,
  ghostAction: BattleAction
): BattleState {
  let newState = { ...state };
  newState.log = [...state.log];

  // 检查冰冻
  const playerFrozen = newState.player.statuses.find((s) => s.type === "frozen");
  const ghostFrozen = newState.ghost.statuses.find((s) => s.type === "frozen");

  // 行动顺序：速度快者先
  const playerFirst = newState.player.speed >= newState.ghost.speed;

  const actions: { actor: "player" | "ghost"; action: BattleAction; frozen: boolean }[] = [
    { actor: "player" as const, action: playerAction, frozen: !!playerFrozen },
    { actor: "ghost" as const, action: ghostAction, frozen: !!ghostFrozen },
  ].sort((a, b) => (playerFirst ? -1 : 1));

  for (const { actor, action, frozen } of actions) {
    if (newState.isOver) break;
    if (frozen) {
      newState.log.push({
        turn: newState.turn,
        actor,
        text: `${actor === "player" ? newState.player.name : newState.ghost.name}被冰冻，无法行动！`,
        type: "status",
      });
      continue;
    }

    const attacker = actor === "player" ? newState.player : newState.ghost;
    const defender = actor === "player" ? newState.ghost : newState.player;
    const attackerName = attacker.name;
    const defenderName = defender.name;

    // 法阵触发：当攻击者（主动方）出手时触发埋伏的法阵
    if (
      state.formation &&
      !state.formation.triggered &&
      actor === "ghost" && // 幽魂为攻击者（玩家被动方布阵）
      (action === "attack" || action === "spell" || action === "treasure")
    ) {
      newState = applyFormation(newState, "ghost");
    }

    switch (action) {
      case "attack": {
        const dmg = calcDamage(attacker, defender);
        if (actor === "player") {
          newState.ghost = { ...newState.ghost, hp: Math.max(0, newState.ghost.hp - dmg) };
        } else {
          newState.player = { ...newState.player, hp: Math.max(0, newState.player.hp - dmg) };
        }
        newState.log.push({
          turn: newState.turn,
          actor,
          text: `${attackerName}出招，对${defenderName}造成${dmg}伤害。`,
          type: "attack",
        });
        break;
      }
      case "spell": {
        const cost = 25;
        if (attacker.mp < cost) {
          newState.log.push({
            turn: newState.turn,
            actor,
            text: `${attackerName}法力不足，改用普攻。`,
            type: "info",
          });
          const dmg = calcDamage(attacker, defender, 0.8);
          if (actor === "player") {
            newState.ghost = { ...newState.ghost, hp: Math.max(0, newState.ghost.hp - dmg) };
          } else {
            newState.player = { ...newState.player, hp: Math.max(0, newState.player.hp - dmg) };
          }
          break;
        }
        if (actor === "player") {
          newState.player = { ...newState.player, mp: Math.max(0, newState.player.mp - cost) };
        } else {
          newState.ghost = { ...newState.ghost, mp: Math.max(0, newState.ghost.mp - cost) };
        }
        const dmg = calcDamage(attacker, defender, 2.0);
        if (actor === "player") {
          newState.ghost = { ...newState.ghost, hp: Math.max(0, newState.ghost.hp - dmg) };
        } else {
          newState.player = { ...newState.player, hp: Math.max(0, newState.player.hp - dmg) };
        }
        newState.log.push({
          turn: newState.turn,
          actor,
          text: `${attackerName}催动法术，对${defenderName}造成${dmg}伤害！`,
          type: "spell",
        });
        break;
      }
      case "treasure": {
        const dmg = calcDamage(attacker, defender, 2.8);
        if (actor === "player") {
          newState.ghost = { ...newState.ghost, hp: Math.max(0, newState.ghost.hp - dmg) };
        } else {
          newState.player = { ...newState.player, hp: Math.max(0, newState.player.hp - dmg) };
        }
        newState.log.push({
          turn: newState.turn,
          actor,
          text: `${attackerName}祭出法宝，轰击${defenderName}，造成${dmg}伤害！`,
          type: "critical",
        });
        break;
      }
      case "defend": {
        const shield: BattleStatus = { type: "shield", duration: 1, value: 0.5 };
        if (actor === "player") {
          newState.player = {
            ...newState.player,
            statuses: [...newState.player.statuses, shield],
          };
        } else {
          newState.ghost = {
            ...newState.ghost,
            statuses: [...newState.ghost.statuses, shield],
          };
        }
        newState.log.push({
          turn: newState.turn,
          actor,
          text: `${attackerName}凝聚灵盾，本回合减伤50%。`,
          type: "status",
        });
        break;
      }
      case "flee": {
        const fleeRate = 0.5 + (attacker.speed - defender.speed) * 0.005;
        if (chance(Math.max(0.1, Math.min(0.9, fleeRate)))) {
          newState.winner = "fled";
          newState.isOver = true;
          newState.log.push({
            turn: newState.turn,
            actor,
            text: `${attackerName}遁走，战斗结束。`,
            type: "info",
          });
          return newState;
        } else {
          newState.log.push({
            turn: newState.turn,
            actor,
            text: `${attackerName}试图逃跑，但被拦下！`,
            type: "info",
          });
        }
        break;
      }
      case "use_pill": {
        const heal = 200;
        if (actor === "player") {
          newState.player = {
            ...newState.player,
            hp: Math.min(newState.player.maxHp, newState.player.hp + heal),
          };
        } else {
          newState.ghost = {
            ...newState.ghost,
            hp: Math.min(newState.ghost.maxHp, newState.ghost.hp + heal),
          };
        }
        newState.log.push({
          turn: newState.turn,
          actor,
          text: `${attackerName}吞服丹药，恢复${heal}气血。`,
          type: "info",
        });
        break;
      }
    }

    // 检查胜负
    if (newState.ghost.hp <= 0) {
      newState.winner = "player";
      newState.isOver = true;
      newState.log.push({
        turn: newState.turn,
        actor: "system",
        text: `${newState.ghost.name}陨落！你获胜了！`,
        type: "critical",
      });
      break;
    }
    if (newState.player.hp <= 0) {
      newState.winner = "ghost";
      newState.isOver = true;
      newState.log.push({
        turn: newState.turn,
        actor: "system",
        text: `你被${newState.ghost.name}击败！`,
        type: "critical",
      });
      break;
    }
  }

  // 状态回合递减
  newState.player = {
    ...newState.player,
    statuses: newState.player.statuses
      .map((s) => ({ ...s, duration: s.duration - 1 }))
      .filter((s) => s.duration > 0),
  };
  newState.ghost = {
    ...newState.ghost,
    statuses: newState.ghost.statuses
      .map((s) => ({ ...s, duration: s.duration - 1 }))
      .filter((s) => s.duration > 0),
  };

  // bleed 伤害
  const playerBleed = newState.player.statuses.find((s) => s.type === "bleed");
  if (playerBleed) {
    newState.player = { ...newState.player, hp: Math.max(0, newState.player.hp - playerBleed.value) };
    newState.log.push({
      turn: newState.turn,
      actor: "system",
      text: `法阵杀伐之力，对你造成${playerBleed.value}伤害。`,
      type: "formation",
    });
  }
  const ghostBleed = newState.ghost.statuses.find((s) => s.type === "bleed");
  if (ghostBleed) {
    newState.ghost = { ...newState.ghost, hp: Math.max(0, newState.ghost.hp - ghostBleed.value) };
    newState.log.push({
      turn: newState.turn,
      actor: "system",
      text: `法阵杀伐之力，对${newState.ghost.name}造成${ghostBleed.value}伤害。`,
      type: "formation",
    });
  }

  // 检查胜负（bleed 后）
  if (newState.ghost.hp <= 0 && !newState.isOver) {
    newState.winner = "player";
    newState.isOver = true;
    newState.log.push({
      turn: newState.turn,
      actor: "system",
      text: `${newState.ghost.name}陨落于法阵之中！`,
      type: "critical",
    });
  }
  if (newState.player.hp <= 0 && !newState.isOver) {
    newState.winner = "ghost";
    newState.isOver = true;
    newState.log.push({
      turn: newState.turn,
      actor: "system",
      text: `你重伤陨落！`,
      type: "critical",
    });
  }

  // 回合数+1
  if (!newState.isOver) newState.turn += 1;

  return newState;
}

// 幽魂战斗 AI（每回合选行动）
export function ghostBattleAction(
  ghost: BattleCombatant,
  player: BattleCombatant,
  ghostPersonality: "cautious" | "neutral" | "aggressive"
): BattleAction {
  const hpRatio = ghost.hp / ghost.maxHp;
  // 血量低时考虑逃跑或吃药
  if (hpRatio < 0.2) {
    if (ghostPersonality === "cautious" && chance(0.6)) return "flee";
    if (chance(0.4)) return "use_pill";
  }
  // 法力足够时优先法术
  if (ghost.mp >= 25 && chance(0.5)) return "spell";
  // 激进型偶尔用法宝
  if (ghostPersonality === "aggressive" && chance(0.3)) return "treasure";
  // 防御
  if (player.attack > ghost.defense * 2 && chance(0.25)) return "defend";
  return "attack";
}
