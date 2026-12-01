/** Swap-orders REST paths. The client prepends `/api/v1`. */
export const SwapApi = {
  ercs20Pagination: "/swap/orders/ercs20/pagination",
  ercs20Meta: (contractAddress: string) =>
    `/swap/orders/ercs20/${encodeURIComponent(contractAddress)}`,
} as const;
