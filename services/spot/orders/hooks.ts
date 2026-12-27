"use client";

import { useQueryClient } from "@tanstack/react-query";

import { useApiMutation, useApiQuery } from "@/lib/api/hooks";
import { apiBigIntToString } from "@/lib/utils/coerce-bigint";
import { addUserPair, applyWithdraw, cancelOrder, deleteUserPair, getOrderSalt, getPairByCode, listOrders, listOrdersCancelHistory, listOrdersRefundHistory, listOrdersTradeHistoryByOrder, listUserPairs, paginationOrdersHistory, paginationOrdersTradeHistory, placeOrder, reorderUserPairs } from "@/services/spot/orders/api";
import {
  getSpotPairsByCodes,
  peekSpotPairsByCodes,
  type SpotPairCodeCache,
} from "@/services/spot/orders/pairs-by-codes";
import type {
  CancelOrderReq,
  OrderSaltRsp,
  OrdersHistoryPaginationReq,
  OrdersHistoryPaginationRsp,
  OrdersListRsp,
  OrdersCancelHistoryListReq,
  OrdersCancelHistoryListRsp,
  OrdersRefundListReq,
  OrdersRefundListRsp,
  OrdersTradeHistoryListRsp,
  OrdersTradeHistoryOrderListReq,
  OrdersTradeHistoryPaginationReq,
  OrdersTradeHistoryPaginationRsp,
  GetPairByCodeReq,
  PairRsp,
  PlaceOrderReq,
  UserPairAddReq,
  UserPairDeleteReq,
  UserPairsReorderReq,
  UserPairsRsp,
  WithdrawApplyReq,
} from "@/services/spot/orders/types";

export function pairByCodeQueryKey(baseToken: string, quoteToken: string) {
  return ["spot", "orders", "pair", baseToken.toLowerCase(), quoteToken.toLowerCase()] as const;
}

export function usePairByCode(
  baseToken: string | undefined,
  quoteToken: string | undefined,
  options?: { enabled?: boolean; notifyError?: boolean }
) {
  const { enabled = true, notifyError = false } = options ?? {};

  return useApiQuery<PairRsp>({
    queryKey: pairByCodeQueryKey(baseToken ?? "", quoteToken ?? ""),
    queryFn: () =>
      getPairByCode({
        baseToken: baseToken!,
        quoteToken: quoteToken!,
      }),
    enabled: enabled && Boolean(baseToken && quoteToken),
    notifyError,
    retry: false,
    staleTime: 60_000,
  });
}

export function spotPairsByCodesQueryKey(pairs: readonly GetPairByCodeReq[]) {
  const codes = pairs
    .map((pair) => `${pair.baseToken.trim().toUpperCase()}_${pair.quoteToken.trim().toUpperCase()}`)
    .filter((code) => code !== "_")
    .sort();
  return ["spot", "orders", "pairs", "codes", codes] as const;
}

/**
 * Dashboard pair lookup via localStorage, then `POST /pairs/codes` for misses.
 * Cached fields: pairId, pairCode, enginePriceDecimal, issuePrice.
 */
export function useSpotPairsByCodes(
  pairs: readonly GetPairByCodeReq[],
  options?: { enabled?: boolean; notifyError?: boolean }
) {
  const { enabled = true, notifyError = false } = options ?? {};
  const reqs = pairs.filter((pair) => pair.baseToken.trim() && pair.quoteToken.trim());

  return useApiQuery<{ pairs: SpotPairCodeCache[] }>({
    queryKey: spotPairsByCodesQueryKey(reqs),
    queryFn: async () => ({ pairs: await getSpotPairsByCodes(reqs) }),
    placeholderData: () => {
      const cached = peekSpotPairsByCodes(reqs);
      return cached.length > 0 ? { pairs: cached } : undefined;
    },
    enabled: enabled && reqs.length > 0,
    notifyError,
    staleTime: 60_000,
  });
}

/** Fetch a fresh order/withdraw salt before EIP-712 signing. */
export function useOrderSalt() {
  return useApiMutation<OrderSaltRsp, Error, void>({
    mutationFn: () => getOrderSalt(),
  });
}

export function useOrdersList(options?: { enabled?: boolean; notifyError?: boolean }) {
  const { enabled = true, notifyError = false } = options ?? {};

  return useApiQuery<OrdersListRsp>({
    queryKey: ["spot", "orders", "open", "list"],
    queryFn: () => listOrders(),
    enabled,
    notifyError,
    staleTime: 30_000,
  });
}

export function useOrdersHistoryPagination(
  req: OrdersHistoryPaginationReq,
  options?: { enabled?: boolean; notifyError?: boolean }
) {
  const { enabled = true, notifyError = false } = options ?? {};

  return useApiQuery<OrdersHistoryPaginationRsp>({
    queryKey: ["spot", "orders", "history", "pagination", req],
    queryFn: () => paginationOrdersHistory(req),
    enabled,
    notifyError,
    staleTime: 30_000,
  });
}

export function useOrdersTradeHistoryByOrder(
  req: OrdersTradeHistoryOrderListReq,
  options?: { enabled?: boolean; notifyError?: boolean }
) {
  const { enabled = true, notifyError = false } = options ?? {};
  const orderId = apiBigIntToString(req.orderId);

  return useApiQuery<OrdersTradeHistoryListRsp>({
    queryKey: ["spot", "orders", "trade-history", "list-by-order", orderId],
    queryFn: () => listOrdersTradeHistoryByOrder({ orderId }),
    enabled: enabled && Boolean(orderId),
    notifyError,
    staleTime: 30_000,
  });
}

