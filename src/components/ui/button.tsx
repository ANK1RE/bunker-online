import * as React from "react";
import { cn } from "../../lib/utils";

type Variant = "primary" | "secondary" | "outline" | "ghost" | "danger" | "amber";
type Size = "sm" | "md" | "lg" | "icon";

const variants: Record<Variant, string> = {
  primary:
    "bg-toxic text-bunker-950 hover:bg-[#c9ff8a] shadow-[0_0_24px_rgba(182,243,107,.18)] border border-toxic/70",
  secondary:
    "bg-bunker-700 text-bunker-100 hover:bg-bunker-600 border border-bunker-500/70",
  outline:
    "bg-transparent text-bunker-100 border border-bunker-500/80 hover:border-bunker-300 hover:bg-bunker-800",
  ghost: "bg-transparent text-bunker-200 hover:bg-bunker-700/70 hover:text-bunker-100",
  danger:
    "bg-blood/15 text-rose-200 border border-blood/50 hover:bg-blood/25",
  amber:
    "bg-amber-400/15 text-amber-200 border border-amber-400/50 hover:bg-amber-400/25",
};

const sizes: Record<Size, string> = {
  // На телефоне кнопки «sm» выше (40px) — комфортнее тапать пальцем.
  sm: "h-10 px-3 text-xs gap-1.5 rounded-lg sm:h-8",
  md: "h-10 px-4 text-sm gap-2 rounded-xl",
  lg: "h-12 px-6 text-base gap-2.5 rounded-xl",
  icon: "h-10 w-10 rounded-xl",
};

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", loading, disabled, children, ...props }, ref) => (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={cn(
        "inline-flex select-none items-center justify-center font-semibold tracking-wide transition-all duration-150",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-toxic/60 focus-visible:ring-offset-2 focus-visible:ring-offset-bunker-950",
        "disabled:cursor-not-allowed disabled:opacity-40 active:translate-y-px",
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    >
      {loading && (
        <span className="mr-1 h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
      )}
      {children}
    </button>
  ),
);
Button.displayName = "Button";
