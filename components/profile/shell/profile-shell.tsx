"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import {
  CandlestickChartIcon,
  DownloadIcon,
  LayoutDashboardIcon,
  LineChartIcon,
  RocketIcon,
  UploadIcon,
  WalletIcon,
} from "lucide-react";

import { ProfilePageHeader } from "@/components/profile/shell/profile-page-header";
import { PageShell } from "@/components/layout/page-shell";
import { pathnameToProfileSection, ProfileRoutes, type ProfileSection } from "@/lib/profile/routes";
import { cn } from "@/lib/utils";
import { useI18n } from "@/providers/i18n-provider";

export const profilePageShellClass =
  "flex min-h-[calc(100svh-3.5rem)] flex-col px-0 py-0 sm:min-h-[calc(100svh-4rem)]";

export const profileDetailSectionClass =
  "border-border/60 bg-card flex min-h-0 flex-1 flex-col rounded-2xl border p-5 sm:p-6";

export type { ProfileSection };

type ProfileNavItem = {
  section: ProfileSection;
  href: string;
  label: string;
  icon: typeof WalletIcon;
};

function navLinkClass(active: boolean, indented = false) {
  return cn(
    "inline-flex items-center gap-2 rounded-xl py-2.5 text-left text-sm font-medium transition-colors",
    indented ? "pr-3 pl-6" : "px-3",
    "hover:bg-muted/60",
    active ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground"
  );
}

function ProfileNavGroup({
  title,
  titleIcon: TitleIcon,
  active,
  items,
  section,
}: {
  title: string;
  titleIcon: typeof LineChartIcon;
  active: boolean;
  items: ProfileNavItem[];
  section: ProfileSection;
}) {
  return (
    <div className="mt-1 flex flex-col gap-0.5">
      <div
        className={cn(
          "inline-flex items-center gap-2 px-3 py-2 text-sm font-medium",
          active ? "text-foreground" : "text-muted-foreground"
        )}
      >
        <TitleIcon className="size-4 shrink-0" aria-hidden />
        {title}
      </div>
      {items.map(({ section: itemSection, href, label, icon: Icon }) => {
        const itemActive = section === itemSection;
        return (
          <Link
            key={itemSection}
            href={href}
            aria-current={itemActive ? "page" : undefined}
            className={navLinkClass(itemActive, true)}
          >
            <Icon className="size-4 shrink-0" aria-hidden />
            {label}
          </Link>
        );
      })}
    </div>
  );
}

function ProfileMobileNav({
  items,
  section,
  label,
}: {
  items: ProfileNavItem[];
  section: ProfileSection;
  label: string;
}) {
  return (
    <nav
      className="scrollbar-none flex gap-1 overflow-x-auto border-b border-border/60 px-3 py-2 lg:hidden"
      aria-label={label}
    >
      {items.map(({ section: itemSection, href, label }) => {
        const itemActive = section === itemSection;
        return (
          <Link
            key={itemSection}
            href={href}
            aria-current={itemActive ? "page" : undefined}
            className={cn(
              "inline-flex min-h-9 shrink-0 items-center rounded-full px-3 text-sm font-medium transition-colors",
              itemActive
                ? "bg-muted text-foreground"
                : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
            )}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

function getProfileNavItems(t: (key: string) => string) {
  const spotSubItems: ProfileNavItem[] = [
    {
      section: "spot-accounts",
      href: ProfileRoutes.accounts,
      label: t("profile.spotAccountList"),
      icon: WalletIcon,
    },
    {
      section: "spot-deposits",
      href: ProfileRoutes.deposits,
      label: t("profile.spotDepositHistory"),
      icon: DownloadIcon,
    },
    {
      section: "spot-withdrawals",
      href: ProfileRoutes.withdrawals,
      label: t("profile.spotWithdrawHistory"),
      icon: UploadIcon,
    },
  ];

  const perpsSubItems: ProfileNavItem[] = [
    {
      section: "perps-accounts",
      href: ProfileRoutes.perpsAccounts,
      label: t("profile.perpsAccountList"),
      icon: WalletIcon,
    },
    {
      section: "perps-deposits",
      href: ProfileRoutes.perpsDeposits,
      label: t("profile.perpsDepositHistory"),
      icon: DownloadIcon,
    },
    {
      section: "perps-withdrawals",
      href: ProfileRoutes.perpsWithdrawals,
      label: t("profile.perpsWithdrawHistory"),
      icon: UploadIcon,
    },
  ];

  return { spotSubItems, perpsSubItems };
}

function ProfileDesktopNav({
  section,
  spotSubItems,
  perpsSubItems,
}: {
  section: ProfileSection;
  spotSubItems: ProfileNavItem[];
  perpsSubItems: ProfileNavItem[];
}) {
  const { t } = useI18n();

  return (
    <nav
      className="bg-background hidden w-56 shrink-0 flex-col self-stretch border-r border-border/60 px-3 py-4 lg:flex"
      aria-label={t("profile.title")}
    >
      <Link
        href={ProfileRoutes.dashboard}
        aria-current={section === "dashboard" ? "page" : undefined}
        className={navLinkClass(section === "dashboard")}
      >
        <LayoutDashboardIcon className="size-4 shrink-0" aria-hidden />
        {t("profile.dashboard")}
      </Link>

      <ProfileNavGroup
        title={t("profile.spot")}
        titleIcon={LineChartIcon}
        active={section.startsWith("spot-")}
        items={spotSubItems}
        section={section}
      />

      <ProfileNavGroup
        title={t("profile.perps")}
        titleIcon={CandlestickChartIcon}
        active={section.startsWith("perps-")}
        items={perpsSubItems}
        section={section}
      />

      <Link
        href={ProfileRoutes.tokenLaunch}
        aria-current={section === "token-launch" ? "page" : undefined}
        className={cn(navLinkClass(section === "token-launch"), "mt-1")}
      >
        <RocketIcon className="size-4 shrink-0" aria-hidden />
        {t("profile.tokenLaunch")}
      </Link>
    </nav>
  );
}

export function ProfileShell({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const pathname = usePathname();
  const section = pathnameToProfileSection(pathname);
  const { spotSubItems, perpsSubItems } = getProfileNavItems(t);

  const mobileItems: ProfileNavItem[] = [
    {
      section: "dashboard",
      href: ProfileRoutes.dashboard,
      label: t("profile.dashboard"),
      icon: LayoutDashboardIcon,
    },
    ...spotSubItems.map((item) => ({
      ...item,
      label: `${t("profile.spot")} · ${item.label}`,
    })),
    ...perpsSubItems.map((item) => ({
      ...item,
      label: `${t("profile.perps")} · ${item.label}`,
    })),
    {
      section: "token-launch",
      href: ProfileRoutes.tokenLaunch,
      label: t("profile.tokenLaunch"),
      icon: RocketIcon,
    },
  ];

  return (
    <PageShell className={profilePageShellClass}>
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <ProfileMobileNav items={mobileItems} section={section} label={t("profile.title")} />
        <ProfileDesktopNav
          section={section}
          spotSubItems={spotSubItems}
          perpsSubItems={perpsSubItems}
        />
        <div className="bg-background flex min-h-0 min-w-0 flex-1 flex-col px-3 pt-4 pb-8 sm:px-4 lg:px-6 lg:pt-6">
          <ProfilePageHeader />
          {children}
        </div>
      </div>
    </PageShell>
  );
}
