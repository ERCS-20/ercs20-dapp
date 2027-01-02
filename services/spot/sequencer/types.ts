import type { ApiBigInt } from "@/lib/utils/coerce-bigint";

/** POST /spot/sequencer/accounts/amount */
export type SequencerAccountReq = {
  accountId: number;
  tokenAddress: string;
};

/** BigInteger → string in JSON. */
export type SequencerAccountRsp = {
  /** Ledger id for this token — required for withdraw / cancel routing. */
  accountId: number | null;
  balance: ApiBigInt;
};

/** POST /spot/sequencer/accounts/amount-pair */
export type SequencerAccountsPairReq = {
  baseAccountId: number;
  baseTokenAddress: string;
  quoteAccountId: number;
  quoteTokenAddress: string;
};

/**
 * A null balance means that side has no ledger row (not queried). A queried zero stays `0`.
 */
export type SequencerAccountsPairRsp = {
  /** Ledger id for base token — used as `accountId` when selling. */
  baseAccountId: number | null;
  baseBalance: ApiBigInt | null;
  /** Ledger id for quote token — used as `accountId` when buying. */
  quoteAccountId: number | null;
  quoteBalance: ApiBigInt | null;
};
