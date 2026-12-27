/** Spot orders REST path constants. */
export const SpotOrdersApi = {
  pairByTokens: (baseToken: string, quoteToken: string) =>
    `/spot/orders/pairs/${encodeURIComponent(baseToken)}/${encodeURIComponent(quoteToken)}`,
  pairsByCodes: "/spot/orders/pairs/codes",
  orderSalt: "/spot/orders/orders/salt",
  ordersList: "/spot/orders/orders/list",
  ordersHistoryPagination: "/spot/orders/orders-history/pagination",
  ordersTradeHistoryPagination: "/spot/orders/orders-trade-history/pagination",
  ordersTradeHistoryListByOrder: "/spot/orders/orders-trade-history/list-by-order",
  ordersCancelHistoryList: "/spot/orders/orders-cancel-history/list",
  ordersRefundHistoryList: "/spot/orders/orders-refund-history/list",
  ordersPlace: "/spot/orders/orders/place",
  ordersCancel: "/spot/orders/orders/cancel",
  userPairs: "/spot/orders/userPairs/pairs",
  userPairsAdd: "/spot/orders/userPairs/add",
  userPairsDelete: "/spot/orders/userPairs/delete",
  userPairsReorder: "/spot/orders/userPairs/reorder",
  withdrawalsApply: "/spot/orders/withdrawals/apply",
} as const;
