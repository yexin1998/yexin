import { useEffect } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { useGameStore } from "@/store/gameStore";
import { useGameLoop } from "@/hooks/useGameLoop";
import { Layout } from "@/components/common/Layout";
import { CreatePage } from "@/pages/Create";
import { HomePage } from "@/pages/Home";
import { CultivatePage } from "@/pages/Cultivate";
import { SkillsPage } from "@/pages/Skills";
import { ExplorePage } from "@/pages/Explore";
import { BattlePage } from "@/pages/Battle";
import { PVPPage } from "@/pages/PVP";
import { MarketPage } from "@/pages/Market";
import { LogPage } from "@/pages/Log";

function GameRoutes() {
  const player = useGameStore((s) => s.player);
  const loaded = useGameStore((s) => s.loaded);
  const location = useLocation();
  useGameLoop();

  // 初始化
  useEffect(() => {
    useGameStore.getState().init();
  }, []);

  if (!loaded) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="font-brush text-2xl text-jade-200 animate-pulseGlow">
          苍冥录载入中……
        </p>
      </div>
    );
  }

  // 无角色 -> 创建页
  if (!player) {
    return (
      <Routes>
        <Route path="/create" element={<CreatePage />} />
        <Route path="*" element={<Navigate to="/create" replace />} />
      </Routes>
    );
  }

  // PVP 与 战斗为全屏覆盖，不在 Layout 内
  const isOverlayRoute = location.pathname === "/pvp" || location.pathname === "/battle";

  if (isOverlayRoute) {
    return (
      <Routes>
        <Route path="/pvp" element={<PVPPage />} />
        <Route path="/battle" element={<BattlePage />} />
        <Route path="*" element={<Navigate to="/home" replace />} />
      </Routes>
    );
  }

  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Navigate to="/home" replace />} />
        <Route path="/home" element={<HomePage />} />
        <Route path="/cultivate" element={<CultivatePage />} />
        <Route path="/skills" element={<SkillsPage />} />
        <Route path="/explore" element={<ExplorePage />} />
        <Route path="/market" element={<MarketPage />} />
        <Route path="/log" element={<LogPage />} />
        <Route path="/create" element={<Navigate to="/home" replace />} />
        <Route path="*" element={<Navigate to="/home" replace />} />
      </Routes>
    </Layout>
  );
}

export default function App() {
  return (
    <Router>
      <GameRoutes />
    </Router>
  );
}
