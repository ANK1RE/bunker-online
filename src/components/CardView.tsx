import { Lock, Sparkles } from "lucide-react";
import { CATEGORY_META, RARITY_META } from "../data/cards";
import type { PlayerCard } from "../types";
import { cn } from "../lib/utils";
import { CategoryIcon } from "./CategoryIcon";

export function CardView({
  card,
  compact = false,
  selectable = false,
  selected = false,
  onClick,
  className,
}: {
  card: PlayerCard;
  compact?: boolean;
  selectable?: boolean;
  selected?: boolean;
  onClick?: () => void;
  className?: string;
}) {
  const meta = CATEGORY_META[card.category];
  const rarity = RARITY_META[card.rarity];
  const hidden = card.hidden || card.value === "Скрыто";

  return (
    <button
      type="button"
      disabled={!selectable}
      onClick={onClick}
      className={cn(
        "group relative flex w-full flex-col overflow-hidden rounded-xl border text-left transition-all duration-200",
        "card-face",
        compact ? "min-h-[86px] p-3" : "min-h-[150px] p-4",
        hidden ? "card-back border-bunker-600/70" : "border-bunker-500/70",
        selectable && "cursor-pointer hover:-translate-y-0.5 hover:border-toxic/60 hover:shadow-glow",
        selected && "border-toxic/80 ring-2 ring-toxic/30",
        !selectable && "cursor-default",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className={cn("flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.16em]", meta.accent)}>
          <CategoryIcon name={meta.icon} size={13} />
          {meta.label}
        </span>
        {hidden ? (
          <Lock size={13} className="text-bunker-400" />
        ) : (
          <span className={cn("h-1.5 w-1.5 rounded-full", rarity.dot)} title={rarity.label} />
        )}
      </div>

      {hidden ? (
        <div className="flex flex-1 flex-col items-center justify-center py-2 text-center">
          <Lock size={compact ? 18 : 26} className="text-bunker-400/70" />
          <span className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.2em] text-bunker-400">
            скрыто
          </span>
        </div>
      ) : (
        <>
          <p
            className={cn(
              "mt-2 flex-1 font-semibold leading-snug text-bunker-100",
              compact ? "text-sm" : "text-[17px]",
            )}
          >
            {card.value}
          </p>
          {!compact && (
            <div className="mt-2 flex items-center justify-between gap-2">
              <span className={cn("text-[9px] uppercase tracking-[0.14em]", rarity.className, "rounded border px-1.5 py-0.5")}>
                {rarity.label}
              </span>
              {card.rarity === "legendary" && (
                <Sparkles size={13} className="text-amber-300" />
              )}
            </div>
          )}
        </>
      )}
    </button>
  );
}

export function HiddenCard({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "card-back flex min-h-[86px] flex-col items-center justify-center rounded-xl border border-bunker-600/60 p-3",
        className,
      )}
    >
      <Lock size={16} className="text-bunker-400/70" />
      <span className="mt-1 font-mono text-[9px] uppercase tracking-[0.18em] text-bunker-400">
        скрыто
      </span>
    </div>
  );
}
