/** Spot-style paths under `/perps/accounts/...` (gateway: `/api/v1/perps/accounts/...`). */
export const PerpsAccountsApi = {
  account: "/perps/accounts/accounts/balance",
  accountsList: "/perps/accounts/accounts/list",
  depositsPagination: "/perps/accounts/deposits/pagination",
  withdrawalsPagination: "/perps/accounts/withdrawals/pagination",
  withdrawalsDetail: "/perps/accounts/withdrawals/detail",
  accountLedgerPagination: "/perps/accounts/accountLedger/pagination",
} as const;
