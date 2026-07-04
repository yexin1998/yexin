import { useState } from "react";
import { Store, Coins, Gem, Sparkle, ArrowLeftRight } from "lucide-react";
import { PageHeader } from "@/components/common/Layout";
import { Modal } from "@/components/common/Modal";
import { useGameStore } from "@/store/gameStore";
import { useToast } from "@/components/common/Toast";
import { PILLS } from "@/data/pills";
import { ITEMS } from "@/data/items";
import { GRADE_NAMES, GRADE_CLASSES } from "@/data/methods";
import { cn } from "@/lib/utils";
import { formatNumber } from "@/utils/format";

type Tab = "buy" | "sell" | "exchange";

export function MarketPage() {
  const player = useGameStore((s) => s.player);
  const inventory = useGameStore((s) => s.inventory);
  const buyItem = useGameStore((s) => s.buyItem);
  const sellItem = useGameStore((s) => s.sellItem);
  const exchangeStones = useGameStore((s) => s.exchangeStones);
  const toast = useToast();
  const [tab, setTab] = useState<Tab>("buy");
  const [count, setCount] = useState(1);
  const [selected, setSelected] = useState<string | null>(null);

  if (!player) return null;

  const buyables = [...PILLS.filter((p) => player.tierIndex <= 2 || p.grade !== "low"), ...ITEMS];

  return (
    <div>
      <PageHeader
        title="坊市"
        subtitle={`现有灵石：低阶${formatNumber(player.lowStones)} · 中阶${formatNumber(player.midStones)} · 高阶${formatNumber(player.highStones)}`}
        icon={<Store className="h-6 w-6" />}
      />

      {/* Tab 切换 */}
      <div className="mb-4 flex gap-2">
        <TabBtn active={tab === "buy"} onClick={() => setTab("buy")} label="购入" />
        <TabBtn active={tab === "sell"} onClick={() => setTab("sell")} label="售出" />
        <TabBtn active={tab === "exchange"} onClick={() => setTab("exchange")} label="兑换" />
      </div>

      {tab === "buy" && (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {buyables.map((item) => {
            const grade = "grade" in item ? item.grade : undefined;
            const gradeName = grade ? GRADE_NAMES[grade] : "";
            const gradeClass = grade ? GRADE_CLASSES[grade] : "";
            const canAfford = player.lowStones >= item.price;
            return (
              <div
                key={item.id}
                className="flex items-center gap-3 rounded-md border border-ink-700/40 bg-ink-950/40 p-3"
              >
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    {grade && (
                      <span className={cn("rounded border px-1.5 py-0.5 text-xs", gradeClass)}>
                        {gradeName}
                      </span>
                    )}
                    <span className="font-serif text-sm text-moon-100">{item.name}</span>
                  </div>
                  <p className="mt-0.5 font-serif text-xs text-moon-400">{item.description}</p>
                </div>
                <button
                  onClick={() => {
                    setSelected(item.id);
                    setCount(1);
                  }}
                  disabled={!canAfford}
                  className="ghost-btn text-xs"
                >
                  {formatNumber(item.price)}灵石
                </button>
              </div>
            );
          })}
        </div>
      )}

      {tab === "sell" && (
        <div className="space-y-2">
          {Object.keys(inventory.items).length === 0 && (
            <p className="text-center font-serif text-sm text-moon-400 py-8">
              背包空空如也
            </p>
          )}
          {Object.entries(inventory.items).map(([id, cnt]) => {
            const item = [...PILLS, ...ITEMS].find((i) => i.id === id);
            if (!item) return null;
            const sellPrice = Math.floor(item.price * 0.5);
            return (
              <div
                key={id}
                className="flex items-center gap-3 rounded-md border border-ink-700/40 bg-ink-950/40 p-3"
              >
                <div className="flex-1">
                  <span className="font-serif text-sm text-moon-100">{item.name}</span>
                  <span className="ml-2 font-num text-xs text-moon-400">×{cnt}</span>
                </div>
                <button
                  onClick={() => {
                    if (sellItem(id, 1)) toast.success(`售出${item.name}`);
                    else toast.warning("售出失败");
                  }}
                  disabled={cnt <= 0}
                  className="ghost-btn text-xs"
                >
                  售出 +{sellPrice}灵石
                </button>
              </div>
            );
          })}
        </div>
      )}

      {tab === "exchange" && (
        <div className="space-y-3">
          <ExchangeCard
            icon={<Coins className="h-5 w-5 text-moon-300" />}
            from="低阶灵石"
            to="中阶灵石"
            ratio="100 : 1"
            count={Math.floor(player.lowStones / 100)}
            onExchange={(c) => {
              if (exchangeStones("low", c)) toast.success(`兑换${c}枚中阶灵石`);
              else toast.warning("兑换失败");
            }}
          />
          <ExchangeCard
            icon={<Gem className="h-5 w-5 text-jade-300" />}
            from="中阶灵石"
            to="高阶灵石"
            ratio="100 : 1"
            count={Math.floor(player.midStones / 100)}
            onExchange={(c) => {
              if (exchangeStones("mid", c)) toast.success(`兑换${c}枚高阶灵石`);
              else toast.warning("兑换失败");
            }}
          />
          <ExchangeCard
            icon={<Sparkle className="h-5 w-5 text-gold-300" />}
            from="高阶灵石"
            to="中阶灵石"
            ratio="1 : 100"
            count={player.highStones}
            onExchange={(c) => {
              if (exchangeStones("high", c)) toast.success(`兑换${c * 100}枚中阶灵石`);
              else toast.warning("兑换失败");
            }}
          />
        </div>
      )}

      {/* 购入确认 */}
      <Modal
        open={!!selected}
        onClose={() => setSelected(null)}
        title="购入物品"
        size="sm"
      >
        {selected && (() => {
          const item = [...PILLS, ...ITEMS].find((i) => i.id === selected);
          if (!item) return null;
          const total = item.price * count;
          return (
            <div>
              <div className="mb-4 flex items-center justify-between">
                <span className="font-serif text-moon-100">{item.name}</span>
                <span className="font-num text-gold-200">{item.price}灵石/枚</span>
              </div>
              <div className="mb-4 flex items-center justify-between">
                <span className="font-serif text-sm text-moon-300">数量</span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setCount(Math.max(1, count - 1))}
                    className="ghost-btn px-2 py-1 text-xs"
                  >
                    -
                  </button>
                  <span className="font-num w-12 text-center text-moon-100">{count}</span>
                  <button
                    onClick={() => setCount(count + 1)}
                    className="ghost-btn px-2 py-1 text-xs"
                  >
                    +
                  </button>
                </div>
              </div>
              <div className="mb-4 flex justify-between">
                <span className="font-serif text-sm text-moon-300">合计</span>
                <span className="font-num text-cinnabar-300">{formatNumber(total)}灵石</span>
              </div>
              <button
                onClick={() => {
                  if (buyItem(selected, count)) {
                    toast.success(`购入${count}×${item.name}`);
                    setSelected(null);
                  } else {
                    toast.warning("灵石不足");
                  }
                }}
                disabled={player.lowStones < total}
                className="seal-btn w-full justify-center"
              >
                确认购入
              </button>
            </div>
          );
        })()}
      </Modal>
    </div>
  );
}

