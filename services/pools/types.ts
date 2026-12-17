import type { PaginationCondition, PaginationRepertory } from "@/lib/api/pagination";
import type { ApiBigInt } from "@/lib/utils/coerce-bigint";

/** Mirrors `exchange.orbix.pools.constants.PoolMarket` market values. */
export type PoolsMarket = "spot" | "perps";

/** Mirrors `exchange.orbix.pools.dto.PoolsListReq`. */
export type PoolsListReq = {
  market: PoolsMarket;
  userAddress?: string;
  /** `"Y"` when Enabled filter is on; omit otherwise. */
  enabled?: string;
  stakedOnly?: boolean;
  /** Prefix match on `pools.symbol`. */
  symbol?: string;
};

/** Mirrors `exchange.orbix.pools.dto.PoolsRsp`. */
export type PoolsRsp = {
  id: number;
  market: PoolsMarket | string;
  poolAddress: string;
  rewardTokenAddress: string;
  symbol: string;
  name: string;
  decimals: number;
  enabled: string;
  paused: string;
  vaultFees?: ApiBigInt | null;
  totalStaked?: ApiBigInt | null;
  accPerShare?: ApiBigInt | null;
  /** Annual rate × 1e18 (backend-computed). */
  apr?: ApiBigInt | null;
  staked?: ApiBigInt | null;
  debt?: ApiBigInt | null;
  /**
   * Client-only optimistic pending reward after `vaultFees` WS deltas.
   * Cleared on REST refetch. When set, UI prefers this over `accPerShare` math.
   */
  clientEarned?: ApiBigInt | null;
};

export type PoolsPaginationReq = PaginationCondition<PoolsListReq>;
export type PoolsPaginationRsp = PaginationRepertory<PoolsRsp>;
