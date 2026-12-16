"use client";

import { useMemo } from "react";
import Image from "next/image";
import { formatUnits } from "viem";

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

function factBalance(raw: ApiBigInt, decimals: number): string {
  const parsed = parseApiBigInt(raw);
  if (parsed == null) return EMPTY;
  const n = Number(formatUnits(parsed, decimals));
  if (!Number.isFinite(n)) return formatBalance(raw, decimals);
  const digits = Math.abs(n) >= 1000 ? 1 : 4;
  return n.toLocaleString(undefined, { maximumFractionDigits: digits });
}

function pairCreatedLabel(value: Ercs20Rsp["pairCreatedAt"]): string {
  if (value == null || value === "") return EMPTY;
  const d =
    typeof value === "number"
      ? new Date(value)
      : /^\d+$/.test(value.trim())
        ? new Date(Number(value))
        : new Date(value);
  if (Number.isNaN(d.getTime())) return EMPTY;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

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

function BarStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="whitespace-nowrap">
      <dt className="text-muted-foreground text-[11px] leading-none">{label}</dt>
      <div className="bg-border/80 my-1.5 h-px" aria-hidden />
      <dd className="text-foreground text-[11px] leading-4 font-medium tabular-nums">{value}</dd>
    </div>
  );
}

function FactDivider() {
  return <div className="bg-border/80 h-10 w-px shrink-0" aria-hidden />;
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
    <section
      className="swap-panel mx-auto hidden w-max max-w-full overflow-x-auto rounded-t-none rounded-b-[28px] border px-5 py-4 lg:block"
      aria-label={t("swap.factsTitle")}
    >
      <div className="flex items-center gap-8">
        <div className="flex shrink-0 items-center gap-3">
          <Image
            src={getTokenIconSrc(symbol)}
            alt=""
            width={40}
            height={40}
            className="size-10 shrink-0 rounded-full ring-1 ring-border/60"
            unoptimized
          />
          <div>
            <h2 className="text-foreground text-sm font-medium tracking-tight whitespace-nowrap">{symbol}</h2>
            <p className="text-foreground mt-0.5 text-sm leading-snug font-medium tabular-nums whitespace-nowrap">
              {currentPrice}
            </p>
            <p className="text-muted-foreground mt-0.5 text-[11px] leading-none whitespace-nowrap">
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

        <FactDivider />

        <dl className="flex items-center gap-x-8">
          <BarStat
            label={t("swap.poolReserve").replace("{symbol}", symbol)}
            value={reservePair ? factBalance(reservePair[0], tokenDecimals) : EMPTY}
          />
          <FactDivider />
          <BarStat
            label={t("swap.poolReserve").replace("{symbol}", quoteSymbol)}
            value={reservePair ? factBalance(reservePair[1], QUOTE_DECIMALS) : EMPTY}
          />
          <FactDivider />
          <BarStat
            label={t("ercs20.totalSupply")}
            value={row ? factBalance(row.totalSupply, row.decimals) : EMPTY}
          />
          <FactDivider />
          <BarStat
            label={t("swap.pairCreatedAt")}
            value={row ? pairCreatedLabel(row.pairCreatedAt) : EMPTY}
          />
          <FactDivider />
          <BarStat
            label={t("swap.issuePrice")}
            value={row ? issuePriceLabel(row, quoteSymbol) : EMPTY}
          />
        </dl>
      </div>
    </section>
  );
}
