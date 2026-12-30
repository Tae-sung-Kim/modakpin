import type { CampDetail } from "@modakpin/types";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AdSlot } from "@/components/AdSlot";
import { GearLinks } from "@/components/GearLinks";
import { MiniMap } from "@/components/MiniMap";
import { SiteHeader } from "@/components/SiteHeader";
import { campDescription, campJsonLd, campUrl } from "@/lib/campSeo";
import { campFacts, campRegion } from "@/lib/campText";
import { GEAR_LINKS } from "@/lib/gear";
import { regionPath } from "@/lib/regions";
import { SITE_NAME } from "@/lib/site";
import { allCamps, getCamp } from "@/lib/snapshot";

export const dynamicParams = false;
export const generateStaticParams = () => allCamps.map(({ id }) => ({ id }));

export async function generateMetadata({ params }: PageProps<"/camp/[id]">): Promise<Metadata> {
  const camp = getCamp((await params).id);
  if (!camp) return {};
  const description = campDescription(camp);
  return {
    title: camp.name,
    description,
    alternates: { canonical: campUrl(camp) },
    openGraph: {
      title: camp.name,
      description,
      url: campUrl(camp),
      siteName: SITE_NAME,
      locale: "ko_KR",
      type: "website",
      images: camp.thumbnail ? [camp.thumbnail] : undefined,
    },
  };
}

const LINK = "inline-flex min-h-11 items-center underline underline-offset-4";

function Contact({ tel, homepage }: CampDetail) {
  return (
    <>
      {tel && (
        <div>
          <dt className="text-sm">전화</dt>
          <dd>
            {/^[\d-]+$/.test(tel) ? (
              <a href={`tel:${tel}`} className={LINK}>
                {tel}
              </a>
            ) : (
              tel
            )}
          </dd>
        </div>
      )}
      {homepage && (
        <div className="min-w-0">
          <dt className="text-sm">홈페이지</dt>
          <dd>
            <a href={homepage} target="_blank" rel="noopener nofollow" className={LINK}>
              홈페이지 열기
            </a>
          </dd>
        </div>
      )}
    </>
  );
}

export default async function CampPage({ params }: PageProps<"/camp/[id]">) {
  const camp = getCamp((await params).id);
  if (!camp) notFound();
  const { lat, lng } = camp;
  // 좌표가 없는 곳도 지도 앱에서 찾을 수 있게 주소로 검색한다
  const place = encodeURIComponent(camp.addr ?? camp.name);
  // 이름이 같은 캠핑장이 있어 시군구를 붙인다
  const reservation = encodeURIComponent(
    [camp.sigungu, camp.name, "예약"].filter(Boolean).join(" "),
  );

  return (
    <>
      <SiteHeader />
      <article className="mx-auto w-full max-w-3xl px-4 py-6">
        {/* biome-ignore lint/security/noDangerouslySetInnerHtml: campJsonLd가 <를 이스케이프한다 */}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: campJsonLd(camp) }} />

        <h1 className="text-2xl font-extrabold text-balance">{camp.name}</h1>
        <p className="mt-1">{[campRegion(camp), ...camp.types].filter(Boolean).join(", ")}</p>
        {camp.suspended && (
          <p className="mt-3 rounded-md bg-night px-4 py-3 font-bold text-white">
            지금은 휴장 중이에요. 방문 전에 캠핑장에 확인해 주세요.
          </p>
        )}
        {camp.thumbnail && (
          <img
            src={camp.thumbnail}
            alt={`${camp.name} 전경`}
            className="mt-4 aspect-video w-full rounded-lg bg-mist object-cover"
          />
        )}

        <dl className="mt-6 grid gap-3 sm:grid-cols-3">
          {campFacts(camp).map(({ label, value }) => (
            <div key={label} className="flex justify-between gap-3 bg-mist px-4 py-3 sm:block">
              <dt className="text-sm">{label}</dt>
              <dd className="font-bold">{value}</dd>
            </div>
          ))}
        </dl>

        {camp.intro && <p className="mt-6 leading-7 whitespace-pre-line">{camp.intro}</p>}

        {camp.facilities.length > 0 && (
          <section className="mt-8">
            <h2 className="text-lg font-bold">시설</h2>
            <p className="mt-2">{camp.facilities.join(", ").replaceAll(".", "·")}</p>
          </section>
        )}

        <section className="mt-8">
          <h2 className="text-lg font-bold">위치</h2>
          <p className="mt-2 mb-3">
            {camp.addr ?? "등록된 주소가 없어요. 캠핑장에 확인해 주세요."}
          </p>
          {lat !== null && lng !== null && <MiniMap camp={{ ...camp, lat, lng }} />}
          <p className="mt-2 flex flex-wrap gap-x-5">
            <a
              href={`https://map.naver.com/p/search/${place}`}
              target="_blank"
              rel="noopener"
              className={LINK}
            >
              네이버 지도에서 보기
            </a>
            <a
              href={`https://map.kakao.com/link/search/${place}`}
              target="_blank"
              rel="noopener"
              className={LINK}
            >
              카카오맵에서 보기
            </a>
          </p>
        </section>

        <section className="mt-8">
          <h2 className="text-lg font-bold">예약·문의</h2>
          <p className="mt-1">
            모닥핀에서는 예약을 받지 않아요. 요금과 빈자리는 캠핑장에 확인해 주세요.
          </p>
          <dl className="mt-2 flex flex-wrap gap-x-8 gap-y-2">
            <Contact {...camp} />
          </dl>
          <a
            href={`https://search.naver.com/search.naver?query=${reservation}`}
            target="_blank"
            rel="noopener"
            className={LINK}
          >
            네이버에서 예약 찾기
          </a>
        </section>

        <GearLinks links={GEAR_LINKS} />
        <AdSlot unit={process.env.NEXT_PUBLIC_ADFIT_UNIT_CAMP} width={320} height={100} />

        {camp.sido && (
          <p className="mt-8">
            <Link href={regionPath(camp.sido)} prefetch={false} className={LINK}>
              {camp.sido} 캠핑장 더 보기
            </Link>
          </p>
        )}
      </article>
    </>
  );
}
