"use client";

import { useEffect } from "react";

import { useAuth } from "@/providers/auth-provider";
import { orbixWs } from "@/services/ws/client";
import type { OrbixWsUserPipe } from "@/services/ws/types";

type ProductUserPipe = Exclude<OrbixWsUserPipe, "notification">;

/**
 * Subscribe `user` / `{pipe}` while the page is mounted and the user is logged in.
 * Leave the page → unsubscribe. `notification` stays with auth (see OrbixWsSync).
 */
export function useOrbixUserPipe(pipe: ProductUserPipe, enabled = true) {
  const { isAuthenticated, authReady } = useAuth();

  useEffect(() => {
    if (!authReady || !enabled || !isAuthenticated || !orbixWs.isConfigured()) {
      return;
    }
    orbixWs.subscribe({ module: "user", channel: pipe });
    return () => {
      orbixWs.unsubscribe({ module: "user", channel: pipe });
    };
  }, [authReady, enabled, isAuthenticated, pipe]);
}
