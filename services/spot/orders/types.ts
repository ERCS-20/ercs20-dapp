import type { PaginationCondition, PaginationRepertory } from "@/lib/api/pagination";
import type { ApiBigInt } from "@/lib/utils/coerce-bigint";

/** Query pair by base + quote token (pairCode = `{baseToken}_{quoteToken}`). */
export type GetPairByCodeReq = {
  baseToken: string;
  quoteToken: string;
};

/** POST /orders/pairs/codes */
export type PairsCodesReq = {
  pairs: GetPairByCodeReq[];
};

export type PairsCodesRsp = {
  pairs: PairRsp[];
};

/** Mirrors `exchange.orbix.spot.orders.api.dto.PairRsp`. BigInteger → string in JSON. */
export type PairRsp = {
  id: number;
  pairCode: string;
  blockNumber: string;
  logIndex: number;
  txHash: string;
  baseTokenAddress: string;
  quoteTokenAddress: string;
  minTradeAmount: ApiBigInt;
  maxPriceFluctuation: number;
  issuePrice: string;
  enginePriceDecimal: number;
  /** Unix epoch milliseconds. */
  expiresAt: number;
};

/** Mirrors `exchange.orbix.spot.orders.dto.OrderSaltRsp`. */
export type OrderSaltRsp = {
  /** Order / withdraw anti-replay salt (uint64 as string). */
  salt: string;
};

/** Mirrors `exchange.orbix.spot.orders.dto.PlaceOrderReq`. BigInteger → string in JSON. */
export type PlaceOrderReq = {
  /** Gateway routing / maker shard key — must match makerToken balance id. */
  userBalanceId: number;
  pairId: number;
  maker: string;
  makerToken: string;
  takerToken: string;
  makerAmount: ApiBigInt;
  takerAmount: ApiBigInt;
  timeInForce: number;
  expiry: ApiBigInt;
  salt: ApiBigInt;
  signature: string;
};

/** Mirrors `exchange.orbix.spot.orders.dto.CancelOrderReq`. BigInteger → string in JSON. */
export type CancelOrderReq = {
  /** Gateway routing / ledger shard key — must match order makerToken balance id. */
  userBalanceId: number;
  orderId: ApiBigInt;
  tokenAddress: string;
  salt: ApiBigInt;
  signature: string;
};

/** Mirrors `exchange.orbix.spot.orders.dto.WithdrawReq`. BigInteger → string in JSON. */
export type WithdrawApplyReq = {
  /** Gateway routing / ledger shard key — must match tokenAddress balance id. */
  userBalanceId: number;
  fromAddress: string;
  tokenAddress: string;
  amount: string;
  salt: string;
  signature: string;
};

/** Mirrors `exchange.orbix.spot.orders.dto.OrdersRsp`. BigInteger → string in JSON. */
export type OrdersRsp = {
  /** Order id — Java long; json-with-bigint delivers beyond-safe integers as bigint. */
  id: ApiBigInt;
  pairId: number;
  pairCode: string;
  makerAmount: ApiBigInt;
  takerAmount: ApiBigInt;
  timeInForce: number;
  /** Unix epoch milliseconds. */
  expiry: number;
  salt: ApiBigInt;
  enginePrice: ApiBigInt;
  enginePriceDecimal: number;
  quantity: ApiBigInt;
  side: number;
  matchedMakerAmount: ApiBigInt;
  matchedTakerAmount: ApiBigInt;
  fee: ApiBigInt;
  status: string;
  /** Unix epoch milliseconds. */
  placedAt: number;
};

/** Mirrors `OrdersController.list` — open orders for the JWT user. */
export type OrdersListRsp = OrdersRsp[];

/** Mirrors `exchange.orbix.spot.orders.dto.OrdersHistoryRsp`. BigInteger → string in JSON. */
export type OrdersHistoryRsp = OrdersRsp & {
  /** Unix epoch milliseconds. */
  completedAt: number;
};

