import * as React from "react";
import { cn } from "../../lib/utils";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
  icon?: React.ReactNode;
  suffix?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, hint, error, icon, suffix, id, ...props }, ref) => {
    const generatedId = React.useId();
    const inputId = id ?? generatedId;
    return (
      <div className="w-full">
        {label && (
          <label
            htmlFor={inputId}
            className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.18em] text-bunker-300"
          >
            {label}
          </label>
        )}
        <div className="relative">
          {icon && (
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-bunker-300">
              {icon}
            </span>
          )}
          <input
            id={inputId}
            ref={ref}
            className={cn(
              // text-base (16px) на мобильных — иначе iOS Safari
              // автоматически зумит страницу при фокусе на поле.
              "h-11 w-full rounded-xl border border-bunker-500/70 bg-bunker-900/80 px-3 text-base text-bunker-100 sm:text-sm",
              "placeholder:text-bunker-400/70 shadow-inner shadow-black/20",
              "focus:border-toxic/60 focus:outline-none focus:ring-2 focus:ring-toxic/15",
              "transition-colors",
              icon && "pl-9",
              suffix && "pr-12",
              error && "border-blood/60 focus:border-blood/70 focus:ring-blood/15",
              className,
            )}
            {...props}
          />
          {suffix && (
            <span className="absolute right-2 top-1/2 -translate-y-1/2 text-bunker-300">
              {suffix}
            </span>
          )}
        </div>
        {error ? (
          <p className="mt-1.5 text-xs text-rose-300">{error}</p>
        ) : hint ? (
          <p className="mt-1.5 text-xs text-bunker-400">{hint}</p>
        ) : null}
      </div>
    );
  },
);
Input.displayName = "Input";
