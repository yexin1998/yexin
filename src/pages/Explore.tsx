import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Compass, MapPin, AlertTriangle, Shield, Play, Square, Sparkles } from "lucide-react";
import { PageHeader } from "@/components/common/Layout";
import { useGameStore } from "@/store/gameStore";
import { usePVPStore } from "@/store/pvpStore";
import { useToast } from "@/components/common/Toast";
import { REGIONS, isRegionUnlocked, RISK_LABELS } from "@/data/regions";
import { REALMS, getRealmDisplay } from "@/data/realms";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";

export function ExplorePage() {
  const navigate = useNavigate();
  const player = useGameStore((s) => s.player);
  const currentExploreRegion = useGameStore((s) => s.currentExploreRegion);
  const explore = useGameStore((s) => s.explore);
  const stopExplore = useGameStore((s) => s.stopExplore);
  const triggerExploreEvent = useGameStore((s) => s.triggerExploreEvent);
  const startEncounter = usePVPStore((s) => s.startEncounter);
  const encounter = usePVPStore((s) => s.encounter);
  const toast = useToast();
  const [lastEvent, setLastEvent] = useState<string>("");

  // 探索自动事件循环（每 6 秒触发一次）
  useEffect(() => {
    if (!currentExploreRegion || encounter) return;
    const timer = setInterval(() => {
      const result = triggerExploreEvent();
      if (result.encounter) {
        // 50% 概率玩家为被动方
        const playerIsPassive = Math.random() < 0.5;
        startEncounter(result.encounter, currentExploreRegion, playerIsPassive);
        navigate("/pvp");
      } else if (result.reward) {
        setLastEvent(result.reward.description);
      } else if (result.nothing) {
        // 静默
      }
    }, 6000);
    return () => clearInterval(timer);
  }, [currentExploreRegion, encounter, triggerExploreEvent, startEncounter, navigate]);

  if (!player) return null;

  return (
    <div>
      <PageHeader
        title="探索"
        subtitle="步步杀机，处处机缘 · 谨慎隐忍者方能全身而退"
        icon={<Compass className="h-6 w-6" />}
      />

      {/* 当前探索状态 */}
      {currentExploreRegion && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="scroll-card mb-4 border-jade-700/40 p-5"
        >
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
                >
                  <Compass className="h-5 w-5 text-jade-300" />
                </motion.div>
                <span className="font-brush text-xl text-jade-200">
                  正在探索 · {REGIONS.find((r) => r.id === currentExploreRegion)?.name}
                </span>
              </div>
              <p className="mt-1 font-serif text-xs text-moon-400">
                每6秒判定一次收获或遭遇 · PVP遭遇率 {Math.floor((REGIONS.find((r) => r.id === currentExploreRegion)?.pvpRate ?? 0) * 100)}% · 遭遇后60秒冷却
              </p>
              {lastEvent && (
                <p className="mt-2 font-serif text-xs text-jade-200 animate-inkSpread">
                  {lastEvent}
                </p>
              )}
            </div>
            <button onClick={() => { stopExplore(); toast.info("已停止探索"); }} className="ghost-btn">
              <Square className="h-4 w-4" />
              停止
            </button>
          </div>
        </motion.div>
      )}

      {/* 新手保护提示 */}
      {Date.now() < useGameStore.getState().newbieProtectionUntil && (
        <div className="mb-4 flex items-center gap-2 rounded-md border border-jade-700/40 bg-jade-900/20 p-3">
          <Shield className="h-4 w-4 text-jade-300" />
          <span className="font-serif text-xs text-jade-200">
            新手护身期内（前7天），不会遭遇PVP。
          </span>
        </div>
      )}

      {/* 区域列表 */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {REGIONS.map((region) => {
          const unlocked = isRegionUnlocked(region, player.tierIndex, player.stage);
          const unlockRealm = REALMS[region.unlockTierIndex];
          const unlockDisplay = getRealmDisplay(region.unlockTierIndex, region.unlockStage);
          const isActive = currentExploreRegion === region.id;
          const riskCfg = RISK_LABELS[region.risk];

          return (
            <motion.div
              key={region.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={cn(
                "scroll-card p-4 transition-all",
                isActive && "border-jade-500/60 ring-1 ring-jade-500/30",
                !unlocked && "opacity-50"
              )}
            >
              <div className="mb-2 flex items-start justify-between">
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-moon-300" />
                  <span className="font-brush text-lg text-moon-50">{region.name}</span>
                </div>
                <span className={cn("rounded border px-2 py-0.5 text-xs", riskCfg.class)}>
                  {riskCfg.label}
                </span>
              </div>
              <p className="mb-2 font-serif text-xs text-moon-300">{region.description}</p>
              <p className="mb-3 font-serif text-xs italic text-moon-500">「{region.flavorText}」</p>

              <div className="mb-3 grid grid-cols-2 gap-2 text-xs">
                <Stat label="PVP遭遇" value={`${Math.floor(region.pvpRate * 100)}%`} color={region.pvpRate >= 0.2 ? "text-cinnabar-300" : region.pvpRate >= 0.1 ? "text-gold-300" : "text-jade-300"} />
                <Stat label="收益倍率" value={`×${region.rewardMultiplier}`} color="text-gold-200" />
              </div>

              {unlocked ? (
                <button
                  onClick={() => {
                    if (isActive) {
                      stopExplore();
                      toast.info("已停止探索");
                    } else {
                      explore(region.id);
                      setLastEvent("");
                      toast.success(`开始探索${region.name}`);
                    }
                  }}
                  className={cn(isActive ? "ghost-btn" : "jade-btn", "w-full justify-center")}
                >
                  {isActive ? (
                    <>
                      <Square className="h-4 w-4" />
                      停止探索
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4" />
                      开始探索
                    </>
                  )}
                </button>
              ) : (
                <div className="rounded-md border border-ink-700/40 bg-ink-950/40 px-3 py-2 text-center font-serif text-xs text-moon-500">
                  <AlertTriangle className="mr-1 inline h-3 w-3" />
                  需{unlockDisplay.full}
                </div>
              )}
            </motion.div>
          );
        })}
      </div>

      {/* PVP 说明 */}
      <div className="scroll-card mt-4 p-4">
        <h3 className="mb-2 flex items-center gap-2 font-brush text-base text-cinnabar-200">
          <Sparkles className="h-4 w-4" />
          PVP遭遇博弈说明
        </h3>
        <ul className="space-y-1 font-serif text-xs text-moon-300">
          <li>• 探索时有概率遭遇其他修士（幽魂），遭遇率按区域递增（2%~15%），并非每次必遇</li>
          <li>• 遭遇后60秒冷却，避免连续遭遇破坏体验</li>
          <li>• 主动方可选：直接出手 / 索要物品 / 悄然撤离 / 假装离去</li>
          <li>• 被动方可选：迎战 / 交出物品（可暗布法阵）/ 逃离 / 反向埋伏</li>
          <li>• 交出物品时若习得阵法，可暗布法阵埋伏，对方若背信出手则踏入阵中</li>
          <li>• 双方信息不对称：仅显示道号、境界，灵根功法装备需战斗中方显</li>
          <li>• 神识高者可窥探部分隐藏信息，但会被对方察觉</li>
        </ul>
      </div>
    </div>
  );
}

function Stat({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="flex justify-between rounded border border-ink-700/40 bg-ink-950/40 px-2 py-1">
      <span className="text-moon-400">{label}</span>
      <span className={cn("font-num", color)}>{value}</span>
    </div>
  );
}
