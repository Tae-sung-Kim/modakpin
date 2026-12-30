import type { Metadata } from "next";
import { CampExplorer } from "@/components/CampExplorer";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function HomePage() {
  return (
    <>
      <header className="flex flex-wrap items-baseline gap-x-3 bg-night px-4 py-3 text-white">
        <h1 className="text-xl font-extrabold">모닥핀</h1>
        <p className="text-sm">오늘 밤 모닥불, 어디서 피울까?</p>
      </header>
      <CampExplorer />
    </>
  );
}
