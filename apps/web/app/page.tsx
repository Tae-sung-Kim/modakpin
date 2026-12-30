import type { Metadata } from "next";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function HomePage() {
  return (
    <header className="bg-night px-4 py-3 text-white">
      <h1 className="text-lg font-bold">모닥핀</h1>
      <p className="text-sm">오늘 밤 모닥불, 어디서 피울까?</p>
    </header>
  );
}
