import type { Ercs20Req } from "@/services/swap/types";

export function buildErcs20SearchCondition(
  query: string,
  extra?: Pick<Ercs20Req, "spotListed">
): Ercs20Req | undefined {
  const q = query.trim();
  const condition: Ercs20Req = {};
  if (q) {
    if (/^0x[a-fA-F0-9]{40}$/.test(q)) {
      condition.contractAddress = q;
    } else {
      condition.symbol = q;
    }
  }
  if (extra?.spotListed != null) {
    condition.spotListed = extra.spotListed;
  }
  return condition.contractAddress || condition.symbol || condition.spotListed != null
    ? condition
    : undefined;
}
