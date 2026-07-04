import { cn } from "@/lib/utils";

interface ProgressBarProps {
  value: number;
  max: number;
  label?: string;
  color?: "jade" | "cinnabar" | "gold" | "moon";
  showText?: boolean;
  className?: string;
}

const colorMap = {
  jade: "from-jade-700 to-jade-400",
  cinnabar: "from-cinnabar-600 to-cinnabar-300",
  gold: "from-gold-600 to-gold-300",
  moon: "from-moon-500 to-moon-200",
};

export function ProgressBar({
  value,
  max,
  label,
  color = "jade",
  showText = true,
  className,
}: ProgressBarProps) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return (
    <div className={cn("w-full", className)}>
      {label && (
        <div className="mb-1 flex justify-between text-xs text-moon-300">
          <span>{label}</span>
          {showText && (
            <span className="font-num">
              {Math.floor(value)} / {Math.floor(max)}
            </span>
          )}
        </div>
      )}
      <div className="relative h-2 w-full overflow-hidden rounded-full bg-ink-950/80 ring-1 ring-inset ring-ink-700/60">
        <div
          className={cn(
            "h-full rounded-full bg-gradient-to-r transition-all duration-500",
            colorMap[color]
          )}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
