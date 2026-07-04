import { useState } from "react";
import { FlaskConical, Hammer, PenTool, Grid3x3 } from "lucide-react";
import { PageHeader } from "@/components/common/Layout";
import { useGameStore } from "@/store/gameStore";
import { useToast } from "@/components/common/Toast";
import { PILLS } from "@/data/pills";
import { ITEMS } from "@/data/items";
import { FORMATIONS } from "@/data/formations";
import { GRADE_NAMES, GRADE_CLASSES } from "@/data/methods";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";

type Tab = "alchemy" | "forge" | "talisman" | "array";

const TABS: { key: Tab; label: string; icon: typeof FlaskConical }[] = [
  { key: "alchemy", label: "炼丹", icon: FlaskConical },
  { key: "forge", label: "炼器", icon: Hammer },
  { key: "talisman", label: "符箓", icon: PenTool },
  { key: "array", label: "阵法", icon: Grid3x3 },
];

const SKILL_LEVEL_NAMES = ["学徒", "熟手", "匠师", "大师", "宗师", "大宗师", "帝", "神帝"];

export function SkillsPage() {
  const [tab, setTab] = useState<Tab>("alchemy");
  const skills = useGameStore((s) => s.skills);

  return (
    <div>
      <PageHeader
        title="副职"
        subtitle="炼丹、炼器、符箓、阵法 · 修仙界立身之本"
        icon={<FlaskConical className="h-6 w-6" />}
      />

      {/* 副职等级概览 */}
      <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {TABS.map((t) => {
          const level = skills[t.key];
          const Icon = t.icon;
          return (
            <div
              key={t.key}
              className={cn(
                "rounded-md border p-3 text-center transition-all cursor-pointer",
                tab === t.key
                  ? "border-jade-500/50 bg-jade-900/30"
                  : "border-ink-700/40 bg-ink-950/40 hover:border-jade-700/50"
              )}
              onClick={() => setTab(t.key)}
            >
              <Icon className={cn("mx-auto mb-1 h-5 w-5", tab === t.key ? "text-jade-300" : "text-moon-400")} />
              <div className="font-serif text-sm text-moon-100">{t.label}</div>
              <div className="font-num text-xs text-gold-200">
                Lv.{level} · {SKILL_LEVEL_NAMES[level - 1]}
              </div>
            </div>
          );
        })}
      </div>

      {tab === "alchemy" && <AlchemyTab />}
      {tab === "forge" && <PlaceholderTab title="炼器" desc="收集矿石与妖兽材料，锻造法器。当前版本暂未开放。" />}
      {tab === "talisman" && <PlaceholderTab title="符箓" desc="以灵力加符纸灵墨，绘符成术。当前版本暂未开放。" />}
      {tab === "array" && <ArrayTab />}
    </div>
  );
}

