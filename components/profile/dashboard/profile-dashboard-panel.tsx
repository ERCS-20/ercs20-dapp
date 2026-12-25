"use client";

import { ProfileDashboardOverview } from "@/components/profile/dashboard/profile-dashboard-overview";
import { ProfileDashboardSpotSection } from "@/components/profile/dashboard/profile-dashboard-spot-section";

export function ProfileDashboardPanel() {
  return (
    <div className="mx-auto flex w-full max-w-[1600px] flex-col gap-8">
      <ProfileDashboardOverview />
      <ProfileDashboardSpotSection />
    </div>
  );
}
