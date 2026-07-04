import { useNavigate, useLocation } from "react-router-dom";
import { Home, Sparkles, FlaskConical, Compass, Store, ScrollText, Swords } from "lucide-react";
import { cn } from "@/lib/utils";
import { useGameStore } from "@/store/gameStore";
import { REALMS, getRealmDisplay } from "@/data/realms";
import { formatNumber, formatYears } from "@/utils/format";
import { Hourglass, Gem, Coins, Sparkle } from "lucide-react";

const NAV_ITEMS = [
  { path: "/home", label: "洞府", icon: Home },
  { path: "/cultivate", label: "修炼", icon: Sparkles },
  { path: "/skills", label: "副职", icon: FlaskConical },
  { path: "/explore", label: "探索", icon: Compass },
  { path: "/market", label: "坊市", icon: Store },
  { path: "/log", label: "日志", icon: ScrollText },
];

export function StatusBar() {
  const player = useGameStore((s) => s.player);
  if (!player) return null;
  const display = getRealmDisplay(player.tierIndex, player.stage);
  const realm = REALMS[player.tierIndex];
  const lifespanPct = (player.lifespanYears / player.lifespanMax) * 100;
  const lifespanColor =
    lifespanPct > 50 ? "text-jade-300" : lifespanPct > 20 ? "text-gold-300" : "text-cinnabar-300";

  return (
    <header className="sticky top-0 z-30 border-b border-jade-900/40 bg-ink-950/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-2.5">
        {/* 道号 + 境界 */}
        <div className="flex items-center gap-2">
          <span className="font-brush text-lg text-moon-50">{player.name}</span>
          <span className="rounded border border-jade-700/50 bg-jade-900/30 px-2 py-0.5 font-serif text-xs text-jade-200">
            {display.full}
          </span>
        </div>

        {/* 寿元沙漏 - 核心压力源 */}
        <div className="flex items-center gap-1.5">
          <Hourglass className={cn("h-3.5 w-3.5", lifespanColor)} />
          <span className={cn("font-num text-sm", lifespanColor)}>
            {formatYears(player.lifespanYears)}
          </span>
          <span className="text-xs text-moon-400">/ {player.lifespanMax}年</span>
        </div>

        {/* 灵石 */}
        <div className="flex items-center gap-3 text-xs">
          {player.lowStones > 0 && (
            <span className="flex items-center gap-1 text-moon-200" title="低阶灵石">
              <Coins className="h-3 w-3 text-moon-300" />
              <span className="font-num">{formatNumber(player.lowStones)}</span>
            </span>
          )}
          {player.midStones > 0 && (
            <span className="flex items-center gap-1 text-jade-200" title="中阶灵石">
              <Gem className="h-3 w-3 text-jade-300" />
              <span className="font-num">{formatNumber(player.midStones)}</span>
            </span>
          )}
          {player.highStones > 0 && (
            <span className="flex items-center gap-1 text-gold-200" title="高阶灵石">
              <Sparkle className="h-3 w-3 text-gold-300" />
              <span className="font-num">{formatNumber(player.highStones)}</span>
            </span>
          )}
        </div>

        {/* 声望 */}
        <div className="text-xs">
          <span className="text-moon-400">声望 </span>
          <span className={player.reputation >= 0 ? "text-jade-200" : "text-cinnabar-300"}>
            {player.reputation > 0 ? "+" : ""}
            {player.reputation}
          </span>
        </div>
      </div>

      {/* 修为进度条 */}
      <div className="h-0.5 w-full bg-ink-800">
        <div
          className="h-full bg-gradient-to-r from-jade-700 via-jade-400 to-jade-300 transition-all duration-500"
          style={{
            width: `${Math.min(100, (player.cultivation / realm.breakthrough.cultivationNeeded) * 100)}%`,
          }}
        />
      </div>
    </header>
  );
}

export function NavBar() {
  const navigate = useNavigate();
  const location = useLocation();
  const currentExploreRegion = useGameStore((s) => s.currentExploreRegion);

  return (
    <nav className="sticky bottom-0 z-30 border-t border-jade-900/40 bg-ink-950/90 backdrop-blur-md md:hidden">
      <div className="mx-auto flex max-w-6xl items-center justify-around px-2 py-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = location.pathname === item.path;
          return (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              className={cn(
                "flex flex-col items-center gap-0.5 rounded px-3 py-1.5 text-xs transition-colors",
                active ? "text-jade-200" : "text-moon-400 hover:text-moon-100"
              )}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

export function SideNav() {
  const navigate = useNavigate();
  const location = useLocation();
  return (
    <aside className="hidden md:flex md:w-48 md:flex-col md:gap-1 md:py-6">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = location.pathname === item.path;
        return (
          <button
            key={item.path}
            onClick={() => navigate(item.path)}
            className={cn(
              "flex items-center gap-3 rounded-md px-4 py-2.5 font-serif text-sm transition-all",
              active
                ? "border-l-2 border-jade-400 bg-jade-900/30 text-jade-100"
                : "border-l-2 border-transparent text-moon-300 hover:bg-ink-700/40 hover:text-moon-100"
            )}
          >
            <Icon className="h-4 w-4" />
            {item.label}
          </button>
        );
      })}
    </aside>
  );
}

export { NAV_ITEMS };
