import { Modal } from "./Modal";
import { useGameStore } from "@/store/gameStore";
import { formatGameDay, formatRealDuration, formatNumber } from "@/utils/format";
import { Clock, Sparkles, Hourglass } from "lucide-react";

export function OfflineModal() {
  const pending = useGameStore((s) => s.pendingOffline);
  const collect = useGameStore((s) => s.collectOffline);

  if (!pending) return null;

  const efficiencyText =
    pending.efficiency >= 1
      ? "全效率修炼"
      : pending.efficiency >= 0.5
      ? "效率减半（离线超过8小时）"
      : "效率仅余四分之一（离线超过24小时）";

  return (
    <Modal open={!!pending} onClose={() => collect()} title="闭关归来" size="md">
      <div className="space-y-4">
        <p className="font-serif text-sm text-moon-200">
          你已闭关多时，洞府之中灵气流转。此次闭关所得：
        </p>
        <div className="grid grid-cols-1 gap-3">
          <Stat
            icon={<Clock className="h-4 w-4 text-moon-300" />}
            label="闭关时长"
            value={formatRealDuration(pending.realSeconds)}
            sub={`折合游戏内 ${formatGameDay(pending.gameDays)}`}
          />
          <Stat
            icon={<Sparkles className="h-4 w-4 text-jade-300" />}
            label="修为增长"
            value={`+${formatNumber(pending.cultivationGain)}`}
            sub={efficiencyText}
          />
          <Stat
            icon={<Hourglass className="h-4 w-4 text-cinnabar-300" />}
            label="寿元消耗"
            value={`-${pending.lifespanConsumed.toFixed(2)} 年`}
            sub="寿元一去不返，且行且珍惜"
          />
        </div>
        <button
          onClick={() => collect()}
          className="jade-btn w-full justify-center"
        >
          收获修为，重返修仙路
        </button>
      </div>
    </Modal>
  );
}

function Stat({
  icon,
  label,
  value,
  sub,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub?: string;
}) {
  return (
    <div className="flex items-center gap-3 rounded-md border border-ink-700/60 bg-ink-800/50 px-4 py-3">
      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-ink-700/60">
        {icon}
      </div>
      <div className="flex-1">
        <div className="font-serif text-xs text-moon-400">{label}</div>
        <div className="font-num text-lg text-moon-50">{value}</div>
      </div>
      {sub && (
        <div className="text-right font-serif text-xs text-moon-400">{sub}</div>
      )}
    </div>
  );
}
