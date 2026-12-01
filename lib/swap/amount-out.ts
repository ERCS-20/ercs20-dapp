/**
 * Net tokens from a buy, matching `ERCS20.getAmountOut(amount, true)`.
 * `gross = amountIn * tokenReserve / (quoteReserve + amountIn)`, then `fee = gross / 500`.
 */
export function buyAmountOut(
  amountIn: bigint,
  tokenReserve: bigint,
  quoteReserve: bigint
): bigint | null {
  if (amountIn < BigInt(0) || tokenReserve <= BigInt(0) || quoteReserve < BigInt(0)) return null;
  if (amountIn === BigInt(0)) return BigInt(0);
  const gross = (amountIn * tokenReserve) / (quoteReserve + amountIn);
  const fee = gross / BigInt(500);
  return gross - fee;
}
