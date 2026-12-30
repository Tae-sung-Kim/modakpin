export type GearLink = { name: string; url: string };

/** 제휴 링크(쿠팡파트너스). 링크가 없으면 고지 문구까지 통째로 그리지 않는다. */
export function GearLinks({ links }: { links: GearLink[] }) {
  if (links.length === 0) return null;
  return (
    <section className="mt-8">
      <h2 className="text-lg font-bold">추천 캠핑용품</h2>
      <p className="mt-1 text-sm">
        이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.
      </p>
      <ul className="mt-2">
        {links.map(({ name, url }) => (
          <li key={url}>
            <a
              href={url}
              target="_blank"
              rel="sponsored nofollow noopener"
              className="inline-flex min-h-11 items-center underline underline-offset-4"
            >
              {name}
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
