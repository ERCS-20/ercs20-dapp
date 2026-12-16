import { JSONParse, JSONStringify } from "@/lib/api/json-with-bigint";
import { getWsUrl } from "@/lib/config/public-env";
import {
  isOrbixWsControlMessage,
  isOrbixWsMarketPush,
  isOrbixWsUserPush,
  type OrbixWsClientMessage,
  type OrbixWsControlMessage,
  type OrbixWsMarketModule,
  type OrbixWsMarketPushMessage,
  type OrbixWsMessage,
  type OrbixWsSubscribeArgs,
  type OrbixWsUserPipe,
  type OrbixWsUserPushMessage,
} from "@/services/ws/types";

const PING_MS = 30_000;
const RECONNECT_BASE_MS = 1_000;
const RECONNECT_MAX_MS = 30_000;
const USER_PIPES = new Set<OrbixWsUserPipe>([
  "notification",
  "spot",
  "perps",
  "swap",
  "pools",
]);

type SubKey = string;

type SubEntry = OrbixWsSubscribeArgs & { count: number };

export type OrbixWsMessageHandler = (msg: OrbixWsMessage) => void;

function isUserPipe(channel: string): channel is OrbixWsUserPipe {
  return USER_PIPES.has(channel as OrbixWsUserPipe);
}

function subKey(args: OrbixWsSubscribeArgs): SubKey {
  if (args.module === "user") return `user:${args.channel}`;
  if (args.channel === "pairs" || args.channel === "vaultFees") {
    return `${args.module}:${args.channel}`;
  }
  return args.interval
    ? `${args.module}:${args.channel}:${args.pairId}:${args.interval}`
    : `${args.module}:${args.channel}:${args.pairId}`;
}

function channelsNeedPairId(module: string, channel: string): boolean {
  if (module === "user") return false;
  return channel !== "pairs" && channel !== "vaultFees";
}

/**
 * Single Orbix WebSocket (`/ws`).
 * Ref-counted market + user-pipe subscribe; auth keeps `user/notification`.
 */
class OrbixWsClient {
  private ws: WebSocket | null = null;
  private pingTimer: ReturnType<typeof setInterval> | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private reconnectAttempt = 0;
  private intentionalClose = false;
  private accessToken: string | null = null;
  /** Logged in → keep connection and re-auth for `user/notification`. */
  private notificationDesired = false;
  /** True after a successful `auth` ack on the current socket. */
  private sessionAuthed = false;
  private readonly refs = new Map<SubKey, SubEntry>();
  private readonly handlers = new Set<OrbixWsMessageHandler>();
  private readonly reconnectHandlers = new Set<() => void>();

  isConfigured(): boolean {
    return getWsUrl().length > 0;
  }

  addHandler(handler: OrbixWsMessageHandler): () => void {
    this.handlers.add(handler);
    return () => {
      this.handlers.delete(handler);
    };
  }

  /** Market pushes for one module only (control frames still delivered). */
  addMarketHandler(
    module: OrbixWsMarketModule,
    handler: (msg: OrbixWsMarketPushMessage | OrbixWsControlMessage) => void
  ): () => void {
    return this.addHandler((msg) => {
      if ("op" in msg) {
        handler(msg);
        return;
      }
      if ("userId" in msg) return;
      if (msg.module !== module) return;
      handler(msg);
    });
  }

  addUserHandler(handler: (msg: OrbixWsUserPushMessage) => void): () => void {
    return this.addHandler((msg) => {
      if (!("userId" in msg) || "op" in msg) return;
      handler(msg);
    });
  }

  /** Fires after a successful reconnect + resubscribe (not the first connect). */
  addReconnectHandler(handler: () => void): () => void {
    this.reconnectHandlers.add(handler);
    return () => {
      this.reconnectHandlers.delete(handler);
    };
  }

  /**
   * Bind access token. On success the client auths and keeps `user/notification`.
   * Product pipes (`user/spot` …) are subscribed by page hooks.
   */
  setAccessToken(token: string | null): void {
    if (!this.isConfigured()) {
      this.accessToken = token;
      this.notificationDesired = Boolean(token);
      return;
    }

    const next = token?.trim() || null;
    const prev = this.accessToken;
    this.accessToken = next;
    this.notificationDesired = next != null;

    if (next == null) {
      this.sessionAuthed = false;
      this.clearUserPipeRefs();
      if (this.isOpen()) this.send({ op: "logout" });
      this.maybeClose();
      return;
    }

    this.ensureConnected();
    if (this.isOpen() && next !== prev) {
      this.sessionAuthed = false;
      this.sendAuth();
    }
  }

  subscribe(args: OrbixWsSubscribeArgs): void {
    if (!this.isConfigured()) return;

    if (args.module === "user") {
      if (!isUserPipe(args.channel)) {
        throw new Error(`invalid user pipe: ${args.channel}`);
      }
      if (args.channel === "notification") {
        throw new Error("user/notification is managed by setAccessToken()");
      }
    } else if (channelsNeedPairId(args.module, args.channel) && args.pairId == null) {
      throw new Error(`pairId is required for ${args.module}/${args.channel}`);
    }
    if (args.channel === "kline" && !args.interval) {
      throw new Error("interval is required for kline subscribe");
    }

    const key = subKey(args);
    const existing = this.refs.get(key);
    if (existing) {
      existing.count += 1;
      return;
    }

    this.refs.set(key, { ...args, count: 1 });
    this.ensureConnected();

    if (args.module === "user") {
      if (this.sessionAuthed) this.sendSubscribe(args);
      return;
    }
    this.sendSubscribe(args);
  }

