import type { Metadata } from "next";

import { ProfileTokenLaunchPanel } from "@/components/profile/token-launch/profile-token-launch-panel";

export const metadata: Metadata = {
  title: "Token Launch · Profile · ERCS-20",
  description: "Deploy an ERCS-20 token and apply to list it for trading.",
};

export default function ProfileTokenLaunchPage() {
  return <ProfileTokenLaunchPanel tab="deploy" />;
}