function AlchemyTab() {
  const skills = useGameStore((s) => s.skills);
  const inventory = useGameStore((s) => s.inventory);
  const cave = useGameStore((s) => s.cave);
  const doAlchemy = useGameStore((s) => s.doAlchemy);
  const toast = useToast();

  const recipes = PILLS.filter((p) => p.recipe);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-2"
    >
      <p className="mb-2 font-serif text-xs text-moon-400">
        炼丹等级 {skills.alchemy}（{SKILL_LEVEL_NAMES[skills.alchemy - 1]}）· 丹房 Lv.{cave.alchemyRoom}（成功率+{cave.alchemyRoom * 2}%）
      </p>
      {recipes.map((pill) => {
        const canCraft = skills.alchemy >= pill.recipe!.alchemyLevel;
        const haveMaterials = pill.recipe!.materials.every(
          (m) => (inventory.items[m.itemId] ?? 0) >= m.count
        );
        return (
          <div
            key={pill.id}
            className="rounded-md border border-ink-700/40 bg-ink-950/40 p-3"
          >
            <div className="flex items-center gap-2">
              <span className={cn("rounded border px-1.5 py-0.5 text-xs", GRADE_CLASSES[pill.grade])}>
                {GRADE_NAMES[pill.grade]}
              </span>
              <span className="font-serif text-sm text-moon-100">{pill.name}</span>
              <span className="font-serif text-xs text-moon-400">
                需炼丹{pill.recipe!.alchemyLevel}级
              </span>
            </div>
            <p className="mt-0.5 font-serif text-xs text-moon-300">{pill.description}</p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span className="font-serif text-xs text-moon-400">材料：</span>
              {pill.recipe!.materials.map((m) => {
                const have = inventory.items[m.itemId] ?? 0;
                const enough = have >= m.count;
                const matName = ITEMS.find((i) => i.id === m.itemId)?.name ?? m.itemId;
                return (
                  <span
                    key={m.itemId}
                    className={cn("rounded px-1.5 py-0.5 font-num text-xs", enough ? "bg-jade-900/30 text-jade-200" : "bg-cinnabar-900/30 text-cinnabar-300")}
                  >
                    {matName}×{m.count}（{have}）
                  </span>
                );
              })}
            </div>
            <button
              onClick={() => {
                const r = doAlchemy(pill.id);
                if (r.success) toast.success(r.message);
                else toast.warning(r.message);
              }}
              disabled={!canCraft || !haveMaterials}
              className="jade-btn mt-2 w-full justify-center text-xs"
            >
              {canCraft ? "炼制" : `等级不足（需${pill.recipe!.alchemyLevel}级）`}
            </button>
          </div>
        );
      })}
    </motion.div>
  );
}

function ArrayTab() {
  const skills = useGameStore((s) => s.skills);
  const inventory = useGameStore((s) => s.inventory);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-2"
    >
      <p className="mb-2 font-serif text-xs text-moon-400">
        阵法等级 {skills.array}（{SKILL_LEVEL_NAMES[skills.array - 1]}）· PVP遭遇时被动方交物可暗布法阵
      </p>
      {FORMATIONS.map((f) => {
        const canUse = skills.array >= f.level;
        const haveMaterials = f.materials.every(
          (m) => (inventory.items[m.itemId] ?? 0) >= m.count
        );
        return (
          <div
            key={f.id}
            className="rounded-md border border-ink-700/40 bg-ink-950/40 p-3"
          >
            <div className="flex items-center gap-2">
              <span className="font-serif text-sm text-moon-100">{f.name}</span>
              <span className="rounded bg-gold-900/30 px-1.5 py-0.5 font-num text-xs text-gold-200">
                需阵法{f.level}级
              </span>
            </div>
            <p className="mt-0.5 font-serif text-xs text-moon-300">{f.description}</p>
            <p className="mt-1 font-serif text-xs text-jade-200">{f.effect.description}</p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span className="font-serif text-xs text-moon-400">材料：</span>
              {f.materials.map((m) => {
                const have = inventory.items[m.itemId] ?? 0;
                const enough = have >= m.count;
                const matName = ITEMS.find((i) => i.id === m.itemId)?.name ?? m.itemId;
                return (
                  <span
                    key={m.itemId}
                    className={cn("rounded px-1.5 py-0.5 font-num text-xs", enough ? "bg-jade-900/30 text-jade-200" : "bg-cinnabar-900/30 text-cinnabar-300")}
                  >
                    {matName}×{m.count}（{have}）
                  </span>
                );
              })}
            </div>
            <p className="mt-2 font-serif text-xs text-moon-500">
              {canUse
                ? haveMaterials
                  ? "可在PVP遭遇交物时布下"
                  : "材料不足"
                : `阵法等级不足`}
            </p>
          </div>
        );
      })}
    </motion.div>
  );
}

function PlaceholderTab({ title, desc }: { title: string; desc: string }) {
  return (
    <div className="scroll-card p-8 text-center">
      <h3 className="font-brush text-xl text-moon-300 mb-2">{title}</h3>
      <p className="font-serif text-sm text-moon-400">{desc}</p>
    </div>
  );
}