export function useOrdersCancelHistoryList(
  req: OrdersCancelHistoryListReq,
  options?: { enabled?: boolean; notifyError?: boolean }
) {
  const { enabled = true, notifyError = false } = options ?? {};
  const orderId = apiBigIntToString(req.orderId);

  return useApiQuery<OrdersCancelHistoryListRsp>({
    queryKey: ["spot", "orders", "cancel-history", "list", orderId],
    queryFn: () => listOrdersCancelHistory({ orderId }),
    enabled: enabled && Boolean(orderId),
    notifyError,
    staleTime: 30_000,
  });
}

export function useOrdersRefundHistoryList(
  req: OrdersRefundListReq,
  options?: { enabled?: boolean; notifyError?: boolean }
) {
  const { enabled = true, notifyError = false } = options ?? {};
  const orderId = apiBigIntToString(req.orderId);

  return useApiQuery<OrdersRefundListRsp>({
    queryKey: ["spot", "orders", "refund-history", "list", orderId],
    queryFn: () => listOrdersRefundHistory({ orderId }),
    enabled: enabled && Boolean(orderId),
    notifyError,
    staleTime: 30_000,
  });
}

export function useOrdersTradeHistoryPagination(
  req: OrdersTradeHistoryPaginationReq,
  options?: { enabled?: boolean; notifyError?: boolean }
) {
  const { enabled = true, notifyError = false } = options ?? {};

  return useApiQuery<OrdersTradeHistoryPaginationRsp>({
    queryKey: ["spot", "orders", "trade-history", "pagination", req],
    queryFn: () => paginationOrdersTradeHistory(req),
    enabled,
    notifyError,
    staleTime: 30_000,
  });
}

export function useApplyWithdraw() {
  const queryClient = useQueryClient();

  return useApiMutation<void, Error, WithdrawApplyReq>({
    mutationFn: (req) => applyWithdraw(req),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["spot", "accounts"] });
    },
  });
}

export function usePlaceOrder() {
  const queryClient = useQueryClient();

  return useApiMutation<void, Error, PlaceOrderReq>({
    mutationFn: (req) => placeOrder(req),
    // Form maps ErrorCode → i18n (e.g. INSUFFICIENT_BALANCE → 余额不足).
    notifyError: false,
    onSuccess: () => {
      // Open orders are maintained in real time by the spot WS `order` push
      // (attachSpotUserWsHandlers → applyOrderPush). Do NOT invalidate them here:
      // the refetch can return a stale list (the just-placed order is not yet
      // visible to the list query) and overwrite the WS-added order, making it
      // flash and then disappear. Balances still need a refresh.
      void queryClient.invalidateQueries({ queryKey: ["spot", "sequencer", "user-balances-pair"] });
    },
  });
}

export function userPairsQueryKey() {
  return ["spot", "orders", "user-pairs"] as const;
}

/** POST /orders/userPairs/pairs — favorite / pinned pairs for the signed-in user. */
export function useUserPairs(options?: {
  enabled?: boolean;
  notifyError?: boolean;
}) {
  const { enabled = true, notifyError = false } = options ?? {};

  return useApiQuery<UserPairsRsp>({
    queryKey: userPairsQueryKey(),
    queryFn: () => listUserPairs(),
    enabled,
    notifyError,
    staleTime: 30_000,
  });
}

export function useAddUserPair() {
  const queryClient = useQueryClient();

  return useApiMutation<UserPairsRsp, Error, UserPairAddReq>({
    mutationFn: (req) => addUserPair(req),
    onSuccess: (data) => {
      queryClient.setQueryData(userPairsQueryKey(), data);
      void queryClient.invalidateQueries({
        queryKey: ["spot", "market", "pairs", "ids"],
      });
    },
  });
}

export function useDeleteUserPair() {
  const queryClient = useQueryClient();

  return useApiMutation<UserPairsRsp, Error, UserPairDeleteReq>({
    mutationFn: (req) => deleteUserPair(req),
    onSuccess: (data) => {
      queryClient.setQueryData(userPairsQueryKey(), data);
      void queryClient.invalidateQueries({
        queryKey: ["spot", "market", "pairs", "ids"],
      });
    },
  });
}

export function useReorderUserPairs() {
  const queryClient = useQueryClient();

  return useApiMutation<void, Error, UserPairsReorderReq>({
    mutationFn: (req) => reorderUserPairs(req),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: userPairsQueryKey() });
      void queryClient.invalidateQueries({
        queryKey: ["spot", "market", "pairs", "ids"],
      });
    },
  });
}

export function useCancelOrder() {
  const queryClient = useQueryClient();

  return useApiMutation<void, Error, CancelOrderReq>({
    mutationFn: (req) => cancelOrder(req),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["spot", "orders", "open"] });
      void queryClient.invalidateQueries({ queryKey: ["spot", "orders", "history"] });
      void queryClient.invalidateQueries({ queryKey: ["spot", "sequencer", "user-balances-pair"] });
      void queryClient.invalidateQueries({ queryKey: ["spot", "sequencer", "user-balance"] });
    },
  });
}
