/** Spot accounts REST path constants. */
export const SpotAccountsApi = {
  account: "/spot/accounts/accounts/balance",
  accountsList: "/spot/accounts/accounts/list",
  depositsPagination: "/spot/accounts/deposits/pagination",
  withdrawalsPagination: "/spot/accounts/withdrawals/pagination",
  withdrawalsDetail: "/spot/accounts/withdrawals/detail",
  accountLedgerPagination: "/spot/accounts/accountLedger/pagination",
} as const;
