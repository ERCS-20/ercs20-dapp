"use client";

import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { useAuth } from "@/providers/auth-provider";
import { attachSpotUserWsHandlers } from "@/services/spot/orders/user-ws";
import { orbixWs } from "@/services/ws/client";

/**
 * Keeps Orbix WS auth + `user/notification` in sync with the login session.
 * Product pipes (`user/spot` …) are subscribed by page hooks via `useOrbixUserPipe`.
 * Spot order/fill/cancel handlers stay registered whenever logged in (no-op until `user/spot`).
 */
export function OrbixWsSync() {
  const { session, authReady } = useAuth();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!authReady) return;
    orbixWs.setAccessToken(session?.jwtToken ?? null);
  }, [authReady, session?.jwtToken]);

  useEffect(() => {
    if (!authReady || !session?.jwtToken || !orbixWs.isConfigured()) return;
    return attachSpotUserWsHandlers(queryClient);
  }, [authReady, session?.jwtToken, queryClient]);

  return null;
}
