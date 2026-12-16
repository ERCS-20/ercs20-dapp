import { computePoolEarned } from "@/lib/pools/earned";
import type { PoolCardModel, PoolMarket } from "@/lib/pools/pool-card-model";
import { parseApiBigInt } from "@/lib/utils/coerce-bigint";
import { formatBalance } from "@/lib/utils/format/balance";
import type { PoolsRsp } from "@/services/pools/types";

const YES = "Y";

function asMarket(value: string): PoolMarket {
  return value === "perps" ? "perps" : "spot";
}

function isOpen(pool: PoolsRsp): boolean {
  return pool.enabled === YES && pool.paused !== YES;
}

/**
 * Map list row → card model. APR left unset (spot/perps both deferred).
 * `balanceLabel` is the shared wallet OBX display string.
 */
export function mapPoolsRspToCard(
  pool: PoolsRsp,
  balanceLabel: string,
  stakeDecimals: number
): PoolCardModel {
  const rewardDecimals = Number.isFinite(pool.decimals) ? pool.decimals : 18;
  const stakedRaw = parseApiBigInt(pool.staked) ?? BigInt(0);
  const earned = computePoolEarned(pool.staked, pool.accPerShare, pool.debt);
  const feeHour = parseApiBigInt(pool.feeHourAmount) ?? BigInt(0);
  const totalStaked = parseApiBigInt(pool.totalStaked) ?? BigInt(0);

  return {
    id: String(pool.id),
    market: asMarket(String(pool.market)),
    poolAddress: pool.poolAddress,
    rewardTokenAddress: pool.rewardTokenAddress,
    symbol: pool.symbol,
    name: pool.name,
    apr: null,
    rewards: formatBalance(feeHour.toString(), rewardDecimals),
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
