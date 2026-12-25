"use client";

import { LineChartIcon } from "lucide-react";

import { formatDashboardAssetAmount } from "@/components/profile/dashboard/profile-dashboard-balances";
import { ProfileDashboardTokenIcon } from "@/components/profile/dashboard/profile-dashboard-token-icon";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { shortTokenAddress } from "@/lib/utils/format/address";
import { cn } from "@/lib/utils";
import { useUserBalancesList } from "@/services/spot/accounts/hooks";
import type { UserBalancesRsp } from "@/services/spot/accounts/types";
import { useAuth } from "@/providers/auth-provider";
import { useI18n } from "@/providers/i18n-provider";

const dashboardTableClass =
  "w-full [&_thead_th]:h-9 [&_thead_th]:px-0 [&_thead_th]:align-middle [&_thead_th]:text-xs [&_thead_th]:font-normal [&_tbody_tr]:h-[4.5rem] [&_tbody_td]:px-0 [&_tbody_td]:py-3 [&_tbody_td]:align-middle";

type SpotAssetRow = {
  symbol: string;
  tokenAddress: string;
  available: string;
  frozen: string;
};

function toSpotAssetRow(row: UserBalancesRsp): SpotAssetRow {
  return {
    symbol: row.symbol,
    tokenAddress: row.tokenAddress,
    available: formatDashboardAssetAmount(row.availableBalance),
    frozen: formatDashboardAssetAmount(row.frozenBalance),
  };
}

function SpotPreviewHeader() {
  const { t } = useI18n();

  return (
    <TableHeader>
      <TableRow className="hover:bg-transparent">
        <TableHead className="text-muted-foreground">{t("profile.asset")}</TableHead>
        <TableHead className="text-muted-foreground text-right">
          {t("profile.availableBalance")}
        </TableHead>
        <TableHead className="text-muted-foreground text-right">
          {t("profile.frozenBalance")}
        </TableHead>
      </TableRow>
    </TableHeader>
  );
}

function SpotAssetIdentity({ symbol, tokenAddress }: { symbol: string; tokenAddress: string }) {
  return (
    <div className="flex items-center gap-3">
      <ProfileDashboardTokenIcon symbol={symbol} />
      <div className="min-w-0">
        <p className="text-foreground truncate text-sm font-medium">{symbol}</p>
        <p className="text-muted-foreground mt-0.5 truncate font-mono text-xs" title={tokenAddress}>
          {shortTokenAddress(tokenAddress)}
        </p>
      </div>
    </div>
  );
}

function SpotAmount({
  amount,
  symbol,
  muted = false,
}: {
  amount: string;
  symbol: string;
  muted?: boolean;
}) {
  return (
    <div className={cn("text-right", muted ? "text-muted-foreground" : "text-foreground")}>
      <p className="text-sm tabular-nums">{amount}</p>
      <p className="text-muted-foreground mt-0.5 text-xs">{symbol}</p>
    </div>
  );
}

function SpotPreviewRow({ symbol, tokenAddress, available, frozen }: SpotAssetRow) {
  return (
    <TableRow className="hover:bg-muted/40">
      <TableCell>
        <SpotAssetIdentity symbol={symbol} tokenAddress={tokenAddress} />
      </TableCell>
      <TableCell>
        <SpotAmount amount={available} symbol={symbol} />
      </TableCell>
      <TableCell>
        <SpotAmount amount={frozen} symbol={symbol} muted />
      </TableCell>
    </TableRow>
  );
}

function SpotPreviewMobileRow({ symbol, tokenAddress, available, frozen }: SpotAssetRow) {
  const { t } = useI18n();

  return (
    <div className="border-border/60 flex flex-col gap-3 border-b py-4 last:border-b-0">
      <SpotAssetIdentity symbol={symbol} tokenAddress={tokenAddress} />
      <div className="grid grid-cols-2 gap-3">
        <div>
          <p className="text-muted-foreground text-xs">{t("profile.availableBalance")}</p>
          <p className="text-foreground mt-1 text-sm tabular-nums">{available}</p>
          <p className="text-muted-foreground mt-0.5 text-xs">{symbol}</p>
        </div>
        <div>
          <p className="text-muted-foreground text-xs">{t("profile.frozenBalance")}</p>
          <p className="text-muted-foreground mt-1 text-sm tabular-nums">{frozen}</p>
          <p className="text-muted-foreground mt-0.5 text-xs">{symbol}</p>
        </div>
      </div>
    </div>
  );
}

function SpotListStatus({ message }: { message: string }) {
  return (
    <p className="text-muted-foreground py-8 text-center text-sm">{message}</p>
  );
}

export function ProfileDashboardSpotSection() {
  const { t } = useI18n();
  const { authReady, isAuthenticated } = useAuth();
  const { data, isLoading, isError } = useUserBalancesList({ enabled: isAuthenticated });
  const pending = !authReady || (isAuthenticated && isLoading);
  const rows = (data ?? []).map(toSpotAssetRow);
  const emptyMessage =
    authReady && !isAuthenticated ? t("profile.notConnected") : t("profile.emptySpotBalances");
  const showRows = isAuthenticated && !pending && !isError && rows.length > 0;
  const showEmpty = !pending && !showRows;

  return (
    <section className="border-border/60 rounded-2xl border px-4 py-4 sm:px-5">
      <h2 className="text-foreground flex items-center gap-2 text-base font-medium">
        <LineChartIcon className="text-muted-foreground size-4" aria-hidden />
        {t("profile.spotAccounts")}
      </h2>
      <div className="mt-3 hidden md:block">
        <Table className={dashboardTableClass}>
          <SpotPreviewHeader />
          <TableBody>
            {pending ? (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={3} className="text-muted-foreground h-24 text-center text-sm">
                  {t("swap.loading")}
                </TableCell>
              </TableRow>
            ) : showRows ? (
              rows.map((row) => (
                <SpotPreviewRow key={`${row.tokenAddress}-${row.symbol}`} {...row} />
              ))
            ) : (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={3} className="text-muted-foreground h-24 text-center text-sm">
                  {emptyMessage}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <div className="mt-1 md:hidden">
        {pending ? (
          <SpotListStatus message={t("swap.loading")} />
        ) : showRows ? (
          rows.map((row) => (
            <SpotPreviewMobileRow key={`${row.tokenAddress}-${row.symbol}`} {...row} />
          ))
        ) : showEmpty ? (
          <SpotListStatus message={emptyMessage} />
        ) : null}
      </div>
    </section>
  );
}
