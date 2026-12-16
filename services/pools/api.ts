import { request } from "@/lib/api/request";
import { PoolsApi } from "@/services/pools/paths";
import type { PoolsPaginationReq, PoolsPaginationRsp } from "@/services/pools/types";

/** POST /api/v1/pools/pools/pagination */
export function paginationPools(req: PoolsPaginationReq) {
  return request.post<PoolsPaginationRsp>(PoolsApi.pagination, req);
}
