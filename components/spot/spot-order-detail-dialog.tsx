"use client";

import { CandlestickChartIcon, ScrollTextIcon } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ordersTradeHistoryRspToRow } from "@/lib/spot/open-orders-format";
import {
  cancelReasonLabel,
  cancelStatusLabel,
  ordersCancelHistoryRspToRow,
  ordersRefundRspToRow,
  refundStatusLabel,
} from "@/lib/spot/order-detail-format";
import { formatUtcDateTime } from "@/lib/utils/format/datetime";
import { formatQuantity, formatQuoteAmount, formatSubscriptPrice } from "@/lib/utils/price";
import { cn } from "@/lib/utils";
import { useI18n } from "@/providers/i18n-provider";
import {
  useOrdersCancelHistoryList,
  useOrdersRefundHistoryList,
  useOrdersTradeHistoryByOrder,
} from "@/services/spot/orders/hooks";

export type OrderDetailTarget = {
  orderId: string;
  pairLabel: string;
};

type DetailTab = "fills" | "cancels" | "refunds";

export function SpotOrderDetailDialog({
  target,
  onOpenChange,
}: {
  target: OrderDetailTarget | null;
  onOpenChange: (open: boolean) => void;
}) {
  const { t } = useI18n();
  const [tab, setTab] = useState<DetailTab>("fills");
  const open = target != null;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) setTab("fills");
        onOpenChange(next);
      }}
    >
      <DialogContent
        className={cn(
          "flex w-[calc(100%-2rem)] max-w-[calc(100%-2rem)] flex-col gap-0 overflow-hidden p-0",
          "rounded-2xl ring-1 ring-border/60 sm:max-w-4xl",
          "h-[min(90vh,640px)]"
        )}
      >
        <div className="border-border/60 bg-brand/5 shrink-0 border-b px-5 pt-5 pb-4 pr-12">
          <div className="flex items-start gap-3">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-brand/15 text-brand ring-1 ring-brand/20">
              <ScrollTextIcon aria-hidden className="size-5" />
            </div>
            <DialogHeader className="min-w-0 flex-1 gap-1.5 text-left sm:place-items-start">
              <DialogTitle className="text-lg font-semibold tracking-tight">
                {t("spot.orderDetails")}
              </DialogTitle>
              <DialogDescription className="text-muted-foreground text-sm leading-relaxed">
                {target
                  ? `${target.pairLabel} · ${t("spot.orderId")} ${target.orderId}`
                  : "—"}
              </DialogDescription>
            </DialogHeader>
          </div>
        </div>

        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-hidden px-5 py-4">
          <Tabs
            value={tab}
            onValueChange={(value) => setTab(value as DetailTab)}
            className="flex min-h-0 flex-1 flex-col gap-3"
          >
            <TabsList className="h-9 w-full">
              <TabsTrigger value="fills" className="px-2 text-xs sm:text-sm">
                {t("spot.tabFills")}
              </TabsTrigger>
              <TabsTrigger value="cancels" className="px-2 text-xs sm:text-sm">
                {t("spot.tabCancelHistory")}
              </TabsTrigger>
              <TabsTrigger value="refunds" className="px-2 text-xs sm:text-sm">
                {t("spot.tabRefundHistory")}
              </TabsTrigger>
            </TabsList>

            <TabsContent value="fills" className="mt-0 flex min-h-0 flex-1 flex-col overflow-hidden">
              {tab === "fills" && target ? <FillsPane orderId={target.orderId} /> : null}
            </TabsContent>
            <TabsContent value="cancels" className="mt-0 flex min-h-0 flex-1 flex-col overflow-hidden">
              {tab === "cancels" && target ? <CancelsPane orderId={target.orderId} /> : null}
            </TabsContent>
            <TabsContent value="refunds" className="mt-0 flex min-h-0 flex-1 flex-col overflow-hidden">
              {tab === "refunds" && target ? <RefundsPane orderId={target.orderId} /> : null}
            </TabsContent>
          </Tabs>
        </div>

        <DialogFooter className="mx-0 mb-0 shrink-0 gap-2.5 rounded-b-2xl border-t border-border/60 bg-muted/30 px-5 py-4 sm:justify-end">
          <Button
            type="button"
            variant="outline"
            className="h-11 w-full rounded-xl sm:w-auto sm:min-w-28"
            onClick={() => onOpenChange(false)}
          >
            {t("spot.close")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function FillsPane({ orderId }: { orderId: string }) {
  const { t } = useI18n();
  const query = useOrdersTradeHistoryByOrder({ orderId });
  const rows = useMemo(
    () => (query.data ?? []).map(ordersTradeHistoryRspToRow),
    [query.data]
  );

  return (
    <PanelShell fill={!query.isLoading && rows.length === 0}>
      {query.isLoading ? (
        <PanelSkeleton label={t("swap.loading")} />
      ) : rows.length === 0 ? (
        <PanelStatus message={t("spot.emptyFills")} />
      ) : (
        <FillsTable rows={rows} />
      )}
    </PanelShell>
  );
}

function FillsTable({
  rows,
}: {
  rows: ReturnType<typeof ordersTradeHistoryRspToRow>[];
}) {
  const { t } = useI18n();

  return (
    <Table>
      <TableHeader className="sticky top-0 z-10">
        <TableRow className="hover:bg-transparent">
          <TextHead>{t("spot.time")}</TextHead>
          <TextHead>{t("spot.side")}</TextHead>
          <TextHead>{t("spot.orderPrice")}</TextHead>
          <TextHead>{t("spot.orderAmount")}</TextHead>
          <TextHead>{t("spot.orderTotal")}</TextHead>
          <TextHead>{t("spot.fee")}</TextHead>
          <TextHead>{t("spot.role")}</TextHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row, i) => (
          <TableRow key={`${row.orderId}-${row.tradeTime}-${i}`}>
            <TableCell className="text-muted-foreground px-3 py-2.5 text-sm tabular-nums">
              {formatUtcDateTime(row.tradeTime)}
            </TableCell>
            <TableCell
              className={cn(
                "px-3 py-2.5 text-sm font-medium",
                row.placeSide === "buy"
                  ? "text-brand"
                  : row.placeSide === "sell"
                    ? "text-brand-alt"
                    : "text-muted-foreground"
              )}
            >
              {row.placeSide === "buy"
                ? t("spot.buy")
                : row.placeSide === "sell"
                  ? t("spot.sell")
                  : "—"}
            </TableCell>
            <TableCell className="px-3 py-2.5 tabular-nums">
              {formatSubscriptPrice(row.price, row.enginePriceDecimal)}
            </TableCell>
            <TableCell className="px-3 py-2.5 tabular-nums">
              {formatQuantity(row.quantity)}
            </TableCell>
            <TableCell className="px-3 py-2.5 tabular-nums">
              {formatQuoteAmount(row.filledValue)}
            </TableCell>
            <TableCell className="px-3 py-2.5 tabular-nums">
              {row.fee > 0 ? formatQuoteAmount(row.fee) : "—"}
            </TableCell>
            <TableCell className="text-muted-foreground px-3 py-2.5 text-xs">
              {row.matchedSide === "maker"
                ? t("spot.roleMaker")
                : row.matchedSide === "taker"
                  ? t("spot.roleTaker")
                  : "—"}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function CancelsPane({ orderId }: { orderId: string }) {
  const { t } = useI18n();
  const query = useOrdersCancelHistoryList({ orderId });
  const rows = useMemo(
    () => (query.data ?? []).map(ordersCancelHistoryRspToRow),
    [query.data]
  );

  return (
    <PanelShell fill={!query.isLoading && rows.length === 0}>
      {query.isLoading ? (
        <PanelSkeleton label={t("swap.loading")} />
      ) : rows.length === 0 ? (
        <PanelStatus message={t("spot.emptyCancelHistory")} />
      ) : (
        <CancelsTable rows={rows} />
      )}
    </PanelShell>
  );
}

function CancelsTable({
  rows,
}: {
  rows: ReturnType<typeof ordersCancelHistoryRspToRow>[];
}) {
  const { t } = useI18n();

  return (
    <Table>
      <TableHeader className="sticky top-0 z-10">
        <TableRow className="hover:bg-transparent">
          <TextHead>{t("spot.time")}</TextHead>
          <TextHead>{t("spot.orderAmount")}</TextHead>
          <TextHead>{t("spot.orderTotal")}</TextHead>
          <TextHead>{t("spot.cancelReason")}</TextHead>
          <TextHead>{t("spot.status")}</TextHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={row.id}>
            <TableCell className="text-muted-foreground px-3 py-2.5 text-sm tabular-nums">
              {formatUtcDateTime(row.createdAt)}
            </TableCell>
            <TableCell className="px-3 py-2.5 tabular-nums">
              {formatQuantity(row.quantity)}
            </TableCell>
            <TableCell className="px-3 py-2.5 tabular-nums">
              {formatQuoteAmount(row.amount)}
            </TableCell>
            <TableCell className="px-3 py-2.5 text-sm">
              {cancelReasonLabel(row.reasonCode, t)}
            </TableCell>
            <TableCell className="text-muted-foreground px-3 py-2.5 text-xs">
              {cancelStatusLabel(row.status, t)}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function RefundsPane({ orderId }: { orderId: string }) {
  const { t } = useI18n();
  const query = useOrdersRefundHistoryList({ orderId });
  const rows = useMemo(
    () => (query.data ?? []).map(ordersRefundRspToRow),
    [query.data]
  );

  return (
    <PanelShell fill={!query.isLoading && rows.length === 0}>
      {query.isLoading ? (
        <PanelSkeleton label={t("swap.loading")} />
      ) : rows.length === 0 ? (
        <PanelStatus message={t("spot.emptyRefundHistory")} />
      ) : (
        <RefundsTable rows={rows} />
      )}
    </PanelShell>
  );
}

function RefundsTable({
  rows,
}: {
  rows: ReturnType<typeof ordersRefundRspToRow>[];
}) {
  const { t } = useI18n();

  return (
    <Table>
      <TableHeader className="sticky top-0 z-10">
        <TableRow className="hover:bg-transparent">
          <TextHead>{t("spot.time")}</TextHead>
          <TextHead>{t("spot.refundAmount")}</TextHead>
          <TextHead>{t("spot.status")}</TextHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row, i) => (
          <TableRow key={`${row.orderId}-${row.createdAt}-${i}`}>
            <TableCell className="text-muted-foreground px-3 py-2.5 text-sm tabular-nums">
              {formatUtcDateTime(row.createdAt)}
            </TableCell>
            <TableCell className="px-3 py-2.5 tabular-nums">
              {formatQuoteAmount(row.amount)}
            </TableCell>
            <TableCell className="text-muted-foreground px-3 py-2.5 text-xs">
              {refundStatusLabel(row.status, t)}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function PanelShell({ children, fill = false }: { children: ReactNode; fill?: boolean }) {
  return (
    <div
      className={cn(
        "border-border/60 w-full rounded-xl border",
        fill ? "flex h-full flex-col" : "max-h-full overflow-auto"
      )}
    >
      {children}
    </div>
  );
}

function PanelSkeleton({ label }: { label: string }) {
  return (
    <p className="text-muted-foreground px-4 py-8 text-center text-sm" role="status">
      {label}
    </p>
  );
}

function PanelStatus({ message }: { message: string }) {
  return (
    <div className="flex h-full flex-1 flex-col items-center justify-center gap-2 px-6">
      <div className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground ring-1 ring-border/60">
        <CandlestickChartIcon aria-hidden className="size-5" />
      </div>
      <p className="text-muted-foreground text-center text-xs leading-relaxed sm:text-sm">
        {message}
      </p>
    </div>
  );
}

function TextHead({ children }: { children: ReactNode }) {
  return (
    <TableHead className="bg-muted/40 text-muted-foreground sticky top-0 px-3 py-2 text-xs font-medium">
      {children}
    </TableHead>
  );
}
