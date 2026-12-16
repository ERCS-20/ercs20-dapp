import { OrbixUserPipe } from "@/components/ws/orbix-user-pipe";

export default function ProfileSpotLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <OrbixUserPipe pipe="spot" />
      {children}
    </>
  );
}