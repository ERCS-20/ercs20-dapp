import type {
  MarketWsChannel,
  MarketWsControlMessage,
  MarketWsPushMessage,
} from "@/services/perps/market/types";
import { orbixWs } from "@/services/ws/client";

export type MarketWsMessageHandler = (
  msg: MarketWsPushMessage | MarketWsControlMessage
) => void;

/**
 * Perps market facade over the unified Orbix WebSocket.
 * Subscribe frames always include `module: "perps"`.
 */
export const perpsMarketWs = {
  isConfigured(): boolean {
    return orbixWs.isConfigured();
  },

  addHandler(handler: MarketWsMessageHandler): () => void {
    return orbixWs.addMarketHandler("perps", (msg) => {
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
    orbixWs.subscribe({ module: "perps", channel, pairId, interval });
  },

  unsubscribe(channel: MarketWsChannel, pairId?: number, interval?: string): void {
    orbixWs.unsubscribe({ module: "perps", channel, pairId, interval });
  },
};
