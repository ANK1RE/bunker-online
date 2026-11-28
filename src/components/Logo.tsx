import { Radiation } from "lucide-react";
import { cn } from "../lib/utils";

export function Logo({ compact = false, className }: { compact?: boolean; className?: string }) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <div className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-toxic/40 bg-toxic/10 text-toxic">
        <Radiation size={20} strokeWidth={2} />
        <span className="absolute -right-0.5 -top-0.5 h-1.5 w-1.5 animate-pulse rounded-full bg-toxic" />
      </div>
      {!compact && (
        <div className="leading-none">
          <div className="font-display text-lg font-semibold uppercase tracking-[0.22em] text-bunker-100">
            Бункер
          </div>
          <div className="mt-0.5 font-mono text-[8px] uppercase tracking-[0.3em] text-bunker-400">
            online protocol
          </div>
        </div>
      )}
    </div>
  );
}
