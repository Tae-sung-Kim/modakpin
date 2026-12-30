import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { groupBySido, regionPath } from "@/lib/regions";
import { absoluteUrl } from "@/lib/site";
import { allCamps } from "@/lib/snapshot";

export const metadata: Metadata = {
  title: "지역별 캠핑장",
  description: "전국 캠핑장을 시도별로 모아 보세요.",
  alternates: { canonical: absoluteUrl("/region") },
};

export default function RegionsPage() {
  return (
    <>
      <SiteHeader />
      <article className="mx-auto w-full max-w-3xl px-4 py-6">
        <h1 className="text-2xl font-extrabold">지역별 캠핑장</h1>
        <ul className="mt-4 divide-y divide-mist">
          {groupBySido(allCamps).map(([sido, camps]) => (
            <li key={sido}>
              <Link
                href={regionPath(sido)}
                prefetch={false}
                className="flex min-h-12 items-center justify-between"
              >
                <span className="font-bold">{sido}</span>
                <span>{camps.length.toLocaleString("ko-KR")}곳</span>
              </Link>
            </li>
          ))}
        </ul>
      </article>
    </>
  );
}
