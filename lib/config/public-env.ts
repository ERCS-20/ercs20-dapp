import { getAppChainId } from "@/lib/web3/chains";

/**
 * Public environment placeholders (fill in `.env.local`).
 * Client-safe keys must use the `NEXT_PUBLIC_` prefix.
 * (Keys keep `ERCS20` without hyphen; product naming in UI is ERCS-20.)
 */
export const publicEnv = {
  walletConnectProjectId: process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID ?? "",
  /** Same as `getAppChainId()` — `NEXT_PUBLIC_CHAIN_ID`. */
  chainId: getAppChainId(),
  rpcUrl: process.env.NEXT_PUBLIC_RPC_URL ?? "",
  ercs20FactoryAddress:
    process.env.NEXT_PUBLIC_ERCS20_FACTORY_ADDRESS ??
    process.env.NEXT_PUBLIC_ERC20_FACTORY_ADDRESS ??
    "",
  defaultErcs20Token: process.env.NEXT_PUBLIC_DEFAULT_ERCS20_TOKEN ?? "",
  spotAssetVaultAddress: process.env.NEXT_PUBLIC_SPOT_ASSET_VAULT_ADDRESS ?? "",
  perpsAssetVaultAddress: process.env.NEXT_PUBLIC_PERPS_ASSET_VAULT_ADDRESS ?? "",
  /**
   * Perps ledger token for ARC native USDC (must match `perps.contract.native-token.address`).
   * Default: `0xeeee…eeee`.
   */
  perpsNativeTokenAddress:
    process.env.NEXT_PUBLIC_PERPS_NATIVE_TOKEN_ADDRESS?.trim() || "0xeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee",
  spotPairFactoryAddress: process.env.NEXT_PUBLIC_SPOT_PAIR_FACTORY ?? "",
  perpsPairFactoryAddress: process.env.NEXT_PUBLIC_PERPS_PAIR_FACTORY ?? "",
  spotExchangeAddress: process.env.NEXT_PUBLIC_SPOT_EXCHANGE_ADDRESS ?? "",
  perpsExchangeAddress: process.env.NEXT_PUBLIC_PERPS_EXCHANGE_ADDRESS ?? "",
  spotDefaultBaseTokenSymbol:
    process.env.NEXT_PUBLIC_SPOT_DEFAULT_BASE_TOKEN_SYMBOL?.trim() || "OBX",
  spotDefaultQuoteTokenSymbol:
    process.env.NEXT_PUBLIC_SPOT_DEFAULT_QUOTE_TOKEN_SYMBOL?.trim() || "USDC",
  perpsDefaultBaseTokenSymbol:
    process.env.NEXT_PUBLIC_PERPS_DEFAULT_BASE_TOKEN_SYMBOL?.trim() || "OBX",
  perpsDefaultQuoteTokenSymbol:
    process.env.NEXT_PUBLIC_PERPS_DEFAULT_QUOTE_TOKEN_SYMBOL?.trim() || "USDC",
  /** API origin only, e.g. `https://api.example.com` (no `/api/v1`). */
  apiBaseUrl: process.env.NEXT_PUBLIC_API_BASE_URL ?? "",
  /** Block explorer base URL, e.g. `https://explorer.testnet.arc.network`. */
  explorerUrl: process.env.NEXT_PUBLIC_EXPLORER_URL ?? "",
  /** Global REST prefix, e.g. `/api/v1`. Overridable via env. */
  apiPathPrefix: process.env.NEXT_PUBLIC_API_PATH_PREFIX ?? "",
  /**
   * Spot market WebSocket (native), e.g. `ws://127.0.0.1:8610/ws/market`.
   * Empty → live market WS disabled.
   */
  spotMarketWsUrl: process.env.NEXT_PUBLIC_SPOT_MARKET_WS_URL ?? "",
  /** Perps market WebSocket (native). Empty → live market WS disabled. */
  perpsMarketWsUrl: process.env.NEXT_PUBLIC_PERPS_MARKET_WS_URL ?? "",
  /**
   * Swap market WebSocket (native), e.g. `ws://127.0.0.1:13810/ws/market`.
   * Empty → live reserve / prev-close updates disabled.
   */
  swapMarketWsUrl: process.env.NEXT_PUBLIC_SWAP_MARKET_WS_URL ?? "",
} as const;

/** Default ERC-20 / spot / perps amount decimals (`NEXT_PUBLIC_DEFAULT_DECIMALS`, default 18). */
export function getDefaultDecimals(): number {
  const n = Number(process.env.NEXT_PUBLIC_DEFAULT_DECIMALS ?? "18");
  return Number.isFinite(n) && n >= 0 ? Math.trunc(n) : 18;
}

export function getApiBaseUrl(): string {
  return publicEnv.apiBaseUrl.replace(/\/$/, "");
}

export function getApiPathPrefix(): string {
  const raw = publicEnv.apiPathPrefix.trim();
  if (!raw) return "";
  const withLeading = raw.startsWith("/") ? raw : `/${raw}`;
  return withLeading.replace(/\/$/, "");
}

/** Spot market WS URL, or empty when unset. */
export function getSpotMarketWsUrl(): string {
  return publicEnv.spotMarketWsUrl.trim().replace(/\/$/, "");
}

/** Perps market WS URL, or empty when unset. */
export function getPerpsMarketWsUrl(): string {
  return publicEnv.perpsMarketWsUrl.trim().replace(/\/$/, "");
}

/** Swap market WS URL, or empty when unset. */
export function getSwapMarketWsUrl(): string {
  return publicEnv.swapMarketWsUrl.trim().replace(/\/$/, "");
}

export function getExplorerTxUrl(txHash: string): string | null {
  const base = publicEnv.explorerUrl.trim().replace(/\/$/, "");
  const hash = txHash.trim();
  if (!base || !hash) return null;
  return `${base}/tx/${hash}`;
}
