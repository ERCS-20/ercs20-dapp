import { parseApiBigInt, type ApiBigInt } from "@/lib/utils/coerce-bigint";

/** Matches backend `PoolsService` / mining `accPerShare` scale. */
const ACC_ONE = BigInt(10) ** BigInt(18);

/**
 * Pending reward: `staked * accPerShare / 1e18 - debt` (clamped at 0).
 */
export function computePoolEarned(
  staked: ApiBigInt | null | undefined,
  accPerShare: ApiBigInt | null | undefined,
  debt: ApiBigInt | null | undefined
): bigint {
  const s = parseApiBigInt(staked) ?? BigInt(0);
  const acc = parseApiBigInt(accPerShare) ?? BigInt(0);
  const d = parseApiBigInt(debt) ?? BigInt(0);
  const raw = (s * acc) / ACC_ONE - d;
  return raw > BigInt(0) ? raw : BigInt(0);
}
