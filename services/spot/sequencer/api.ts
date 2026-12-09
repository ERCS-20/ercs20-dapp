import { request } from "@/lib/api/request";
import { resolveSpotBalanceTokenAddress } from "@/lib/tokens/spot-balance-token";
import { findSpotUserBalancesId, resolveSpotUserBalancesId } from "@/services/spot/accounts/api";
import { SpotSequencerApi } from "@/services/spot/sequencer/paths";
import type {
  SequencerUserBalanceReq,
  SequencerUserBalanceRsp,
  SequencerUserBalancesPairReq,
  SequencerUserBalancesPairRsp,
} from "@/services/spot/sequencer/types";

/** POST /spot/sequencer/user-balances/amount — `userId` from gateway JWT headers. */
export async function getSequencerUserBalance(req: {
  tokenAddress: string;
  userBalancesId?: number;
}) {
  const tokenAddress = resolveSpotBalanceTokenAddress(req.tokenAddress)?.toLowerCase();
  if (!tokenAddress) {
    return Promise.reject(new Error("Missing token address for balance query"));
  }
  const userBalancesId =
    req.userBalancesId != null && req.userBalancesId > 0
      ? req.userBalancesId
      : await resolveSpotUserBalancesId(tokenAddress);

  const body: SequencerUserBalanceReq = { userBalancesId, tokenAddress };
  return request.post<SequencerUserBalanceRsp>(SpotSequencerApi.userBalanceAmount, body);
}

function explicitUserBalancesId(id: number | undefined): number | null {
  return id != null && id > 0 ? id : null;
}

async function resolveSideUserBalancesId(
  tokenAddress: string,
  explicitId: number | undefined
): Promise<number | null> {
  const given = explicitUserBalancesId(explicitId);
  if (given != null) return given;
  return findSpotUserBalancesId(tokenAddress);
}

function postSequencerUserBalance(tokenAddress: string, userBalancesId: number) {
  const body: SequencerUserBalanceReq = { userBalancesId, tokenAddress };
  return request.post<SequencerUserBalanceRsp>(SpotSequencerApi.userBalanceAmount, body);
}

function absentPairBalances(): SequencerUserBalancesPairRsp {
  return {
    baseUserBalanceId: null,
    baseBalance: null,
    quoteUserBalanceId: null,
    quoteBalance: null,
  };
}

/** One ledger row: query that side. The missing side stays null (not zero). */
async function pairBalancesFromSingleSide(
  baseTokenAddress: string,
  quoteTokenAddress: string,
  baseUserBalancesId: number | null,
  quoteUserBalancesId: number | null
): Promise<SequencerUserBalancesPairRsp> {
  const [base, quote] = await Promise.all([
    baseUserBalancesId != null
      ? postSequencerUserBalance(baseTokenAddress, baseUserBalancesId)
      : null,
    quoteUserBalancesId != null
      ? postSequencerUserBalance(quoteTokenAddress, quoteUserBalancesId)
      : null,
  ]);

  return {
    baseUserBalanceId: base?.userBalanceId ?? null,
    baseBalance: base?.balance ?? null,
    quoteUserBalanceId: quote?.userBalanceId ?? null,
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
  baseUserBalancesId?: number;
  quoteUserBalancesId?: number;
}) {
  const baseTokenAddress = req.baseTokenAddress.toLowerCase();
  const quoteTokenAddress = req.quoteTokenAddress.toLowerCase();
  const [baseUserBalancesId, quoteUserBalancesId] = await Promise.all([
    resolveSideUserBalancesId(baseTokenAddress, req.baseUserBalancesId),
    resolveSideUserBalancesId(quoteTokenAddress, req.quoteUserBalancesId),
  ]);

  if (baseUserBalancesId != null && quoteUserBalancesId != null) {
    const body: SequencerUserBalancesPairReq = {
      baseUserBalancesId,
      baseTokenAddress,
      quoteUserBalancesId,
      quoteTokenAddress,
    };
    return request.post<SequencerUserBalancesPairRsp>(
      SpotSequencerApi.userBalancesAmountPair,
      body
    );
  }

  if (baseUserBalancesId == null && quoteUserBalancesId == null) {
    return absentPairBalances();
  }

  return pairBalancesFromSingleSide(
    baseTokenAddress,
    quoteTokenAddress,
    baseUserBalancesId,
    quoteUserBalancesId
  );
}
