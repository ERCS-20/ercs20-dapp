/** Display-only placeholders until Dashboard is wired to account APIs. */
export const dashboardSpotPreviewTotal = {
  amount: "3,200.50",
  unit: "USDC",
} as const;

export const dashboardSpotPreviewBalance = {
  symbol: "USDC",
  available: "3,120.50",
  frozen: "80.00",
} as const;

export const dashboardPerpsPreviewTotal = {
  amount: "1,280.00",
  unit: "USDC",
} as const;

export const dashboardSpotPreview = [
  {
    symbol: "OBX",
    tokenAddress: "0x1111111111111111111111111111111111111111",
    available: "12,450.00",
    frozen: "200.00",
  },
  {
    symbol: "USDC",
    tokenAddress: "0x2222222222222222222222222222222222222222",
    available: "3,200.50",
    frozen: "0.00",
  },
  {
    symbol: "ETH",
    tokenAddress: "0x3333333333333333333333333333333333333333",
    available: "1.2500",
    frozen: "0.1000",
  },
] as const;

export const dashboardPerpsPreview = {
  symbol: "USDC",
  available: "1,200.00",
  frozen: "80.00",
} as const;
