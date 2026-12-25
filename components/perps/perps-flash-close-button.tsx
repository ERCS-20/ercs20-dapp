"use client";

import { CircleHelpIcon } from "lucide-react";
import { Popover as PopoverPrimitive } from "radix-ui";

import { cn } from "@/lib/utils";

export function FlashCloseButton({
  label,
  hint,
  helpLabel,
  disabled,
  onClick,
}: {
  label: string;
  hint: string;
  helpLabel: string;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <div
      className={cn(
        "border-border text-brand inline-flex items-center rounded-md border text-xs font-medium",
        disabled && "opacity-50"
      )}
    >
      <button
        type="button"
        aria-disabled={disabled || undefined}
        onClick={() => {
          if (disabled) return;
          onClick();
        }}
        className={cn(
          "hover:bg-muted/50 hover:text-brand/80 inline-flex items-center rounded-l-md py-0.5 pr-1 pl-2",
          "focus-visible:ring-ring focus-visible:ring-2 focus-visible:outline-none",
          disabled && "cursor-not-allowed"
        )}
      >
        {label}
      </button>
      <PopoverPrimitive.Root>
        <PopoverPrimitive.Trigger asChild>
          <button
            type="button"
            aria-label={helpLabel}
            className={cn(
              "hover:bg-muted/50 hover:text-brand/80 inline-flex items-center rounded-r-md py-0.5 pr-2 pl-0.5",
              "focus-visible:ring-ring focus-visible:ring-2 focus-visible:outline-none"
            )}
          >
            <CircleHelpIcon className="size-3 opacity-70" aria-hidden />
          </button>
        </PopoverPrimitive.Trigger>
        <PopoverPrimitive.Portal>
          <PopoverPrimitive.Content
            side="top"
            align="end"
            sideOffset={6}
            className="border-border bg-popover text-popover-foreground z-50 max-w-64 rounded-lg border px-3 py-2 text-left text-xs leading-snug shadow-md"
          >
            {hint}
          </PopoverPrimitive.Content>
        </PopoverPrimitive.Portal>
      </PopoverPrimitive.Root>
    </div>
  );
}
