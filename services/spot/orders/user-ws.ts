import type { QueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { ORDER_SIDE_BUY } from "@/lib/market/open-orders-format";
import { apiBigIntToString, parseApiBigInt } from "@/lib/utils/coerce-bigint";
import type {
  OrdersListRsp,
  OrdersRsp,
  OrdersTradeHistoryPaginationRsp,
  OrdersTradeHistoryRsp,
} from "@/services/spot/orders/types";
import { orbixWs } from "@/services/ws/client";
import type {
  SpotWsCancelPush,
  SpotWsCmdFailPush,
  SpotWsCmdSuccessPush,
  SpotWsFillPush,
  SpotWsOrderPush,
} from "@/services/ws/types";

export const spotOpenOrdersQueryKey = ["spot", "orders", "open", "list"] as const;

function toEpochMs(value: number | string): number {
  if (typeof value === "number") return value;
  const trimmed = value.trim();
  if (/^\d+$/.test(trimmed)) return Number(trimmed);
  const parsed = Date.parse(trimmed);
  return Number.isNaN(parsed) ? 0 : parsed;
}

/**
 * Id-like fields may arrive as number, string, or bigint: json-with-bigint promotes
 * integers beyond Number.MAX_SAFE_INTEGER (Java longs, e.g. generated order ids) to bigint.
 */
function isIdLike(value: unknown): boolean {
  return typeof value === "number" || typeof value === "string" || typeof value === "bigint";
}

function isSpotOrderPush(data: unknown): data is SpotWsOrderPush {
  if (data == null || typeof data !== "object") return false;
  const row = data as Record<string, unknown>;
  return isIdLike(row.id) && isIdLike(row.pairId);
}

function isSpotFillPush(data: unknown): data is SpotWsFillPush {
  if (data == null || typeof data !== "object") return false;
  const row = data as Record<string, unknown>;
  return row.orderId != null && row.quantity != null && row.amount != null;
}

function isSpotCancelPush(data: unknown): data is SpotWsCancelPush {
  if (data == null || typeof data !== "object") return false;
  const row = data as Record<string, unknown>;
  return row.orderId != null && typeof row.status === "string";
}

function isSpotCmdFailPush(data: unknown): data is SpotWsCmdFailPush {
  if (data == null || typeof data !== "object") return false;
  const row = data as Record<string, unknown>;
  return (
    row.status === "error" &&
    typeof row.requestId === "string" &&
    typeof row.msg === "string"
  );
}

function isSpotCmdSuccessPush(data: unknown): data is SpotWsCmdSuccessPush {
  if (data == null || typeof data !== "object") return false;
  const row = data as Record<string, unknown>;
  return row.status === "success" && typeof row.msg === "string";
}

function orderFromPush(push: SpotWsOrderPush): OrdersRsp {
  return {
    id: push.id,
    pairId: push.pairId,
    pairCode: push.pairCode,
    makerAmount: push.makerAmount,
    takerAmount: push.takerAmount,
    timeInForce: push.timeInForce,
    expiry: toEpochMs(push.expiry),
    salt: push.salt,
    enginePrice: push.enginePrice,
    enginePriceDecimal: push.enginePriceDecimal,
    quantity: push.quantity,
    side: push.side,
    matchedMakerAmount: push.matchedMakerAmount,
    matchedTakerAmount: push.matchedTakerAmount,
    fee: push.fee,
    status: push.status,
    placedAt: toEpochMs(push.placedAt),
  };
}

function tradeFromFill(push: SpotWsFillPush): OrdersTradeHistoryRsp {
  return {
    pairId: push.pairId,
    pairCode: push.pairCode,
    orderId: push.orderId,
    enginePrice: push.enginePrice,
    enginePriceDecimal: push.enginePriceDecimal,
    quantity: push.quantity,
    amount: push.amount,
    fee: push.fee,
    placeSide: push.placeSide,
    matchedSide: push.matchedSide,
    tradeTime: toEpochMs(push.tradeTime),
    tradeStatus: push.tradeStatus,
    txHash: push.txHash ?? "",
  };
}

function addBigInt(a: OrdersRsp["matchedMakerAmount"], b: OrdersRsp["quantity"]): string {
  const left = parseApiBigInt(a) ?? BigInt(0);
  const right = parseApiBigInt(b) ?? BigInt(0);
  return (left + right).toString();
}

function isOrderFilled(order: OrdersRsp): boolean {
  const qty = parseApiBigInt(order.quantity) ?? BigInt(0);
  if (qty <= BigInt(0)) return false;
  const matchedBase =
    order.side === ORDER_SIDE_BUY
      ? (parseApiBigInt(order.matchedTakerAmount) ?? BigInt(0))
      : (parseApiBigInt(order.matchedMakerAmount) ?? BigInt(0));
  return matchedBase >= qty;
}

function applyOrderPush(queryClient: QueryClient, push: SpotWsOrderPush): void {
  const next = orderFromPush(push);
  const nextId = apiBigIntToString(next.id);
  queryClient.setQueryData<OrdersListRsp>(spotOpenOrdersQueryKey, (prev) => {
    const list = prev ?? [];
    const idx = list.findIndex((row) => apiBigIntToString(row.id) === nextId);
    if (idx < 0) return [next, ...list];
    const copy = list.slice();
    copy[idx] = next;
    return copy;
  });
}

function applyFillPush(queryClient: QueryClient, push: SpotWsFillPush): void {
  // Keep the id as a string: Number() loses precision beyond MAX_SAFE_INTEGER,
  // and bigint !== number comparisons would never match cached rows.
  const orderId = apiBigIntToString(push.orderId);

  queryClient.setQueryData<OrdersListRsp>(spotOpenOrdersQueryKey, (prev) => {
    if (!prev) return prev;
    const idx = prev.findIndex((row) => apiBigIntToString(row.id) === orderId);
    if (idx < 0) return prev;

    const order = prev[idx]!;
    const matchedMakerAmount =
      order.side === ORDER_SIDE_BUY
        ? addBigInt(order.matchedMakerAmount, push.amount)
        : addBigInt(order.matchedMakerAmount, push.quantity);
    const matchedTakerAmount =
      order.side === ORDER_SIDE_BUY
        ? addBigInt(order.matchedTakerAmount, push.quantity)
        : addBigInt(order.matchedTakerAmount, push.amount);

    const updated: OrdersRsp = {
      ...order,
      matchedMakerAmount,
      matchedTakerAmount,
      fee: addBigInt(order.fee, push.fee),
    };

    if (isOrderFilled(updated)) {
      return prev.filter((_, i) => i !== idx);
    }

    const copy = prev.slice();
    copy[idx] = updated;
    return copy;
  });

  queryClient.setQueriesData<OrdersTradeHistoryPaginationRsp>(
    { queryKey: ["spot", "orders", "trade-history", "pagination"] },
    (prev) => {
      if (!prev) return prev;
      const trade = tradeFromFill(push);
      const exists = prev.pageItems.some(
        (row) =>
          apiBigIntToString(row.orderId) === apiBigIntToString(trade.orderId) &&
          row.tradeTime === trade.tradeTime &&
          apiBigIntToString(row.quantity) === apiBigIntToString(trade.quantity)
      );
      if (exists) return prev;
      return {
        ...prev,
        pageItems: [trade, ...prev.pageItems],
        totalCount: prev.totalCount + 1,
      };
    }
  );

  void queryClient.invalidateQueries({ queryKey: ["spot", "sequencer", "user-balances-pair"] });
  void queryClient.invalidateQueries({ queryKey: ["spot", "sequencer", "user-balance"] });
}

function applyCancelPush(queryClient: QueryClient, push: SpotWsCancelPush): void {
  const orderId = apiBigIntToString(push.orderId);

  if (push.status === "Success") {
    queryClient.setQueryData<OrdersListRsp>(spotOpenOrdersQueryKey, (prev) =>
      prev ? prev.filter((row) => apiBigIntToString(row.id) !== orderId) : prev
    );
    void queryClient.invalidateQueries({ queryKey: ["spot", "orders", "history"] });
    void queryClient.invalidateQueries({ queryKey: ["spot", "sequencer", "user-balances-pair"] });
    void queryClient.invalidateQueries({ queryKey: ["spot", "sequencer", "user-balance"] });
    return;
  }

  queryClient.setQueryData<OrdersListRsp>(spotOpenOrdersQueryKey, (prev) => {
    if (!prev) return prev;
    const idx = prev.findIndex((row) => apiBigIntToString(row.id) === orderId);
    if (idx < 0) return prev;
    const copy = prev.slice();
    const status =
      push.status === "Pending"
        ? "Cancelling"
        : push.status === "CancelFailed"
          ? "New"
          : push.status;
    copy[idx] = { ...copy[idx]!, status };
    return copy;
  });
}

/** Fixed backend `cmd` msg → i18n key. Unknown msgs show as-is. */
const CMD_MSG_I18N: Record<string, string> = {
  "place failed: busy": "spot.systemBusy",
  "place failed: invalid owner": "spot.orderFailed",
  "place failed: invalid salt": "spot.orderFailed",
  "place failed: insufficient balance": "spot.insufficientBalance",
  "cancel failed: busy": "spot.systemBusy",
  "cancel failed: invalid owner": "spot.cancelFailed",
  "cancel failed: invalid salt": "spot.cancelFailed",
  "withdraw failed: busy": "spot.systemBusy",
  "withdraw failed: invalid owner": "profile.withdrawFailed",
  "withdraw failed: invalid salt": "profile.withdrawFailed",
  "withdraw failed: insufficient balance": "profile.withdrawFailed",
  "cmd failed: unknown command": "spot.orderFailed",
  "order filled": "spot.orderFilled",
};

function cmdMsgText(msg: string, t: (path: string) => string): string {
  const key = CMD_MSG_I18N[msg];
  return key ? t(key) : msg;
}

function applyCmdFail(
  queryClient: QueryClient,
  push: SpotWsCmdFailPush,
  t: (path: string) => string
): void {
  toast.error(cmdMsgText(push.msg, t));
  void queryClient.invalidateQueries({ queryKey: ["spot", "orders", "open"] });
  void queryClient.invalidateQueries({ queryKey: ["spot", "sequencer", "user-balances-pair"] });
  void queryClient.invalidateQueries({ queryKey: ["spot", "sequencer", "user-balance"] });
}

/** cmd success notice (currently only order filled): toast + refresh the open list (server archived the order). */
function applyCmdSuccess(
  queryClient: QueryClient,
  push: SpotWsCmdSuccessPush,
  t: (path: string) => string
): void {
  toast.success(cmdMsgText(push.msg, t));
  void queryClient.invalidateQueries({ queryKey: ["spot", "orders", "open"] });
}

/**
 * Apply spot user-fanout pushes into React Query caches.
 * Requires an active `user`/`spot` pipe (see `useOrbixUserPipe("spot")`).
 * `t` localizes the fixed backend `cmd` failure msgs.
 */
export function attachSpotUserWsHandlers(
  queryClient: QueryClient,
  t: (path: string) => string
): () => void {
  const offUser = orbixWs.addUserHandler((msg) => {
    if (msg.module !== "spot") return;

    if (msg.channel === "order") {
      if (!isSpotOrderPush(msg.data)) return;
      applyOrderPush(queryClient, msg.data);
      return;
    }
    if (msg.channel === "fill") {
      if (!isSpotFillPush(msg.data)) return;
      applyFillPush(queryClient, msg.data);
      return;
    }
    if (msg.channel === "cancel") {
      if (!isSpotCancelPush(msg.data)) return;
      applyCancelPush(queryClient, msg.data);
      return;
    }
    if (msg.channel === "cmd") {
      if (isSpotCmdFailPush(msg.data)) {
        applyCmdFail(queryClient, msg.data, t);
        return;
      }
      if (isSpotCmdSuccessPush(msg.data)) {
        applyCmdSuccess(queryClient, msg.data, t);
      }
    }
  });

  const offReconnect = orbixWs.addReconnectHandler(() => {
    void queryClient.invalidateQueries({ queryKey: ["spot", "orders", "open"] });
  });

  return () => {
    offUser();
    offReconnect();
  };
}
