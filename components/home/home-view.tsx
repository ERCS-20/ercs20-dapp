"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";

import { HeroVisual } from "@/components/home/hero-visual";
import { PageShell } from "@/components/layout/page-shell";
import { Button } from "@/components/ui/button";
import { ProfileRoutes } from "@/lib/profile/routes";
import { cn } from "@/lib/utils";
import { useI18n } from "@/providers/i18n-provider";

/** 14" stays readable; 27" (typically ≥1536px) uses the desk width. */
const frame = "mx-auto w-full max-w-6xl px-4 sm:px-6 xl:max-w-7xl xl:px-8 2xl:max-w-[1600px]";

function ProductLink({
  href,
  title,
  body,
}: {
  href: string;
  title: string;
  body: string;
}) {
  return (
    <li className="h-full">
      <Link
        href={href}
        className="group border-border/70 bg-card/40 hover:bg-muted/50 focus-visible:ring-ring flex h-full items-center gap-4 rounded-2xl border px-4 py-4 transition-colors focus-visible:ring-2 focus-visible:outline-none sm:px-5 sm:py-5 2xl:px-6 2xl:py-6"
      >
        <span className="min-w-0 flex-1">
          <span className="text-foreground block text-base font-medium tracking-[-0.01em]">
            {title}
          </span>
          <span className="text-muted-foreground mt-1 block text-sm leading-relaxed text-pretty">
            {body}
          </span>
        </span>
        <ChevronRight
          className="text-muted-foreground size-4 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5"
          strokeWidth={1.75}
          aria-hidden
        />
      </Link>
    </li>
  );
}

function MechanismItem({ index, title, body }: { index: string; title: string; body: string }) {
  return (
    <li className="grid grid-cols-[2.5rem_1fr] gap-4 sm:grid-cols-[3rem_1fr]">
      <span className="text-muted-foreground pt-0.5 text-sm font-medium tabular-nums">{index}</span>
      <div>
        <h3 className="text-foreground text-base font-medium tracking-[-0.01em]">{title}</h3>
        <p className="text-muted-foreground mt-2 text-sm leading-relaxed text-pretty sm:text-[15px] sm:leading-relaxed">
          {body}
        </p>
      </div>
    </li>
  );
}

function HeroLink({
  href,
  children,
  variant,
}: {
  href: string;
  children: ReactNode;
  variant: "default" | "outline";
}) {
  return (
    <Button
      asChild
      variant={variant}
      className={cn(
        "h-12 rounded-full px-8 text-[15px]",
        variant === "default" && "shadow-md shadow-primary/20"
      )}
    >
      <Link href={href}>{children}</Link>
    </Button>
  );
}

