import type { CampSummary } from "@modakpin/types";
import Link from "next/link";
import { campFacts, campRegion } from "@/lib/campText";

function CampSummaryView({ camp }: { camp: CampSummary }) {
  return (
    <>
      <h2 className="pr-10 text-lg font-bold">{camp.name}</h2>
      <p>{campRegion(camp)}</p>
      {camp.suspended && (
        <p className="mt-1 w-fit rounded bg-night px-2 py-0.5 text-sm font-bold text-white">휴장</p>
      )}
      <div className="mt-3 flex gap-4">
        {camp.thumbnail && (
          <img
            src={camp.thumbnail}
            alt=""
            className="h-24 w-32 shrink-0 rounded-md bg-mist object-cover"
          />
        )}
        <dl className="grid grid-cols-[auto_1fr] content-start gap-x-3 gap-y-1">
          {campFacts(camp).map(({ label, value }) => (
            <div key={label} className="contents">
              <dt>{label}</dt>
              <dd className="font-bold">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
      <Link
        href={`/camp/${camp.id}/`}
        prefetch={false}
        className="mt-4 flex min-h-11 items-center justify-center rounded-md bg-ember px-5 font-bold text-white"
      >
        자세히 보기
      </Link>
    </>
  );
}

type Props = {
  /** 보통 한 곳. 같은 자리에 겹친 캠핑장을 누르면 여러 곳이다. */
  camps: CampSummary[];
  onSelect: (id: string) => void;
  onClose: () => void;
};

export function CampSheet({ camps, onSelect, onClose }: Props) {
  const [first] = camps;
  if (!first) return null;
  return (
    <aside
      aria-label="선택한 캠핑장"
      className="absolute inset-x-0 bottom-0 z-10 max-h-[70%] overflow-y-auto rounded-t-2xl bg-white p-4 shadow-[0_-4px_24px_rgb(30_42_74/0.25)] sm:bottom-4 sm:left-4 sm:w-96 sm:rounded-2xl"
    >
      <button
        type="button"
        aria-label="닫기"
        onClick={onClose}
        className="absolute top-2 right-2 size-11 text-2xl leading-none"
      >
        ×
      </button>
      {camps.length === 1 ? (
        <CampSummaryView key={first.id} camp={first} />
      ) : (
        <>
          <h2 className="pr-10 text-lg font-bold">이 자리에 캠핑장이 {camps.length}곳 있어요</h2>
          <ul className="mt-2 divide-y divide-mist">
            {camps.map((camp) => (
              <li key={camp.id}>
                <button
                  type="button"
                  onClick={() => onSelect(camp.id)}
                  className="min-h-11 w-full py-2 text-left font-bold underline underline-offset-4"
                >
                  {camp.name}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </aside>
  );
}
