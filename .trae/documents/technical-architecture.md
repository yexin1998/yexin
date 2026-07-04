# 《苍冥录》技术架构文档

## 1. 架构设计

```mermaid
flowchart TD
    subgraph "前端层 (React + Vite + TS)"
        A[页面路由] --> B[UI 组件库]
        A --> C[状态管理 Zustand]
        C --> D[游戏引擎核心]
    end

    subgraph "游戏引擎层"
        D --> E[时间系统]
        D --> F[修炼系统]
        D --> G[探索系统]
        D --> H[战斗系统]
        D --> I[副职系统]
        D --> J[经济系统]
        D --> K[幽魂 AI 系统]
        D --> L[事件系统]
    end

    subgraph "数据层"
        C --> M[localStorage 持久化]
        N[静态数据 JSON] --> D
    end

    subgraph "模拟多人层"
        K --> O[幽魂池生成器]
        K --> P[AI 决策引擎]
        K --> Q[PVP 匹配器]
    end
```

**架构说明**：
- 纯前端单页应用，无后端依赖
- 游戏状态由 Zustand 集中管理，自动同步到 localStorage
- 静态数据（功法、丹方、区域、怪物）以 JSON/TS 模块形式内置
- "真实玩家"通过幽魂系统模拟，后续可替换为 WebSocket 服务端

## 2. 技术栈说明

- **前端框架**：React 18 + TypeScript
- **构建工具**：Vite
- **样式方案**：TailwindCSS 3
- **状态管理**：Zustand
- **路由**：React Router DOM v6
- **图标库**：lucide-react
- **动画库**：Framer Motion（用于抽签、突破、战斗等关键动画）
- **持久化**：localStorage（带版本号迁移机制）
- **初始化工具**：vite-init（react-ts 模板）

## 3. 路由定义

| 路由 | 用途 |
|------|------|
| `/` | 角色创建页（无存档时）/ 重定向到洞府 |
| `/create` | 角色创建（灵根抽取、体质判定、命名） |
| `/home` | 洞府主界面（修炼面板、资源、设施） |
| `/cultivate` | 修炼页（功法、突破） |
| `/skills` | 副职页（炼丹/炼器/符箓/阵法） |
| `/explore` | 探索页（区域选择、PVP 遭遇） |
| `/battle` | 战斗页（回合制、法阵） |
| `/market` | 坊市页（交易） |
| `/log` | 事件日志页 |
| `/pvp` | PVP 遭遇博弈页（独立全屏） |

## 4. 数据模型

### 4.1 核心数据模型

```mermaid
erDiagram
    Player ||--|| Cultivation : has
    Player ||--|| Lifespan : has
    Player ||--|| Inventory : has
    Player ||--|| Cave : has
    Player ||--{l Skill : practices
    Player ||--o{ Ghost : encounters

    Player {
        string id PK
        string name "道号"
        string spiritRoot "灵根类型"
        string physique "体质"
        number realm "大境界索引"
        number stage "小阶段"
        number lifespanYears "剩余寿元"
        number lifespanMax "寿元上限"
        number cultivation "修为"
        number lowStones "低阶灵石"
        number midStones "中阶灵石"
        number highStones "高阶灵石"
        number topStones "极品灵石"
        number reputation "声望"
        number gameDay "游戏内天数"
        timestamp lastSeen "最后在线时间"
    }

    Cultivation {
        string id PK
        string playerId FK
        string mainMethod "主修功法ID"
        string[] subMethods "辅修功法"
        string[] secretArts "秘术"
        number bodyMethod "炼体功法等级"
        number senseMethod "神识功法等级"
    }

    Inventory {
        string id PK
        string playerId FK
        string[] items "物品ID数组"
        string[] equipment "装备ID数组"
        string lifeTreasure "本命法宝ID"
    }

    Cave {
        string id PK
        string playerId FK
        number spiritVein "灵脉等级"
        number gatherArray "聚灵阵等级"
        number alchemyRoom "丹房等级"
        number storage "库房等级"
        number defenseArray "防御阵法等级"
    }

    Skill {
        string id PK
        string playerId FK
        string type "alchemy|forge|talisman|array"
        number level "等级1-8"
        number exp "经验"
    }

    Ghost {
        string id PK
        string name "道号"
        number realm "境界"
        number stage "阶段"
        string personality "性格: cautious|neutral|aggressive"
        number combatPower "战力"
        string[] inventory "背包"
        boolean isAlive "是否存活"
    }
```

### 4.2 静态数据定义

