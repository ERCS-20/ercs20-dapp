"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { useEffect } from "react";

import { notifyApiError } from "@/lib/api/notify-error";
import { paginationPools } from "@/services/pools/api";
import type { PoolsListReq, PoolsPaginationRsp } from "@/services/pools/types";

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
