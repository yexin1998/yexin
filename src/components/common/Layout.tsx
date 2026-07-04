import { type ReactNode } from "react";
import { StatusBar, SideNav, NavBar } from "./StatusBar";
import { ToastContainer } from "./Toast";
import { useGameStore } from "@/store/gameStore";
import { OfflineModal } from "./OfflineModal";

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  return (
    <div className="min-h-screen">
      <StatusBar />
      <div className="mx-auto flex max-w-6xl gap-6 px-4 py-6">
        <SideNav />
        <main className="min-w-0 flex-1 pb-20 md:pb-6">{children}</main>
      </div>
      <NavBar />
      <ToastContainer />
      <OfflineModal />
    </div>
  );
}

export function PageHeader({
  title,
  subtitle,
  icon,
}: {
  title: string;
  subtitle?: string;
  icon?: ReactNode;
}) {
  return (
    <div className="mb-6">
      <div className="flex items-center gap-3">
        {icon && <div className="text-jade-300">{icon}</div>}
        <h1 className="font-brush text-3xl text-moon-50 text-glow-jade">
          {title}
        </h1>
      </div>
      {subtitle && (
        <p className="mt-1 font-serif text-sm text-moon-300">{subtitle}</p>
      )}
      <div className="ink-divider mt-3" />
    </div>
  );
}
