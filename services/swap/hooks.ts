"use client";

import { useApiQuery } from "@/lib/api/hooks";
import { getErcs20Meta, paginationErcs20 } from "@/services/swap/api";
import type { Ercs20PaginationReq, Ercs20PaginationRsp, Ercs20Rsp } from "@/services/swap/types";

export function useErcs20Pagination(
  req: Ercs20PaginationReq,
  options?: { enabled?: boolean; notifyError?: boolean }
) {
  const { enabled = true, notifyError = false } = options ?? {};

  return useApiQuery<Ercs20PaginationRsp>({
    queryKey: ["swap", "ercs20", "pagination", req],
    queryFn: () => paginationErcs20(req),
    enabled,
    notifyError,
    staleTime: 30_000,
  });
}

export function useErcs20Meta(
  contractAddress: string | undefined,
  options?: { enabled?: boolean; notifyError?: boolean }
) {
  const { enabled = true, notifyError = false } = options ?? {};

  return useApiQuery<Ercs20Rsp | null>({
    queryKey: ["swap", "ercs20", "meta", contractAddress],
    queryFn: () => getErcs20Meta(contractAddress ?? ""),
    enabled: enabled && Boolean(contractAddress),
    notifyError,
    staleTime: 30_000,
  });
}
