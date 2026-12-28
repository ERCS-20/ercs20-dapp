import type { ApiBigInt } from "@/lib/utils/coerce-bigint";
import type { MarketWsChannel } from "@/lib/market/dto";

/** Business modules that carry market (or pools) pushes. */
export type OrbixWsMarketModule = "spot" | "perps" | "swap" | "pools";

/** Subscribe `module` values including the user fan-out. */
export type OrbixWsModule = OrbixWsMarketModule | "user";

export type OrbixWsSwapChannel = "sync" | "prevClose";
export type OrbixWsPoolsChannel = "vaultFees";

/** User subscribe pipes (`module: "user"`). Not used as push `channel` for trade receipts. */
export type OrbixWsUserPipe =
  | "notification"
  | "spot"
  | "perps"
  | "swap"
  | "pools";

/** Channels used in subscribe/unsubscribe frames. */
export type OrbixWsSubscribeChannel =
  | MarketWsChannel
  | OrbixWsSwapChannel
  | OrbixWsPoolsChannel
  | OrbixWsUserPipe;

/** User push kind channels (arrive after subscribing the matching product pipe). */
export type OrbixWsUserPushChannel =
  | "notification"
  | "order"
  | "fill"
  | "cancel"
  | "cmd";

export type OrbixWsClientMessage = {
  op: "ping" | "subscribe" | "unsubscribe" | "auth" | "logout";
  module?: OrbixWsModule;
  channel?: OrbixWsSubscribeChannel;
  pairId?: number;
  interval?: string;
  token?: string;
};

export type OrbixWsControlMessage =
  | { op: "pong" }
  | { op: "error"; code?: string; message?: string }
  | { op: "auth"; userId: number }
  | { op: "logout" };

export type OrbixWsMarketPushMessage = {
  module: OrbixWsMarketModule;
  channel: string;
  /** `pairs` / `vaultFees` may be null. */
  pairId: number | null;
  data: unknown;
};

export type OrbixWsUserPushMessage = {
  /** Business source; notifications use `user`. */
  module: OrbixWsMarketModule | "user";
  channel: OrbixWsUserPushChannel | string;
  userId: number;
  data: unknown;
};

export type OrbixWsPushMessage = OrbixWsMarketPushMessage | OrbixWsUserPushMessage;

export type OrbixWsMessage = OrbixWsPushMessage | OrbixWsControlMessage;

export type OrbixWsSubscribeArgs = {
  module: OrbixWsModule;
  channel: OrbixWsSubscribeChannel;
  pairId?: number;
  interval?: string;
};

/** Spot `order` user push — mirrors open-order REST. */
export type SpotWsOrderPush = {
  /** Order id — Java long; json-with-bigint may deliver it as bigint. */
  id: ApiBigInt;
  pairId: number;
  pairCode: string;
  makerAmount: ApiBigInt;
  takerAmount: ApiBigInt;
  timeInForce: number;
  expiry: number | string;
  salt: ApiBigInt;
  enginePrice: ApiBigInt;
  enginePriceDecimal: number;
  quantity: ApiBigInt;
  side: number;
  matchedMakerAmount: ApiBigInt;
  matchedTakerAmount: ApiBigInt;
  fee: ApiBigInt;
  status: string;
  placedAt: number | string;
};

/** Spot `fill` user push — mirrors trade-history REST. */
export type SpotWsFillPush = {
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
  tradeTime: number | string;
  tradeStatus: string;
  txHash: string | null;
};

/** Spot `cancel` user push. */
export type SpotWsCancelPush = {
  orderId: ApiBigInt;
  status: "Pending" | "CancelFailed" | "Success" | string;
};

/** Spot `cmd` user push — command failed before sequencer acceptance. */
export type SpotWsCmdFailPush = {
  status: "error";
  requestId: string;
  msg: string;
};

/** Spot `cmd` user push — success notification (currently: order fully filled). */
export type SpotWsCmdSuccessPush = {
  status: "success";
  msg: string;
};

export function isOrbixWsControlMessage(msg: unknown): msg is OrbixWsControlMessage {
  if (msg == null || typeof msg !== "object") return false;
  const op = (msg as Record<string, unknown>).op;
  return op === "pong" || op === "error" || op === "auth" || op === "logout";
}

export function isOrbixWsUserPush(msg: unknown): msg is OrbixWsUserPushMessage {
  if (msg == null || typeof msg !== "object") return false;
  const m = msg as Record<string, unknown>;
  return (
    typeof m.channel === "string" &&
    typeof m.module === "string" &&
    typeof m.userId === "number" &&
    !("op" in m)
  );
}

export function isOrbixWsMarketPush(msg: unknown): msg is OrbixWsMarketPushMessage {
  if (msg == null || typeof msg !== "object") return false;
  const m = msg as Record<string, unknown>;
  if ("op" in m || typeof m.userId === "number") return false;
  return (
    typeof m.channel === "string" &&
    typeof m.module === "string" &&
    (typeof m.pairId === "number" || m.pairId == null)
  );
}
