import { getPerpsNativeTokenAddress } from "@/lib/config/perps-native-token";
import { publicEnv } from "@/lib/config/public-env";
import { getWusdcAddress } from "@/lib/config/wusdc";
import { parseApiBigInt, type ApiBigInt } from "@/lib/utils/coerce-bigint";
import { formatBalance } from "@/lib/utils/format/balance";
import type { MarketPairRsp } from "@/services/spot/market/types";
import type { PerpsUserBalancesRsp } from "@/services/perps/accounts/types";
import type { SpotPairCodeCache } from "@/services/spot/orders/pairs-by-codes";
import type { UserBalancesRsp } from "@/services/spot/accounts/types";

export type DashboardAccountBalance = {
  symbol: string;
  amount: string;
  available: string;
  frozen: string;
};

const QUOTE_SYMBOL = publicEnv.spotDefaultQuoteTokenSymbol.trim().toUpperCase() || "USDC";

function isSpotQuoteRow(row: Pick<UserBalancesRsp, "symbol" | "tokenAddress">): boolean {
  const symbol = row.symbol.trim().toUpperCase();
  if (symbol === "USDC" || symbol === "WUSDC") return true;
  const wusdc = getWusdcAddress();
  return wusdc != null && row.tokenAddress.toLowerCase() === wusdc;
}

function formatRawBalance(raw: ApiBigInt | undefined): string {
  const parsed = parseApiBigInt(raw);
  if (parsed == null) return formatBalance("0");
  return formatBalance(parsed);
}

function sumAvailableFrozen(
  available: ApiBigInt | undefined,
  frozen: ApiBigInt | undefined
): string {
  const availableRaw = parseApiBigInt(available) ?? BigInt(0);
  const frozenRaw = parseApiBigInt(frozen) ?? BigInt(0);
  return formatBalance((availableRaw + frozenRaw).toString());
}

function toDashboardBalance(
  row: Pick<UserBalancesRsp, "symbol" | "availableBalance" | "frozenBalance"> | undefined,
  fallbackSymbol = QUOTE_SYMBOL
): DashboardAccountBalance {
  const symbol = row?.symbol.trim() || fallbackSymbol;
  return {
    symbol,
    amount: sumAvailableFrozen(row?.availableBalance, row?.frozenBalance),
    available: formatRawBalance(row?.availableBalance),
    frozen: formatRawBalance(row?.frozenBalance),
  };
}

function balanceBaseUnits(
  row: Pick<UserBalancesRsp, "availableBalance" | "frozenBalance">,
  field: "availableBalance" | "frozenBalance"
): bigint {
  return parseApiBigInt(row[field]) ?? BigInt(0);
}

function quoteValue(baseUnits: bigint, enginePrice: bigint, enginePriceDecimal: number): bigint {
  if (baseUnits === BigInt(0) || enginePrice === BigInt(0) || enginePriceDecimal < 0) {
    return BigInt(0);
  }
  const scale = enginePriceDecimal === 0 ? BigInt(1) : BigInt(10) ** BigInt(enginePriceDecimal);
  return (baseUnits * enginePrice) / scale;
}

/** Non-quote symbols that need a `{symbol}/USDC` pair price. */
export function spotBaseSymbols(rows: UserBalancesRsp[]): string[] {
  const symbols = new Set<string>();
  for (const row of rows) {
    if (isSpotQuoteRow(row)) continue;
    const symbol = row.symbol.trim().toUpperCase();
    if (symbol) symbols.add(symbol);
  }
  return [...symbols].sort();
}

/**
 * Spot tile in quote units. USDC is face value; other tokens use
 * `balance × close ÷ 10^enginePriceDecimal`.
 */
export function valueSpotBalances(
  rows: UserBalancesRsp[],
  pairs: SpotPairCodeCache[],
  quotes: MarketPairRsp[]
): DashboardAccountBalance {
  const pairBySymbol = new Map<string, SpotPairCodeCache>();
  for (const pair of pairs) {
    const base = pair.pairCode.split("_")[0]?.toUpperCase();
    if (base) pairBySymbol.set(base, pair);
  }
  const quoteById = new Map(quotes.map((quote) => [quote.pairId, quote]));

  let available = BigInt(0);
  let frozen = BigInt(0);
  for (const row of rows) {
    const availableBase = balanceBaseUnits(row, "availableBalance");
    const frozenBase = balanceBaseUnits(row, "frozenBalance");
    if (isSpotQuoteRow(row)) {
      available += availableBase;
      frozen += frozenBase;
      continue;
    }
    const pair = pairBySymbol.get(row.symbol.trim().toUpperCase());
    if (!pair || pair.enginePriceDecimal < 0) continue;
    const market = quoteById.get(pair.id);
    const enginePrice = parseApiBigInt(market?.close ?? pair.issuePrice) ?? BigInt(0);
    available += quoteValue(availableBase, enginePrice, pair.enginePriceDecimal);
    frozen += quoteValue(frozenBase, enginePrice, pair.enginePriceDecimal);
  }

  return {
    symbol: QUOTE_SYMBOL,
    amount: formatBalance((available + frozen).toString()),
    available: formatBalance(available.toString()),
    frozen: formatBalance(frozen.toString()),
  };
}

export function pickPerpsMarginBalance(rows: PerpsUserBalancesRsp[]): DashboardAccountBalance {
  const native = getPerpsNativeTokenAddress();
  const row =
    rows.find((item) => item.tokenAddress.toLowerCase() === native) ?? rows[0];
  return toDashboardBalance(row);
}

export function formatDashboardAssetAmount(raw: ApiBigInt): string {
  return formatRawBalance(raw);
}
