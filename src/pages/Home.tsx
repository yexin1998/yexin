import { Home as HomeIcon, Sparkles, Mountain, FlaskConical, Shield, Boxes, TrendingUp, Clock } from "lucide-react";
import { PageHeader } from "@/components/common/Layout";
import { ProgressBar } from "@/components/common/ProgressBar";
import { useGameStore } from "@/store/gameStore";
import { useToast } from "@/components/common/Toast";
import { REALMS, getRealmDisplay, isAtVersionCap, canBreakthrough, getBreakthroughTarget } from "@/data/realms";
import { SPIRIT_ROOT_MAP } from "@/data/spiritRoots";
import { PHYSIQUES, NORMAL_PHYSIQUE } from "@/data/physiques";
import { PILL_MAP } from "@/data/pills";
import { calculateCultivationRate } from "@/engine/time";
import { calculateBreakthroughRate } from "@/engine/cultivation";
import { formatNumber, formatYears, formatGameDay } from "@/utils/format";
import { cn } from "@/lib/utils";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";

export function HomePage() {
  const navigate = useNavigate();
  const player = useGameStore((s) => s.player);
  const cultivation = useGameStore((s) => s.cultivation);
  const cave = useGameStore((s) => s.cave);
  const skills = useGameStore((s) => s.skills);
  const inventory = useGameStore((s) => s.inventory);
  const isDead = useGameStore((s) => s.isDead);
  const breakthrough = useGameStore((s) => s.breakthrough);
  const upgradeCave = useGameStore((s) => s.upgradeCave);
  const usePill = useGameStore((s) => s.usePill);
  const toast = useToast();

  if (!player) return null;

  if (isDead) {
    return (
      <div className="scroll-card p-8 text-center">
        <h2 className="font-brush text-3xl text-cinnabar-300 text-glow-cinnabar mb-4">
          寿元已尽
        </h2>
        <p className="font-serif text-moon-200 mb-6">
          {player.name}于{formatYears(player.lifespanMax)}寿元耗尽，溘然陨落。<br />
          修仙之路，一步错步步错。
        </p>
        <button
          onClick={() => {
            if (confirm("确认重开一局？当前存档将被清除。")) {
              useGameStore.getState().resetGame();
              window.location.href = "/";
            }
          }}
          className="seal-btn"
        >
          转世重修
        </button>
      </div>
    );
  }

  const realm = REALMS[player.tierIndex];
  const display = getRealmDisplay(player.tierIndex, player.stage);
  const root = SPIRIT_ROOT_MAP[player.spiritRoot];
  const physique = player.physique
    ? PHYSIQUES.find((p) => p.id === player.physique)
    : null;
  const physName = physique ? physique.name : NORMAL_PHYSIQUE.name;

  const cultRate = calculateCultivationRate(player, cultivation, cave);
  const target = getBreakthroughTarget(player.tierIndex, player.stage);
  const canBreak = canBreakthrough(player.tierIndex, player.stage);
  const atCap = isAtVersionCap(player.tierIndex, player.stage);
  const breakthroughCalc = calculateBreakthroughRate(player, cultivation, false);
  const breakthroughCalcPill = calculateBreakthroughRate(player, cultivation, true);

  const lifespanPct = (player.lifespanYears / player.lifespanMax) * 100;
  const cultPct = (player.cultivation / realm.breakthrough.cultivationNeeded) * 100;

  const facilityList: { key: keyof typeof cave; name: string; icon: typeof Mountain; desc: string }[] = [
    { key: "spiritVein", name: "灵脉", icon: Mountain, desc: "提升修为产出，每级+10%" },
    { key: "gatherArray", name: "聚灵阵", icon: Sparkles, desc: "加速修炼，每级+15%" },
    { key: "alchemyRoom", name: "丹房", icon: FlaskConical, desc: "提升炼丹成功率" },
    { key: "storage", name: "库房", icon: Boxes, desc: "扩大资源存储" },
    { key: "defenseArray", name: "防御阵法", icon: Shield, desc: "洞府防御，降低被遭遇率" },
  ];

  const handleBreakthrough = (usePillFlag: boolean) => {
    if (!canBreak) {
      if (atCap) toast.warning("已达版本上限（元婴后期），飞升之路待开辟");
      else toast.warning("境界未到，无法突破");
      return;
    }
    if (player.cultivation < realm.breakthrough.cultivationNeeded) {
      toast.warning(`修为不足，需${realm.breakthrough.cultivationNeeded}修为`);
      return;
    }
    const result = breakthrough(usePillFlag);
    if (result.success) {
      toast.success(result.message);
    } else {
      toast.warning(result.message);
    }
  };

  return (
    <div>
      <PageHeader
        title="洞府"
        subtitle={`${display.realmName} ${display.stageName} · 灵气${realm.tierIndex === 0 ? "稀薄" : realm.tierIndex === 1 ? "渐浓" : "充沛"}`}
        icon={<HomeIcon className="h-6 w-6" />}
      />

      {/* 寿元沙漏 - 核心压力展示 */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="scroll-card mb-4 overflow-hidden p-5"
      >
        <div className="mb-2 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className={cn("h-4 w-4", lifespanPct > 50 ? "text-jade-300" : lifespanPct > 20 ? "text-gold-300" : "text-cinnabar-300 animate-pulseGlow")} />
            <span className="font-serif text-sm text-moon-200">寿元</span>
          </div>
          <span className={cn("font-num text-xl", lifespanPct > 50 ? "text-jade-200" : lifespanPct > 20 ? "text-gold-200" : "text-cinnabar-300")}>
            {formatYears(player.lifespanYears)}
            <span className="text-xs text-moon-400"> / {player.lifespanMax}年</span>
          </span>
        </div>
        <ProgressBar
          value={player.lifespanYears}
          max={player.lifespanMax}
          color={lifespanPct > 50 ? "jade" : lifespanPct > 20 ? "gold" : "cinnabar"}
          showText={false}
        />
        <p className="mt-2 font-serif text-xs text-moon-400">
          {lifespanPct > 50 ? "岁月尚长，可徐图之" : lifespanPct > 20 ? "寿元渐紧，当思突破" : "大限将至！速寻突破或服增寿丹"}
        </p>
      </motion.div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {/* 修炼面板 */}
        <motion.div
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.1 }}
          className="scroll-card p-5"
        >
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-brush text-lg text-jade-200">修为</h3>
            <span className="rounded border border-jade-700/40 bg-jade-900/30 px-2 py-0.5 font-serif text-xs text-jade-200">
              {display.full}
            </span>
          </div>
          <ProgressBar
            value={player.cultivation}
            max={realm.breakthrough.cultivationNeeded}
            label="修为进度"
            color="jade"
          />
          <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
            <MiniStat label="每日修为" value={`+${cultRate}`} />
            <MiniStat label="突破所需" value={formatNumber(realm.breakthrough.cultivationNeeded)} />
            <MiniStat label="灵根" value={root.name} />
            <MiniStat label="体质" value={physName} />
          </div>
          <div className="mt-4 flex gap-2">
            <button
              onClick={() => navigate("/cultivate")}
              className="ghost-btn flex-1 justify-center"
            >
              <Sparkles className="h-4 w-4" />
              修炼
            </button>
            {canBreak && (
              <>
                <button
                  onClick={() => handleBreakthrough(false)}
                  disabled={player.cultivation < realm.breakthrough.cultivationNeeded}
                  className="seal-btn flex-1 justify-center"
                >
                  突破
                </button>
                {breakthroughCalcPill.pillId && (inventory.items[breakthroughCalcPill.pillId] ?? 0) > 0 && (
                  <button
                    onClick={() => handleBreakthrough(true)}
                    disabled={player.cultivation < realm.breakthrough.cultivationNeeded}
                    className="jade-btn flex-1 justify-center text-xs"
                  >
                    服丹突破
                  </button>
                )}
              </>
            )}
            {atCap && (
              <div className="flex-1 rounded-md border border-gold-700/40 bg-gold-900/20 px-3 py-2 text-center font-serif text-xs text-gold-300">
                已达版本上限
              </div>
            )}
          </div>
          {canBreak && (
            <p className="mt-2 text-center font-serif text-xs text-moon-400">
              突破成功率：{Math.floor(breakthroughCalc.rate * 100)}%
              {breakthroughCalcPill.pillId ? ` / 服丹${Math.floor(breakthroughCalcPill.rate * 100)}%` : ""}
              {target ? ` → ${getRealmDisplay(target.tierIndex, target.stage).full}` : ""}
            </p>
          )}
        </motion.div>

        {/* 资源面板 */}
        <motion.div
          initial={{ opacity: 0, x: 10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.15 }}
          className="scroll-card p-5"
        >
          <h3 className="font-brush text-lg text-gold-200 mb-3">藏珍</h3>
          <div className="space-y-2">
            <ResourceRow label="低阶灵石" count={player.lowStones} color="moon" />
            <ResourceRow label="中阶灵石" count={player.midStones} color="jade" />
            <ResourceRow label="高阶灵石" count={player.highStones} color="gold" />
            <ResourceRow label="极品灵石" count={player.topStones} color="gold" />
          </div>
          <div className="ink-divider my-3" />
          <div className="grid grid-cols-2 gap-2 text-xs">
            <MiniStat label="气血" value={`${Math.floor(player.hp)}/${player.maxHp}`} />
            <MiniStat label="法力" value={`${Math.floor(player.mp)}/${player.maxMp}`} />
            <MiniStat label="声望" value={player.reputation.toString()} />
            <MiniStat label="游戏时日" value={formatGameDay(player.gameDay)} />
          </div>
        </motion.div>
      </div>

      {/* 洞府设施 */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="scroll-card mt-4 p-5"
      >
        <h3 className="font-brush text-lg text-jade-200 mb-4 flex items-center gap-2">
          <TrendingUp className="h-4 w-4" />
          洞府设施
        </h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {facilityList.map((f) => {
            const level = cave[f.key];
            const cost = Math.floor(100 * Math.pow(2, level));
            const Icon = f.icon;
            const canUpgrade = player.lowStones >= cost;
            return (
              <div
                key={f.key}
                className="rounded-md border border-ink-700/50 bg-ink-950/40 p-3"
              >
                <div className="mb-1 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Icon className="h-4 w-4 text-jade-300" />
                    <span className="font-serif text-sm text-moon-100">{f.name}</span>
                  </div>
                  <span className="rounded bg-ink-700/60 px-1.5 py-0.5 font-num text-xs text-gold-200">
                    Lv.{level}
                  </span>
                </div>
                <p className="mb-2 font-serif text-xs text-moon-400">{f.desc}</p>
                <button
                  onClick={() => {
                    if (upgradeCave(f.key)) {
                      toast.success(`${f.name}升级成功`);
                    } else {
                      toast.warning("灵石不足");
                    }
                  }}
                  disabled={!canUpgrade}
                  className="ghost-btn w-full justify-center text-xs"
                >
                  升级 · {cost}灵石
                </button>
              </div>
            );
          })}
        </div>
      </motion.div>

      {/* 快捷丹药 */}
      {Object.keys(inventory.items).length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          className="scroll-card mt-4 p-5"
        >
          <h3 className="font-brush text-lg text-cinnabar-200 mb-3">丹药速服</h3>
          <div className="flex flex-wrap gap-2">
            {Object.entries(inventory.items).map(([id, count]) => {
              if (!id.startsWith("pill_")) return null;
              const pill = PILL_MAP[id];
              if (!pill) return null;
              return (
                <button
                  key={id}
                  onClick={() => {
                    if (usePill(id)) toast.success(`服下${pill.name}`);
                    else toast.warning("服用失败");
                  }}
                  className="ghost-btn text-xs"
                  title={pill.description}
                >
                  {pill.name} ×{count}
                </button>
              );
            })}
          </div>
        </motion.div>
      )}
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between rounded border border-ink-700/40 bg-ink-950/40 px-2.5 py-1.5">
      <span className="text-moon-400">{label}</span>
      <span className="font-num text-moon-100">{value}</span>
    </div>
  );
}

function ResourceRow({
  label,
  count,
  color,
}: {
  label: string;
  count: number;
  color: "moon" | "jade" | "gold";
}) {
  const colorClass = {
    moon: "text-moon-200",
    jade: "text-jade-200",
    gold: "text-gold-200",
  }[color];
  return (
    <div className="flex items-center justify-between">
      <span className="font-serif text-sm text-moon-300">{label}</span>
      <span className={cn("font-num text-base", colorClass)}>
        {formatNumber(count)}
      </span>
    </div>
  );
}
