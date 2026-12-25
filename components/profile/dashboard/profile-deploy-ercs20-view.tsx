"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CheckCircle2Icon, CircleHelpIcon, RocketIcon } from "lucide-react";
import { Popover as PopoverPrimitive } from "radix-ui";
import { formatUnits, parseUnits } from "viem";
import { toast } from "sonner";
import { useChainId, useWaitForTransactionReceipt, useWriteContract } from "wagmi";

import { ProfileFormCardShell } from "@/components/profile/shared/profile-form-card-shell";
import { ProfileFormHeader } from "@/components/profile/shared/profile-form-header";
import { ProfileTransferAddressBlock } from "@/components/profile/shared/profile-transfer-dialog-parts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useWallet } from "@/hooks/use-wallet";
import { useWrongNetworkGate } from "@/components/wallet/wrong-network-gate";
import {
  getErcs20FactoryAddress,
  getSwapTargetChainId,
  isSwapEnvConfigured,
} from "@/lib/config/swap-target";
import { ercs20FactoryAbi } from "@/lib/contracts/abis";
import { getErcs20CreateFromReceipt } from "@/lib/contracts/ercs20-factory";
import { buyAmountOut } from "@/lib/swap/amount-out";
import { cn } from "@/lib/utils";
import { formatBalance } from "@/lib/utils/format/balance";
import { useI18n } from "@/providers/i18n-provider";

const DECIMALS = 18;

/** scale = 10^36 so (seed * scale) / supply preserves many fractional digits */
const PRICE_QUOTIENT_SCALE = (() => {
  let r = BigInt(1);
  const ten = BigInt(10);
  for (let i = 0; i < 36; i++) r *= ten;
  return r;
})();

function sanitizeDecimal18(raw: string): string {
  let x = raw.replace(/[^\d.]/g, "");
  const dot = x.indexOf(".");
  if (dot !== -1) {
    x = x.slice(0, dot + 1) + x.slice(dot + 1).replace(/\./g, "");
  }
  const parts = x.split(".");
  if (parts.length > 1 && parts[1] != null && parts[1].length > DECIMALS) {
    x = `${parts[0]}.${parts[1].slice(0, DECIMALS)}`;
  }
  return x;
}

function trimDecimalZeros(s: string): string {
  if (!s.includes(".")) return s;
  const t = s.replace(/(\.\d*?)0+$/, "$1").replace(/\.$/, "");
  return t === "" ? "0" : t;
}

/** Parsed as `parseUnits(s, 18)`; `undefined` if empty or invalid. Zero is allowed. */
function parseNonNegativeDecimal18(s: string): bigint | undefined {
  const trimmed = s.trim();
  if (!trimmed) return undefined;
  try {
    return parseUnits(trimmed, DECIMALS);
  } catch {
    return undefined;
  }
}
function parsePositiveDecimal18(s: string): bigint | undefined {
  const trimmed = s.trim();
  if (!trimmed) return undefined;
  try {
    const v = parseUnits(trimmed, DECIMALS);
    return v > BigInt(0) ? v : undefined;
  } catch {
    return undefined;
  }
}

type DeployFieldError = "wallet" | "name" | "symbol" | "supply" | "seed" | "buy";

type DeployResult =
  | {
      txHash: `0x${string}`;
      tokenAddress: `0x${string}`;
      index: bigint;
    }
  | { txHash: `0x${string}`; parseFailed: true };

function InlineFieldError({ children }: { children: string }) {
  return (
    <p className="text-destructive mt-1 text-sm leading-snug" role="alert">
      {children}
    </p>
  );
}

