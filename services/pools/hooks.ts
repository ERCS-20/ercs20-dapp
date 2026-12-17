"use client";

import {
  useInfiniteQuery,
  useQueryClient,
  type InfiniteData,
} from "@tanstack/react-query";
import { useEffect } from "react";

import { notifyApiError } from "@/lib/api/notify-error";
import { applyVaultFeesDelta, poolVaultKey } from "@/lib/pools/vault-fees";
import { parseApiBigInt } from "@/lib/utils/coerce-bigint";
import { paginationPools } from "@/services/pools/api";
import type { PoolsListReq, PoolsPaginationRsp } from "@/services/pools/types";
import { poolsMarketWs } from "@/services/pools/ws";

export const POOLS_PAGE_SIZE = 20;

export function poolsPaginationQueryKey(condition: PoolsListReq) {
  return ["pools", "pagination", condition] as const;
}

export function usePoolsPagination(
  condition: PoolsListReq,
  options?: { enabled?: boolean; notifyError?: boolean }
) {
  const { enabled = true, notifyError = true } = options ?? {};

  const query = useInfiniteQuery({
    queryKey: poolsPaginationQueryKey(condition),
    queryFn: ({ pageParam }) =>
      paginationPools({
        currentPage: pageParam,
        pageSize: POOLS_PAGE_SIZE,
        condition,
      }),
    initialPageParam: 1,
    getNextPageParam: (lastPage: PoolsPaginationRsp, _pages, lastPageParam: number) => {
      const count = lastPage.pageItems?.length ?? 0;
      if (count < POOLS_PAGE_SIZE) return undefined;
      return lastPageParam + 1;
    },
    enabled,
    staleTime: 15_000,
  });

  useEffect(() => {
    if (!notifyError || !query.isError) return;
    notifyApiError(query.error);
  }, [notifyError, query.isError, query.error]);

  return query;
}

/**
 * Subscribe `pools` / `vaultFees` while the pools page is mounted.
 * Patches cached list rows: vaultFees += amount; My rewards += (amount/2)×share.
 * Reconnect invalidates list queries so REST re-seeds the baseline.
 */
export function usePoolsVaultFeesWs(enabled = true) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!enabled || !poolsMarketWs.isConfigured()) return;

    const offMessage = poolsMarketWs.addHandler((msg) => {
      if (!("channel" in msg) || msg.channel !== "vaultFees") return;
      const deltas = new Map<string, bigint>();
      for (const item of msg.data) {
        const amount = parseApiBigInt(item.amount);
        if (amount == null || amount <= BigInt(0)) continue;
        const key = poolVaultKey(item.pool, item.token);
        deltas.set(key, (deltas.get(key) ?? BigInt(0)) + amount);
      }
      if (deltas.size === 0) return;

      queryClient.setQueriesData<InfiniteData<PoolsPaginationRsp>>(
        { queryKey: ["pools", "pagination"] },
        (prev) => {
          if (!prev) return prev;
          let changed = false;
          const pages = prev.pages.map((page) => {
            let pageChanged = false;
            const pageItems = (page.pageItems ?? []).map((row) => {
              const delta = deltas.get(
                poolVaultKey(row.poolAddress, row.rewardTokenAddress)
              );
              if (delta == null) return row;
              pageChanged = true;
              changed = true;
              return applyVaultFeesDelta(row, delta);
            });
            return pageChanged ? { ...page, pageItems } : page;
          });
          return changed ? { ...prev, pages } : prev;
        }
      );
    });

    const offReconnect = poolsMarketWs.addReconnectHandler(() => {
      void queryClient.invalidateQueries({ queryKey: ["pools", "pagination"] });
    });

    poolsMarketWs.subscribeVaultFees();

    return () => {
      offMessage();
      offReconnect();
      poolsMarketWs.unsubscribeVaultFees();
    };
  }, [enabled, queryClient]);
}
