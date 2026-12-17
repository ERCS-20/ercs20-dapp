export const STAKE_SYMBOL = "OBX";
export const STAKE_DECIMALS = 18;

export type PoolMarket = "spot" | "perps";

/** View model for `PoolCard` (formatted display strings). */
export type PoolCardModel = {
  id: string;
  market: PoolMarket;
  poolAddress?: string;
  rewardTokenAddress?: string;
  symbol: string;
  name: string;
  /** Display percent without `%` suffix; `null` when unavailable. */
  apr: string | null;
  rewards: string;
  staked: string;
  open: boolean;
  stakedByMe: boolean;
  myRewards: string;
  myStaked: string;
  balance: string;
  canHarvest: boolean;
  canUnstake: boolean;
};
