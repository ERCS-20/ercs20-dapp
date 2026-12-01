import { request } from "@/lib/api/request";
import { SwapApi } from "@/services/swap/paths";
import type { Ercs20PaginationReq, Ercs20PaginationRsp, Ercs20Rsp } from "@/services/swap/types";

/** POST /api/v1/swap/orders/ercs20/pagination */
export function paginationErcs20(req: Ercs20PaginationReq) {
  return request.post<Ercs20PaginationRsp>(SwapApi.ercs20Pagination, req);
}

/** GET /api/v1/swap/orders/ercs20/{contractAddress} */
export function getErcs20Meta(contractAddress: string) {
  return request.get<Ercs20Rsp | null>(SwapApi.ercs20Meta(contractAddress));
}
