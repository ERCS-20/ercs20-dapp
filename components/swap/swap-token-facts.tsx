"use client";

import { useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { CopyIcon } from "lucide-react";
import { toast } from "sonner";
import { formatUnits } from "viem";

import { Button } from "@/components/ui/button";

import { pairPathFromSymbols } from "@/lib/market/pair";
import { quotePerTokenFromReserves } from "@/lib/swap/pool-price";
import { getTokenIconSrc } from "@/lib/tokens/icon-path";
import { parseApiBigInt, type ApiBigInt } from "@/lib/utils/coerce-bigint";
import { formatBalance } from "@/lib/utils/format/balance";
import { formatPercentChange, formatSubscriptPrice } from "@/lib/utils/price";
import { cn } from "@/lib/utils";
import { useI18n } from "@/providers/i18n-provider";
import { useErcs20Meta, useSwapMarketWs } from "@/services/swap/hooks";
import type { Ercs20Rsp } from "@/services/swap/types";

const EMPTY = "—";
const QUOTE_DECIMALS = 18;

function issuePriceLabel(row: Ercs20Rsp, quoteSymbol: string): string {
  const supply = parseApiBigInt(row.totalSupply);
  const seed = parseApiBigInt(row.usdcSeedAmount);
  if (supply == null || seed == null || supply <= BigInt(0) || seed <= BigInt(0)) return EMPTY;
  const price = quotePerTokenFromReserves(supply, seed, row.decimals, QUOTE_DECIMALS);
  if (price == null) return EMPTY;
  return `${formatSubscriptPrice(price, 8)} ${quoteSymbol}`;
}

function prevClosePrice(prevClose: ApiBigInt | null | undefined, tokenDecimals: number): number | null {
  const raw = parseApiBigInt(prevClose);
  if (raw == null || raw <= BigInt(0)) return null;
  const scale = tokenDecimals - QUOTE_DECIMALS;
  const adjusted = scale >= 0 ? raw * 10n ** BigInt(scale) : raw / 10n ** BigInt(-scale);
  const price = Number(formatUnits(adjusted, QUOTE_DECIMALS));
  return Number.isFinite(price) && price > 0 ? price : null;
}

function todayChangeLabel(current: number | null, prev: number | null): string {
  if (current == null || prev == null) return EMPTY;
  return formatPercentChange(((current - prev) / prev) * 100);
}

function marketText(
  value: boolean | null | undefined,
  open: string,
  closed: string
): string {
  return value === true ? open : closed;
}

function StatCell({
  label,
  value,
  tone,
  href,
}: {
  label: string;
  value: string;
  tone?: string;
  href?: string;
}) {
  const muted = value === EMPTY;
  const valueClass = cn(
    "mt-1.5 truncate text-xs font-medium tabular-nums",
    muted ? "text-muted-foreground" : (tone ?? "text-foreground"),
    href && "cursor-pointer underline decoration-current underline-offset-2"
  );
  return (
    <div className="min-w-0 px-3 py-2.5">
      <p className="text-muted-foreground truncate text-[11px] leading-none">{label}</p>
      {href ? (
        <Link href={href} aria-label={`${label} ${value}`} className={cn(valueClass, "block w-fit")}>
          {value}
        </Link>
      ) : (
        <p className={valueClass}>{value}</p>
      )}
    </div>
  );
}

function MetaRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 px-3.5 py-2.5">
      <dt className="text-muted-foreground text-xs">{label}</dt>
      <dd className="text-foreground min-w-0 text-right text-xs break-all tabular-nums">
        {value}
      </dd>
    </div>
  );
}

