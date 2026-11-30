import { Bot, Crown, Skull, UserX, WifiOff } from "lucide-react";
import type { Player } from "../types";
import { cn } from "../lib/utils";
import { Avatar } from "./Avatar";

export function PlayerSeat({
  player,
  isCurrent = false,
  isMe = false,
  canKick = false,
  onKick,
  compact = false,
}: {
  player: Player;
  isCurrent?: boolean;
  isMe?: boolean;
  canKick?: boolean;
  onKick?: () => void;
  compact?: boolean;
}) {
  const revealed = player.cards.filter((card) => card.revealed).length;
  return (
    <div
      className={cn(
        "group relative flex items-center gap-3 rounded-xl border bg-bunker-900/60 p-2.5 transition-all",
        isCurrent
          ? "border-toxic/60 bg-toxic/[0.06] shadow-glow"
          : "border-bunker-600/60",
        !player.isAlive && "opacity-55 grayscale",
        !player.connected && player.isAlive && "border-dashed",
      )}
    >
      <div className="relative">
        <Avatar
          avatar={player.avatar}
          color={player.color}
          size={compact ? "sm" : "md"}
          active={isCurrent}
        />
        {isCurrent && (
          <span className="absolute -right-1 -top-1 flex h-3 w-3">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-toxic opacity-60" />
            <span className="relative inline-flex h-3 w-3 rounded-full bg-toxic" />
          </span>
        )}
        {!player.isAlive && (
          <span className="absolute -bottom-1 -right-1 rounded-full bg-bunker-900 p-0.5">
            <Skull size={12} className="text-rose-300" />
          </span>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span className="truncate text-sm font-semibold text-bunker-100">{player.name}</span>
          {player.isHost && <Crown size={12} className="shrink-0 text-amber-300" />}
          {player.isBot && <Bot size={12} className="shrink-0 text-bunker-300" />}
          {isMe && (
            <span className="rounded bg-toxic/15 px-1 text-[9px] font-bold uppercase tracking-wider text-toxic">
              вы
            </span>
          )}
        </div>
        <div className="mt-0.5 flex items-center gap-2 text-[10px] uppercase tracking-[0.12em] text-bunker-400">
          <span>{player.isAlive ? "в бункере" : "снаружи"}</span>
          <span className="text-bunker-600">·</span>
          <span>{revealed}/5 карт</span>
          {!player.connected && player.isAlive && (
            <span className="flex items-center gap-0.5 text-amber-300">
              <WifiOff size={10} /> нет связи
            </span>
          )}
        </div>
      </div>

      {canKick && (
        <button
          onClick={onKick}
          className="rounded-md p-2 text-bunker-500 opacity-100 transition hover:bg-blood/15 hover:text-rose-300 sm:p-1 sm:opacity-0 sm:group-hover:opacity-100"
          title="Исключить"
        >
          <UserX size={14} />
        </button>
      )}
    </div>
  );
}
