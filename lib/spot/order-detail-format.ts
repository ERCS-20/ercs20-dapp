import { formatOrderFee, formatOrderId, formatOrderQuantity } from "@/lib/market/open-orders-format";
import type { OrdersCancelHistoryRsp } from "@/services/spot/orders/types";

export type CancelHistoryRow = {
  id: string;
  createdAt: number;
  quantity: number;
  amount: number;
  reasonCode: string;
  status: string;
};

export function ordersCancelHistoryRspToRow(row: OrdersCancelHistoryRsp): CancelHistoryRow {
  return {
    id: formatOrderId(row.id),
    createdAt: row.createdAt,
    quantity: formatOrderQuantity(row.quantity),
    amount: formatOrderFee(row.amount),
    reasonCode: row.reasonCode,
    status: row.status,
  };
}

export function cancelReasonLabel(code: string, t: (key: string) => string): string {
  if (code === "UserCancel") return t("spot.cancelReasonUser");
  if (code === "SystemOrderCapacityExceeded") return t("spot.cancelReasonOrderCap");
  if (code === "SystemBucketCapacityExceeded") return t("spot.cancelReasonBucketCap");
  if (code === "SystemFokNotFillable") return t("spot.cancelReasonFok");
  if (code === "RefundMaker") return t("spot.cancelReasonRefund");
  return code || "—";
}

export function cancelStatusLabel(status: string, t: (key: string) => string): string {
  if (status === "New") return t("spot.cancelStatusNew");
  if (status === "Pending") return t("spot.cancelStatusPending");
  if (status === "Success") return t("spot.cancelStatusSuccess");
  if (status === "CancelFailed") return t("spot.cancelStatusFailed");
  return status || "—";
}
