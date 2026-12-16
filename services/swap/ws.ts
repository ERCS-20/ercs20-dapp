import { orbixWs } from "@/services/ws/client";
import type { OrbixWsControlMessage, OrbixWsMarketPushMessage } from "@/services/ws/types";

/** Swap market channels. `pairId` is `ercs_20.id`. */
export type SwapWsChannel = "sync" | "prevClose";

export type SwapWsPushMessage = {
  module: "swap";
  channel: SwapWsChannel;
  pairId: number;
  data: unknown;
};

export type SwapWsControlMessage = OrbixWsControlMessage;

export type SwapWsMessageHandler = (msg: SwapWsPushMessage | SwapWsControlMessage) => void;

function isSwapPush(msg: OrbixWsMarketPushMessage): msg is SwapWsPushMessage {
  return (
    msg.module === "swap" &&
    (msg.channel === "sync" || msg.channel === "prevClose") &&
    typeof msg.pairId === "number"
  );
}

/**
 * Swap market facade over the unified Orbix WebSocket.
 * Subscribe frames always include `module: "swap"`.
 */
export const swapMarketWs = {
  isConfigured(): boolean {
    return orbixWs.isConfigured();
  },

  addHandler(handler: SwapWsMessageHandler): () => void {
    return orbixWs.addMarketHandler("swap", (msg) => {
      if ("op" in msg) {
        handler(msg);
        return;
      }
      if (!isSwapPush(msg)) return;
      handler(msg);
    });
  },

  addReconnectHandler(handler: () => void): () => void {
    return orbixWs.addReconnectHandler(handler);
  },

  subscribe(channel: SwapWsChannel, pairId: number): void {
    orbixWs.subscribe({ module: "swap", channel, pairId });
  },

  unsubscribe(channel: SwapWsChannel, pairId: number): void {
    orbixWs.unsubscribe({ module: "swap", channel, pairId });
  },
};
