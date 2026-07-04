import { ScrollText, Swords, Sparkles, FlaskConical, ShoppingCart, Heart, Star, Zap } from "lucide-react";
import { PageHeader } from "@/components/common/Layout";
import { useGameStore } from "@/store/gameStore";
import { formatGameDay } from "@/utils/format";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";

const TYPE_CONFIG: Record<string, { label: string; icon: typeof Sparkles; color: string }> = {
  breakthrough: { label: "突破", icon: Sparkles, color: "text-gold-300" },
  cultivation: { label: "修炼", icon: Sparkles, color: "text-jade-300" },
  pvp: { label: "遭遇", icon: Swords, color: "text-cinnabar-300" },
  battle: { label: "战斗", icon: Swords, color: "text-cinnabar-300" },
  explore: { label: "探索", icon: ScrollText, color: "text-jade-300" },
  alchemy: { label: "炼丹", icon: FlaskConical, color: "text-jade-300" },
  market: { label: "坊市", icon: ShoppingCart, color: "text-moon-200" },
  death: { label: "陨落", icon: Heart, color: "text-cinnabar-300" },
  lifespan: { label: "寿元", icon: Heart, color: "text-gold-300" },
  system: { label: "系统", icon: Zap, color: "text-moon-200" },
  fortune: { label: "奇遇", icon: Star, color: "text-gold-300" },
};

export function LogPage() {
  const log = useGameStore((s) => s.log);

  return (
    <div>
      <PageHeader
        title="修仙录"
        subtitle={`共${log.length}条记录 · 倒序时间`}
        icon={<ScrollText className="h-6 w-6" />}
      />

      <div className="relative">
        {/* 时间轴竖线 */}
        <div className="absolute left-3 top-0 bottom-0 w-px bg-gradient-to-b from-jade-700/40 via-jade-900/40 to-transparent" />

        <AnimatePresence initial={false}>
          {log.length === 0 && (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="py-12 text-center font-serif text-sm text-moon-400"
            >
              尚无修仙记录
            </motion.p>
          )}
          {log.map((entry, idx) => {
            const cfg = TYPE_CONFIG[entry.type] ?? TYPE_CONFIG.system;
            const Icon = cfg.icon;
            return (
              <motion.div
                key={entry.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: Math.min(idx * 0.02, 0.3) }}
                className="relative mb-4 pl-10"
              >
                <div
                  className={cn(
                    "absolute left-0 top-1 flex h-6 w-6 items-center justify-center rounded-full border bg-ink-900",
                    cfg.color.replace("text-", "border-").replace("-300", "-700/60")
                  )}
                >
                  <Icon className={cn("h-3 w-3", cfg.color)} />
                </div>
                <div className="scroll-card p-3">
                  <div className="mb-1 flex items-center justify-between">
                    <span className={cn("font-serif text-sm font-medium", cfg.color)}>
                      {entry.title}
                    </span>
                    <span className="font-num text-xs text-moon-500">
                      {formatGameDay(entry.day)}
                    </span>
                  </div>
                  <p className="font-serif text-xs text-moon-300">
                    {entry.description}
                  </p>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
}
