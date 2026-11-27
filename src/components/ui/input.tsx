import * as React from "react";
import { cn } from "@/lib/utils";

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, ...props }, ref) => {
    return (
      <input
        ref={ref}
        className={cn(
          "flex h-11 w-full rounded-xl border border-line bg-surface-2 px-3.5 text-base text-ink placeholder:text-muted/75 transition-colors focus:border-line-strong focus:bg-surface focus:outline-none focus:ring-2 focus:ring-amber-500/30 disabled:opacity-50",
          className
        )}
        {...props}
      />
    );
  }
);
Input.displayName = "Input";

export type TextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement>;

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, ...props }, ref) => {
    return (
      <textarea
        ref={ref}
        className={cn(
          "flex min-h-[84px] w-full rounded-xl border border-line bg-surface-2 px-3.5 py-2.5 text-base text-ink placeholder:text-muted/75 transition-colors focus:border-line-strong focus:bg-surface focus:outline-none focus:ring-2 focus:ring-amber-500/30 disabled:opacity-50",
          className
        )}
        {...props}
      />
    );
  }
);
Textarea.displayName = "Textarea";
