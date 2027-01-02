/** Spot sequencer REST paths. The client prepends `/api/v1`. */
export const SpotSequencerApi = {
  accountAmount: "/spot/sequencer/accounts/amount",
  accountsAmountPair: "/spot/sequencer/accounts/amount-pair",
} as const;
