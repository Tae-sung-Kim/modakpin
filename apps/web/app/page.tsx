import type { Metadata } from "next";
import { Suspense } from "react";
import { CampExplorer } from "@/components/CampExplorer";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function HomePage() {
  return (
    <>
      <header className="flex flex-wrap items-baseline gap-x-3 bg-night px-4 pt-[calc(0.75rem+env(safe-area-inset-top))] pb-3 text-white">
        <h1 className="text-xl font-extrabold">모닥핀</h1>
        <p className="text-sm">
          <strong>이번 모닥불, 어디서 피울까?</strong>{" "}
          <span className="hidden sm:inline">캠핑장, 나란히 놓고 고르세요</span>
        </p>
      </header>
      {/* 조건을 주소에서 읽어서 정적 HTML에는 넣을 수 없다 */}
      <Suspense fallback={<div className="flex-1 bg-mist" />}>
        <CampExplorer />
      </Suspense>
    </>
  );
}
