import type { Metadata } from "next";
import { Suspense } from "react";

import { ProfileTokenLaunchPanel } from "@/components/profile/token-launch/profile-token-launch-panel";

export const metadata: Metadata = {
  title: "Token Launch · Profile · ERCS-20",
  description: "Register an ERCS-20 token for perps trading.",
};

export default function ProfileApplyListPerpsPage() {
  return (
    <Suspense fallback={null}>
      <ProfileTokenLaunchPanel tab="perps" />
    </Suspense>
  );
}