  unsubscribe(args: OrbixWsSubscribeArgs): void {
    if (args.module === "user" && args.channel === "notification") return;

    const key = subKey(args);
    const existing = this.refs.get(key);
    if (!existing) return;

    existing.count -= 1;
    if (existing.count > 0) return;

    this.refs.delete(key);
    if (args.module === "user") {
      if (this.sessionAuthed) this.sendUnsubscribe(args);
    } else {
      this.sendUnsubscribe(args);
    }
    this.maybeClose();
  }

  private clearUserPipeRefs(): void {
    for (const key of [...this.refs.keys()]) {
      if (key.startsWith("user:")) this.refs.delete(key);
    }
  }

  private shouldStayConnected(): boolean {
    return this.refs.size > 0 || this.notificationDesired;
  }

  private isOpen(): boolean {
    return this.ws != null && this.ws.readyState === WebSocket.OPEN;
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

  private maybeClose(): void {
    if (this.shouldStayConnected()) return;
    this.close();
  }

  private open(): void {
    const url = getWsUrl();
    if (!url || typeof WebSocket === "undefined") return;

    this.intentionalClose = false;
    this.clearReconnectTimer();
    this.sessionAuthed = false;

    const ws = new WebSocket(url);
    this.ws = ws;

    ws.onopen = () => {
      if (this.ws !== ws) return;
      const wasReconnect = this.reconnectAttempt > 0;
      this.reconnectAttempt = 0;
      this.startPing();
      this.resubscribeMarket();
      if (this.accessToken) {
        this.sendAuth();
      }
      if (wasReconnect) {
        for (const h of this.reconnectHandlers) h();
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

      if (isOrbixWsControlMessage(parsed)) {
        this.handleControl(parsed);
        return;
      }

      if (isOrbixWsUserPush(parsed) || isOrbixWsMarketPush(parsed)) {
        for (const h of this.handlers) h(parsed);
      }
    };

    ws.onerror = () => {
      // onclose handles reconnect
    };

    ws.onclose = () => {
      if (this.ws !== ws) return;
      this.stopPing();
      this.ws = null;
      this.sessionAuthed = false;
      if (this.intentionalClose || !this.shouldStayConnected()) return;
      this.scheduleReconnect();
    };
  }

  private handleControl(msg: OrbixWsControlMessage): void {
    if (msg.op === "auth") {
      this.sessionAuthed = true;
      this.resubscribeUserPipes();
    }

    if (msg.op === "error" || msg.op === "auth" || msg.op === "logout") {
      for (const h of this.handlers) h(msg);
    }
  }

  private close(): void {
    this.intentionalClose = true;
    this.clearReconnectTimer();
    this.stopPing();
    this.ws?.close();
    this.ws = null;
    this.reconnectAttempt = 0;
    this.sessionAuthed = false;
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
    const delay = Math.min(
      RECONNECT_BASE_MS * 2 ** this.reconnectAttempt,
      RECONNECT_MAX_MS
    );
    this.reconnectAttempt += 1;
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      if (!this.shouldStayConnected()) return;
      this.open();
    }, delay);
  }

  private clearReconnectTimer(): void {
    if (this.reconnectTimer != null) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  /** Market channels only — user pipes wait for `auth` ack. */
  private resubscribeMarket(): void {
    for (const entry of this.refs.values()) {
      if (entry.module === "user") continue;
      this.sendSubscribe(entry);
    }
  }

  /** After auth: notification (if logged in) + any product pipes still in refs. */
  private resubscribeUserPipes(): void {
    if (this.notificationDesired) {
      this.send({ op: "subscribe", module: "user", channel: "notification" });
    }
    for (const entry of this.refs.values()) {
      if (entry.module !== "user") continue;
      this.sendSubscribe(entry);
    }
  }

  private sendAuth(): void {
    if (!this.accessToken) return;
    this.send({ op: "auth", token: this.accessToken });
  }

  private sendSubscribe(args: OrbixWsSubscribeArgs): void {
    const msg: OrbixWsClientMessage = {
      op: "subscribe",
      module: args.module,
      channel: args.channel,
      ...(channelsNeedPairId(args.module, args.channel) && args.pairId != null
        ? { pairId: args.pairId }
        : {}),
      ...(args.interval ? { interval: args.interval } : {}),
    };
    this.send(msg);
  }

  private sendUnsubscribe(args: OrbixWsSubscribeArgs): void {
    const msg: OrbixWsClientMessage = {
      op: "unsubscribe",
      module: args.module,
      channel: args.channel,
      ...(channelsNeedPairId(args.module, args.channel) && args.pairId != null
        ? { pairId: args.pairId }
        : {}),
      ...(args.interval ? { interval: args.interval } : {}),
    };
    this.send(msg);
  }

  private send(msg: OrbixWsClientMessage): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSONStringify(msg));
  }
}

export const orbixWs = new OrbixWsClient();
