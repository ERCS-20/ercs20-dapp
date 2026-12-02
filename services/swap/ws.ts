import { JSONParse, JSONStringify } from "@/lib/api/json-with-bigint";
import { getSwapMarketWsUrl } from "@/lib/config/public-env";

const PING_MS = 30_000;
const RECONNECT_BASE_MS = 1_000;
const RECONNECT_MAX_MS = 30_000;

/** Swap market channels. `pairId` is `ercs_20.id`. */
export type SwapWsChannel = "sync" | "prevClose";

type SwapWsClientMessage = {
  op: "ping" | "subscribe" | "unsubscribe";
  channel?: SwapWsChannel;
  pairId?: number;
};

export type SwapWsPushMessage = {
  channel: SwapWsChannel;
  pairId: number;
  data: unknown;
};

export type SwapWsControlMessage = {
  op: "pong" | "error";
  code?: string;
  message?: string;
};

export type SwapWsMessageHandler = (msg: SwapWsPushMessage | SwapWsControlMessage) => void;

type SubEntry = {
  channel: SwapWsChannel;
  pairId: number;
  count: number;
};

function isPushMessage(msg: unknown): msg is SwapWsPushMessage {
  if (msg == null || typeof msg !== "object") return false;
  const row = msg as Record<string, unknown>;
  return (
    (row.channel === "sync" || row.channel === "prevClose") &&
    typeof row.pairId === "number"
  );
}

function isControlMessage(msg: unknown): msg is SwapWsControlMessage {
  if (msg == null || typeof msg !== "object") return false;
  const row = msg as Record<string, unknown>;
  return row.op === "pong" || row.op === "error";
}

/**
 * Native WebSocket for `swap-market-ws` (`/ws/market`).
 * Ref-counted subscribe; JSON ping every 30s; exponential reconnect.
 */
class SwapMarketWsClient {
  private ws: WebSocket | null = null;
  private pingTimer: ReturnType<typeof setInterval> | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private reconnectAttempt = 0;
  private intentionalClose = false;
  private readonly refs = new Map<string, SubEntry>();
  private readonly handlers = new Set<SwapWsMessageHandler>();
  private readonly reconnectHandlers = new Set<() => void>();

  isConfigured(): boolean {
    return getSwapMarketWsUrl().length > 0;
  }

  addHandler(handler: SwapWsMessageHandler): () => void {
    this.handlers.add(handler);
    return () => {
      this.handlers.delete(handler);
    };
  }

  /** Fires after a successful reconnect and resubscribe, not the first connect. */
  addReconnectHandler(handler: () => void): () => void {
    this.reconnectHandlers.add(handler);
    return () => {
      this.reconnectHandlers.delete(handler);
    };
  }

  subscribe(channel: SwapWsChannel, pairId: number): void {
    if (!this.isConfigured()) return;
    const key = `${channel}:${pairId}`;
    const existing = this.refs.get(key);
    if (existing) {
      existing.count += 1;
      return;
    }
    this.refs.set(key, { channel, pairId, count: 1 });
    this.ensureConnected();
    this.send({ op: "subscribe", channel, pairId });
  }

  unsubscribe(channel: SwapWsChannel, pairId: number): void {
    const key = `${channel}:${pairId}`;
    const existing = this.refs.get(key);
    if (!existing) return;
    existing.count -= 1;
    if (existing.count > 0) return;
    this.refs.delete(key);
    this.send({ op: "unsubscribe", channel, pairId });
    if (this.refs.size === 0) this.close();
  }

  private ensureConnected(): void {
    if (!this.isConfigured()) return;
    if (
      this.ws &&
      (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)
    ) {
      return;
    }
    this.open();
  }

  private open(): void {
    const url = getSwapMarketWsUrl();
    if (!url || typeof WebSocket === "undefined") return;
    this.intentionalClose = false;
    this.clearReconnectTimer();
    const ws = new WebSocket(url);
    this.ws = ws;

    ws.onopen = () => {
      if (this.ws !== ws) return;
      const wasReconnect = this.reconnectAttempt > 0;
      this.reconnectAttempt = 0;
      this.startPing();
      this.resubscribeAll();
      if (wasReconnect) {
        for (const handler of this.reconnectHandlers) handler();
      }
    };

    ws.onmessage = (ev) => {
      if (typeof ev.data !== "string") return;
      let parsed: unknown;
      try {
        parsed = JSONParse(ev.data);
      } catch {
        return;
      }
      if (isControlMessage(parsed)) {
        if (parsed.op === "error") {
          for (const handler of this.handlers) handler(parsed);
        }
        return;
      }
      if (!isPushMessage(parsed)) return;
      for (const handler of this.handlers) handler(parsed);
    };

    ws.onerror = () => {
      // onclose handles reconnect
    };

    ws.onclose = () => {
      if (this.ws !== ws) return;
      this.stopPing();
      this.ws = null;
      if (this.intentionalClose || this.refs.size === 0) return;
      this.scheduleReconnect();
    };
  }

  private close(): void {
    this.intentionalClose = true;
    this.clearReconnectTimer();
    this.stopPing();
    this.ws?.close();
    this.ws = null;
    this.reconnectAttempt = 0;
  }

  private startPing(): void {
    this.stopPing();
    this.pingTimer = setInterval(() => {
      this.send({ op: "ping" });
    }, PING_MS);
    this.send({ op: "ping" });
  }

  private stopPing(): void {
    if (this.pingTimer != null) {
      clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
  }

  private scheduleReconnect(): void {
    this.clearReconnectTimer();
    const delay = Math.min(RECONNECT_BASE_MS * 2 ** this.reconnectAttempt, RECONNECT_MAX_MS);
    this.reconnectAttempt += 1;
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      if (this.refs.size === 0) return;
      this.open();
    }, delay);
  }

  private clearReconnectTimer(): void {
    if (this.reconnectTimer != null) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  private resubscribeAll(): void {
    for (const entry of this.refs.values()) {
      this.send({ op: "subscribe", channel: entry.channel, pairId: entry.pairId });
    }
  }

  private send(msg: SwapWsClientMessage): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSONStringify(msg));
  }
}

export const swapMarketWs = new SwapMarketWsClient();