function TabBtn({ active, onClick, label }: { active: boolean; onClick: () => void; label: string }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex-1 rounded-md border px-4 py-2 font-serif text-sm transition-all",
        active
          ? "border-jade-500/50 bg-jade-900/30 text-jade-100"
          : "border-ink-700/40 bg-ink-800/40 text-moon-400 hover:text-moon-100"
      )}
    >
      {label}
    </button>
  );
}

function ExchangeCard({
  icon,
  from,
  to,
  ratio,
  count,
  onExchange,
}: {
  icon: React.ReactNode;
  from: string;
  to: string;
  ratio: string;
  count: number;
  onExchange: (c: number) => void;
}) {
  const [num, setNum] = useState(1);
  return (
    <div className="scroll-card p-4">
      <div className="mb-3 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-ink-700/60">
          {icon}
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2 font-serif text-sm text-moon-100">
            {from}
            <ArrowLeftRight className="h-3 w-3 text-moon-400" />
            {to}
          </div>
          <div className="font-num text-xs text-moon-400">
            比例 {ratio} · 可兑 {count}
          </div>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <input
          type="number"
          min={1}
          max={count}
          value={num}
          onChange={(e) => setNum(Math.max(1, Math.min(count, Number(e.target.value) || 1)))}
          className="w-20 rounded border border-ink-700/50 bg-ink-950/60 px-2 py-1.5 font-num text-sm text-moon-100 focus:border-jade-500 focus:outline-none"
        />
        <button
          onClick={() => onExchange(num)}
          disabled={count <= 0}
          className="jade-btn flex-1 justify-center text-xs"
        >
          兑换
        </button>
      </div>
    </div>
  );
}
