"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeftIcon, LogOutIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useWalletConnectAuth } from "@/hooks/use-wallet-connect-auth";
import { useWallet } from "@/hooks/use-wallet";
import { profilePageBack, profilePageTitle } from "@/lib/profile/page-title";
import { useI18n } from "@/providers/i18n-provider";

export function ProfilePageHeader() {
  const { t } = useI18n();
  const pathname = usePathname();
  const router = useRouter();
  const { isConnected } = useWallet();
  const { connectWallet, disconnectWallet, isDisconnecting } = useWalletConnectAuth({
    onDisconnected: () => router.push("/"),
  });
  const back = profilePageBack(pathname);

  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-border/60 pb-4">
      <div className="flex min-w-0 items-center gap-2">
        {back ? (
          <Link
            href={back.href}
            aria-label={t(back.labelKey)}
            className="text-muted-foreground hover:bg-muted/60 hover:text-foreground inline-flex size-9 shrink-0 items-center justify-center rounded-xl transition-colors"
          >
            <ArrowLeftIcon className="size-4" aria-hidden />
          </Link>
        ) : null}
        <h1 className="text-foreground truncate text-lg font-medium tracking-tight">
          {profilePageTitle(pathname, t)}
        </h1>
      </div>
      {isConnected ? (
        <Button
          type="button"
          variant="outline"
          className="h-9 rounded-xl px-3"
          disabled={isDisconnecting}
          onClick={() => void disconnectWallet()}
        >
          <LogOutIcon className="size-4" aria-hidden />
          {t("profile.disconnect")}
        </Button>
      ) : (
        <Button type="button" className="h-9 rounded-xl px-4" onClick={connectWallet}>
          {t("wallet.connect")}
        </Button>
      )}
    </div>
  );
}
