import * as React from "react";
import { cn } from "../../lib/utils";

export function Badge({
  children,
  className,
  tone = "default",
}: {
  children: React.ReactNode;
  className?: string;
  tone?: "default" | "good" | "bad" | "warn" | "info";
}) {
  const tones = {
    default: "border-bunker-500/70 bg-bunker-700/60 text-bunker-200",
    good: "border-emerald-500/40 bg-emerald-500/10 text-emerald-200",
    bad: "border-rose-500/40 bg-rose-500/10 text-rose-200",
    warn: "border-amber-500/40 bg-amber-500/10 text-amber-200",
    info: "border-sky-500/40 bg-sky-500/10 text-sky-200",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em]",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
