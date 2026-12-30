import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/SiteHeader";
import { groupBySido, groupBySigungu, regionPath } from "@/lib/regions";
import { absoluteUrl } from "@/lib/site";
import { allCamps } from "@/lib/snapshot";

const regions = new Map(groupBySido(allCamps));

export const dynamicParams = false;
export const generateStaticParams = () => [...regions.keys()].map((sido) => ({ sido }));

type Props = PageProps<"/region/[sido]">;
// 한글 경로는 인코딩된 채로 들어온다
const readSido = async ({ params }: Props) => decodeURIComponent((await params).sido);

export async function generateMetadata(props: Props): Promise<Metadata> {
  const sido = await readSido(props);
  const count = regions.get(sido)?.length ?? 0;
  return {
    title: `${sido} 캠핑장 ${count.toLocaleString("ko-KR")}곳`,
    description: `${sido} 캠핑장 ${count.toLocaleString("ko-KR")}곳을 시군구별로 모았어요. 전기, 반려견 동반, 겨울 운영 여부를 확인하세요.`,
    alternates: { canonical: absoluteUrl(regionPath(sido)) },
  };
}

export default async function RegionPage(props: Props) {
  const sido = await readSido(props);
  const camps = regions.get(sido);
  if (!camps) notFound();

  return (
    <>
      <SiteHeader />
      <article className="mx-auto w-full max-w-3xl px-4 py-6">
        <h1 className="text-2xl font-extrabold">
          {sido} 캠핑장 {camps.length.toLocaleString("ko-KR")}곳
        </h1>
        <p className="mt-1">
          <Link
            href="/region/"
            className="inline-flex min-h-11 items-center underline underline-offset-4"
          >
            다른 지역 보기
          </Link>
        </p>
        {groupBySigungu(camps).map(([sigungu, group]) => (
          <section key={sigungu} className="mt-6">
            <h2 className="text-lg font-bold">{sigungu}</h2>
            <ul className="mt-1 divide-y divide-mist">
              {group.map((camp) => (
                <li key={camp.id}>
                  <Link
                    href={`/camp/${camp.id}/`}
                    prefetch={false}
                    className="flex min-h-11 flex-wrap items-center justify-between gap-x-3 py-2"
                  >
                    <span>{camp.name}</span>
                    <span className="text-sm">
                      {camp.suspended ? "휴장" : camp.types.join(", ")}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </article>
    </>
  );
}
