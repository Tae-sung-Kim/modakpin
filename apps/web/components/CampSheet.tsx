import type { CampSummary } from "@modakpin/types";
import Link from "next/link";
import { campFacts, campRegion } from "@/lib/campText";
import { compareLimit } from "@/lib/compare";
import { Sheet } from "./Sheet";

type Compare = { ids: string[]; onToggle: (id: string) => void };

function CampSummaryView({ camp, compare }: { camp: CampSummary; compare: Compare }) {
  const limit = compareLimit();
  const added = compare.ids.includes(camp.id);
  const full = !added && compare.ids.length >= limit;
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
      <div className="mt-4 grid grid-cols-2 gap-2">
        <button
          type="button"
          aria-pressed={added}
          disabled={full}
          onClick={() => compare.onToggle(camp.id)}
          className="min-h-11 rounded-md border-2 border-night px-3 font-bold aria-pressed:bg-night aria-pressed:text-white disabled:border-mist"
        >
          {added ? "비교에서 빼기" : full ? `비교는 ${limit}곳까지` : "비교에 담기"}
        </button>
        <Link
          href={`/camp/${camp.id}/`}
          prefetch={false}
          className="flex min-h-11 items-center justify-center rounded-md bg-ember px-5 font-bold text-white"
        >
          자세히 보기
        </Link>
      </div>
    </>
  );
}

type Props = {
  /** 보통 한 곳. 같은 자리에 겹친 캠핑장을 누르면 여러 곳이다. */
  camps: CampSummary[];
  onSelect: (id: string) => void;
  onClose: () => void;
  compare: Compare;
};

export function CampSheet({ camps, onSelect, onClose, compare }: Props) {
  const [first] = camps;
  if (!first) return null;
  return (
    <Sheet label="선택한 캠핑장" onClose={onClose}>
      {camps.length === 1 ? (
        <CampSummaryView key={first.id} camp={first} compare={compare} />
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
    </Sheet>
  );
}
