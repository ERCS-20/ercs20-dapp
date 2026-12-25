"use client";

import { ProfilePerpsAccountLedgerTable } from "@/components/profile/perps-accounts/profile-perps-account-ledger-table";
import { ProfileAccountInfoCard } from "@/components/profile/spot-accounts/profile-account-info-card";
import { profileTableSectionClass } from "@/lib/profile/table-filters";
import { usePerpsUserBalance } from "@/services/perps/accounts/hooks";
import { useAuth } from "@/providers/auth-provider";
import { useI18n } from "@/providers/i18n-provider";

export function ProfilePerpsAccountDetailView({ tokenAddress }: { tokenAddress: string }) {
  const { t } = useI18n();
  const { isAuthenticated } = useAuth();
  const { data: account, isLoading, isError } = usePerpsUserBalance({
    tokenAddress,
    enabled: isAuthenticated,
  });

  if (!isAuthenticated) {
    return (
      <section className={profileTableSectionClass}>
        <p className="text-muted-foreground text-sm">{t("profile.accountNotFound")}</p>
      </section>
    );
  }

  if (isLoading) {
    return (
      <section className={profileTableSectionClass}>
        <p className="text-muted-foreground text-sm">{t("swap.loading")}</p>
      </section>
    );
  }

  if (isError || !account) {
    return (
      <section className={profileTableSectionClass}>
        <p className="text-muted-foreground text-sm">{t("profile.accountNotFound")}</p>
      </section>
    );
  }

  return (
    <div className="flex w-full min-w-0 flex-col gap-4 sm:gap-6">
      <ProfileAccountInfoCard account={account} />
      <ProfilePerpsAccountLedgerTable tokenAddress={account.tokenAddress} symbol={account.symbol} />
    </div>
  );
}
