import { useEffect, useState, useCallback } from "react";
import { create } from "zustand";
import { CheckCircle2, AlertTriangle, Info, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { uid } from "@/utils/random";

interface ToastItem {
  id: string;
  type: "success" | "warning" | "info" | "error";
  message: string;
}

interface ToastStore {
  toasts: ToastItem[];
  push: (type: ToastItem["type"], message: string) => void;
  remove: (id: string) => void;
}

export const useToastStore = create<ToastStore>((set) => ({
  toasts: [],
  push: (type, message) => {
    const id = uid("toast");
    set((s) => ({ toasts: [...s.toasts, { id, type, message }] }));
    setTimeout(() => {
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
    }, 3500);
  },
  remove: (id) =>
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));

export function useToast() {
  const push = useToastStore((s) => s.push);
  return {
    success: (m: string) => push("success", m),
    warning: (m: string) => push("warning", m),
    info: (m: string) => push("info", m),
    error: (m: string) => push("error", m),
  };
}

export function ToastContainer() {
  const toasts = useToastStore((s) => s.toasts);
  const remove = useToastStore((s) => s.remove);

  return (
    <div className="pointer-events-none fixed bottom-6 right-6 z-50 flex w-80 flex-col gap-2">
      {toasts.map((t) => (
        <Toast key={t.id} toast={t} onClose={() => remove(t.id)} />
      ))}
    </div>
  );
}

function Toast({ toast, onClose }: { toast: ToastItem; onClose: () => void }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    setVisible(true);
  }, []);
  const handleClose = useCallback(() => {
    setVisible(false);
    setTimeout(onClose, 200);
  }, [onClose]);

  const iconMap = {
    success: <CheckCircle2 className="h-4 w-4 text-jade-300" />,
    warning: <AlertTriangle className="h-4 w-4 text-gold-300" />,
    info: <Info className="h-4 w-4 text-moon-200" />,
    error: <AlertTriangle className="h-4 w-4 text-cinnabar-300" />,
  };
  const borderMap = {
    success: "border-jade-700/60",
    warning: "border-gold-700/60",
    info: "border-moon-500/40",
    error: "border-cinnabar-700/60",
  };

  return (
    <div
      className={cn(
        "pointer-events-auto flex items-start gap-2 rounded-md border bg-ink-800/95 px-4 py-3 font-serif text-sm text-moon-100 shadow-lg backdrop-blur transition-all duration-200",
        borderMap[toast.type],
        visible ? "translate-x-0 opacity-100" : "translate-x-6 opacity-0"
      )}
    >
      <div className="mt-0.5">{iconMap[toast.type]}</div>
      <div className="flex-1">{toast.message}</div>
      <button
        onClick={handleClose}
        className="text-moon-400 hover:text-moon-100"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
