"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import type { LucideIcon } from "lucide-react";
import { LockOpenIcon, PickaxeIcon, SearchIcon } from "lucide-react";
import { useChainId, useReadContract } from "wagmi";

import { PageShell } from "@/components/layout/page-shell";
import { PoolCard } from "@/components/pools/pool-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useTokenBalance } from "@/hooks/use-token-balance";
import { useWallet } from "@/hooks/use-wallet";
import { erc20Abi } from "@/lib/contracts/abis";
import { mapPoolsRspToCard } from "@/lib/pools/map-pool-card";
import {
  STAKE_DECIMALS,
  type PoolMarket,
} from "@/lib/pools/pool-card-model";
import { formatBalance } from "@/lib/utils/format/balance";
import defaultTokenList from "@/lib/tokens/ercs20-default-list.json";
import { useI18n } from "@/providers/i18n-provider";
import { usePoolsPagination, usePoolsVaultFeesWs } from "@/services/pools/hooks";
import type { PoolsListReq } from "@/services/pools/types";

const obxTokenMeta = (
  defaultTokenList as { address: string; symbol: string; name: string }[]
).find((t) => t.symbol === "OBX");

const obxTokenAddress = obxTokenMeta?.address as `0x${string}` | undefined;

function FilterToggle({
  icon: Icon,
  label,
  checked,
  onCheckedChange,
  disabled,
}: {
  icon: LucideIcon;
  label: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <label className="text-muted-foreground flex h-9 items-center gap-2 text-xs">
      <Icon className="size-4" aria-hidden />
      <span>{label}</span>
      <Switch
        size="sm"
        checked={checked}
        onCheckedChange={onCheckedChange}
        disabled={disabled}
        aria-label={label}
      />
    </label>
  );
}

export function PoolsView() {
  const { t } = useI18n();
  const { address, isConnected } = useWallet();
  const chainId = useChainId();

  const [market, setMarket] = useState<PoolMarket>("spot");
  const [enabledOnly, setEnabledOnly] = useState(false);
  const [stakedOnly, setStakedOnly] = useState(false);
  const [draftQuery, setDraftQuery] = useState("");
  const [symbol, setSymbol] = useState("");

  const { data: obxBal } = useTokenBalance({
    token: obxTokenAddress,
    address,
    chainId,
    query: { enabled: Boolean(address && isConnected && obxTokenAddress) },
  });

  const { data: obxDecimals } = useReadContract({
    address: obxTokenAddress,
    abi: erc20Abi,
    functionName: "decimals",
    chainId,
    query: { enabled: Boolean(isConnected && obxTokenAddress) },
  });

  const stakeDecimals =
    obxDecimals != null ? Number(obxDecimals) : STAKE_DECIMALS;

  const balanceLabel = useMemo(() => {
    if (!isConnected || obxBal == null) return "—";
    return formatBalance(obxBal.toString(), stakeDecimals);
  }, [isConnected, obxBal, stakeDecimals]);

  const condition = useMemo<PoolsListReq>(() => {
    const next: PoolsListReq = { market };
    if (enabledOnly) next.enabled = "Y";
    if (stakedOnly) next.stakedOnly = true;
    const trimmed = symbol.trim();
    if (trimmed) next.symbol = trimmed;
    if (address) next.userAddress = address.toLowerCase();
    return next;
  }, [market, enabledOnly, stakedOnly, symbol, address]);

  const listEnabled = !stakedOnly || Boolean(address);

  usePoolsVaultFeesWs(true);

  const {
    data,
    isLoading,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    isError,
  } = usePoolsPagination(condition, { enabled: listEnabled });

  const pools = useMemo(() => {
    const rows = data?.pages.flatMap((page) => page.pageItems ?? []) ?? [];
    return rows.map((row) => mapPoolsRspToCard(row, balanceLabel, stakeDecimals));
  }, [data, balanceLabel, stakeDecimals]);

  function applySearch(event?: FormEvent) {
    event?.preventDefault();
    setSymbol(draftQuery.trim());
  }

  const scrollRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);

  const tryLoadMore = useCallback(() => {
    if (!hasNextPage || isFetchingNextPage) return;
    void fetchNextPage();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  useEffect(() => {
    const root = scrollRef.current;
    const sentinel = sentinelRef.current;
    if (!root || !sentinel) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          tryLoadMore();
        }
      },
      { root, rootMargin: "120px", threshold: 0 }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [tryLoadMore, pools.length]);

  return (
    <PageShell className="flex min-h-0 flex-1 flex-col lg:h-[calc(100svh-3.5rem)]">
      <div className="border-border/60 bg-card flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden border">
        <div className="border-border/60 relative flex shrink-0 items-center justify-end gap-3 border-b px-4 py-2">
          <Tabs
            value={market}
            onValueChange={(value) => setMarket(value as PoolMarket)}
            className="absolute left-1/2 -translate-x-1/2"
          >
            <TabsList className="h-9">
              <TabsTrigger value="spot" className="px-3 text-xs sm:text-sm">
                {t("nav.spot")}
              </TabsTrigger>
              <TabsTrigger value="perps" className="px-3 text-xs sm:text-sm">
                {t("nav.perps")}
              </TabsTrigger>
            </TabsList>
          </Tabs>
          <div className="flex items-center gap-3 sm:gap-4">
            <FilterToggle
              icon={LockOpenIcon}
              label={t("poolsPage.enabled")}
              checked={enabledOnly}
              onCheckedChange={setEnabledOnly}
            />
            <FilterToggle
              icon={PickaxeIcon}
              label={t("poolsPage.stakedOnly")}
              checked={stakedOnly}
              onCheckedChange={setStakedOnly}
              disabled={!isConnected}
            />
            <form onSubmit={applySearch} className="flex items-center gap-1.5">
              <Input
                value={draftQuery}
                onChange={(e) => setDraftQuery(e.target.value)}
                placeholder={t("poolsPage.search")}
                aria-label={t("poolsPage.search")}
                className="h-9 w-28 rounded-lg text-xs sm:w-36 sm:text-sm"
              />
              <Button
                type="submit"
                variant="outline"
                size="icon"
                className="size-9 shrink-0"
                aria-label={t("poolsPage.search")}
              >
                <SearchIcon className="size-4" />
              </Button>
            </form>
          </div>
        </div>
        <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-4">
          {isLoading ? (
            <p className="text-muted-foreground py-16 text-center text-sm">
              {t("swap.loading")}
            </p>
          ) : isError && pools.length === 0 ? (
            <p className="text-muted-foreground py-16 text-center text-sm">
              {t("poolsPage.empty")}
            </p>
          ) : pools.length === 0 ? (
            <p className="text-muted-foreground py-16 text-center text-sm">
              {t("poolsPage.empty")}
            </p>
          ) : (
            <>
              <div className="mx-auto grid w-full max-w-6xl justify-center gap-6 [grid-template-columns:repeat(auto-fill,minmax(min(100%,18rem),28rem))]">
                {pools.map((pool) => (
                  <PoolCard key={pool.id} pool={pool} />
                ))}
              </div>
              <div ref={sentinelRef} className="h-8 w-full" aria-hidden />
              {isFetchingNextPage ? (
                <p className="text-muted-foreground py-4 text-center text-xs">
                  {t("swap.loading")}
                </p>
              ) : null}
            </>
          )}
        </div>
      </div>
    </PageShell>
  );
}
