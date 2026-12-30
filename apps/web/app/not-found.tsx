import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";

export const metadata: Metadata = { title: "페이지를 찾을 수 없어요" };

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <div className="mx-auto w-full max-w-3xl px-4 py-6">
        <h1 className="text-2xl font-extrabold">페이지를 찾을 수 없어요</h1>
        <p className="mt-2">주소가 바뀌었거나, 문을 닫아 목록에서 빠진 캠핑장일 수 있어요.</p>
        <Link
          href="/"
          className="mt-4 inline-flex min-h-11 items-center rounded-md bg-ember px-5 font-bold text-white"
        >
          지도에서 캠핑장 찾기
        </Link>
      </div>
    </>
  );
}
