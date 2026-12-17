import { formatUnits } from "viem";

import { computePoolEarned } from "@/lib/pools/earned";
import type { PoolCardModel, PoolMarket } from "@/lib/pools/pool-card-model";
import { minerVaultFees } from "@/lib/pools/vault-fees";
import { parseApiBigInt, type ApiBigInt } from "@/lib/utils/coerce-bigint";
import { formatBalance } from "@/lib/utils/format/balance";
import type { PoolsRsp } from "@/services/pools/types";

const YES = "Y";
const APR_DECIMALS = 18;

function asMarket(value: string): PoolMarket {
  return value === "perps" ? "perps" : "spot";
}

function isOpen(pool: PoolsRsp): boolean {
  return pool.enabled === YES && pool.paused !== YES;
}

/** Backend `apr` is annual rate × 1e18 → display percent string (no `%`). */
function formatApr(apr: ApiBigInt | null | undefined): string | null {
  const raw = parseApiBigInt(apr);
  if (raw == null || raw <= BigInt(0)) return null;
  const percent = formatUnits(raw * BigInt(100), APR_DECIMALS);
  const n = Number(percent);
  if (!Number.isFinite(n)) return percent;
  return n.toLocaleString(undefined, {
    maximumFractionDigits: 2,
    minimumFractionDigits: 0,
  });
}

function resolveEarned(pool: PoolsRsp): bigint {
  if (pool.clientEarned != null) {
    return parseApiBigInt(pool.clientEarned) ?? BigInt(0);
  }
  return computePoolEarned(pool.staked, pool.accPerShare, pool.debt);
}

/**
 * Map list row → card model.
 * Rewards = vaultFees/2; My rewards = earned (or WS-boosted `clientEarned`).
 */
export function mapPoolsRspToCard(
  pool: PoolsRsp,
  balanceLabel: string,
  stakeDecimals: number
): PoolCardModel {
  const rewardDecimals = Number.isFinite(pool.decimals) ? pool.decimals : 18;
  const stakedRaw = parseApiBigInt(pool.staked) ?? BigInt(0);
  const earned = resolveEarned(pool);
  const rewardsRaw = minerVaultFees(pool.vaultFees);
  const totalStaked = parseApiBigInt(pool.totalStaked) ?? BigInt(0);

  return {
    id: String(pool.id),
    market: asMarket(String(pool.market)),
    poolAddress: pool.poolAddress,
    rewardTokenAddress: pool.rewardTokenAddress,
    symbol: pool.symbol,
    name: pool.name,
    apr: formatApr(pool.apr),
    rewards: formatBalance(rewardsRaw.toString(), rewardDecimals),
    staked: formatBalance(totalStaked.toString(), stakeDecimals),
    open: isOpen(pool),
    stakedByMe: stakedRaw > BigInt(0),
    myRewards: formatBalance(earned.toString(), rewardDecimals),
    myStaked: formatBalance(stakedRaw.toString(), stakeDecimals),
    balance: balanceLabel,
    canHarvest: earned > BigInt(0),
    canUnstake: stakedRaw > BigInt(0),
  };
}
