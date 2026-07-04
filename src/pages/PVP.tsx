import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Swords, Eye, Shield, Footprints, HandCoins, Bomb, AlertTriangle, CheckCircle2, X } from "lucide-react";
import { usePVPStore } from "@/store/pvpStore";
import { useGameStore } from "@/store/gameStore";
import { useBattleStore } from "@/store/battleStore";
import { useToast } from "@/components/common/Toast";
import { REALMS, getRealmDisplay } from "@/data/realms";
import { FORMATION_MAP } from "@/data/formations";
import { estimateCombatPower } from "@/engine/formation";
import { powerLevelDescription } from "@/engine/exploration";
import { cn } from "@/lib/utils";
import type { PlayerAction, FormationConfig } from "@/types";

export function PVPPage() {
  const navigate = useNavigate();
  const encounter = usePVPStore((s) => s.encounter);
  const playerIsPassive = usePVPStore((s) => s.playerIsPassive);
  const availableFormations = usePVPStore((s) => s.availableFormations);
  const selectedFormation = usePVPStore((s) => s.selectedFormation);
  const phase = usePVPStore((s) => s.phase);
  const lastResultText = usePVPStore((s) => s.lastResultText);
  const formationTriggered = usePVPStore((s) => s.formationTriggered);
  const formationDetected = usePVPStore((s) => s.formationDetected);
  const ghostBetrayed = usePVPStore((s) => s.ghostBetrayed);
  const chooseFormation = usePVPStore((s) => s.chooseFormation);
  const resolveAction = usePVPStore((s) => s.resolveAction);
  const exit = usePVPStore((s) => s.exit);
  const player = useGameStore((s) => s.player);
  const cultivation = useGameStore((s) => s.cultivation);
  const startBattle = useBattleStore((s) => s.startBattle);
  const pendingBattleFormation = usePVPStore((s) => s.pendingBattleFormation);
  const pendingCounterAmbush = usePVPStore((s) => s.pendingCounterAmbush);
  const toast = useToast();

  const [showFormationSelect, setShowFormationSelect] = useState(false);
  const [confirmSurrender, setConfirmSurrender] = useState(false);

  if (!encounter || !player) {
    navigate("/explore");
    return null;
  }

  const ghostDisplay = getRealmDisplay(encounter.tierIndex, encounter.stage);
  const playerPower = estimateCombatPower(player, cultivation);
  const powerDesc = powerLevelDescription(playerPower, encounter.combatPower);

  // 进入战斗
  if (phase === "battle") {
    startBattle(player, cultivation, encounter, pendingBattleFormation ?? undefined, pendingCounterAmbush);
    navigate("/battle");
    return null;
  }

  const handleAction = (action: PlayerAction) => {
    // 被动方交物时，弹出法阵选择
    if (playerIsPassive && action === "demand" && availableFormations.length > 0) {
      setShowFormationSelect(true);
      return;
    }
    resolveAction(action);
  };

  const handleFormationConfirm = () => {
    setShowFormationSelect(false);
    resolveAction("demand");
  };

  const handleExit = () => {
    exit();
    navigate("/explore");
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4">
      {/* 背景 */}
      <div className="absolute inset-0 bg-ink-950/90 backdrop-blur-md" />
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="relative z-10 w-full max-w-3xl"
      >
        <div className="scroll-card border-cinnabar-700/40 p-6">
          {/* 标题 */}
          <div className="mb-6 text-center">
            <motion.div
              animate={{ rotate: [0, -10, 10, 0] }}
              transition={{ duration: 0.5, repeat: 2 }}
              className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full border-2 border-cinnabar-500/50 bg-cinnabar-900/20"
            >
              <Swords className="h-6 w-6 text-cinnabar-300" />
            </motion.div>
            <h1 className="font-brush text-3xl text-cinnabar-200 text-glow-cinnabar">
              {playerIsPassive ? "遭遇劫修！" : "前方有修士！"}
            </h1>
            <p className="mt-1 font-serif text-xs text-moon-400">
              {playerIsPassive ? `${encounter.name}拦住去路，似有恶意` : `你发现了${encounter.name}`}
            </p>
          </div>

          {phase === "choice" && !showFormationSelect && (
            <ChoicePhase
              encounter={encounter}
              ghostDisplay={ghostDisplay}
              powerDesc={powerDesc}
              playerIsPassive={playerIsPassive}
              onAction={handleAction}
            />
          )}

          {showFormationSelect && (
            <FormationSelect
              formations={availableFormations}
              selected={selectedFormation}
              onSelect={(f) => chooseFormation(f)}
              onConfirm={handleFormationConfirm}
              onCancel={() => setShowFormationSelect(false)}
            />
          )}

          {phase === "resolved" && (
            <ResolvedPhase
              lastResultText={lastResultText}
              formationTriggered={formationTriggered}
              formationDetected={formationDetected}
              ghostBetrayed={ghostBetrayed}
              onExit={handleExit}
            />
          )}
        </div>
      </motion.div>
    </div>
  );
}