/** Mirrors `PaginationCondition<Void>` for order history pagination. */
export type OrdersHistoryPaginationReq = PaginationCondition<Record<string, never>>;
export type OrdersHistoryPaginationRsp = PaginationRepertory<OrdersHistoryRsp>;

/** Mirrors `exchange.orbix.spot.orders.dto.OrdersTradeHistoryRsp`. BigInteger → string in JSON. */
export type OrdersTradeHistoryRsp = {
  pairId: number;
  pairCode: string;
  orderId: ApiBigInt;
  enginePrice: ApiBigInt;
  enginePriceDecimal: number;
  quantity: ApiBigInt;
  amount: ApiBigInt;
  fee: ApiBigInt;
  placeSide: number;
  matchedSide: number;
  /** Unix epoch milliseconds. */
  tradeTime: number;
  tradeStatus: string;
  txHash: string;
};

/** Mirrors `PaginationCondition<Void>` for trade history pagination. */
export type OrdersTradeHistoryPaginationReq = PaginationCondition<Record<string, never>>;
export type OrdersTradeHistoryPaginationRsp = PaginationRepertory<OrdersTradeHistoryRsp>;

/** Mirrors `exchange.orbix.spot.orders.dto.OrdersTradeHistoryOrderListReq`. */
export type OrdersTradeHistoryOrderListReq = {
  orderId: ApiBigInt;
};

export type OrdersTradeHistoryListRsp = OrdersTradeHistoryRsp[];

/** Mirrors `exchange.orbix.spot.orders.dto.OrdersCancelHistoryListReq`. */
export type OrdersCancelHistoryListReq = {
  orderId: ApiBigInt;
};

/** Mirrors `exchange.orbix.spot.orders.dto.OrdersCancelHistoryRsp`. */
export type OrdersCancelHistoryRsp = {
  id: ApiBigInt;
  sequence: ApiBigInt;
  tradeIndex: number;
  pairId: number;
  pairCode: string;
  orderId: ApiBigInt;
  userId: number;
  tokenAddress: string;
  quantity: ApiBigInt;
  amount: ApiBigInt;
  reasonCode: string;
  status: string;
  /** Unix epoch milliseconds. */
  createdAt: number;
  /** Unix epoch milliseconds. */
  updatedAt: number;
};

export type OrdersCancelHistoryListRsp = OrdersCancelHistoryRsp[];

/** Mirrors `exchange.orbix.spot.orders.dto.OrdersRefundListReq`. */
export type OrdersRefundListReq = {
  orderId: ApiBigInt;
};

/** Mirrors `exchange.orbix.spot.orders.dto.OrdersRefundRsp`. */
export type OrdersRefundRsp = {
  orderId: ApiBigInt;
  userId: number;
  pairId: number;
  tokenAddress: string;
  amount: ApiBigInt;
  status: string;
  /** Unix epoch milliseconds. */
  createdAt: number;
  /** Unix epoch milliseconds. */
  updatedAt: number;
};

export type OrdersRefundListRsp = OrdersRefundRsp[];

/** Mirrors `exchange.orbix.spot.orders.dto.UserPairRsp`. */
export type UserPairRsp = {
  id: number;
  pairId: number;
  sortOrder: number;
};

/** Mirrors `exchange.orbix.spot.orders.dto.UserPairsRsp`. */
export type UserPairsRsp = {
  pairs: UserPairRsp[];
};

/** Mirrors `exchange.orbix.spot.orders.dto.UserPairAddReq`. */
export type UserPairAddReq = {
  pairId: number;
};

/** Mirrors `exchange.orbix.spot.orders.dto.UserPairDeleteReq`. */
export type UserPairDeleteReq = {
  pairId: number;
};

/** Mirrors `exchange.orbix.spot.orders.dto.UserPairsReorderReq`. */
export type UserPairsReorderReq = {
  pairIds: number[];
};
