// 苍冥录 · 核心类型定义

// ============ 灵根与体质 ============
export type SpiritRootType =
  | "tianling" // 天灵根
  | "zhenling" // 真灵根
  | "weiling" // 伪灵根
  | "bianyi" // 变异灵根
  | "wuling"; // 无灵根

export interface SpiritRootConfig {
  type: SpiritRootType;
  name: string;
  rarity: "common" | "uncommon" | "rare" | "legendary";
  probability: number;
  cultSpeedMultiplier: number; // 修炼速度倍率
  breakthroughBonus: number; // 突破成功率加成
  bottleneckFree: boolean; // 结丹前无瓶颈
  difficulty: "easy" | "normal" | "hard";
  description: string;
  element?: string; // 变异灵根属性
}

export interface PhysiqueConfig {
  id: string;
  name: string;
  probability: number;
  effects: {
    cultSpeedBonus?: number;
    bodyDefenseBonus?: number;
    senseBonus?: number;
    breakthroughBonus?: number;
    lifespanBonus?: number;
  };
  description: string;
}

// ============ 境界 ============
export type RealmTier =
  | "lianqi" // 炼气
  | "zhuji" // 筑基
  | "jiedan" // 结丹
  | "yuanying"; // 元婴

export interface RealmConfig {
  tier: RealmTier;
  tierIndex: number; // 0-3
  name: string; // "炼气期"
  shortName: string; // "炼气"
  stages: number; // 阶段数（炼气13，其他3）
  stageNames: string[]; // 阶段名
  lifespanMax: number; // 寿元上限（年）
  manaBase: number; // 法力基础
  senseRange: string; // 神识范围描述
  cultPerDay: number; // 每日基础修为
  breakthrough: {
    cultivationNeeded: number; // 突破所需修为
    lowStones?: number; // 低阶灵石消耗
    highStones?: number; // 高阶灵石消耗（大境界突破）
    pillId?: string | null; // 推荐丹药
    pillEffect: number; // 丹药成功率加成
    baseSuccessRate: number; // 基础成功率
  };
  description: string;
}

// 获取当前境界与阶段
export interface RealmState {
  tier: RealmTier;
  tierIndex: number;
  stage: number; // 0-based
}

// ============ 功法 ============
export type MethodGrade = "low" | "mid" | "high" | "top";
export type MethodType = "main" | "sub" | "secret" | "body" | "sense";

export interface MethodConfig {
  id: string;
  name: string;
  grade: MethodGrade;
  type: MethodType;
  cultBonus: number; // 修炼速度加成
  breakthroughBonus?: number;
  manaBonus?: number;
  senseBonus?: number;
  bodyBonus?: number;
  price: number; // 灵石价格（低阶）
  description: string;
  learnRealm?: number; // 学习所需境界
}

// ============ 丹药 ============
export type PillCategory =
  | "cultivation" // 精进修为
  | "healing" // 疗伤恢复
  | "breakthrough" // 辅助突破
  | "lifespan" // 延寿增元
  | "detox" // 解毒驱邪
  | "special"; // 特殊

export interface PillConfig {
  id: string;
  name: string;
  category: PillCategory;
  grade: MethodGrade;
  price: number; // 售价（低阶灵石）
  effects: {
    cultivationGain?: number; // 修为增加
    breakthroughBonus?: number; // 突破成功率
    healHp?: number; // 治疗
    healMp?: number; // 恢复法力
    lifespanGain?: number; // 增寿
  };
  recipe?: {
    materials: { itemId: string; count: number }[];
    alchemyLevel: number; // 所需炼丹等级
  };
  description: string;
}

// ============ 物品 ============
export type ItemType =
  | "pill"
  | "material"
  | "ore"
  | "talisman"
  | "formation"
  | "equipment"
  | "misc";

export interface ItemConfig {
  id: string;
  name: string;
  type: ItemType;
  grade?: MethodGrade;
  price: number; // 标准价格
  stackable: boolean;
  description: string;
}

// ============ 探索区域 ============
export type RegionRisk = "low" | "mid" | "high" | "extreme";

export interface RegionConfig {
  id: string;
  name: string;
  unlockTierIndex: number; // 解锁所需境界索引
  unlockStage: number; // 解锁所需阶段
  pvpRate: number; // PVP遭遇率
  rewardMultiplier: number; // 收益倍率
  risk: RegionRisk;
  description: string;
  rewards: {
    stones: [number, number]; // [min, max]
    materials: { itemId: string; chance: number }[];
    pills?: { pillId: string; chance: number }[];
  };
  flavorText: string;
}

// ============ 法阵 ============
export type FormationEffectType =
  | "debuff" // 减益
  | "trap" // 困敌
  | "damage" // 伤害
  | "freeze"; // 冰冻

export interface FormationConfig {
  id: string;
  name: string;
  level: number; // 所需阵法等级
  effect: {
    type: FormationEffectType;
    target: "attacker";
    duration: number; // 回合数
    value: number; // 效果数值
    description: string;
  };
  baseSuccessRate: number;
  materials: { itemId: string; count: number }[];
  description: string;
}

// ============ 幽魂（模拟玩家） ============
export type GhostPersonality = "cautious" | "neutral" | "aggressive";