export function HomeView() {
  const { t } = useI18n();

  return (
    <PageShell as="div" className="flex flex-1 flex-col">
      <section
        className="relative isolate flex min-h-[calc(100svh-11rem)] flex-col items-center justify-center py-16 sm:min-h-[calc(100svh-8rem)] sm:py-24 xl:min-h-[28rem] xl:py-20 2xl:min-h-[32rem] 2xl:py-24"
        aria-label="Hero"
      >
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
          <div
            className="absolute inset-0 dark:opacity-85"
            style={{
              background:
                "radial-gradient(ellipse 120% 85% at 50% -35%, oklch(0.92 0.07 175 / 0.5), transparent 58%)",
            }}
          />
          <div
            className="absolute inset-0 opacity-0 dark:opacity-100"
            style={{
              background:
                "radial-gradient(ellipse 100% 65% at 50% -22%, oklch(0.34 0.12 350 / 0.42), transparent 52%)",
            }}
          />
        </div>
        <HeroVisual />

        <div className={cn(frame, "relative z-10 flex flex-col items-center text-center")}>
          <p className="text-muted-foreground mb-4 text-xs font-medium tracking-[0.14em] uppercase">
            {t("home.heroBadge")}
          </p>
          <h1 className="text-foreground max-w-5xl text-[2.25rem] leading-[1.08] font-semibold tracking-[-0.035em] text-balance sm:text-5xl sm:leading-[1.05] xl:text-6xl 2xl:text-7xl 2xl:leading-[1.02]">
            {t("home.heroTitle")}
          </h1>
          <p className="text-muted-foreground mt-6 max-w-2xl text-[17px] leading-relaxed text-pretty sm:text-lg xl:max-w-3xl 2xl:text-xl">
            {t("home.heroSubtitle")}
          </p>
          <div className="mt-8 flex w-full max-w-md flex-col items-stretch gap-3 sm:max-w-none sm:flex-row sm:justify-center">
            <HeroLink href="/perps" variant="default">
              {t("home.ctaPerps")}
            </HeroLink>
            <HeroLink href={ProfileRoutes.deployErcs20} variant="outline">
              {t("home.ctaDeploy")}
            </HeroLink>
          </div>
        </div>
      </section>

      <section id="products" className="scroll-mt-20 py-12 sm:py-16 xl:py-12 2xl:py-16" aria-labelledby="products-heading">
        <div className={frame}>
          <p className="text-muted-foreground text-xs font-medium tracking-[0.14em] uppercase">
            {t("home.productsEyebrow")}
          </p>
          <h2
            id="products-heading"
            className="text-foreground mt-3 text-2xl font-semibold tracking-[-0.02em] sm:text-[1.75rem] 2xl:text-4xl"
          >
            {t("home.productsTitle")}
          </h2>
          <ul className="mt-8 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-5 2xl:gap-4">
            <ProductLink
              href={ProfileRoutes.deployErcs20}
              title={t("home.deployTitle")}
              body={t("home.deployBody")}
            />
            <ProductLink href="/swap" title={t("home.swapTitle")} body={t("home.swapBody")} />
            <ProductLink href="/spot" title={t("home.spotTitle")} body={t("home.spotBody")} />
            <ProductLink href="/perps" title={t("nav.perps")} body={t("home.perpsBody")} />
            <ProductLink href="/pools" title={t("nav.pools")} body={t("home.poolsBody")} />
          </ul>
        </div>
      </section>

      <section
        className="border-border/60 border-t py-12 sm:py-16 xl:py-14 2xl:py-20"
        aria-labelledby="mechanism-heading"
      >
        <div className={frame}>
          <p className="text-muted-foreground text-xs font-medium tracking-[0.14em] uppercase">
            {t("home.mechanismEyebrow")}
          </p>
          <h2
            id="mechanism-heading"
            className="text-foreground mt-3 max-w-3xl text-2xl font-semibold tracking-[-0.02em] text-balance sm:text-[1.75rem] 2xl:text-4xl"
          >
            {t("home.mechanismTitle")}
          </h2>
          <ol className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3 lg:gap-x-6 lg:gap-y-10 2xl:mt-12 2xl:gap-x-8 2xl:gap-y-12">
            <MechanismItem index="01" title={t("home.mechPaidTitle")} body={t("home.mechPaidBody")} />
            <MechanismItem index="02" title={t("home.mechCustodyTitle")} body={t("home.mechCustodyBody")} />
            <MechanismItem index="03" title={t("home.mechPullTitle")} body={t("home.mechPullBody")} />
            <MechanismItem index="04" title={t("home.mechTradeTitle")} body={t("home.mechTradeBody")} />
            <MechanismItem index="05" title={t("home.mechFeesTitle")} body={t("home.mechFeesBody")} />
            <MechanismItem index="06" title={t("home.mechGrowTitle")} body={t("home.mechGrowBody")} />
          </ol>
          <p className="text-muted-foreground mt-10 max-w-4xl text-sm leading-relaxed text-pretty 2xl:mt-12 2xl:text-[15px]">
            {t("home.riskNote")}
          </p>
        </div>
      </section>
    </PageShell>
  );
}
