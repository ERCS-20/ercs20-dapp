import { request } from "@/lib/api/request";
import { resolveSpotBalanceTokenAddress } from "@/lib/tokens/spot-balance-token";
import { findSpotAccountId, resolveSpotAccountId } from "@/services/spot/accounts/api";
import { SpotSequencerApi } from "@/services/spot/sequencer/paths";
import type {
  SequencerAccountReq,
  SequencerAccountRsp,
  SequencerAccountsPairReq,
  SequencerAccountsPairRsp,
} from "@/services/spot/sequencer/types";

/** POST /spot/sequencer/accounts/amount — `userId` from gateway JWT headers. */
export async function getSequencerAccount(req: {
  tokenAddress: string;
  accountId?: number;
}) {
  const tokenAddress = resolveSpotBalanceTokenAddress(req.tokenAddress)?.toLowerCase();
  if (!tokenAddress) {
    return Promise.reject(new Error("Missing token address for balance query"));
  }
  const accountId =
    req.accountId != null && req.accountId > 0
      ? req.accountId
      : await resolveSpotAccountId(tokenAddress);

  const body: SequencerAccountReq = { accountId, tokenAddress };
  return request.post<SequencerAccountRsp>(SpotSequencerApi.accountAmount, body);
}

function explicitAccountId(id: number | undefined): number | null {
  return id != null && id > 0 ? id : null;
}

async function resolveSideAccountId(
  tokenAddress: string,
  explicitId: number | undefined
): Promise<number | null> {
  const given = explicitAccountId(explicitId);
  if (given != null) return given;
  return findSpotAccountId(tokenAddress);
}

function postSequencerAccount(tokenAddress: string, accountId: number) {
  const body: SequencerAccountReq = { accountId, tokenAddress };
  return request.post<SequencerAccountRsp>(SpotSequencerApi.accountAmount, body);
}

function absentPairBalances(): SequencerAccountsPairRsp {
  return {
    baseAccountId: null,
    baseBalance: null,
    quoteAccountId: null,
    quoteBalance: null,
  };
}

/** One ledger row: query that side. The missing side stays null (not zero). */
async function pairBalancesFromSingleSide(
  baseTokenAddress: string,
  quoteTokenAddress: string,
  baseAccountId: number | null,
  quoteAccountId: number | null
): Promise<SequencerAccountsPairRsp> {
  const [base, quote] = await Promise.all([
    baseAccountId != null
      ? postSequencerAccount(baseTokenAddress, baseAccountId)
      : null,
    quoteAccountId != null
      ? postSequencerAccount(quoteTokenAddress, quoteAccountId)
      : null,
  ]);

  return {
    baseAccountId: base?.accountId ?? null,
    baseBalance: base?.balance ?? null,
    quoteAccountId: quote?.accountId ?? null,
    quoteBalance: quote?.balance ?? null,
  };
}

/**
 * Pair spot balances. Both ledger rows → `amount-pair`.
 * Only one row → `amount` for that side; the other balance stays null.
 * Neither row → both balances null, no balance request.
 */
export async function getSequencerPairBalances(req: {
  baseTokenAddress: string;
  quoteTokenAddress: string;
  baseAccountId?: number;
  quoteAccountId?: number;
}) {
  const baseTokenAddress = req.baseTokenAddress.toLowerCase();
  const quoteTokenAddress = req.quoteTokenAddress.toLowerCase();
  const [baseAccountId, quoteAccountId] = await Promise.all([
    resolveSideAccountId(baseTokenAddress, req.baseAccountId),
    resolveSideAccountId(quoteTokenAddress, req.quoteAccountId),
  ]);

  if (baseAccountId != null && quoteAccountId != null) {
    const body: SequencerAccountsPairReq = {
      baseAccountId,
      baseTokenAddress,
      quoteAccountId,
      quoteTokenAddress,
    };
    return request.post<SequencerAccountsPairRsp>(
      SpotSequencerApi.accountsAmountPair,
      body
    );
  }

  if (baseAccountId == null && quoteAccountId == null) {
    return absentPairBalances();
  }

  return pairBalancesFromSingleSide(
    baseTokenAddress,
    quoteTokenAddress,
    baseAccountId,
    quoteAccountId
  );
}
