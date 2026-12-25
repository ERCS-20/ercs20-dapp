"use client";

import Link from "next/link";
import { DownloadIcon, LineChartIcon, UploadIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useI18n } from "@/providers/i18n-provider";

const pillClass = "h-11 rounded-full px-4 sm:h-9";

export function ProfileDashboardSectionHeader({
  title,
  depositHref,
  withdrawHref,
}: {
  title?: string;
  depositHref: string;
  withdrawHref: string;
}) {
  const { t } = useI18n();

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      {title ? (
        <h2 className="text-foreground flex items-center gap-2 text-base font-medium">
          <LineChartIcon className="text-muted-foreground size-4" aria-hidden />
          {title}
        </h2>
      ) : null}
      <div className="flex items-center gap-2">
        <Button className={pillClass} asChild>
          <Link href={depositHref}>
            <DownloadIcon className="size-4" aria-hidden />
            {t("profile.deposit")}
          </Link>
        </Button>
        <Button variant="secondary" className={pillClass} asChild>
          <Link href={withdrawHref}>
            <UploadIcon className="size-4" aria-hidden />
            {t("profile.withdraw")}
          </Link>
        </Button>
      </div>
    </div>
  );
}
