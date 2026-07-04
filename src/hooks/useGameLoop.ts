import { useEffect, useRef } from "react";
import { useGameStore } from "@/store/gameStore";

// 游戏主循环：每秒tick一次，每30秒自动保存
export function useGameLoop() {
  const tick = useGameStore((s) => s.tick);
  const save = useGameStore((s) => s.save);
  const player = useGameStore((s) => s.player);
  const isDead = useGameStore((s) => s.isDead);
  const tickRef = useRef<number | null>(null);
  const saveRef = useRef<number | null>(null);

  useEffect(() => {
    if (!player || isDead) return;

    // 每秒 tick
    tickRef.current = window.setInterval(() => {
      tick(1);
    }, 1000);

    // 每30秒自动保存
    saveRef.current = window.setInterval(() => {
      save();
    }, 30000);

    // 页面隐藏时保存
    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        save();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    // 离开页面时保存
    const onBeforeUnload = () => {
      save();
    };
    window.addEventListener("beforeunload", onBeforeUnload);

    return () => {
      if (tickRef.current) clearInterval(tickRef.current);
      if (saveRef.current) clearInterval(saveRef.current);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("beforeunload", onBeforeUnload);
    };
  }, [player, isDead, tick, save]);
}
