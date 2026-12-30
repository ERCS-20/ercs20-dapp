import type { PaginationCondition, PaginationRepertory } from "@/lib/api/pagination";
import type { ApiBigInt } from "@/lib/utils/coerce-bigint";

/** Mirrors `exchange.orbix.swap.orders.api.dto.Ercs20Req`. */
export type Ercs20Req = {
  contractAddress?: string;
  symbol?: string;
  /** true: only tokens listed on spot; false: only unlisted; omit: no filter. */
  spotListed?: boolean;
};

/** Mirrors `exchange.orbix.swap.orders.api.dto.Ercs20Rsp`. BigInteger → string/bigint via json-with-bigint. */
export type Ercs20Rsp = {
  id: number;
  contract: string;
  name: string;
  symbol: string;
  decimals: number;
  totalSupply: ApiBigInt;
  /** USDC seed in 18-decimal base units. Issue price = seed / total supply. */
  usdcSeedAmount: ApiBigInt;
  /** Pool token reserve in token base units. */
  tokenReserve?: ApiBigInt | null;
  /** Pool USDC reserve in 18-decimal base units. */
  usdcReserve?: ApiBigInt | null;
  /**
   * Previous close of quote-per-raw-token, scaled by 1e18:
   * `usdcReserve * 10^18 / tokenReserve`.
   */
  prevClose?: ApiBigInt | null;
  /** Pair creation time (epoch ms or ISO string). */
  pairCreatedAt?: number | string | null;
  spotListed?: boolean | null;
  perpsListed?: boolean | null;
};

export type Ercs20PaginationReq = PaginationCondition<Ercs20Req>;
export type Ercs20PaginationRsp = PaginationRepertory<Ercs20Rsp>;