- **realms.ts**：境界配置（名称、寿元、法力、突破消耗、成功率）
- **spiritRoots.ts**：灵根配置（类型、概率、加成）
- **physiques.ts**：体质配置（名称、效果、概率）
- **methods.ts**：功法配置（名称、品阶、效果、突破加成）
- **pills.ts**：丹药配置（名称、效果、丹方）
- **regions.ts**：探索区域配置（名称、解锁境界、PVP率、收益）
- **formations.ts**：法阵配置（名称、等级、效果、材料）
- **ghosts.ts**：幽魂名字池、性格池

## 5. 核心系统设计

### 5.1 时间系统

```typescript
// 时间换算：1 现实秒 = 1 游戏日
// 1 现实小时 ≈ 360 游戏日 ≈ 1 游戏年
// 使用 requestAnimationFrame + 时间戳差值

interface TimeState {
  gameDay: number;          // 游戏内总天数
  lastTick: number;         // 上次更新时间戳
  speed: number;            // 时间倍速（默认1，可暂停为0）
}

// 离线收益：比较 lastSeen 与 now，计算离线游戏天数
// 离线修炼效率衰减：8小时内100%，8-24小时50%，超过24小时25%
```

### 5.2 修炼系统

```typescript
interface CultivationConfig {
  realm: number;           // 境界索引
  name: string;            // 境界名
  stages: number;          // 小阶段数（炼气=13，其他=3）
  lifespanMax: number;     // 寿元上限（年）
  cultivationNeeded: number; // 突破所需修为
  breakthroughCost: {
    stones: number;
    pillId?: string;
  };
  successRate: {           // 基础成功率（按灵根调整）
    tianling: number;
    zhenling: number;
    weiling: number;
    bianyi: number;
  };
}
```

### 5.3 PVP 遭遇系统

```typescript
interface PVEncounter {
  id: string;
  ghost: Ghost;            // 对手幽魂
  regionId: string;        // 所在区域
  timestamp: number;
  playerChoice?: PlayerAction;
  ghostChoice?: GhostAction;
  resolved: boolean;
  formationPlanted?: string; // 被动方布的法阵ID
  formationDetected?: boolean; // 是否被识破
}

type PlayerAction =
  | 'attack'           // 直接出手
  | 'demand'           // 索要物品
  | 'flee'             // 悄然撤离
  | 'ambush';          // 假装离去

type GhostAction =
  | 'fight'            // 迎战
  | 'surrender'        // 交出物品（可布阵）
  | 'flee'             // 逃离
  | 'counterAmbush';   // 反向埋伏

// 遭遇率判定（每次探索事件触发时）
function rollPVEncounter(region: Region, player: Player): boolean {
  const baseRate = region.pvpRate; // 0.03 ~ 0.30
  const protection = isInNewbieProtection(player) ? 0 : 1;
  const offlinePenalty = player.lastSeen < (Date.now() - 2 * 3600 * 1000) ? 0.5 : 1;
  return Math.random() < baseRate * protection * offlinePenalty;
}
```

### 5.4 法阵埋伏系统

```typescript
interface Formation {
  id: string;
  name: string;
  level: number;          // 所需阵法等级
  effect: {
    type: 'debuff' | 'trap' | 'damage' | 'freeze';
    target: 'attacker';
    duration: number;     // 回合数
    value: number;        // 效果数值
  };
  successRate: number;    // 基础成功率
  materials: { itemId: string; count: number }[];
}

// 布阵判定
function rollPlantFormation(
  defender: Player,
  attacker: Ghost
): { success: boolean; detected: boolean } {
  const baseRate = 0.6;
  const skillBonus = (defender.skills.array - 1) * 0.05;
  const sensePenalty = attacker.sensePower > defender.sensePower ? 0.2 : 0;
  const success = Math.random() < baseRate + skillBonus - sensePenalty;
  const detectRate = attacker.sensePower > defender.sensePower ? 0.3 : 0.05;
  const detected = Math.random() < detectRate;
  return { success, detected };
}
```

### 5.5 战斗系统

```typescript
interface BattleState {
  playerHp: number;
  ghostHp: number;
  playerMp: number;
  ghostMp: number;
  turn: number;
  log: BattleLog[];
  formation?: Formation;   // 触发的法阵
  playerStatus: Status[];  // 状态buff/debuff
  ghostStatus: Status[];
  winner?: 'player' | 'ghost' | 'fled';
}

// 战斗结算：每回合双方选行动，按速度判定先后
function resolveTurn(
  playerAction: BattleAction,
  ghostAction: BattleAction,
  state: BattleState
): BattleState {
  // 1. 检查法阵触发
  // 2. 按速度排序
  // 3. 结算伤害与状态
  // 4. 检查胜负
  return newState;
}
```

### 5.6 幽魂 AI 决策