export function SwapTokenFacts({
  token,
  tokenSymbol,
  quoteSymbol,
}: {
  token?: `0x${string}`;
  tokenSymbol: string;
  quoteSymbol: string;
}) {
  const { t } = useI18n();
  const { data: row } = useErcs20Meta(token, {
    enabled: Boolean(token),
    notifyError: false,
  });
  useSwapMarketWs(token, row?.id);

  const symbol = row?.symbol || tokenSymbol;
  const contract = row?.contract || token;
  const tokenDecimals = row?.decimals ?? 18;

  const reservePair = useMemo(() => {
    const tokenReserve = parseApiBigInt(row?.tokenReserve);
    const quoteReserve = parseApiBigInt(row?.usdcReserve);
    if (tokenReserve == null || quoteReserve == null) return null;
    return [tokenReserve, quoteReserve] as const;
  }, [row?.tokenReserve, row?.usdcReserve]);

  const priceNumber = useMemo(() => {
    if (!reservePair) return null;
    return quotePerTokenFromReserves(reservePair[0], reservePair[1], tokenDecimals, QUOTE_DECIMALS);
  }, [reservePair, tokenDecimals]);

  const currentPrice = useMemo(() => {
    if (priceNumber == null) return EMPTY;
    return `${formatSubscriptPrice(priceNumber, 8)} ${quoteSymbol}`;
  }, [priceNumber, quoteSymbol]);

  const changeLabel = todayChangeLabel(priceNumber, prevClosePrice(row?.prevClose, tokenDecimals));
  const changeUp = changeLabel.startsWith("+");

  return (
    <aside
      className="border-border/60 bg-muted/50 border-b p-5 sm:p-6 lg:flex lg:flex-col lg:justify-center lg:border-r lg:border-b-0"
      aria-label={t("swap.factsTitle")}
    >
      <div>
        <div className="flex items-center gap-3">
          <Image
            src={getTokenIconSrc(symbol)}
            alt=""
            width={40}
            height={40}
            className="size-10 shrink-0 rounded-full ring-1 ring-border/60"
            unoptimized
          />
          <div className="min-w-0">
            <h2 className="text-foreground truncate text-sm font-medium tracking-tight">{symbol}</h2>
            <p className="text-foreground mt-0.5 truncate text-xs font-medium tabular-nums">
              {currentPrice}
            </p>
            <p className="text-muted-foreground mt-0.5 text-[11px] leading-none">
              {t("swap.todayChange")}
              <span
                className={cn(
                  "ml-2 font-medium tabular-nums",
                  changeLabel === EMPTY ? "text-foreground" : changeUp ? "text-brand" : "text-brand-alt"
                )}
              >
                {changeLabel}
              </span>
            </p>
          </div>
        </div>

        <dl className="mt-5 divide-y divide-border/60 overflow-hidden rounded-2xl ring-1 ring-border/50">
          <MetaRow
            label={t("swap.poolReserve").replace("{symbol}", symbol)}
            value={reservePair ? formatBalance(reservePair[0], tokenDecimals) : EMPTY}
          />
          <MetaRow
            label={t("swap.poolReserve").replace("{symbol}", quoteSymbol)}
            value={reservePair ? formatBalance(reservePair[1], QUOTE_DECIMALS) : EMPTY}
          />
        </dl>

        <dl className="mt-4 divide-y divide-border/60 overflow-hidden rounded-2xl ring-1 ring-border/50">
          <MetaRow
            label={t("ercs20.totalSupply")}
            value={row ? formatBalance(row.totalSupply, row.decimals) : EMPTY}
          />
          <MetaRow
            label={t("swap.seedAmount")}
            value={row ? formatBalance(row.usdcSeedAmount, QUOTE_DECIMALS) : EMPTY}
          />
          <MetaRow
            label={t("swap.issuePrice")}
            value={row ? issuePriceLabel(row, quoteSymbol) : EMPTY}
          />
        </dl>

        <div className="border-input mt-4 grid grid-cols-2 divide-x divide-border/60 overflow-hidden rounded-xl border">
          <StatCell
            label={t("nav.spot")}
            value={marketText(row?.spotListed, t("swap.marketOpen"), t("swap.marketClosed"))}
            tone={row?.spotListed === true ? "text-brand" : "text-brand-alt"}
            href={
              row?.spotListed === true
                ? `/spot/${pairPathFromSymbols(symbol, quoteSymbol)}`
                : undefined
            }
          />
          <StatCell
            label={t("nav.perps")}
            value={marketText(row?.perpsListed, t("swap.marketOpen"), t("swap.marketClosed"))}
            tone={row?.perpsListed === true ? "text-brand" : "text-brand-alt"}
            href={
              row?.perpsListed === true
                ? `/perps/${pairPathFromSymbols(symbol, quoteSymbol)}`
                : undefined
            }
          />
        </div>

        <div className="mt-4 rounded-2xl px-3.5 py-3 ring-1 ring-border/50">
          <div className="flex items-center justify-between gap-2">
            <p className="text-muted-foreground text-xs">{t("swap.contract")}</p>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="size-7 shrink-0"
              disabled={!contract}
              aria-label={t("profile.copyAddress")}
              onClick={() => {
                if (!contract) return;
                void navigator.clipboard.writeText(contract).then(
                  () => toast.success(t("wallet.addressCopied")),
                  () => toast.error(t("wallet.copyFailed"))
                );
              }}
            >
              <CopyIcon className="size-3.5" aria-hidden />
            </Button>
          </div>
          <p className="text-foreground mt-1.5 font-mono text-xs break-all">{contract || EMPTY}</p>
        </div>
      </div>
    </aside>
  );
}
