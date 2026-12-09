/** Spot sequencer REST paths. The client prepends `/api/v1`. */
export const SpotSequencerApi = {
  userBalanceAmount: "/spot/sequencer/user-balances/amount",
  userBalancesAmountPair: "/spot/sequencer/user-balances/amount-pair",
} as const;
