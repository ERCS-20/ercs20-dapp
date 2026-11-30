import type { PaginationCondition, PaginationRepertory } from "@/lib/api/pagination";
import type { ApiBigInt } from "@/lib/utils/coerce-bigint";

/** Mirrors `exchange.orbix.blockchain.data.api.dto.Ercs20Req`. */
export type Ercs20Req = {
  contractAddress?: string;
  symbol?: string;
};

/** Mirrors `exchange.orbix.blockchain.data.api.dto.Ercs20Rsp`. BigInteger → string/bigint via json-with-bigint. */
export type Ercs20Rsp = {
  id: number;
  contract: string;
  name: string;
  symbol: string;
  decimals: number;
  totalSupply: string;
  /** USDC seed in 18-decimal base units. Issue price = seed / total supply. */
  usdcSeedAmount: ApiBigInt;
  /** Unix ms. Absent until the list API adds the column. */
  createdAt?: number | string;
  /** Unix ms. Absent until the list API adds the column. */
  updatedAt?: number | string;
  /** Absent until the list API reports whether a spot market is open. */
  spotEnabled?: boolean | null;
  /** Absent until the list API reports whether a perps market is open. */
  perpsEnabled?: boolean | null;
};

export type Ercs20PaginationReq = PaginationCondition<Ercs20Req>;
export type Ercs20PaginationRsp = PaginationRepertory<Ercs20Rsp>;
