"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { CoinsIcon } from "lucide-react";
import { usePublicClient } from "wagmi";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  listBrowseableErcs20Tokens,
  searchErcs20Tokens,
} from "@/lib/tokens/ercs20-search";
import type { Ercs20TokenMeta } from "@/lib/tokens/ercs20-types";
import { getTokenIconSrc } from "@/lib/tokens/icon-path";
import { cn } from "@/lib/utils";
import { useI18n } from "@/providers/i18n-provider";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  factory: `0x${string}`;
  chainId: number;
  onSelect: (meta: Ercs20TokenMeta) => void;
};

function TokenRowIcon({ symbol }: { symbol: string }) {
  const s = symbol.trim() || "TOKEN";
  return (
    <Image
      src={getTokenIconSrc(s)}
      alt=""
      width={36}
      height={36}
      className="size-9 shrink-0 rounded-full ring-1 ring-border/60"
      unoptimized
    />
  );
}

function TokenSelectHeader() {
  const { t } = useI18n();
  return (
    <div className="border-border/60 bg-brand/5 shrink-0 border-b px-5 pt-5 pb-4 pr-12">
      <div className="flex items-start gap-3">
        <div className="bg-brand/15 text-brand ring-brand/20 flex size-11 shrink-0 items-center justify-center rounded-2xl ring-1">
          <CoinsIcon aria-hidden className="size-5" />
        </div>
        <DialogHeader className="min-w-0 flex-1 gap-1.5 text-left sm:place-items-start">
          <DialogTitle className="text-lg font-semibold tracking-tight">
            {t("swap.selectToken")}
          </DialogTitle>
          <DialogDescription className="text-muted-foreground text-sm leading-relaxed">
            {t("swap.pickToken")}
          </DialogDescription>
        </DialogHeader>
      </div>
    </div>
  );
}

export function Ercs20TokenSelectSheet({
  open,
  onOpenChange,
  factory,
  chainId,
  onSelect,
}: Props) {
  const { t } = useI18n();
  const client = usePublicClient({ chainId });
  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<Ercs20TokenMeta[]>([]);

  useEffect(() => {
    const id = window.setTimeout(() => setDebounced(query), 300);
    return () => window.clearTimeout(id);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    if (!client) {
      setResults([]);
      return;
    }
    let cancelled = false;
    if (!debounced) {
      setResults(listBrowseableErcs20Tokens());
      return;
    }
    setLoading(true);
    void (async () => {
      try {
        const r = await searchErcs20Tokens(client, factory, debounced);
        if (!cancelled) setResults(r);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [open, debounced, client, factory]);

  useEffect(() => {
    if (!open) {
      setQuery("");
      setDebounced("");
    }
  }, [open]);

  const pick = (row: Ercs20TokenMeta) => {
    onSelect(row);
    onOpenChange(false);
  };

  const listBody = (
    <div
      className={cn(
        "min-h-24 flex-1 overflow-y-auto overscroll-contain",
        "max-h-[min(420px,50vh)]"
      )}
    >
      {loading ? (
        <p className="text-muted-foreground py-10 text-center text-sm">
          {t("swap.loading")}
        </p>
      ) : results.length === 0 ? (
        <p className="text-muted-foreground py-10 text-center text-sm">
          {t("swap.noTokenResults")}
        </p>
      ) : (
        <ul className="divide-border/60 divide-y px-1 pb-2 md:px-2">
          {results.map((row) => (
            <li key={row.address}>
              <button
                type="button"
                className={cn(
                  "hover:bg-muted/70 flex w-full items-center gap-3 rounded-xl px-2 py-3 text-left transition-colors",
                  "md:gap-3.5 md:px-3"
                )}
                onClick={() => pick(row)}
              >
                <TokenRowIcon symbol={row.symbol} />
                <div className="min-w-0 flex-1 leading-tight">
                  <div
                    className="text-foreground font-mono text-xs tracking-tight truncate md:text-[13px]"
                    title={row.address}
                  >
                    {row.address}
                  </div>
                  <div className="text-foreground mt-0.5 text-sm font-semibold truncate">
                    {row.symbol}
                  </div>
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton
        onOpenAutoFocus={(e) => {
          e.preventDefault();
        }}
        className={cn(
          "flex max-h-[min(90vh,560px)] w-[calc(100%-2rem)] max-w-[calc(100%-2rem)] flex-col gap-0 overflow-hidden p-0",
          "rounded-2xl ring-1 ring-border/60 sm:max-w-md"
        )}
      >
        <TokenSelectHeader />
        <div className="shrink-0 px-5 pt-4">
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("swap.searchTokens")}
            className="h-11 rounded-xl"
            autoComplete="off"
            autoCorrect="off"
          />
        </div>
        <div className="pb-3">{listBody}</div>
      </DialogContent>
    </Dialog>
  );
}
