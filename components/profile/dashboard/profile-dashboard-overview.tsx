"use client";

import { useMemo } from "react";
import { CandlestickChartIcon, LineChartIcon } from "lucide-react";

import {
  pickPerpsMarginBalance,
  spotBaseSymbols,
  valueSpotBalances,
  type DashboardAccountBalance,
} from "@/components/profile/dashboard/profile-dashboard-balances";
import { ProfileDashboardSectionHeader } from "@/components/profile/dashboard/profile-dashboard-section-header";
import { publicEnv } from "@/lib/config/public-env";
import { useApiQuery } from "@/lib/api/hooks";
import { ProfileRoutes } from "@/lib/profile/routes";
import { usePerpsUserBalancesList } from "@/services/perps/accounts/hooks";
import { useUserBalancesList } from "@/services/spot/accounts/hooks";
import { useMarketPairsByIds } from "@/services/spot/market/hooks";
import { listPairsByCodes } from "@/services/spot/orders/api";
import type { PairsCodesRsp } from "@/services/spot/orders/types";
import type { UserBalancesRsp } from "@/services/spot/accounts/types";
import { useAuth } from "@/providers/auth-provider";
import { useI18n } from "@/providers/i18n-provider";

const PLACEHOLDER = "—";

function AccountValue({ amount, unit }: { amount: string; unit: string }) {
  return (
    <p className="mt-2 flex items-baseline gap-1.5">
      <span className="text-foreground text-2xl font-medium tracking-tight tabular-nums">{amount}</span>
      <span className="text-muted-foreground text-sm">{unit}</span>
    </p>
  );
}

function AccountMark({ icon: Icon }: { icon: typeof LineChartIcon }) {
  return (
    <span className="bg-muted text-foreground flex size-8 shrink-0 items-center justify-center rounded-lg">
      <Icon className="size-4" aria-hidden />
    </span>
  );
}

function AccountBalanceSplit({
  available,
  frozen,
  symbol,
}: {
  available: string;
  frozen: string;
  symbol: string;
}) {
  const { t } = useI18n();

  return (
    <p className="text-muted-foreground mt-2 text-xs">
      {t("profile.availableBalance")} {available} {symbol}
      {" · "}
      {t("profile.frozenBalance")} {frozen} {symbol}
    </p>
  );
}

function AccountTileBody({
  balance,
  pending,
  signedOut,
}: {
  balance: DashboardAccountBalance;
  pending: boolean;
  signedOut: boolean;
}) {
  const { t } = useI18n();
  const amount = pending || signedOut ? PLACEHOLDER : balance.amount;
  const available = pending || signedOut ? PLACEHOLDER : balance.available;
  const frozen = pending || signedOut ? PLACEHOLDER : balance.frozen;

  return (
    <>
      <AccountValue amount={amount} unit={balance.symbol} />
      <AccountBalanceSplit available={available} frozen={frozen} symbol={balance.symbol} />
      {signedOut ? (
        <p className="text-muted-foreground mt-2 text-xs">{t("profile.notConnected")}</p>
      ) : null}
    </>
  );
}

function useSpotAccountBalance(rows: UserBalancesRsp[], enabled: boolean) {
  const symbols = useMemo(() => spotBaseSymbols(rows), [rows]);
  const codes = useApiQuery<PairsCodesRsp>({
    queryKey: ["spot", "orders", "pairs", "codes", symbols],
    queryFn: () =>
      listPairsByCodes({
        pairs: symbols.map((baseToken) => ({
          baseToken,
          quoteToken: publicEnv.spotDefaultQuoteTokenSymbol.trim() || "USDC",
        })),
      }),
    enabled: enabled && symbols.length > 0,
    staleTime: 60_000,
  });
  const pairIds = useMemo(
    () => (codes.data?.pairs ?? []).map((pair) => pair.id),
    [codes.data?.pairs]
  );
  const quotes = useMarketPairsByIds(pairIds, {
    enabled: enabled && pairIds.length > 0,
  });
  const balance = useMemo(
    () => valueSpotBalances(rows, codes.data?.pairs ?? [], quotes.data?.pairs ?? []),
    [codes.data?.pairs, quotes.data?.pairs, rows]
  );
  const pricing = symbols.length > 0 && (codes.isLoading || quotes.isLoading);
  return { balance, pricing, pricingError: codes.isError || quotes.isError };
}

function SpotAccountTile() {
  const { t } = useI18n();
  const { authReady, isAuthenticated } = useAuth();
  const { data, isLoading, isError } = useUserBalancesList({ enabled: isAuthenticated });
  const rows = isError ? [] : (data ?? []);
  const prices = useSpotAccountBalance(rows, isAuthenticated && !isLoading);
  const pending =
    !authReady || (isAuthenticated && (isLoading || prices.pricing || prices.pricingError));
  const signedOut = authReady && !isAuthenticated;
  const balance = prices.balance;

  return (
    <div className="border-border/60 flex flex-col rounded-2xl border px-4 py-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <p className="text-foreground flex items-center gap-2.5 text-sm font-medium">
          <AccountMark icon={LineChartIcon} />
          {t("profile.spotAccounts")}
        </p>
        <ProfileDashboardSectionHeader
          depositHref={ProfileRoutes.deposit}
          withdrawHref={ProfileRoutes.withdraw}
        />
      </div>
      <AccountTileBody balance={balance} pending={pending || isError} signedOut={signedOut} />
    </div>
  );
}

function PerpsAccountTile() {
  const { t } = useI18n();
  const { authReady, isAuthenticated } = useAuth();
  const { data, isLoading, isError } = usePerpsUserBalancesList({ enabled: isAuthenticated });
  const pending = !authReady || (isAuthenticated && isLoading);
  const signedOut = authReady && !isAuthenticated;
  const balance = pickPerpsMarginBalance(isError ? [] : (data ?? []));

  return (
    <div className="border-border/60 flex flex-col rounded-2xl border px-4 py-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <p className="text-foreground flex items-center gap-2.5 text-sm font-medium">
          <AccountMark icon={CandlestickChartIcon} />
          {t("profile.perpsAccounts")}
        </p>
        <ProfileDashboardSectionHeader
          depositHref={ProfileRoutes.perpsDeposit}
          withdrawHref={ProfileRoutes.perpsWithdraw}
        />
      </div>
      <AccountTileBody balance={balance} pending={pending || isError} signedOut={signedOut} />
    </div>
  );
}

export function ProfileDashboardOverview() {
  return (
    <section className="grid gap-3 md:grid-cols-2">
      <SpotAccountTile />
      <PerpsAccountTile />
    </section>
  );
}
