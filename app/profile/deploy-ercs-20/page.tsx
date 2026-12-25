import type { Metadata } from "next";

import { ProfileTokenLaunchPanel } from "@/components/profile/token-launch/profile-token-launch-panel";

export const metadata: Metadata = {
  title: "Token Launch · Profile · ERCS-20",
  description: "Create an ERCS-20 token you control on-chain.",
};

export default function ProfileDeployErcs20Page() {
  return <ProfileTokenLaunchPanel tab="deploy" />;
}
