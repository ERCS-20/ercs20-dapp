import { parsePairCode } from "@/lib/market/pair";
import {
  loadSpotPairsByCodeStorage,
  saveSpotPairsByCodeStorage,
} from "@/lib/storage/local-storage";
import { apiBigIntToString, type ApiBigInt } from "@/lib/utils/coerce-bigint";
import { listPairsByCodes } from "@/services/spot/orders/api";
import type { GetPairByCodeReq, PairRsp } from "@/services/spot/orders/types";

/** Fields Dashboard needs to map a holding symbol to a market quote. */
export type SpotPairCodeCache = {
  id: number;
  pairCode: string;
  enginePriceDecimal: number;
  issuePrice: string;
};

const byCode = new Map<string, SpotPairCodeCache>();
let loaded = false;
let inflight: Promise<void> | null = null;

export function spotPairCode(baseToken: string, quoteToken: string): string {
  return `${baseToken.trim().toUpperCase()}_${quoteToken.trim().toUpperCase()}`;
}

function normalizePairReqs(pairs: readonly GetPairByCodeReq[]): GetPairByCodeReq[] {
  const seen = new Set<string>();
  const out: GetPairByCodeReq[] = [];
  for (const pair of pairs) {
    const baseToken = pair.baseToken.trim().toUpperCase();
    const quoteToken = pair.quoteToken.trim().toUpperCase();
    if (!baseToken || !quoteToken) continue;
    const code = spotPairCode(baseToken, quoteToken);
    if (seen.has(code)) continue;
    seen.add(code);
    out.push({ baseToken, quoteToken });
  }
  return out;
}

function isSpotPairCodeCache(value: unknown): value is SpotPairCodeCache {
  if (value == null || typeof value !== "object") return false;
  const row = value as SpotPairCodeCache;
  return (
    Number.isInteger(row.id) &&
    row.id >= 0 &&
    typeof row.pairCode === "string" &&
    parsePairCode(row.pairCode) != null &&
    typeof row.enginePriceDecimal === "number" &&
    Number.isFinite(row.enginePriceDecimal) &&
    row.enginePriceDecimal >= 0 &&
    typeof row.issuePrice === "string" &&
    row.issuePrice.length > 0
  );
}

function asIssuePrice(value: ApiBigInt | null | undefined): string | null {
  if (value == null) return null;
  const text = apiBigIntToString(value).trim();
  return text.length > 0 ? text : null;
}

function fromPairRsp(pair: PairRsp): SpotPairCodeCache | null {
  const pairCode = pair.pairCode.trim().toUpperCase();
  const issuePrice = asIssuePrice(pair.issuePrice);
  if (
    !Number.isInteger(pair.id) ||
    pair.id < 0 ||
    parsePairCode(pairCode) == null ||
    typeof pair.enginePriceDecimal !== "number" ||
    !Number.isFinite(pair.enginePriceDecimal) ||
    pair.enginePriceDecimal < 0 ||
    issuePrice == null
  ) {
    return null;
  }
  return {
    id: pair.id,
    pairCode,
    enginePriceDecimal: pair.enginePriceDecimal,
    issuePrice,
  };
}

function ensureLoaded(): void {
  if (loaded) return;
  loaded = true;
  for (const value of Object.values(loadSpotPairsByCodeStorage())) {
    if (!isSpotPairCodeCache(value)) continue;
    byCode.set(value.pairCode.toUpperCase(), {
      ...value,
      pairCode: value.pairCode.toUpperCase(),
    });
  }
}

function absorbStored(): void {
  for (const value of Object.values(loadSpotPairsByCodeStorage())) {
    if (!isSpotPairCodeCache(value)) continue;
    const pairCode = value.pairCode.toUpperCase();
    if (byCode.has(pairCode)) continue;
    byCode.set(pairCode, { ...value, pairCode });
  }
}

function persist(): void {
  const payload: Record<string, SpotPairCodeCache> = {};
  for (const [code, pair] of byCode) payload[code] = pair;
  try {
    saveSpotPairsByCodeStorage(payload);
  } catch {
    // In-memory map still serves this session if storage rejects the payload.
  }
}

function remember(pairs: readonly PairRsp[]): void {
  absorbStored();
  let changed = false;
  for (const pair of pairs) {
    const stored = fromPairRsp(pair);
    if (!stored) continue;
    const prev = byCode.get(stored.pairCode);
    if (
      prev &&
      prev.id === stored.id &&
      prev.enginePriceDecimal === stored.enginePriceDecimal &&
      prev.issuePrice === stored.issuePrice
    ) {
      continue;
    }
    byCode.set(stored.pairCode, stored);
    changed = true;
  }
  if (changed) persist();
}

function collect(reqs: readonly GetPairByCodeReq[]): SpotPairCodeCache[] {
  const rows: SpotPairCodeCache[] = [];
  for (const req of reqs) {
    const pair = byCode.get(spotPairCode(req.baseToken, req.quoteToken));
    if (pair) rows.push(pair);
  }
  return rows;
}

function missingReqs(reqs: readonly GetPairByCodeReq[]): GetPairByCodeReq[] {
  return reqs.filter((req) => !byCode.has(spotPairCode(req.baseToken, req.quoteToken)));
}

async function fetchMissing(missing: readonly GetPairByCodeReq[]): Promise<void> {
  const rsp = await listPairsByCodes({ pairs: [...missing] });
  remember(rsp.pairs ?? []);
}

/** Pairs already in the localStorage-backed map. Does not call the API. */
export function peekSpotPairsByCodes(
  pairs: readonly GetPairByCodeReq[]
): SpotPairCodeCache[] {
  ensureLoaded();
  return collect(normalizePairReqs(pairs));
}

/**
 * Pair valuation metadata by `{base}/{quote}`. Hits come from localStorage;
 * misses are one `POST /pairs/codes`, then merged back into that cache.
 */
export async function getSpotPairsByCodes(
  pairs: readonly GetPairByCodeReq[]
): Promise<SpotPairCodeCache[]> {
  const reqs = normalizePairReqs(pairs);
  ensureLoaded();

  if (inflight) await inflight;

  const missing = missingReqs(reqs);
  if (missing.length > 0) {
    inflight = fetchMissing(missing).finally(() => {
      inflight = null;
    });
    await inflight;
  }

  return collect(reqs);
}