function ChoicePhase({
  encounter,
  ghostDisplay,
  powerDesc,
  playerIsPassive,
  onAction,
}: {
  encounter: ReturnType<typeof usePVPStore.getState>["encounter"];
  ghostDisplay: ReturnType<typeof getRealmDisplay>;
  powerDesc: string;
  playerIsPassive: boolean;
  onAction: (action: PlayerAction) => void;
}) {
  if (!encounter) return null;
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key="choice"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      >
        {/* 对方信息卡（信息不对称） */}
        <div className="mb-6 rounded-lg border border-cinnabar-700/40 bg-ink-950/60 p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="font-brush text-xl text-moon-50">{encounter.name}</span>
            <span className="rounded border border-cinnabar-700/40 bg-cinnabar-900/20 px-2 py-0.5 font-serif text-xs text-cinnabar-200">
              {ghostDisplay.full}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <InfoRow label="道号" value={encounter.name} shown />
            <InfoRow label="境界" value={ghostDisplay.full} shown />
            <InfoRow label="战力" value={powerDesc} shown />
            <InfoRow label="灵根" value="?" hidden />
            <InfoRow label="功法" value="?" hidden />
            <InfoRow label="装备" value="?" hidden />
          </div>
          <p className="mt-2 font-serif text-xs italic text-moon-500">
            「对方底细未明，且行且慎」
          </p>
        </div>

        {/* 行动选择 */}
        <div className="space-y-2">
          <p className="mb-2 text-center font-serif text-sm text-moon-200">
            {playerIsPassive ? "你被拦下，作何选择？" : "你将如何应对？"}
          </p>
          {!playerIsPassive ? (
            // 主动方选项
            <>
              <ActionButton
                icon={<Swords className="h-4 w-4" />}
                label="直接出手"
                desc="正面交锋，速战速决"
                color="cinnabar"
                onClick={() => onAction("attack")}
              />
              <ActionButton
                icon={<HandCoins className="h-4 w-4" />}
                label="索要物品"
                desc="令对方交出战利品放人（可背信出手）"
                color="gold"
                onClick={() => onAction("demand")}
              />
              <ActionButton
                icon={<Footprints className="h-4 w-4" />}
                label="悄然撤离"
                desc="敛息退去，不起冲突"
                color="moon"
                onClick={() => onAction("flee")}
              />
              <ActionButton
                icon={<Eye className="h-4 w-4" />}
                label="假装离去"
                desc="假装离开，暗中埋伏偷袭"
                color="moon"
                onClick={() => onAction("ambush")}
              />
            </>
          ) : (
            // 被动方选项
            <>
              <ActionButton
                icon={<Swords className="h-4 w-4" />}
                label="迎战"
                desc="正面应战，不退半步"
                color="cinnabar"
                onClick={() => onAction("attack")}
              />
              <ActionButton
                icon={<HandCoins className="h-4 w-4" />}
                label="交出物品"
                desc="交出战利品求全（可暗布法阵！）"
                color="gold"
                onClick={() => onAction("demand")}
              />
              <ActionButton
                icon={<Footprints className="h-4 w-4" />}
                label="逃离"
                desc="转身遁走（可能被追击）"
                color="moon"
                onClick={() => onAction("flee")}
              />
              <ActionButton
                icon={<Bomb className="h-4 w-4" />}
                label="反向埋伏"
                desc="假意交物，引爆符箓陷阱"
                color="cinnabar"
                onClick={() => onAction("ambush")}
              />
            </>
          )}
        </div>
      </motion.div>
    </AnimatePresence>
  );
}

