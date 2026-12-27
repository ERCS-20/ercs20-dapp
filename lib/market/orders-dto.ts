import type { ApiBigInt } from "@/lib/utils/coerce-bigint";

/** Shared order list DTOs used by open-orders formatters (spot + perps). */

export type OrdersRsp = {
  /** Order id — Java long; may arrive as bigint/string beyond Number.MAX_SAFE_INTEGER. */
  id: ApiBigInt;
  pairId: number;
  pairCode: string;
  makerAmount: ApiBigInt;
  takerAmount: ApiBigInt;
  timeInForce: number;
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
  placedAt: number;
};

export type OrdersHistoryRsp = OrdersRsp & {
  completedAt: number;
};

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
  tradeTime: number;
  tradeStatus: string;
  txHash: string;
};
