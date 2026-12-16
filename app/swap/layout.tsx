import { OrbixUserPipe } from "@/components/ws/orbix-user-pipe";

export default function SwapLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <OrbixUserPipe pipe="swap" />
      {children}
    </>
  );
}