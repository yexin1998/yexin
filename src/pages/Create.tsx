import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, Dices, Star, AlertTriangle } from "lucide-react";
import { useGameStore } from "@/store/gameStore";
import { useToast } from "@/components/common/Toast";
import { rollSpiritRoot } from "@/data/spiritRoots";
import { rollPhysique, PHYSIQUES, NORMAL_PHYSIQUE } from "@/data/physiques";
import type { SpiritRootConfig, PhysiqueConfig } from "@/types";
import { cn } from "@/lib/utils";

const RARITY_LABELS: Record<string, { label: string; class: string }> = {
  common: { label: "寻常", class: "grade-white" },
  uncommon: { label: "不凡", class: "grade-green" },
  rare: { label: "稀世", class: "grade-blue" },
  legendary: { label: "传说", class: "grade-purple" },
};

const DIFFICULTY_LABELS: Record<string, string> = {
  easy: "道途坦荡（简单）",
  normal: "中庸之资（普通）",
  hard: "凡流苦修（困难）",
};

export function CreatePage() {
  const navigate = useNavigate();
  const createCharacter = useGameStore((s) => s.createCharacter);
  const toast = useToast();

  const [phase, setPhase] = useState<"name" | "roll" | "result">("name");
  const [name, setName] = useState("");
  const [spiritRoot, setSpiritRoot] = useState<SpiritRootConfig | null>(null);
  const [physique, setPhysique] = useState<PhysiqueConfig | null>(null);
  const [rolling, setRolling] = useState(false);

  const handleRoll = () => {
    setRolling(true);
    setTimeout(() => {
      const root = rollSpiritRoot();
      const phy = rollPhysique();
      setSpiritRoot(root);
      setPhysique(phy);
      setRolling(false);
      setPhase("result");
      if (root.type === "wuling") {
        toast.warning("天意弄人，你竟是无灵根之凡人……");
      } else if (root.type === "tianling" || root.type === "bianyi") {
        toast.success(`天纵之资！${root.name}！`);
      }
      if (phy) {
        toast.info(`体质觉醒：${phy.name}`);
      }
    }, 1500);
  };

  const handleStart = () => {
    if (!name.trim()) {
      toast.warning("请先取一个道号");
      return;
    }
    if (!spiritRoot) {
      toast.warning("请先测灵根");
      return;
    }
    if (spiritRoot.type === "wuling") {
      toast.error("无灵根之身，无法踏上修仙之路。");
      return;
    }
    createCharacter(name.trim(), spiritRoot.type, physique?.id ?? null);
    toast.success("踏入修仙之路！");
    navigate("/home");
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-2xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="text-center mb-8"
        >
          <h1 className="font-brush text-6xl text-moon-50 text-glow-gold mb-2">
            苍冥录
          </h1>
          <p className="font-serif text-moon-300 text-sm tracking-widest">
            凡人流修仙录 · 一念成仙，一念陨落
          </p>
          <div className="ink-divider mt-4 mx-auto w-32" />
        </motion.div>

        <AnimatePresence mode="wait">
          {phase === "name" && (
            <motion.div
              key="name"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="scroll-card p-8"
            >
              <h2 className="font-brush text-2xl text-jade-200 mb-4 text-center">
                道号
              </h2>
              <p className="font-serif text-sm text-moon-300 text-center mb-6">
                山村小子踏入修仙界，先取一名。
              </p>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={12}
                placeholder="请输入道号（最多12字）"
                className="w-full rounded-md border border-jade-900/50 bg-ink-950/60 px-4 py-3 text-center font-serif text-lg text-moon-50 placeholder:text-moon-500 focus:border-jade-500 focus:outline-none focus:ring-1 focus:ring-jade-500/50"
              />
              <div className="mt-6 flex justify-center gap-3">
                <button
                  onClick={() => setPhase("roll")}
                  disabled={!name.trim()}
                  className="jade-btn"
                >
                  <Sparkles className="h-4 w-4" />
                  测灵根
                </button>
              </div>
            </motion.div>
          )}

          {phase === "roll" && (
            <motion.div
              key="roll"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="scroll-card p-8 text-center"
            >
              <h2 className="font-brush text-2xl text-jade-200 mb-4">
                灵根测试
              </h2>
              <p className="font-serif text-sm text-moon-300 mb-6">
                灵根乃修仙根基，决定道途难易。<br />
                天灵根万里挑一，伪灵根处处瓶颈。<br />
                <span className="text-cinnabar-300">测出何根，皆是天命。</span>
              </p>
              <motion.div
                animate={rolling ? { rotate: 360 } : {}}
                transition={{ duration: 1.5, ease: "easeInOut" }}
                className="mx-auto mb-6 flex h-24 w-24 items-center justify-center rounded-full border-2 border-jade-500/50 bg-jade-900/20"
              >
                <Dices className="h-12 w-12 text-jade-300" />
              </motion.div>
              {rolling ? (
                <p className="font-serif text-jade-200 animate-pulseGlow">
                  灵气流转，根骨显形中……
                </p>
              ) : (
                <button onClick={handleRoll} className="seal-btn">
                  <Dices className="h-4 w-4" />
                  测灵根
                </button>
              )}
            </motion.div>
          )}

          {phase === "result" && spiritRoot && (
            <motion.div
              key="result"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="scroll-card p-8"
            >
              <h2 className="font-brush text-2xl text-center text-jade-200 mb-6">
                天命已定
              </h2>

              {/* 灵根 */}
              <div
                className={cn(
                  "mb-4 rounded-lg border-2 p-5",
                  RARITY_LABELS[spiritRoot.rarity].class,
                  "bg-ink-950/40"
                )}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-brush text-2xl text-moon-50">
                    {spiritRoot.name}
                  </span>
                  <span
                    className={cn(
                      "rounded border px-2 py-0.5 text-xs",
                      RARITY_LABELS[spiritRoot.rarity].class
                    )}
                  >
                    {RARITY_LABELS[spiritRoot.rarity].label}
                  </span>
                </div>
                <p className="font-serif text-sm text-moon-200 mb-3">
                  {spiritRoot.description}
                </p>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <Stat label="修炼速度" value={`×${spiritRoot.cultSpeedMultiplier.toFixed(1)}`} />
                  <Stat label="突破加成" value={`+${(spiritRoot.breakthroughBonus * 100).toFixed(0)}%`} />
                  <Stat label="结丹前瓶颈" value={spiritRoot.bottleneckFree ? "无" : "有"} />
                  <Stat label="道途难易" value={DIFFICULTY_LABELS[spiritRoot.difficulty]} />
                </div>
              </div>

              {/* 体质 */}
              <div className="mb-4 rounded-lg border border-gold-700/40 bg-gold-900/10 p-5">
                <div className="flex items-center gap-2 mb-2">
                  <Star className="h-4 w-4 text-gold-300" />
                  <span className="font-brush text-lg text-gold-200">
                    {physique ? physique.name : NORMAL_PHYSIQUE.name}
                  </span>
                  {physique && (
                    <span className="rounded border border-gold-500/40 px-2 py-0.5 text-xs text-gold-300">
                      隐藏觉醒
                    </span>
                  )}
                </div>
                <p className="font-serif text-sm text-moon-200">
                  {physique ? physique.description : NORMAL_PHYSIQUE.description}
                </p>
              </div>

              {/* 无灵根警告 */}
              {spiritRoot.type === "wuling" && (
                <div className="mb-4 flex items-center gap-2 rounded-md border border-cinnabar-700/50 bg-cinnabar-900/20 p-3">
                  <AlertTriangle className="h-4 w-4 text-cinnabar-300" />
                  <span className="font-serif text-sm text-cinnabar-200">
                    无灵根之身，无法修炼。重测或以此凡人结局。
                  </span>
                </div>
              )}

              <div className="flex gap-3">
                <button
                  onClick={() => setPhase("roll")}
                  className="ghost-btn flex-1 justify-center"
                >
                  <Dices className="h-4 w-4" />
                  重测
                </button>
                <button
                  onClick={handleStart}
                  disabled={spiritRoot.type === "wuling"}
                  className="seal-btn flex-1 justify-center"
                >
                  <Sparkles className="h-4 w-4" />
                  踏入修仙
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <p className="mt-8 text-center font-serif text-xs text-moon-500">
          一切皆为天命 · 谨慎隐忍者方能飞升
        </p>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between rounded border border-ink-700/40 bg-ink-950/40 px-3 py-1.5">
      <span className="text-moon-400">{label}</span>
      <span className="font-num text-moon-100">{value}</span>
    </div>
  );
}