export interface Ghost {
  id: string;
  name: string;
  tier: RealmTier;
  tierIndex: number;
  stage: number;
  personality: GhostPersonality;
  combatPower: number; // 战力
  hp: number;
  mp: number;
  sense: number; // 神识
  speed: number; // 速度
  inventory: string[]; // 物品ID
  stones: number; // 携带灵石
  isAlive: boolean;
  isPlayerLike: boolean; // 是否像真实玩家（命名风格）
  lastEncounterDay: number; // 上次遭遇游戏日
}

// ============ PVP 遭遇 ============
export type PlayerAction =
  | "attack" // 直接出手
  | "demand" // 索要物品
  | "flee" // 悄然撤离
  | "ambush"; // 假装离去

export type GhostAction =
  | "fight" // 被动方：迎战
  | "surrender" // 被动方：交出物品
  | "flee" // 通用：逃离
  | "counterAmbush" // 被动方：反向埋伏
  | "attack" // 主动方：直接出手
  | "demand" // 主动方：索要物品
  | "ambush"; // 主动方：假装离去

export interface PVEncounter {
  id: string;
  ghost: Ghost;
  regionId: string;
  timestamp: number;
  playerChoice: PlayerAction | null;
  ghostChoice: GhostAction | null;
  resolved: boolean;
  result?: EncounterResult;
  formationPlanted: string | null; // 被动方布的法阵ID
  formationDetected: boolean; // 是否被识破
  playerIsPassive: boolean; // 玩家是否为被动方
}

export interface EncounterResult {
  type:
    | "battle" // 战斗
    | "flee_success" // 逃离成功
    | "flee_fail" // 逃离失败
    | "surrender" // 交物脱离
    | "demand_success" // 索要成功
    | "betrayal" // 背信出手
    | "double_ambush" // 双方互埋伏
    | "disengage"; // 双方脱离
  stonesGained: number;
  itemsGained: string[];
  reputationChange: number;
  battleTriggered: boolean;
  description: string;
}

// ============ 战斗 ============
export type BattleAction =
  | "attack" // 普攻
  | "spell" // 法术
  | "treasure" // 法宝
  | "defend" // 防御
  | "flee" // 逃跑
  | "trigger_formation" // 触发法阵
  | "use_pill"; // 服用丹药

export interface BattleStatus {
  type: "stunned" | "slowed" | "weakened" | "shield" | "bleed" | "frozen";
  duration: number;
  value: number;
}

export interface BattleCombatant {
  name: string;
  maxHp: number;
  hp: number;
  maxMp: number;
  mp: number;
  attack: number;
  defense: number;
  speed: number;
  sense: number;
  statuses: BattleStatus[];
}

export interface BattleLogEntry {
  turn: number;
  actor: "player" | "ghost" | "system";
  text: string;
  type: "attack" | "spell" | "status" | "info" | "critical" | "formation";
}

export interface BattleState {
  player: BattleCombatant;
  ghost: BattleCombatant;
  turn: number;
  log: BattleLogEntry[];
  formation?: {
    config: FormationConfig;
    triggered: boolean;
    remainingTurns: number;
  };
  winner: "player" | "ghost" | "fled" | null;
  isOver: boolean;
}

// ============ 玩家状态 ============
export interface Player {
  id: string;
  name: string;
  spiritRoot: SpiritRootType;
  physique: string | null;
  tier: RealmTier;
  tierIndex: number;
  stage: number;
  cultivation: number; // 修为
  lifespanYears: number; // 剩余寿元（年）
  lifespanMax: number; // 寿元上限
  lowStones: number;
  midStones: number;
  highStones: number;
  topStones: number;
  reputation: number;
  gameDay: number; // 游戏内总天数
  createdAt: number;
  lastSeen: number;
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
}

export interface CultivationState {
  mainMethod: string | null;
  subMethods: string[];
  secretArts: string[];
  bodyMethodLevel: number;
  senseMethodLevel: number;
}

export interface InventoryState {
  items: Record<string, number>; // itemId -> 数量
  equipment: string[];
  lifeTreasure: string | null;
}

export interface CaveState {
  spiritVein: number; // 灵脉等级
  gatherArray: number; // 聚灵阵等级
  alchemyRoom: number; // 丹房等级
  storage: number; // 库房等级
  defenseArray: number; // 防御阵法等级
}

export type SkillType = "alchemy" | "forge" | "talisman" | "array";

export interface SkillState {
  alchemy: number; // 1-8
  forge: number;
  talisman: number;
  array: number;
  alchemyExp: number;
  forgeExp: number;
  talismanExp: number;
  arrayExp: number;
}

// ============ 事件日志 ============
export type LogType =
  | "breakthrough"
  | "cultivation"
  | "pvp"
  | "battle"
  | "explore"
  | "alchemy"
  | "market"
  | "death"
  | "lifespan"
  | "system"
  | "fortune";

export interface LogEntry {
  id: string;
  day: number;
  timestamp: number;
  type: LogType;
  title: string;
  description: string;
}

// ============ 存档 ============
export interface SaveData {
  version: number;
  player: Player;
  cultivation: CultivationState;
  inventory: InventoryState;
  cave: CaveState;
  skills: SkillState;
  ghostPool: Ghost[];
  log: LogEntry[];
  lastSeen: number;
  currentExploreRegion: string | null;
  newbieProtectionUntil: number; // 新手保护到期时间戳
  lastPVPAt: number; // 上次PVP遭遇时间戳（用于冷却）
}
