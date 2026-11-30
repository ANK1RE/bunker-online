import { useEffect, useRef, useState } from "react";
import { Send } from "lucide-react";
import type { ChatMessage } from "../types";
import { cn } from "../lib/utils";
import { Avatar } from "./Avatar";

export function Chat({
  messages,
  myId,
  onSend,
  disabled = false,
  className,
}: {
  messages: ChatMessage[];
  myId: string | null;
  onSend: (text: string) => void;
  disabled?: boolean;
  className?: string;
}) {
  const [text, setText] = useState("");
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = listRef.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [messages.length]);

  const submit = () => {
    const trimmed = text.trim();
    if (!trimmed) return;
    onSend(trimmed);
    setText("");
  };

  return (
    <div className={cn("flex h-full min-h-0 flex-col", className)}>
      <div className="mb-2 flex items-center justify-between">
        <h3 className="font-display text-sm uppercase tracking-[0.18em] text-bunker-100">Связь</h3>
        <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-bunker-500">
          канал открыт
        </span>
      </div>
      <div
        ref={listRef}
        className="scrollbar-none min-h-0 flex-1 space-y-2 overscroll-contain overflow-y-auto rounded-xl border border-bunker-600/50 bg-bunker-950/50 p-2.5"
      >
        {messages.length === 0 && (
          <p className="py-6 text-center text-xs text-bunker-500">Сообщений пока нет</p>
        )}
        {messages.map((message) =>
          message.system ? (
            <div key={message.id} className="px-1 py-1 text-center">
              <span className="rounded bg-bunker-800/80 px-2 py-1 font-mono text-[10px] leading-relaxed text-bunker-400">
                {message.text}
              </span>
            </div>
          ) : (
            <div
              key={message.id}
              className={cn(
                "flex items-start gap-2",
                message.playerId === myId && "flex-row-reverse",
              )}
            >
              <Avatar
                avatar={message.avatar}
                size="xs"
                className={cn("mt-0.5", message.playerId === myId && "border-toxic/40")}
              />
              <div className={cn("max-w-[85%]", message.playerId === myId && "text-right")}>
                <div className="mb-0.5 text-[9px] uppercase tracking-[0.12em] text-bunker-400">
                  {message.playerId === myId ? "вы" : message.name}
                </div>
                <div
                  className={cn(
                    "inline-block rounded-lg border px-2.5 py-1.5 text-xs leading-relaxed",
                    message.playerId === myId
                      ? "border-toxic/25 bg-toxic/[0.08] text-bunker-100"
                      : "border-bunker-600/60 bg-bunker-800/70 text-bunker-200",
                  )}
                >
                  {message.text}
                </div>
              </div>
            </div>
          ),
        )}
      </div>

      <div className="mt-2 flex items-center gap-1.5">
        <input
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              submit();
            }
          }}
          maxLength={400}
          disabled={disabled}
          placeholder={disabled ? "Чат недоступен" : "Написать в канал…"}
          className="h-11 min-w-0 flex-1 rounded-xl border border-bunker-500/70 bg-bunker-900/80 px-3 text-base text-bunker-100 placeholder:text-bunker-500 focus:border-toxic/50 focus:outline-none focus:ring-2 focus:ring-toxic/10 disabled:opacity-50 sm:h-10 sm:text-xs"
        />
        <button
          onClick={submit}
          disabled={disabled || !text.trim()}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-toxic/40 bg-toxic/10 text-toxic transition hover:bg-toxic/20 disabled:opacity-40 sm:h-10 sm:w-10"
          aria-label="Отправить"
        >
          <Send size={15} />
        </button>
      </div>
    </div>
  );
}
