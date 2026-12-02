"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";

import { useApiQuery } from "@/lib/api/hooks";
import { parseApiBigInt, type ApiBigInt } from "@/lib/utils/coerce-bigint";
import { getErcs20Meta, paginationErcs20 } from "@/services/swap/api";
import { swapMarketWs, type SwapWsMessageHandler } from "@/services/swap/ws";
import type { Ercs20PaginationReq, Ercs20PaginationRsp, Ercs20Rsp } from "@/services/swap/types";

export function ercs20MetaQueryKey(contractAddress: string) {
  return ["swap", "ercs20", "meta", contractAddress] as const;
}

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
    queryKey: ercs20MetaQueryKey(contractAddress ?? ""),
    queryFn: () => getErcs20Meta(contractAddress ?? ""),
    enabled: enabled && Boolean(contractAddress),
    notifyError,
    staleTime: 30_000,
  });
}

function readApiBigInt(value: unknown): ApiBigInt | null {
  if (typeof value !== "string" && typeof value !== "number" && typeof value !== "bigint") {
    return null;
  }
  return parseApiBigInt(value) == null ? null : value;
}

function readSyncReserves(data: unknown): { tokenReserve: ApiBigInt; usdcReserve: ApiBigInt } | null {
  if (data == null || typeof data !== "object") return null;
  const row = data as Record<string, unknown>;
  const tokenReserve = readApiBigInt(row.tokenReserve);
  const usdcReserve = readApiBigInt(row.usdcReserve);
  if (tokenReserve == null || usdcReserve == null) return null;
  return { tokenReserve, usdcReserve };
}

function readPrevClose(data: unknown): ApiBigInt | null {
  if (data == null || typeof data !== "object") return null;
  return readApiBigInt((data as Record<string, unknown>).prevClose);
}

/**
 * After REST meta: subscribe `sync` and `prevClose` for `ercs_20.id`.
 * Each channel patches only its own fields. Reconnect refetches the row;
 * the server does not replay missed frames.
 */
export function useSwapMarketWs(
  contractAddress: string | undefined,
  pairId: number | undefined
) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (
      !contractAddress ||
      pairId == null ||
      !Number.isInteger(pairId) ||
      !swapMarketWs.isConfigured()
    ) {
      return;
    }

    const queryKey = ercs20MetaQueryKey(contractAddress);
    const onMessage: SwapWsMessageHandler = (msg) => {
      if (!("channel" in msg) || msg.pairId !== pairId) return;
      if (msg.channel === "sync") {
        const reserves = readSyncReserves(msg.data);
        if (!reserves) return;
        queryClient.setQueryData<Ercs20Rsp | null>(queryKey, (prev) =>
          prev ? { ...prev, ...reserves } : prev
        );
        return;
      }
      const prevClose = readPrevClose(msg.data);
      if (prevClose == null) return;
      queryClient.setQueryData<Ercs20Rsp | null>(queryKey, (prev) =>
        prev ? { ...prev, prevClose } : prev
      );
    };
    const onReconnect = () => {
      void queryClient.invalidateQueries({ queryKey });
    };

    const offMessage = swapMarketWs.addHandler(onMessage);
    const offReconnect = swapMarketWs.addReconnectHandler(onReconnect);
    swapMarketWs.subscribe("sync", pairId);
    swapMarketWs.subscribe("prevClose", pairId);

    return () => {
      offMessage();
      offReconnect();
      swapMarketWs.unsubscribe("sync", pairId);
      swapMarketWs.unsubscribe("prevClose", pairId);
    };
  }, [contractAddress, pairId, queryClient]);
}
