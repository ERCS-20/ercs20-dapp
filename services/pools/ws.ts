import type { ApiBigInt } from "@/lib/utils/coerce-bigint";
import { orbixWs } from "@/services/ws/client";
import type { OrbixWsControlMessage, OrbixWsMarketPushMessage } from "@/services/ws/types";

/** One item in `vaultFees` push `data` (abbreviated field names). */
export type PoolsVaultFeesItem = {
  pool: string;
  token: string;
  amount: ApiBigInt;
};

export type PoolsVaultFeesPush = {
  module: "pools";
  channel: "vaultFees";
  pairId: number | null;
  data: PoolsVaultFeesItem[];
};

export type PoolsWsMessageHandler = (
  msg: PoolsVaultFeesPush | OrbixWsControlMessage
) => void;

function isVaultFeesPush(msg: OrbixWsMarketPushMessage): msg is PoolsVaultFeesPush {
  return msg.module === "pools" && msg.channel === "vaultFees";
}

function readVaultFeesItems(data: unknown): PoolsVaultFeesItem[] | null {
  if (!Array.isArray(data)) return null;
  const items: PoolsVaultFeesItem[] = [];
  for (const row of data) {
    if (row == null || typeof row !== "object") continue;
    const r = row as Record<string, unknown>;
    if (typeof r.pool !== "string" || typeof r.token !== "string") continue;
    if (
      typeof r.amount !== "string" &&
      typeof r.amount !== "number" &&
      typeof r.amount !== "bigint"
    ) {
      continue;
    }
    items.push({ pool: r.pool, token: r.token, amount: r.amount });
  }
  return items;
}

/**
 * Pools market facade — subscribe `module: "pools", channel: "vaultFees"` (no pairId).
 */
export const poolsMarketWs = {
  isConfigured(): boolean {
    return orbixWs.isConfigured();
  },

  addHandler(handler: PoolsWsMessageHandler): () => void {
    return orbixWs.addMarketHandler("pools", (msg) => {
      if ("op" in msg) {
        handler(msg);
        return;
      }
      if (!isVaultFeesPush(msg)) return;
      const items = readVaultFeesItems(msg.data);
      if (!items) return;
      handler({ ...msg, data: items });
    });
  },

  addReconnectHandler(handler: () => void): () => void {
    return orbixWs.addReconnectHandler(handler);
  },

  subscribeVaultFees(): void {
    orbixWs.subscribe({ module: "pools", channel: "vaultFees" });
  },

  unsubscribeVaultFees(): void {
    orbixWs.unsubscribe({ module: "pools", channel: "vaultFees" });
  },
};
