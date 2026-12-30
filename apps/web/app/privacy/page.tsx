import type { Metadata } from "next";
import type { ReactNode } from "react";
import { SiteHeader } from "@/components/SiteHeader";
import { absoluteUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: "개인정보처리방침",
  description: "모닥핀이 위치 정보, 광고, 방문 통계를 어떻게 다루는지 안내합니다.",
  alternates: { canonical: absoluteUrl("/privacy") },
};

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-6">
      <h2 className="text-lg font-bold">{title}</h2>
      <div className="mt-2 space-y-2 leading-7">{children}</div>
    </section>
  );
}

export default function PrivacyPage() {
  return (
    <>
      <SiteHeader />
      <article className="mx-auto w-full max-w-3xl px-4 py-6">
        <h1 className="text-2xl font-extrabold">개인정보처리방침</h1>
        <p className="mt-2">
          모닥핀은 회원 가입 없이 쓰는 서비스이고, 이름이나 연락처 같은 개인정보를 받지 않습니다.
        </p>

        <Section title="위치 정보">
          <p>
            "내 주변"을 누르고 위치 권한을 허용하면 현재 위치로 가까운 캠핑장을 찾습니다. 출발지를
            고를 때 "내 위치"를 누르면 가장 가까운 시·군·구를 찾습니다. 정확한 위치는 사용하는 기기
            안에서만 계산에 쓰이고, 모닥핀 서버로 보내거나 저장하지 않습니다.
          </p>
          <p>
            지도가 그 위치로 움직이면 해당 지역의 지도 그림을 지도 제공처에 요청합니다. 권한은
            브라우저나 기기 설정에서 언제든 끌 수 있습니다.
          </p>
        </Section>

        <Section title="출발지와 공유 링크">
          <p>
            고른 출발지(시·군·구)와 직접 적은 출발지 이름은 페이지 주소에 들어갑니다. 링크를
            공유하면 받은 사람도 볼 수 있으니, 이름에는 알려져도 괜찮은 말만 적어 주세요.
          </p>
          <p>
            주소와 고른 시·군·구의 거리 파일을 요청할 때 이 내용이 사이트를 제공하는 Cloudflare에
            전달됩니다. 모닥핀은 따로 모으거나 저장하지 않습니다.
          </p>
        </Section>

        <Section title="메모">
          <p>
            캠핑장 비교에서 적은 메모는 사용하는 기기의 브라우저에만 저장됩니다. 모닥핀은 그 내용을
            볼 수 없고, 브라우저의 사이트 데이터를 지우면 함께 지워집니다.
          </p>
        </Section>

        <Section title="외부 서비스">
          <p>
            페이지를 열면 아래 서비스에 접속하며, 이때 IP 주소와 브라우저 정보가 전달될 수 있습니다.
          </p>
          <ul className="list-disc pl-5">
            <li>Cloudflare: 사이트 제공, 쿠키를 쓰지 않는 방문 통계</li>
            <li>VWorld 또는 OpenStreetMap: 배경지도</li>
            <li>한국관광공사 고캠핑: 캠핑장 사진</li>
          </ul>
        </Section>

        <Section title="광고와 제휴 링크">
          <p>
            일부 페이지에 카카오 애드핏 광고가 표시될 수 있습니다. 카카오는 광고 제공을 위해 쿠키나
            광고 식별자를 사용할 수 있으며, 쿠키는 브라우저 설정에서 거부할 수 있습니다.
          </p>
          <p>
            추천 캠핑용품에는 쿠팡 파트너스 제휴 링크가 포함될 수 있고, 구매가 이루어지면 모닥핀이
            일정액의 수수료를 받습니다.
          </p>
        </Section>

        <Section title="캠핑장 정보">
          <p>
            캠핑장 정보는 한국관광공사 고캠핑 공공데이터이며 실제와 다를 수 있습니다. 방문 전에
            캠핑장에 직접 확인해 주세요.
          </p>
        </Section>

        <Section title="도로 거리 정보">
          <p>
            도로 거리와 시간은{" "}
            <a
              href="https://www.openstreetmap.org/copyright"
              className="underline underline-offset-4"
            >
              © OpenStreetMap contributors
            </a>
            의 데이터로 계산한 값이며 실제와 다를 수 있습니다. 계산한 거리 파일(
            <code>/road/시군구코드.json</code>)은{" "}
            <a
              href="https://opendatacommons.org/licenses/odbl/1-0/"
              className="underline underline-offset-4"
            >
              Open Database License(ODbL)
            </a>
            로 자유롭게 받아 쓸 수 있습니다. 시군구코드는 <code>/origins.json</code>에 있습니다.
          </p>
        </Section>

        <Section title="문의">
          <p>
            <a href="mailto:contact@taesunglab.com" className="underline underline-offset-4">
              contact@taesunglab.com
            </a>
          </p>
          <p>이 방침은 2026년 12월 30일부터 적용됩니다. 내용이 바뀌면 이 페이지에 알립니다.</p>
        </Section>
      </article>
    </>
  );
}
