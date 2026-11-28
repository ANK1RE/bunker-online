import { AlertTriangle, Loader2, WifiOff } from "lucide-react";
import { useGameStore } from "../store/useGameStore";
import { Button } from "./ui/button";

export function ConnectionBanner() {
  const status = useGameStore((state) => state.status);
  const error = useGameStore((state) => state.error);
  const clearError = useGameStore((state) => state.clearError);
  const leave = useGameStore((state) => state.leave);

  if (status === "reconnecting") {
    return (
      <div className="fixed left-1/2 top-3 z-40 flex -translate-x-1/2 items-center gap-2 rounded-full border border-amber-500/40 bg-bunker-850/95 px-4 py-2 text-xs text-amber-200 shadow-card backdrop-blur">
        <Loader2 size={14} className="animate-spin" />
        Переподключение…
      </div>
    );
  }

  if (status === "offline") {
    return (
      <div className="fixed inset-x-3 top-3 z-40 mx-auto flex max-w-lg items-center gap-3 rounded-xl border border-rose-500/40 bg-bunker-850/95 px-4 py-3 text-xs text-rose-100 shadow-card backdrop-blur">
        <WifiOff size={16} className="shrink-0 text-rose-300" />
        <span className="flex-1">{error ?? "Связь потеряна."}</span>
        <Button size="sm" variant="danger" onClick={leave}>
          Выйти
        </Button>
      </div>
    );
  }

  if (status === "error" && error) {
    return (
      <div className="fixed inset-x-3 top-3 z-40 mx-auto flex max-w-lg items-center gap-3 rounded-xl border border-rose-500/40 bg-bunker-850/95 px-4 py-3 text-xs text-rose-100 shadow-card backdrop-blur">
        <AlertTriangle size={16} className="shrink-0 text-rose-300" />
        <span className="flex-1">{error}</span>
        <button
          onClick={clearError}
          className="rounded-md border border-rose-500/30 px-2 py-1 text-[10px] uppercase tracking-wider text-rose-200 hover:bg-rose-500/10"
        >
          Ок
        </button>
      </div>
    );
  }

  return null;
}
