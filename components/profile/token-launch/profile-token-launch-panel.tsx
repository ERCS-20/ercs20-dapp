"use client";

import Link from "next/link";

import { ProfileDeployErcs20View } from "@/components/profile/dashboard/profile-deploy-ercs20-view";
import { ProfilePerpsApplyListView } from "@/components/profile/dashboard/profile-perps-apply-list-view";
import { ProfileSpotApplyListView } from "@/components/profile/dashboard/profile-spot-apply-list-view";
import { profileDetailSectionClass } from "@/components/profile/shell/profile-shell";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ProfileRoutes } from "@/lib/profile/routes";
import { cn } from "@/lib/utils";
import { useI18n } from "@/providers/i18n-provider";

export type ProfileTokenLaunchTab = "deploy" | "spot" | "perps";

const tokenLaunchTabs: {
  id: ProfileTokenLaunchTab;
  href: string;
  labelKey: string;
}[] = [
  {
    id: "deploy",
    href: ProfileRoutes.tokenLaunch,
    labelKey: "profile.deployErcs20",
  },
  {
    id: "spot",
    href: ProfileRoutes.applyList,
    labelKey: "profile.applyListSpot",
  },
  {
    id: "perps",
    href: ProfileRoutes.applyListPerps,
    labelKey: "profile.applyListPerps",
  },
];

export function ProfileTokenLaunchPanel({ tab }: { tab: ProfileTokenLaunchTab }) {
  const { t } = useI18n();

  return (
    <section className={cn(profileDetailSectionClass, "gap-4")}>
      <Tabs value={tab} className="items-center">
        <TabsList className="grid h-auto! min-h-11 w-full max-w-[480px] grid-cols-3 sm:min-h-8">
          {tokenLaunchTabs.map(({ id, href, labelKey }) => (
            <TabsTrigger
              key={id}
              value={id}
              className="min-h-11 whitespace-normal px-1.5 text-center text-xs leading-tight sm:min-h-9 sm:px-2 sm:text-sm"
              asChild
            >
              <Link href={href}>{t(labelKey)}</Link>
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {tab === "deploy" ? <ProfileDeployErcs20View /> : null}
      {tab === "spot" ? <ProfileSpotApplyListView /> : null}
      {tab === "perps" ? <ProfilePerpsApplyListView /> : null}
    </section>
  );
}