```typescript
function ghostDecide(
  ghost: Ghost,
  player: Player,
  isPassive: boolean
): GhostAction {
  const powerDiff = ghost.combatPower - estimatePlayerPower(player);
  const personality = ghost.personality;

  if (isPassive) {
    // 被动方决策
    if (powerDiff > 1.5) return 'fight';
    if (powerDiff > 0) {
      return personality === 'aggressive' ? 'fight' : 'counterAmbush';
    }
    if (powerDiff > -0.5) {
      return personality === 'cautious' ? 'flee' : 'surrender';
    }
    return personality === 'cautious' ? 'surrender' : 'flee';
  } else {
    // 主动方决策
    if (powerDiff > 1) {
      return personality === 'cautious' ? 'demand' : 'attack';
    }
    if (powerDiff > 0) {
      return personality === 'aggressive' ? 'attack' : 'demand';
    }
    return 'flee';
  }
}
```

### 5.7 持久化与离线结算

```typescript
interface SaveData {
  version: number;
  player: Player;
  cultivation: Cultivation;
  inventory: Inventory;
  cave: Cave;
  skills: Skill[];
  ghostPool: Ghost[];      // 幽魂池
  eventLog: LogEntry[];
  lastSeen: number;
}

// 离线结算逻辑
function calculateOfflineProgress(save: SaveData): OfflineResult {
  const realSeconds = Math.floor((Date.now() - save.lastSeen) / 1000);
  const cappedSeconds = Math.min(realSeconds, 8 * 3600); // 上限8小时
  const gameDays = cappedSeconds; // 1秒=1天
  const years = gameDays / 360;

  // 寿元消耗
  const lifespanConsumed = years;

  // 修为增长（衰减）
  const fullRateHours = 8;
  const efficiency = cappedSeconds <= fullRateHours * 3600
    ? 1.0
    : 0.5;
  const cultivationGain = gameDays * baseCultivationRate * efficiency;

  return { lifespanConsumed, cultivationGain, gameDays };
}
```

## 6. 项目目录结构

```
/workspace
├── src/
│   ├── components/           # 通用组件
│   │   ├── common/          # 通用UI（按钮、卡片、模态框）
│   │   ├── cultivation/     # 修炼相关组件
│   │   ├── battle/          # 战斗相关组件
│   │   ├── pvp/             # PVP遭遇组件
│   │   └── skill/           # 副职组件
│   ├── pages/               # 页面
│   │   ├── Create.tsx       # 角色创建
│   │   ├── Home.tsx         # 洞府主界面
│   │   ├── Cultivate.tsx    # 修炼
│   │   ├── Skills.tsx       # 副职
│   │   ├── Explore.tsx      # 探索
│   │   ├── Battle.tsx      # 战斗
│   │   ├── Market.tsx       # 坊市
│   │   └── Log.tsx          # 日志
│   ├── store/               # Zustand 状态
│   │   ├── gameStore.ts    # 游戏主状态
│   │   ├── battleStore.ts  # 战斗临时状态
│   │   └── pvpStore.ts     # PVP临时状态
│   ├── engine/              # 游戏引擎
│   │   ├── time.ts         # 时间系统
│   │   ├── cultivation.ts   # 修炼逻辑
│   │   ├── exploration.ts  # 探索逻辑
│   │   ├── battle.ts       # 战斗逻辑
│   │   ├── ghost.ts        # 幽魂AI
│   │   ├── formation.ts    # 法阵逻辑
│   │   ├── pvp.ts          # PVP博弈
│   │   └── offline.ts      # 离线结算
│   ├── data/                # 静态数据
│   │   ├── realms.ts
│   │   ├── spiritRoots.ts
│   │   ├── physiques.ts
│   │   ├── methods.ts
│   │   ├── pills.ts
│   │   ├── regions.ts
│   │   ├── formations.ts
│   │   ├── ghosts.ts
│   │   └── items.ts
│   ├── types/               # TypeScript 类型
│   │   └── index.ts
│   ├── utils/               # 工具函数
│   │   ├── format.ts       # 格式化（数字、时间）
│   │   ├── random.ts       # 随机工具
│   │   └── storage.ts      # localStorage封装
│   ├── hooks/               # 自定义 Hooks
│   │   ├── useGameLoop.ts  # 游戏主循环
│   │   └── useAutoSave.ts  # 自动保存
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── tailwind.config.js
└── postcss.config.js
```

## 7. 性能与体验

- **游戏循环**：使用 `setInterval` 每秒 tick 一次（更新时间、寿元、修为）
- **渲染优化**：React.memo 包裹卡片组件，避免不必要重渲染
- **自动保存**：每 30 秒自动保存 + 页面隐藏时保存
- **离线提示**：重新打开时弹出离线收益弹窗
- **音效**：预留接口，后期可加入古琴/钟磬音效
