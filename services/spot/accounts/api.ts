import { getAuthSession } from "@/lib/auth/session";
import { request } from "@/lib/api/request";
import {
  loadSpotAccountIdStorage,
  saveSpotAccountIdStorage,
} from "@/lib/storage/local-storage";
import { resolveSpotBalanceTokenAddress } from "@/lib/tokens/spot-balance-token";
import { SpotAccountsApi } from "@/services/spot/accounts/paths";
import type {
  AccountLedgerPaginationReq,
  AccountLedgerPaginationRsp,
  DepositsPaginationReq,
  DepositsPaginationRsp,
  AccountsReq,
  AccountsRsp,
  WithdrawalsDetailReq,
  WithdrawalsPaginationReq,
  WithdrawalsPaginationRsp,
  WithdrawalsRsp,
} from "@/services/spot/accounts/types";

/** POST /users/accounts/balance — `userId` from gateway JWT headers. */
export function getAccount(req: AccountsReq) {
  const tokenAddress = resolveSpotBalanceTokenAddress(req.tokenAddress);
  if (!tokenAddress) {
    return Promise.reject(new Error("Missing token address for balance query"));
  }
  return request.post<AccountsRsp>(SpotAccountsApi.account, {
    tokenAddress: tokenAddress.toLowerCase(),
  });
}

/** POST /users/accounts/list — `userId` from gateway JWT headers. */
export function listAccounts() {
  return request.post<AccountsRsp[]>(SpotAccountsApi.accountsList);
}

const UNLOADED = Symbol("unloaded");
const idByToken = new Map<string, number>();
let loadedUserId: string | null | typeof UNLOADED = UNLOADED;
let listInflight: Promise<void> | null = null;

function seedAccountIds(rows: AccountsRsp[]): void {
  const userId = getAuthSession()?.userId ?? null;
  if (loadedUserId !== userId) {
    idByToken.clear();
    loadedUserId = userId;
    for (const [token, id] of Object.entries(loadSpotAccountIdStorage(userId))) {
      idByToken.set(token, id);
    }
  }

  let changed = false;
  for (const row of rows) {
    const token = row.tokenAddress?.trim().toLowerCase();
    if (!token || !Number.isFinite(row.id) || row.id <= 0) continue;
    if (idByToken.get(token) === row.id) continue;
    idByToken.set(token, row.id);
    changed = true;
  }
  if (changed) {
    const payload: Record<string, number> = {};
    for (const [token, id] of idByToken) {
      payload[token] = id;
    }
    saveSpotAccountIdStorage(userId, payload);
  }
}

function ensureAccountIdsLoaded(): void {
  const userId = getAuthSession()?.userId ?? null;
  if (loadedUserId === userId) return;
  idByToken.clear();
  loadedUserId = userId;
  for (const [token, id] of Object.entries(loadSpotAccountIdStorage(userId))) {
    idByToken.set(token, id);
  }
}

/**
 * Ledger `accountId` for a token, or null when the user has no balance row yet.
 * Uses localStorage + in-memory map; calls {@link listAccounts} only on miss.
 */
export async function findSpotAccountId(tokenAddress: string): Promise<number | null> {
  const token = tokenAddress.trim().toLowerCase();
  if (!token) {
    throw new Error("Missing token address for accountId lookup");
  }

  ensureAccountIdsLoaded();
  const cached = idByToken.get(token);
  if (cached != null) return cached;

  if (!listInflight) {
    listInflight = listAccounts()
      .then((rows) => {
        seedAccountIds(rows);
      })
      .finally(() => {
        listInflight = null;
      });
  }
  await listInflight;

  return idByToken.get(token) ?? null;
}

/** Same as {@link findSpotAccountId}, but throws when the token has no ledger row. */
export async function resolveSpotAccountId(tokenAddress: string): Promise<number> {
  const id = await findSpotAccountId(tokenAddress);
  if (id == null) {
    throw new Error(`Account not found for token ${tokenAddress.trim().toLowerCase()}`);
  }
  return id;
}

/** POST /users/deposits/pagination — `userId` from gateway JWT headers. */
export function paginationDeposits(req: DepositsPaginationReq) {
  return request.post<DepositsPaginationRsp>(SpotAccountsApi.depositsPagination, req);
}

/** POST /users/withdrawals/pagination — `userId` from gateway JWT headers. */
export function paginationWithdrawals(req: WithdrawalsPaginationReq) {
  return request.post<WithdrawalsPaginationRsp>(SpotAccountsApi.withdrawalsPagination, req);
}

/** POST /users/withdrawals/detail — `userId` from gateway JWT headers. */
export function getWithdrawalDetail(req: WithdrawalsDetailReq) {
  return request.post<WithdrawalsRsp>(SpotAccountsApi.withdrawalsDetail, req);
}

/** POST /users/accountLedger/pagination — `userId` from gateway JWT headers. */
export function paginationAccountLedger(req: AccountLedgerPaginationReq) {
  const tokenAddress = resolveSpotBalanceTokenAddress(req.condition?.tokenAddress);
  if (!tokenAddress) {
    return Promise.reject(new Error("Missing token address for account ledger query"));
  }

  return request.post<AccountLedgerPaginationRsp>(SpotAccountsApi.accountLedgerPagination, {
    ...req,
    condition: {
      ...req.condition,
      tokenAddress: tokenAddress.toLowerCase(),
      ...(req.condition?.bizType ? { bizType: req.condition.bizType } : {}),
      ...(req.condition?.bizSubType ? { bizSubType: req.condition.bizSubType } : {}),
    },
  });
}
