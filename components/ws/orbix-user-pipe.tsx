"use client";

import { useOrbixUserPipe } from "@/services/ws/hooks";
import type { OrbixWsUserPipe } from "@/services/ws/types";

type ProductUserPipe = Exclude<OrbixWsUserPipe, "notification">;

/** Mount in a route layout/page to keep a product `user/{pipe}` subscription alive. */
export function OrbixUserPipe({ pipe }: { pipe: ProductUserPipe }) {
  useOrbixUserPipe(pipe);
  return null;
}
