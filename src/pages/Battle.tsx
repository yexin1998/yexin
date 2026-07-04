import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Swords, Shield, Footprints, Pill, Zap, Star, Trophy, Skull } from "lucide-react";
import { useBattleStore } from "@/store/battleStore";
import { useGameStore } from "@/store/gameStore";
import { useToast } from "@/components/common/Toast";
import { ProgressBar } from "@/components/common/ProgressBar";
import { cn } from "@/lib/utils";
import type { BattleAction } from "@/types";

export function BattlePage() {
  const navigate = useNavigate();
  const battle = useBattleStore((s) => s.battle);
  const ghost = useBattleStore((s) => s.ghost);
  const playerAct = useBattleStore((s) => s.playerAct);
  const exitBattle = useBattleStore((s) => s.exitBattle);
  const pendingReward = useBattleStore((s) => s.pendingReward);
  const player = useGameStore((s) => s.player);
  const toast = useToast();

  if (!battle || !ghost || !player) {
    navigate("/explore");
    return null;
  }

  const handleAction = (action: BattleAction) => {
    if (battle.isOver) return;
    playerAct(action);
  };

  const handleExit = () => {
    exitBattle();
    if (battle.winner === "fled") {
      navigate("/explore");
    } else {
      navigate("/explore");
    }
  };

  return (
    <div className="min-h-screen py-6">
      <div className="mx-auto max-w-3xl">
        {/* 标题 */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6 text-center"
        >
          <h1 className="font-brush text-3xl text-cinnabar-200 text-glow-cinnabar">
            战斗
          </h1>
          <p className="font-serif text-xs text-moon-400">
            回合 {battle.turn} · {battle.formation ? `法阵：${battle.formation.config.name}` : "无埋伏法阵"}
          </p>
        </motion.div>

        {/* 双方对战 */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {/* 玩家 */}
          <CombatantCard
            name={player.name}
            hp={battle.player.hp}
            maxHp={battle.player.maxHp}
            mp={battle.player.mp}
            maxMp={battle.player.maxMp}
            statuses={battle.player.statuses}
            isPlayer
          />
          {/* 幽魂 */}
          <CombatantCard
            name={ghost.name}
            hp={battle.ghost.hp}
            maxHp={battle.ghost.maxHp}
            mp={battle.ghost.mp}
            maxMp={battle.ghost.maxMp}
            statuses={battle.ghost.statuses}
          />
        </div>

        {/* 战斗日志 */}
        <div className="scroll-card mt-4 h-48 overflow-y-auto p-4">
          <div className="space-y-1">
            <AnimatePresence initial={false}>
              {battle.log.slice(-20).map((entry, idx) => (
                <motion.div
                  key={`${idx}-${entry.turn}`}
                  initial={{ opacity: 0, x: -5 }}
                  animate={{ opacity: 1, x: 0 }}
                  className={cn(
                    "font-serif text-xs",
                    entry.type === "critical" && "text-cinnabar-300 font-medium",
                    entry.type === "spell" && "text-jade-200",
                    entry.type === "formation" && "text-gold-300",
                    entry.type === "status" && "text-moon-300",
                    entry.type === "info" && "text-moon-400",
                    entry.type === "attack" && "text-moon-200"
                  )}
                >
                  <span className="text-moon-500">[回合{entry.turn}]</span> {entry.text}
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </div>

        {/* 行动按钮 */}
        {!battle.isOver ? (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3"
          >
            <BattleBtn
              icon={<Swords className="h-4 w-4" />}
              label="普攻"
              desc="稳定输出"
              onClick={() => handleAction("attack")}
              color="cinnabar"
            />
            <BattleBtn
              icon={<Zap className="h-4 w-4" />}
              label="法术"
              desc="消耗25法力"
              onClick={() => handleAction("spell")}
              color="jade"
              disabled={battle.player.mp < 25}
            />
            <BattleBtn
              icon={<Star className="h-4 w-4" />}
              label="法宝"
              desc="高额伤害"
              onClick={() => handleAction("treasure")}
              color="gold"
            />
            <BattleBtn
              icon={<Shield className="h-4 w-4" />}
              label="防御"
              desc="本回合减伤50%"
              onClick={() => handleAction("defend")}
              color="moon"
            />
            <BattleBtn
              icon={<Pill className="h-4 w-4" />}
              label="服丹"
              desc="恢复200气血"
              onClick={() => handleAction("use_pill")}
              color="jade"
            />
            <BattleBtn
              icon={<Footprints className="h-4 w-4" />}
              label="逃跑"
              desc="可能失败"
              onClick={() => handleAction("flee")}
              color="moon"
            />
          </motion.div>
        ) : (
          <BattleResult
            winner={battle.winner}
            ghost={ghost}
            pendingReward={pendingReward}
            onExit={handleExit}
          />
        )}
      </div>
    </div>
  );
}

function CombatantCard({
  name,
  hp,
  maxHp,
  mp,
  maxMp,
  statuses,
  isPlayer,
}: {
  name: string;
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  statuses: { type: string; duration: number; value: number }[];
  isPlayer?: boolean;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className={cn(
        "scroll-card p-4",
        isPlayer ? "border-jade-700/40" : "border-cinnabar-700/40"
      )}
    >
      <div className="mb-2 flex items-center justify-between">
        <span className={cn("font-brush text-lg", isPlayer ? "text-jade-200" : "text-cinnabar-200")}>
          {name}
        </span>
        <span className="font-serif text-xs text-moon-400">
          {isPlayer ? "你" : "敌方"}
        </span>
      </div>
      <div className="space-y-2">
        <ProgressBar
          value={hp}
          max={maxHp}
          label="气血"
          color={hp / maxHp > 0.5 ? "jade" : hp / maxHp > 0.2 ? "gold" : "cinnabar"}
        />
        <ProgressBar
          value={mp}
          max={maxMp}
          label="法力"
          color="moon"
        />
      </div>
      {statuses.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {statuses.map((s, idx) => (
            <span
              key={idx}
              className="rounded bg-ink-700/60 px-1.5 py-0.5 font-serif text-xs text-gold-200"
            >
              {statusLabel(s.type)} {s.duration}回
            </span>
          ))}
        </div>
      )}
    </motion.div>
  );
}

function statusLabel(type: string): string {
  const map: Record<string, string> = {
    stunned: "眩晕",
    slowed: "减速",
    weakened: "虚弱",
    shield: "护盾",
    bleed: "流血",
    frozen: "冰冻",
  };
  return map[type] ?? type;
}

function BattleBtn({
  icon,
  label,
  desc,
  color,
  onClick,
  disabled,
}: {
  icon: React.ReactNode;
  label: string;
  desc: string;
  color: "cinnabar" | "jade" | "gold" | "moon";
  onClick: () => void;
  disabled?: boolean;
}) {
  const colorClass = {
    cinnabar: "border-cinnabar-700/40 hover:bg-cinnabar-900/20 text-cinnabar-200",
    jade: "border-jade-700/40 hover:bg-jade-900/20 text-jade-200",
    gold: "border-gold-700/40 hover:bg-gold-900/20 text-gold-200",
    moon: "border-moon-500/30 hover:bg-ink-700/40 text-moon-100",
  }[color];
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "flex flex-col items-center gap-1 rounded-md border bg-ink-950/40 p-3 transition-all disabled:opacity-30",
        colorClass
      )}
    >
      {icon}
      <span className="font-serif text-sm">{label}</span>
      <span className="font-serif text-xs text-moon-400">{desc}</span>
    </button>
  );
}

function BattleResult({
  winner,
  ghost,
  pendingReward,
  onExit,
}: {
  winner: "player" | "ghost" | "fled" | null;
  ghost: { name: string };
  pendingReward: { stonesGained: number; itemsGained: string[]; reputationChange: number } | null;
  onExit: () => void;
}) {
  const isWin = winner === "player";
  const isFled = winner === "fled";
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className="scroll-card mt-4 p-6 text-center"
    >
      {isWin ? (
        <Trophy className="mx-auto mb-3 h-12 w-12 text-gold-300 animate-pulseGlow" />
      ) : isFled ? (
        <Footprints className="mx-auto mb-3 h-12 w-12 text-moon-300" />
      ) : (
        <Skull className="mx-auto mb-3 h-12 w-12 text-cinnabar-300" />
      )}
      <h2 className={cn(
        "mb-2 font-brush text-2xl",
        isWin ? "text-gold-200 text-glow-gold" : isFled ? "text-moon-200" : "text-cinnabar-200"
      )}>
        {isWin ? "战斗胜利！" : isFled ? "成功逃脱" : "战斗失败"}
      </h2>
      <p className="mb-4 font-serif text-sm text-moon-300">
        {isWin
          ? `你击败了${ghost.name}！`
          : isFled
          ? "你成功逃离战场。"
          : `你不敌${ghost.name}，重伤倒地。`}
      </p>
      {isWin && pendingReward && (
        <div className="mb-4 rounded-md border border-gold-700/40 bg-gold-900/20 p-3">
          <div className="font-serif text-xs text-gold-200">战利品</div>
          <div className="mt-1 font-num text-lg text-gold-100">
            +{pendingReward.stonesGained} 灵石
          </div>
          {pendingReward.itemsGained.length > 0 && (
            <div className="mt-1 font-serif text-xs text-moon-300">
              物品 ×{pendingReward.itemsGained.length}
            </div>
          )}
          <div className="mt-1 font-serif text-xs text-cinnabar-300">
            声望 {pendingReward.reputationChange}（杀人夺宝）
          </div>
        </div>
      )}
      <button onClick={onExit} className="jade-btn w-full justify-center">
        返回探索
      </button>
    </motion.div>
  );
}
