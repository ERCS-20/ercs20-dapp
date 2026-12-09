import type { ApiBigInt } from "@/lib/utils/coerce-bigint";

/** POST /spot/sequencer/user-balances/amount */
export type SequencerUserBalanceReq = {
  userBalancesId: number;
  tokenAddress: string;
};

/** BigInteger → string in JSON. */
export type SequencerUserBalanceRsp = {
  /** Ledger id for this token — required for withdraw / cancel routing. */
  userBalanceId: number | null;
  balance: ApiBigInt;
};

/** POST /spot/sequencer/user-balances/amount-pair */
export type SequencerUserBalancesPairReq = {
  baseUserBalancesId: number;
  baseTokenAddress: string;
  quoteUserBalancesId: number;
  quoteTokenAddress: string;
};

/**
 * A null balance means that side has no ledger row (not queried). A queried zero stays `0`.
 */
export type SequencerUserBalancesPairRsp = {
  /** Ledger id for base token — used as `userBalanceId` when selling. */
  baseUserBalanceId: number | null;
  baseBalance: ApiBigInt | null;
  /** Ledger id for quote token — used as `userBalanceId` when buying. */
  quoteUserBalanceId: number | null;
  quoteBalance: ApiBigInt | null;
};
