import type {
  MarketWsChannel,
  MarketWsControlMessage,
  MarketWsPushMessage,
} from "@/services/spot/market/types";
import { orbixWs } from "@/services/ws/client";

export type MarketWsMessageHandler = (
  msg: MarketWsPushMessage | MarketWsControlMessage
) => void;

/**
 * Spot market facade over the unified Orbix WebSocket.
 * Subscribe frames always include `module: "spot"`.
 */
export const spotMarketWs = {
  isConfigured(): boolean {
    return orbixWs.isConfigured();
  },

  addHandler(handler: MarketWsMessageHandler): () => void {
    return orbixWs.addMarketHandler("spot", (msg) => {
      if ("op" in msg) {
        handler(msg);
        return;
      }
      handler(msg as MarketWsPushMessage);
    });
  },

  addReconnectHandler(handler: () => void): () => void {
    return orbixWs.addReconnectHandler(handler);
  },

  subscribe(channel: MarketWsChannel, pairId?: number, interval?: string): void {
    orbixWs.subscribe({ module: "spot", channel, pairId, interval });
  },

  unsubscribe(channel: MarketWsChannel, pairId?: number, interval?: string): void {
    orbixWs.unsubscribe({ module: "spot", channel, pairId, interval });
  },
};
