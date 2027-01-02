"use client";

import { useApiQuery } from "@/lib/api/hooks";
import { getSequencerPairBalances, getSequencerAccount } from "@/services/spot/sequencer/api";
import type {
  SequencerAccountRsp,
  SequencerAccountsPairRsp,
} from "@/services/spot/sequencer/types";

export function sequencerAccountQueryKey(tokenAddress: string) {
  return ["spot", "sequencer", "account", tokenAddress.toLowerCase()] as const;
}

export function sequencerPairBalancesQueryKey(
  baseTokenAddress: string,
  quoteTokenAddress: string
) {
  return [
    "spot",
    "sequencer",
    "accounts-pair",
    baseTokenAddress.toLowerCase(),
    quoteTokenAddress.toLowerCase(),
  ] as const;
}

/** Single-token spot balance from the sequencer. */
export function useSequencerAccount(
  tokenAddress: string | undefined,
  options?: { enabled?: boolean; notifyError?: boolean }
) {
  const { enabled = true, notifyError = false } = options ?? {};

  return useApiQuery<SequencerAccountRsp>({
    queryKey: sequencerAccountQueryKey(tokenAddress ?? ""),
    queryFn: () =>
      getSequencerAccount({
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

  return useApiQuery<SequencerAccountsPairRsp>({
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
