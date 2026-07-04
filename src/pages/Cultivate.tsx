import { Sparkles, BookOpen, Check } from "lucide-react";
import { PageHeader } from "@/components/common/Layout";
import { ProgressBar } from "@/components/common/ProgressBar";
import { useGameStore } from "@/store/gameStore";
import { useToast } from "@/components/common/Toast";
import { REALMS, getRealmDisplay, canBreakthrough, getBreakthroughTarget, isAtVersionCap } from "@/data/realms";
import { SPIRIT_ROOT_MAP } from "@/data/spiritRoots";
import { METHODS, METHOD_MAP, GRADE_NAMES, GRADE_CLASSES } from "@/data/methods";
import { PILL_MAP } from "@/data/pills";
import { calculateBreakthroughRate } from "@/engine/cultivation";
import { calculateCultivationRate } from "@/engine/time";
import { formatNumber, formatYears } from "@/utils/format";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

export function CultivatePage() {
  const player = useGameStore((s) => s.player);
  const cultivation = useGameStore((s) => s.cultivation);
  const cave = useGameStore((s) => s.cave);
  const inventory = useGameStore((s) => s.inventory);
  const breakthrough = useGameStore((s) => s.breakthrough);
  const learnMethod = useGameStore((s) => s.learnMethod);
  const toast = useToast();

  if (!player) return null;

  const realm = REALMS[player.tierIndex];
  const display = getRealmDisplay(player.tierIndex, player.stage);
  const root = SPIRIT_ROOT_MAP[player.spiritRoot];
  const canBreak = canBreakthrough(player.tierIndex, player.stage);
  const atCap = isAtVersionCap(player.tierIndex, player.stage);
  const target = getBreakthroughTarget(player.tierIndex, player.stage);
  const cultRate = calculateCultivationRate(player, cultivation, cave);
  const calcNoPill = calculateBreakthroughRate(player, cultivation, false);
  const calcPill = calculateBreakthroughRate(player, cultivation, true);
  const recommendedPill = realm.breakthrough.pillId ? PILL_MAP[realm.breakthrough.pillId] : null;
  const havePill = recommendedPill ? inventory.items[recommendedPill.id] ?? 0 : 0;

  const handleBreak = (usePillFlag: boolean) => {
    if (!canBreak) {
      toast.warning(atCap ? "已达版本上限" : "无法突破");
      return;
    }
    if (player.cultivation < realm.breakthrough.cultivationNeeded) {
      toast.warning(`修为不足，需${formatNumber(realm.breakthrough.cultivationNeeded)}`);
      return;
    }
    const result = breakthrough(usePillFlag);
    if (result.success) toast.success(result.message);
    else toast.warning(result.message);
  };

  const learnableMethods = METHODS.filter(
    (m) => player.tierIndex >= (m.learnRealm ?? 0)
  );

  return (
    <div>
      <PageHeader
        title="修炼"
        subtitle={`${display.full} · 每日修为+${cultRate}`}
        icon={<Sparkles className="h-6 w-6" />}
      />

      {/* 突破面板 */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="scroll-card mb-4 p-5"
      >
        <h3 className="font-brush text-lg text-gold-200 mb-3">境界突破</h3>
        <ProgressBar
          value={player.cultivation}
          max={realm.breakthrough.cultivationNeeded}
          label="修为进度"
          color="jade"
        />
        <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
          <Info label="当前境界" value={display.full} />
          <Info label="突破目标" value={target ? getRealmDisplay(target.tierIndex, target.stage).full : "—"} />
          <Info label="寿元" value={`${formatYears(player.lifespanYears)} / ${player.lifespanMax}年`} />
          <Info label="灵根" value={`${root.name}（${root.cultSpeedMultiplier}×）`} />
        </div>

        {canBreak ? (
          <div className="mt-4 space-y-2">
            <div className="flex gap-2">
              <button
                onClick={() => handleBreak(false)}
                disabled={player.cultivation < realm.breakthrough.cultivationNeeded}
                className="seal-btn flex-1 justify-center"
              >
                突破（{Math.floor(calcNoPill.rate * 100)}%）
              </button>
              {calcPill.pillId && havePill > 0 && (
                <button
                  onClick={() => handleBreak(true)}
                  disabled={player.cultivation < realm.breakthrough.cultivationNeeded}
                  className="jade-btn flex-1 justify-center"
                >
                  服丹突破（{Math.floor(calcPill.rate * 100)}%）
                </button>
              )}
            </div>
            <p className="text-center font-serif text-xs text-moon-400">
              {recommendedPill
                ? `推荐丹药：${recommendedPill.name}（背包${havePill}枚），突破+${realm.breakthrough.pillEffect * 100}%`
                : "此境界突破无需丹药"}
              <br />
              消耗灵石：{calcNoPill.costStones}枚{player.tierIndex >= 1 ? "高阶" : "低阶"}
            </p>
          </div>
        ) : (
          <div className="mt-4 rounded-md border border-gold-700/40 bg-gold-900/20 px-4 py-3 text-center font-serif text-sm text-gold-200">
            {atCap ? "已达版本上限（元婴后期），飞升之路待开辟" : "境界圆满，无可突破"}
          </div>
        )}
      </motion.div>

      {/* 功法修习 */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="scroll-card p-5"
      >
        <h3 className="font-brush text-lg text-jade-200 mb-1 flex items-center gap-2">
          <BookOpen className="h-4 w-4" />
          功法修习
        </h3>
        <p className="mb-4 font-serif text-xs text-moon-400">
          品阶：白=低阶，绿=中阶，蓝=高阶，紫=顶阶
        </p>

        {/* 已修功法 */}
        <div className="mb-4">
          <div className="mb-2 font-serif text-xs text-moon-300">已修功法</div>
          <div className="space-y-1.5">
            {cultivation.mainMethod && (
              <MethodRow id={cultivation.mainMethod} learned />
            )}
            {cultivation.subMethods.map((id) => (
              <MethodRow key={id} id={id} learned />
            ))}
            {cultivation.secretArts.map((id) => (
              <MethodRow key={id} id={id} learned />
            ))}
            {!cultivation.mainMethod && (
              <p className="font-serif text-xs text-moon-500">尚未修习任何功法</p>
            )}
          </div>
        </div>

        <div className="ink-divider mb-4" />

        {/* 可学功法 */}
        <div className="mb-2 font-serif text-xs text-moon-300">可习功法</div>
        <div className="space-y-1.5">
          {learnableMethods
            .filter((m) => {
              if (m.type === "main") return m.id !== cultivation.mainMethod;
              if (m.type === "sub") return !cultivation.subMethods.includes(m.id);
              if (m.type === "secret") return !cultivation.secretArts.includes(m.id);
              return true;
            })
            .map((m) => {
              const learned =
                m.id === cultivation.mainMethod ||
                cultivation.subMethods.includes(m.id) ||
                cultivation.secretArts.includes(m.id);
              const canAfford = player.lowStones >= m.price;
              return (
                <div
                  key={m.id}
                  className="flex items-center gap-3 rounded-md border border-ink-700/40 bg-ink-950/40 px-3 py-2"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span
                        className={cn(
                          "rounded border px-1.5 py-0.5 text-xs",
                          GRADE_CLASSES[m.grade]
                        )}
                      >
                        {GRADE_NAMES[m.grade]}
                      </span>
                      <span className="font-serif text-sm text-moon-100">
                        {m.name}
                      </span>
                      <span className="font-serif text-xs text-moon-400">
                        {m.type === "main" ? "主修" : m.type === "sub" ? "辅修" : m.type === "secret" ? "秘术" : m.type === "body" ? "炼体" : "神识"}
                      </span>
                    </div>
                    <p className="mt-0.5 font-serif text-xs text-moon-400">{m.description}</p>
                  </div>
                  {learned ? (
                    <span className="text-xs text-jade-300">已修习</span>
                  ) : (
                    <button
                      onClick={() => {
                        if (learnMethod(m.id)) toast.success(`习得${m.name}`);
                        else toast.warning(player.lowStones < m.price ? "灵石不足" : "境界不足");
                      }}
                      disabled={!canAfford}
                      className="ghost-btn text-xs"
                    >
                      习得 · {formatNumber(m.price)}
                    </button>
                  )}
                </div>
              );
            })}
        </div>
      </motion.div>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between rounded border border-ink-700/40 bg-ink-950/40 px-2.5 py-1.5">
      <span className="text-moon-400">{label}</span>
      <span className="font-num text-moon-100">{value}</span>
    </div>
  );
}

function MethodRow({ id, learned }: { id: string; learned?: boolean }) {
  const method = METHOD_MAP[id];
  if (!method) return null;
  return (
    <div className="flex items-center gap-2 rounded-md border border-ink-700/40 bg-ink-950/40 px-3 py-1.5">
      <span className={cn("rounded border px-1.5 py-0.5 text-xs", GRADE_CLASSES[method.grade])}>
        {GRADE_NAMES[method.grade]}
      </span>
      <span className="font-serif text-sm text-moon-100">{method.name}</span>
      <span className="font-serif text-xs text-moon-400">{method.description}</span>
      {learned && <Check className="ml-auto h-3.5 w-3.5 text-jade-300" />}
    </div>
  );
}
