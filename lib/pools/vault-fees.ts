import { computePoolEarned } from "@/lib/pools/earned";
import { parseApiBigInt, type ApiBigInt } from "@/lib/utils/coerce-bigint";
import type { PoolsRsp } from "@/services/pools/types";

/** Match REST row ↔ WS `vaultFees` item. */
export function poolVaultKey(poolAddress: string, rewardTokenAddress: string): string {
  return `${poolAddress.toLowerCase()}|${rewardTokenAddress.toLowerCase()}`;
}

/**
 * Apply a full vault fee delta (`amount` from WS, not yet halved).
 * - `vaultFees += amount` (keep full amount for REST alignment)
 * - optimistic `clientEarned += (amount/2) * staked / totalStaked`
 */
export function applyVaultFeesDelta(row: PoolsRsp, amount: bigint): PoolsRsp {
  if (amount <= BigInt(0)) return row;

  const vaultFees = (parseApiBigInt(row.vaultFees) ?? BigInt(0)) + amount;
  const staked = parseApiBigInt(row.staked) ?? BigInt(0);
  const totalStaked = parseApiBigInt(row.totalStaked) ?? BigInt(0);

  let clientEarned =
    row.clientEarned != null
      ? (parseApiBigInt(row.clientEarned) ?? BigInt(0))
      : computePoolEarned(row.staked, row.accPerShare, row.debt);

  const minerFee = amount / BigInt(2);
  if (totalStaked > BigInt(0) && staked > BigInt(0) && minerFee > BigInt(0)) {
    clientEarned = clientEarned + (minerFee * staked) / totalStaked;
  }

  return {
    ...row,
    vaultFees: vaultFees.toString(),
    clientEarned: clientEarned.toString(),
  };
}

/** User-facing pool Rewards = half of cumulative vault fees. */
export function minerVaultFees(vaultFees: ApiBigInt | null | undefined): bigint {
  return (parseApiBigInt(vaultFees) ?? BigInt(0)) / BigInt(2);
}
