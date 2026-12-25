import { ProfileRoutes } from "@/lib/profile/routes";

export function profilePageTitle(pathname: string, t: (key: string) => string): string {
  if (pathname === ProfileRoutes.accounts) return t("profile.spotAccounts");
  if (pathname.startsWith(`${ProfileRoutes.accounts}/`)) return t("profile.spotAccounts");
  if (pathname === ProfileRoutes.deposits) {
    return `${t("profile.spot")} · ${t("profile.spotDepositHistory")}`;
  }
  if (pathname === ProfileRoutes.withdrawals) {
    return `${t("profile.spot")} · ${t("profile.spotWithdrawHistory")}`;
  }
  if (pathname === ProfileRoutes.deposit) {
    return `${t("profile.spot")} · ${t("profile.deposit")}`;
  }
  if (pathname === ProfileRoutes.withdraw) {
    return `${t("profile.spot")} · ${t("profile.withdraw")}`;
  }
  if (pathname === ProfileRoutes.perpsAccounts) return t("profile.perpsAccounts");
  if (pathname.startsWith(`${ProfileRoutes.perpsAccounts}/`)) return t("profile.perpsAccounts");
  if (pathname === ProfileRoutes.perpsDeposits) {
    return `${t("profile.perps")} · ${t("profile.perpsDepositHistory")}`;
  }
  if (pathname === ProfileRoutes.perpsWithdrawals) {
    return `${t("profile.perps")} · ${t("profile.perpsWithdrawHistory")}`;
  }
  if (pathname === ProfileRoutes.perpsDeposit) {
    return `${t("profile.perps")} · ${t("profile.deposit")}`;
  }
  if (pathname === ProfileRoutes.perpsWithdraw) {
    return `${t("profile.perps")} · ${t("profile.withdraw")}`;
  }
  if (
    pathname === ProfileRoutes.tokenLaunch ||
    pathname === ProfileRoutes.deployErcs20 ||
    pathname === ProfileRoutes.applyList ||
    pathname === ProfileRoutes.applyListPerps
  ) {
    return t("profile.tokenLaunch");
  }
  return t("profile.dashboard");
}

export function profilePageBack(
  pathname: string
): { href: string; labelKey: string } | null {
  if (
    pathname === ProfileRoutes.deposit ||
    pathname === ProfileRoutes.withdraw ||
    pathname === ProfileRoutes.perpsDeposit ||
    pathname === ProfileRoutes.perpsWithdraw
  ) {
    return { href: ProfileRoutes.dashboard, labelKey: "profile.backToDashboard" };
  }
  if (pathname.startsWith(`${ProfileRoutes.accounts}/`)) {
    return { href: ProfileRoutes.accounts, labelKey: "profile.backToAccounts" };
  }
  if (pathname.startsWith(`${ProfileRoutes.perpsAccounts}/`)) {
    return { href: ProfileRoutes.perpsAccounts, labelKey: "profile.backToAccounts" };
  }
  return null;
}
