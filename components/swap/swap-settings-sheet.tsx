"use client";

import { useState } from "react";
import { Settings2Icon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  DEFAULT_DEADLINE_MINUTES,
  DEFAULT_SLIPPAGE_BPS,
} from "@/hooks/use-swap-settings";
import { cn } from "@/lib/utils";
import { useI18n } from "@/providers/i18n-provider";

const dialogShell =
  "flex w-[calc(100%-2rem)] max-w-[calc(100%-2rem)] flex-col gap-0 overflow-hidden p-0 rounded-2xl ring-1 ring-border/60 sm:max-w-md";

function clampInt(raw: string, fallback: number, min: number, max: number) {
  const parsed = Number.parseInt(raw, 10);
  const n = Number.isFinite(parsed) ? parsed : fallback;
  return Math.min(max, Math.max(min, n));
}

function SettingsField({
  id,
  label,
  hint,
  value,
  placeholder,
  onChange,
}: {
  id: string;
  label: string;
  hint: string;
  value: string;
  placeholder: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        inputMode="numeric"
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/[^\d]/g, ""))}
        placeholder={placeholder}
        className="h-11 rounded-xl"
      />
      <p className="text-muted-foreground text-xs">{hint}</p>
    </div>
  );
}

function SwapSettingsDraft({
  slippageBps,
  deadlineMinutes,
  onSave,
  onClose,
}: {
  slippageBps: number;
  deadlineMinutes: number;
  onSave: (slippageBps: number, deadlineMinutes: number) => void;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const [bps, setBps] = useState(String(slippageBps));
  const [mins, setMins] = useState(String(deadlineMinutes));

  const save = () => {
    onSave(
      clampInt(bps, DEFAULT_SLIPPAGE_BPS, 0, 5000),
      clampInt(mins, DEFAULT_DEADLINE_MINUTES, 1, 24 * 60)
    );
    onClose();
  };

  return (
    <>
      <div className="space-y-4 px-5 py-4">
        <SettingsField
          id="swap-slippage-bps"
          label={t("swap.slippage")}
          hint={t("swap.slippageBpsHint")}
          value={bps}
          placeholder={String(DEFAULT_SLIPPAGE_BPS)}
          onChange={setBps}
        />
        <SettingsField
          id="swap-deadline"
          label={t("swap.deadline")}
          hint={t("swap.deadlineHint")}
          value={mins}
          placeholder={String(DEFAULT_DEADLINE_MINUTES)}
          onChange={setMins}
        />
      </div>
      <DialogFooter className="mx-0 mb-0 shrink-0 gap-2.5 rounded-b-2xl border-t border-border/60 bg-muted/30 px-5 py-4 sm:justify-end">
        <Button
          type="button"
          variant="outline"
          className="h-11 w-full rounded-xl sm:w-auto sm:min-w-28"
          onClick={onClose}
        >
          {t("swap.close")}
        </Button>
        <Button type="button" className="h-11 w-full rounded-xl sm:w-auto sm:min-w-28" onClick={save}>
          {t("swap.saveSettings")}
        </Button>
      </DialogFooter>
    </>
  );
}

type Props = {
  mountKey: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  slippageBps: number;
  deadlineMinutes: number;
  onSave: (slippageBps: number, deadlineMinutes: number) => void;
};

export function SwapSettingsSheet({
  mountKey,
  open,
  onOpenChange,
  slippageBps,
  deadlineMinutes,
  onSave,
}: Props) {
  const { t } = useI18n();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        onOpenAutoFocus={(e) => {
          e.preventDefault();
        }}
        className={cn(dialogShell)}
        showCloseButton
      >
        <div className="border-border/60 bg-brand/5 shrink-0 border-b px-5 pt-5 pb-4 pr-12">
          <div className="flex items-start gap-3">
            <div className="bg-brand/15 text-brand ring-brand/20 flex size-11 shrink-0 items-center justify-center rounded-2xl ring-1">
              <Settings2Icon aria-hidden className="size-5" />
            </div>
            <DialogHeader className="min-w-0 flex-1 gap-1.5 text-left sm:place-items-start">
              <DialogTitle className="text-lg font-semibold tracking-tight">
                {t("swap.settings")}
              </DialogTitle>
              <DialogDescription className="text-muted-foreground text-sm leading-relaxed">
                {t("swap.settingsPlaceholder")}
              </DialogDescription>
            </DialogHeader>
          </div>
        </div>
        <SwapSettingsDraft
          key={mountKey}
          slippageBps={slippageBps}
          deadlineMinutes={deadlineMinutes}
          onSave={onSave}
          onClose={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
