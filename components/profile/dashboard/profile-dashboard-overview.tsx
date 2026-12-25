"use client";

import { CandlestickChartIcon, LineChartIcon } from "lucide-react";

import {
  dashboardPerpsPreview,
  dashboardPerpsPreviewTotal,
  dashboardSpotPreviewBalance,
  dashboardSpotPreviewTotal,
} from "@/components/profile/dashboard/profile-dashboard-preview";
import { ProfileDashboardSectionHeader } from "@/components/profile/dashboard/profile-dashboard-section-header";
import { ProfileRoutes } from "@/lib/profile/routes";
import { useI18n } from "@/providers/i18n-provider";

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

function SpotAccountTile() {
  const { t } = useI18n();

  return (
    <div className="border-border/60 flex flex-col rounded-2xl border px-4 py-4">
      <p className="text-foreground flex items-center gap-2.5 text-sm font-medium">
        <AccountMark icon={LineChartIcon} />
        {t("profile.spotAccounts")}
      </p>
      <AccountValue amount={dashboardSpotPreviewTotal.amount} unit={dashboardSpotPreviewTotal.unit} />
      <AccountBalanceSplit
        available={dashboardSpotPreviewBalance.available}
        frozen={dashboardSpotPreviewBalance.frozen}
        symbol={dashboardSpotPreviewBalance.symbol}
      />
    </div>
  );
}

function PerpsAccountTile() {
  const { t } = useI18n();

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
      <AccountValue amount={dashboardPerpsPreviewTotal.amount} unit={dashboardPerpsPreviewTotal.unit} />
      <AccountBalanceSplit
        available={dashboardPerpsPreview.available}
        frozen={dashboardPerpsPreview.frozen}
        symbol={dashboardPerpsPreview.symbol}
      />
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
