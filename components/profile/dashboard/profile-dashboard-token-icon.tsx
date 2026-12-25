"use client";

import Image from "next/image";
import { useState } from "react";

import { getTokenIconSrc } from "@/lib/tokens/icon-path";

export function ProfileDashboardTokenIcon({ symbol }: { symbol: string }) {
  const [failed, setFailed] = useState(false);
  const label = symbol.trim() || "TOKEN";

  if (failed) {
    return (
      <span
        className="bg-muted text-foreground flex size-8 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold ring-1 ring-border/60"
        aria-hidden
      >
        {label.slice(0, 2)}
      </span>
    );
  }

  return (
    <Image
      src={getTokenIconSrc(label)}
      alt=""
      width={32}
      height={32}
      className="size-8 shrink-0 rounded-full ring-1 ring-border/60"
      onError={() => setFailed(true)}
      unoptimized
    />
  );
}
