"use client";

import { useApiQuery } from "@/lib/api/hooks";
import { getSequencerPairBalances, getSequencerUserBalance } from "@/services/spot/sequencer/api";
import type {
  SequencerUserBalanceRsp,
  SequencerUserBalancesPairRsp,
} from "@/services/spot/sequencer/types";

export function sequencerUserBalanceQueryKey(tokenAddress: string) {
  return ["spot", "sequencer", "user-balance", tokenAddress.toLowerCase()] as const;
}

export function sequencerPairBalancesQueryKey(
  baseTokenAddress: string,
  quoteTokenAddress: string
) {
  return [
    "spot",
    "sequencer",
    "user-balances-pair",
    baseTokenAddress.toLowerCase(),
    quoteTokenAddress.toLowerCase(),
  ] as const;
}

/** Single-token spot balance from the sequencer. */
export function useSequencerUserBalance(
  tokenAddress: string | undefined,
  options?: { enabled?: boolean; notifyError?: boolean }
) {
  const { enabled = true, notifyError = false } = options ?? {};

  return useApiQuery<SequencerUserBalanceRsp>({
    queryKey: sequencerUserBalanceQueryKey(tokenAddress ?? ""),
    queryFn: () =>
      getSequencerUserBalance({
        tokenAddress: tokenAddress!,
      }),
    enabled: enabled && Boolean(tokenAddress),
    notifyError,
    staleTime: 30_000,
  });
}

/** Pair base/quote spot balances from the sequencer. */
export function useSequencerPairBalances(
  baseTokenAddress: string | undefined,
  quoteTokenAddress: string | undefined,
  options?: { enabled?: boolean; notifyError?: boolean }
) {
  const { enabled = true, notifyError = false } = options ?? {};

  return useApiQuery<SequencerUserBalancesPairRsp>({
    queryKey: sequencerPairBalancesQueryKey(baseTokenAddress ?? "", quoteTokenAddress ?? ""),
    queryFn: () =>
      getSequencerPairBalances({
        baseTokenAddress: baseTokenAddress!,
        quoteTokenAddress: quoteTokenAddress!,
      }),
    enabled: enabled && Boolean(baseTokenAddress && quoteTokenAddress),
    notifyError,
    staleTime: 30_000,
  });
}