function copyViaExecCommand(text: string): boolean {
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "0";
    ta.style.left = "0";
    ta.style.width = "1px";
    ta.style.height = "1px";
    ta.style.padding = "0";
    ta.style.margin = "0";
    ta.style.border = "none";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    ta.setSelectionRange(0, text.length);
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export function ProfileDeployErcs20View() {
  const { t } = useI18n();
  const chainId = useChainId();
  const { reopenWrongNetwork } = useWrongNetworkGate();
  const { address, isConnected } = useWallet();

  const targetChainId = getSwapTargetChainId();
  const factory = getErcs20FactoryAddress();
  const configured =
    isSwapEnvConfigured() && factory != null && targetChainId != null;

  const wrongNetwork =
    configured &&
    isConnected &&
    targetChainId != null &&
    chainId !== targetChainId;

  const [nameStr, setNameStr] = useState("");
  const [symbolStr, setSymbolStr] = useState("");
  const [supplyStr, setSupplyStr] = useState("");
  const [seedStr, setSeedStr] = useState("");
  const [buyStr, setBuyStr] = useState("0");
  const [deployErrors, setDeployErrors] = useState<DeployFieldError[]>([]);
  const [deployResult, setDeployResult] = useState<DeployResult | null>(null);
  const handledSuccessTxRef = useRef<`0x${string}` | null>(null);

  const parsedSupply = useMemo(
    () => parsePositiveDecimal18(supplyStr),
    [supplyStr]
  );
  const parsedSeed = useMemo(() => parsePositiveDecimal18(seedStr), [seedStr]);
  const parsedBuy = useMemo(() => parseNonNegativeDecimal18(buyStr), [buyStr]);

  const priceDisplay = useMemo(() => {
    if (parsedSupply == null || parsedSeed == null) return null;
    const scaled = (parsedSeed * PRICE_QUOTIENT_SCALE) / parsedSupply;
    return trimDecimalZeros(formatUnits(scaled, 36));
  }, [parsedSupply, parsedSeed]);

  const expectedBuy = useMemo(() => {
    if (parsedBuy == null || parsedSupply == null || parsedSeed == null) return null;
    return buyAmountOut(parsedBuy, parsedSupply, parsedSeed);
  }, [parsedBuy, parsedSupply, parsedSeed]);

  const {
    writeContract,
    data: txHash,
    isPending: isWritePending,
    error: writeError,
    reset: resetWrite,
  } = useWriteContract();

  const {
    data: receipt,
    isLoading: isConfirming,
    isSuccess,
  } = useWaitForTransactionReceipt({
    hash: txHash,
    chainId: targetChainId ?? undefined,
  });

  useEffect(() => {
    if (!writeError) return;
    toast.error(t("ercs20.createFailed"), {
      description: writeError.message.slice(0, 200),
    });
  }, [writeError, t]);

  useEffect(() => {
    if (!isSuccess || !receipt || !txHash || factory == null) return;
    if (handledSuccessTxRef.current === txHash) return;
    handledSuccessTxRef.current = txHash;

    try {
      const { tokenAddress, index } = getErcs20CreateFromReceipt(
        receipt,
        factory
      );
      setDeployResult({ txHash, tokenAddress, index });
    } catch {
      setDeployResult({ txHash, parseFailed: true });
    }

    setNameStr("");
    setSymbolStr("");
    setSupplyStr("");
    setSeedStr("");
    setBuyStr("0");
    setDeployErrors([]);
    resetWrite();
  }, [isSuccess, receipt, txHash, factory, resetWrite]);

  useEffect(() => {
    if (!isConnected || !address) return;
    setDeployErrors((prev) => prev.filter((e) => e !== "wallet"));
  }, [isConnected, address]);

  const busy = isWritePending || isConfirming;

  const handleCreate = useCallback(() => {
    if (
      factory == null ||
      targetChainId == null ||
      parsedSupply == null ||
      parsedSeed == null ||
      parsedBuy == null ||
      address == null
    ) {
      return;
    }
    const nm = nameStr.trim();
    const sym = symbolStr.trim();
    if (!nm || !sym) return;

    writeContract({
      address: factory,
      abi: ercs20FactoryAbi,
      functionName: "create",
      args: [nm, sym, parsedSupply, parsedSeed, address],
      value: parsedBuy,
      chainId: targetChainId,
    });
  }, [
    factory,
    targetChainId,
    parsedSupply,
    parsedSeed,
    parsedBuy,
    address,
    nameStr,
    symbolStr,
    writeContract,
  ]);

  const handleDeployClick = useCallback(() => {
    if (busy) return;

    const next: DeployFieldError[] = [];
    if (!nameStr.trim()) next.push("name");
    if (!symbolStr.trim()) next.push("symbol");
    if (parsedSupply == null) next.push("supply");
    if (parsedSeed == null) next.push("seed");
    if (parsedBuy == null) next.push("buy");
    if (!isConnected || address == null) next.push("wallet");

    if (next.length > 0) {
      setDeployErrors(next);
      return;
    }

    if (wrongNetwork) {
      reopenWrongNetwork();
      return;
    }

    setDeployErrors([]);
    handleCreate();
  }, [
    busy,
    isConnected,
    address,
    wrongNetwork,
    reopenWrongNetwork,
    nameStr,
    symbolStr,
    parsedSupply,
    parsedSeed,
    parsedBuy,
    handleCreate,
  ]);

  if (!configured) {
    return (
      <p className="text-muted-foreground text-center text-sm">
        {t("swap.envNotConfigured")}
      </p>
    );
  }

  if (deployResult != null) {
    const withToken = "tokenAddress" in deployResult;

    return (
        <ProfileFormCardShell>
              <div className="flex flex-col items-center text-center">
                <div
                  className="text-primary bg-primary/10 mb-5 flex size-[4.5rem] shrink-0 items-center justify-center rounded-full ring-1 ring-primary/25"
                  aria-hidden
                >
                  <CheckCircle2Icon className="size-10" strokeWidth={1.5} />
                </div>
                <h1 className="text-lg font-semibold tracking-tight">
                  {t("ercs20.deploySuccessTitle")}
                </h1>
                <p className="text-muted-foreground mt-2 max-w-md text-sm leading-relaxed">
                  {t("ercs20.deploySuccessSubtitle")}
                </p>
              </div>

              {withToken ? (
                <div className="bg-muted/50 border-border/60 mt-6 space-y-2 rounded-2xl border p-3.5 sm:p-4">
                  <Label htmlFor="fc-deployed-addr">
                    {t("ercs20.tokenContractAddress")}
                  </Label>
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-stretch">
                    <Input
                      id="fc-deployed-addr"
                      readOnly
                      value={deployResult.tokenAddress}
                      className="h-11 rounded-xl px-3 font-mono text-sm sm:flex-1"
                    />
                    <Button
                      type="button"
                      variant="secondary"
                      className="h-11 shrink-0 rounded-xl sm:px-5"
                      onClick={() => {
                        if (!withToken) return;
                        const text = deployResult.tokenAddress;

                        if (!navigator.clipboard?.writeText) {
                          const ok = copyViaExecCommand(text);
                          if (ok) {
                            toast.success(t("ercs20.addressCopied"));
                          } else {
                            toast.error(t("ercs20.copyFailed"));
                          }
                          return;
                        }

                        void navigator.clipboard
                          .writeText(text)
                          .then(() => {
                            toast.success(t("ercs20.addressCopied"));
                          })
                          .catch(() => {
                            const ok = copyViaExecCommand(text);
                            if (ok) {
                              toast.success(t("ercs20.addressCopied"));
                            } else {
                              toast.error(t("ercs20.copyFailed"));
                            }
                          });
                      }}
                    >
                      {t("ercs20.copyAddress")}
                    </Button>
                  </div>
                  <p className="text-muted-foreground text-xs tabular-nums">
                    {t("ercs20.registryIndex")}: {deployResult.index.toString()}
                  </p>
                </div>
              ) : (
                <p className="text-muted-foreground mt-6 text-center text-sm">
                  {t("ercs20.deployParseFailed")}
                </p>
              )}

              <p className="text-muted-foreground mt-4 break-all font-mono text-[11px] leading-relaxed">
                <span className="text-foreground/80 font-sans">
                  {t("ercs20.txHashLabel")}:{" "}
                </span>
                {deployResult.txHash}
              </p>

              <Button
                type="button"
                className="mt-4 h-11 w-full rounded-xl text-base"
                onClick={() => {
                  setDeployResult(null);
                  handledSuccessTxRef.current = null;
                }}
              >
                {t("ercs20.deployAnother")}
              </Button>
        </ProfileFormCardShell>
    );
  }

  return (
    <ProfileFormCardShell>
      <ProfileFormHeader
        icon={<RocketIcon aria-hidden />}
        title={t("profile.deployErcs20")}
        description={t("profile.deployErcs20CardDesc")}
      />

      <div className="space-y-4">
        <div className="bg-muted/50 border-border/60 grid grid-cols-1 gap-3 rounded-2xl border p-3.5 sm:grid-cols-2 sm:p-4">
          <div className="min-w-0 space-y-1.5">
            <Label htmlFor="fc-name" className="text-muted-foreground text-xs font-medium sm:text-sm">
              {t("ercs20.name")}
            </Label>
            <Input
              id="fc-name"
              placeholder="Example Corp"
              value={nameStr}
              aria-invalid={deployErrors.includes("name")}
              onChange={(e) => {
                setNameStr(e.target.value);
                setDeployErrors((prev) => prev.filter((err) => err !== "name"));
              }}
              className={cn(
                "h-11 rounded-xl",
                deployErrors.includes("name") && "border-destructive"
              )}
            />
            {deployErrors.includes("name") ? (
              <InlineFieldError>{t("ercs20.toastNeedNameDesc")}</InlineFieldError>
            ) : null}
          </div>

          <div className="min-w-0 space-y-1.5">
            <Label htmlFor="fc-symbol" className="text-muted-foreground text-xs font-medium sm:text-sm">
              {t("ercs20.symbol")}
            </Label>
            <Input
              id="fc-symbol"
              placeholder="EXMPL"
              autoCapitalize="characters"
              autoCorrect="off"
              spellCheck={false}
              value={symbolStr}
              aria-invalid={deployErrors.includes("symbol")}
              onChange={(e) => {
                setSymbolStr(e.target.value.toUpperCase());
                setDeployErrors((prev) => prev.filter((err) => err !== "symbol"));
              }}
              className={cn(
                "h-11 rounded-xl",
                deployErrors.includes("symbol") && "border-destructive"
              )}
            />
            {deployErrors.includes("symbol") ? (
              <InlineFieldError>{t("ercs20.toastNeedSymbolDesc")}</InlineFieldError>
            ) : null}
          </div>
        </div>

        <div className="bg-muted/50 border-border/60 space-y-3 rounded-2xl border p-3.5 sm:p-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="min-w-0 space-y-1.5">
              <Label htmlFor="fc-supply" className="text-muted-foreground text-xs font-medium sm:text-sm">
                {t("ercs20.totalSupply")}
              </Label>
              <Input
                id="fc-supply"
                placeholder="100000000"
                inputMode="decimal"
                value={supplyStr}
                aria-invalid={deployErrors.includes("supply")}
                onChange={(e) => {
                  setSupplyStr(sanitizeDecimal18(e.target.value));
                  setDeployErrors((prev) => prev.filter((err) => err !== "supply"));
                }}
                className={cn(
                  "h-11 rounded-xl",
                  deployErrors.includes("supply") && "border-destructive"
                )}
              />
              {deployErrors.includes("supply") ? (
                <InlineFieldError>{t("ercs20.toastNeedSupplyDesc")}</InlineFieldError>
              ) : null}
            </div>

            <div className="min-w-0 space-y-1.5">
              <div className="flex items-center gap-1">
                <Label htmlFor="fc-seed" className="text-muted-foreground text-xs font-medium sm:text-sm">
                  {t("ercs20.seedQuote")}
                </Label>
                <PopoverPrimitive.Root>
                  <PopoverPrimitive.Trigger asChild>
                    <button
                      type="button"
                      aria-label={t("ercs20.seedQuoteHelpLabel")}
                      className="text-muted-foreground hover:text-foreground focus-visible:ring-ring inline-flex size-6 items-center justify-center rounded-full focus-visible:ring-2 focus-visible:outline-none"
                    >
                      <CircleHelpIcon className="size-4" aria-hidden />
                    </button>
                  </PopoverPrimitive.Trigger>
                  <PopoverPrimitive.Portal>
                    <PopoverPrimitive.Content
                      side="top"
                      align="start"
                      sideOffset={6}
                      className="border-border bg-popover text-popover-foreground z-50 max-w-64 rounded-lg border px-3 py-2 text-left text-xs leading-snug shadow-md"
                    >
                      {t("ercs20.seedQuoteHelp")}
                    </PopoverPrimitive.Content>
                  </PopoverPrimitive.Portal>
                </PopoverPrimitive.Root>
              </div>
              <Input
                id="fc-seed"
                placeholder="100000"
                inputMode="decimal"
                value={seedStr}
                aria-invalid={deployErrors.includes("seed")}
                onChange={(e) => {
                  setSeedStr(sanitizeDecimal18(e.target.value));
                  setDeployErrors((prev) => prev.filter((err) => err !== "seed"));
                }}
                className={cn(
                  "h-11 rounded-xl",
                  deployErrors.includes("seed") && "border-destructive"
                )}
              />
              {deployErrors.includes("seed") ? (
                <InlineFieldError>{t("ercs20.toastNeedSeedDesc")}</InlineFieldError>
              ) : null}
            </div>
          </div>

          <div
            className="border-border/60 flex flex-col gap-1 border-t pt-3 text-sm sm:flex-row sm:items-center sm:justify-between sm:gap-3"
            aria-live="polite"
          >
            <span className="text-muted-foreground text-xs font-medium">{t("ercs20.price")}</span>
            <span
              className={cn(
                "tabular-nums text-sm font-semibold sm:text-right",
                priceDisplay ? "text-primary" : "text-muted-foreground font-normal"
              )}
            >
              {priceDisplay ?? t("ercs20.pricePlaceholder")}
            </span>
          </div>
        </div>

        <div className="bg-muted/50 border-border/60 space-y-2 rounded-2xl border p-3.5 sm:p-4">
          <Label htmlFor="fc-buy" className="text-muted-foreground text-xs font-medium sm:text-sm">
            {t("ercs20.buyAmount")}
          </Label>
          <Input
            id="fc-buy"
            inputMode="decimal"
            value={buyStr}
            aria-invalid={deployErrors.includes("buy")}
            aria-describedby="fc-buy-hint"
            onChange={(e) => {
              setBuyStr(sanitizeDecimal18(e.target.value));
              setDeployErrors((prev) => prev.filter((err) => err !== "buy"));
            }}
            className={cn(
              "h-11 rounded-xl",
              deployErrors.includes("buy") && "border-destructive"
            )}
          />
          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="text-muted-foreground text-xs font-medium">
              {t("ercs20.expectedOut")}
            </span>
            <span className="text-foreground min-w-0 truncate text-right text-xs font-semibold tabular-nums">
              {expectedBuy == null
                ? "—"
                : `${formatBalance(expectedBuy, DECIMALS)}${symbolStr.trim() ? ` ${symbolStr.trim()}` : ""}`}
            </span>
          </div>
          <p id="fc-buy-hint" className="text-muted-foreground text-[11px] leading-snug">
            {t("ercs20.buyAmountHint")}
          </p>
          {deployErrors.includes("buy") ? (
            <InlineFieldError>{t("ercs20.toastNeedBuyDesc")}</InlineFieldError>
          ) : null}
        </div>

        {address ? (
          <ProfileTransferAddressBlock
            id="fc-owner"
            label={t("ercs20.ownerAddress")}
            value={address}
            hint={t("ercs20.hint")}
          />
        ) : (
          <p
            className={cn(
              "rounded-xl border border-dashed px-3.5 py-3 text-sm",
              deployErrors.includes("wallet")
                ? "border-destructive/30 bg-destructive/5 text-muted-foreground"
                : "border-primary/20 bg-primary/5 text-muted-foreground"
            )}
            role={deployErrors.includes("wallet") ? "alert" : undefined}
          >
            {deployErrors.includes("wallet")
              ? t("ercs20.toastNeedWalletDesc")
              : t("profile.notConnected")}
          </p>
        )}

        <Button
          type="button"
          disabled={busy}
          className="h-11 w-full rounded-xl text-base"
          onClick={handleDeployClick}
        >
          {busy
            ? isConfirming
              ? t("swap.confirming")
              : t("swap.confirmWallet")
            : t("ercs20.submit")}
        </Button>
      </div>
    </ProfileFormCardShell>
  );
}