function FormationSelect({
  formations,
  selected,
  onSelect,
  onConfirm,
  onCancel,
}: {
  formations: FormationConfig[];
  selected: FormationConfig | null;
  onSelect: (f: FormationConfig | null) => void;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <div className="mb-4 flex items-center gap-2">
        <Shield className="h-5 w-5 text-jade-300" />
        <h3 className="font-brush text-xl text-jade-200">暗布法阵</h3>
      </div>
      <p className="mb-4 font-serif text-xs text-moon-300">
        交出物品之际，你暗中布下法阵。若对方背信出手，将踏入阵中！<br />
        <span className="text-cinnabar-300">注意：若对方神识高过你，有概率识破你的法阵。</span>
      </p>
      <div className="space-y-2 mb-4">
        <button
          onClick={() => onSelect(null)}
          className={cn(
            "w-full rounded-md border p-3 text-left transition-all",
            selected === null
              ? "border-jade-500/60 bg-jade-900/30"
              : "border-ink-700/40 bg-ink-950/40"
          )}
        >
          <span className="font-serif text-sm text-moon-100">不布法阵</span>
          <p className="font-serif text-xs text-moon-400">保留材料，但被背信则吃亏</p>
        </button>
        {formations.map((f) => (
          <button
            key={f.id}
            onClick={() => onSelect(f)}
            className={cn(
              "w-full rounded-md border p-3 text-left transition-all",
              selected?.id === f.id
                ? "border-jade-500/60 bg-jade-900/30"
                : "border-ink-700/40 bg-ink-950/40"
            )}
          >
            <div className="flex items-center justify-between">
              <span className="font-serif text-sm text-moon-100">{f.name}</span>
              <span className="rounded bg-gold-900/30 px-1.5 py-0.5 font-num text-xs text-gold-200">
                阵法{f.level}级
              </span>
            </div>
            <p className="mt-0.5 font-serif text-xs text-moon-300">{f.effect.description}</p>
          </button>
        ))}
      </div>
      <div className="flex gap-2">
        <button onClick={onCancel} className="ghost-btn flex-1 justify-center">
          返回
        </button>
        <button onClick={onConfirm} className="jade-btn flex-1 justify-center">
          确认交物{selected ? `（布${selected.name}）` : ""}
        </button>
      </div>
    </motion.div>
  );
}

function ResolvedPhase({
  lastResultText,
  formationTriggered,
  formationDetected,
  ghostBetrayed,
  onExit,
}: {
  lastResultText: string;
  formationTriggered: boolean;
  formationDetected: boolean;
  ghostBetrayed: boolean;
  onExit: () => void;
}) {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center">
      {ghostBetrayed ? (
        <AlertTriangle className="mx-auto mb-3 h-10 w-10 text-cinnabar-300" />
      ) : (
        <CheckCircle2 className="mx-auto mb-3 h-10 w-10 text-jade-300" />
      )}
      <p className="mb-4 font-serif text-sm text-moon-100 leading-relaxed">
        {lastResultText}
      </p>
      {formationTriggered && (
        <div className="mb-4 rounded-md border border-jade-700/40 bg-jade-900/20 p-3">
          <p className="font-serif text-xs text-jade-200">
            ✓ 法阵成功触发！对方陷入阵中。
          </p>
        </div>
      )}
      {formationDetected && (
        <div className="mb-4 rounded-md border border-cinnabar-700/40 bg-cinnabar-900/20 p-3">
          <p className="font-serif text-xs text-cinnabar-200">
            ✗ 法阵被识破！
          </p>
        </div>
      )}
      {ghostBetrayed && (
        <div className="mb-4 rounded-md border border-cinnabar-700/40 bg-cinnabar-900/20 p-3">
          <p className="font-serif text-xs text-cinnabar-200">
            对方背信出手！
          </p>
        </div>
      )}
      <button onClick={onExit} className="jade-btn w-full justify-center">
        继续探索
      </button>
    </motion.div>
  );
}

function InfoRow({ label, value, shown, hidden }: { label: string; value: string; shown?: boolean; hidden?: boolean }) {
  return (
    <div className="flex justify-between rounded border border-ink-700/40 bg-ink-950/40 px-2.5 py-1.5">
      <span className="text-moon-400">{label}</span>
      {hidden ? (
        <span className="text-moon-500">？</span>
      ) : (
        <span className={cn("font-num", shown ? "text-moon-100" : "text-moon-400")}>{value}</span>
      )}
    </div>
  );
}

function ActionButton({
  icon,
  label,
  desc,
  color,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  desc: string;
  color: "cinnabar" | "gold" | "moon";
  onClick: () => void;
}) {
  const colorClass = {
    cinnabar: "border-cinnabar-700/40 hover:border-cinnabar-500/60 hover:bg-cinnabar-900/20 text-cinnabar-200",
    gold: "border-gold-700/40 hover:border-gold-500/60 hover:bg-gold-900/20 text-gold-200",
    moon: "border-moon-500/30 hover:border-moon-300/50 hover:bg-ink-700/40 text-moon-100",
  }[color];
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex w-full items-center gap-3 rounded-md border bg-ink-950/40 p-3 text-left transition-all",
        colorClass
      )}
    >
      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-ink-800/60">
        {icon}
      </div>
      <div className="flex-1">
        <div className="font-serif text-sm">{label}</div>
        <div className="font-serif text-xs text-moon-400">{desc}</div>
      </div>
    </button>
  );
}
