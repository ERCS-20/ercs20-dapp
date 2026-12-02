/** Spot orders REST path constants. */
export const SpotOrdersApi = {
  pairByTokens: (baseToken: string, quoteToken: string) =>
    `/spot/orders/pairs/${encodeURIComponent(baseToken)}/${encodeURIComponent(quoteToken)}`,
  orderSalt: "/spot/orders/orders/salt",
  ordersList: "/spot/orders/orders/list",
  ordersHistoryPagination: "/spot/orders/orders-history/pagination",
  ordersTradeHistoryPagination: "/spot/orders/orders-trade-history/pagination",
  ordersTradeHistoryListByOrder: "/spot/orders/orders-trade-history/list-by-order",
  ordersCancelHistoryList: "/spot/orders/orders-cancel-history/list",
  ordersPlace: "/spot/orders/orders/place",
  ordersCancel: "/spot/orders/orders/cancel",
  userBalance: "/spot/orders/user-balances/balance",
  userBalancesPair: "/spot/orders/user-balances/balances-pair",
  userPairs: "/spot/orders/userPairs/pairs",
  userPairsAdd: "/spot/orders/userPairs/add",
  userPairsDelete: "/spot/orders/userPairs/delete",
  userPairsReorder: "/spot/orders/userPairs/reorder",
  withdrawalsApply: "/spot/orders/withdrawals/apply",
} as const;
