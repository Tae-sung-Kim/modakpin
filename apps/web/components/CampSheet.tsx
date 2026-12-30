import type { CampSummary } from "@modakpin/types";
import Link from "next/link";
import { useState } from "react";
import { campFacts, campRegion } from "@/lib/campText";
import type { Trip } from "@/lib/useRoads";
import { type Compare, CompareToggle } from "./CompareToggle";
import { PickCompare, PickNumber } from "./PickCompare";
import { Sheet } from "./Sheet";

function CampSummaryView({ camp, compare }: { camp: CampSummary; compare: Compare }) {
  return (
    <>
      <h2 className="pr-10 text-lg font-bold max-sm:pr-24">{camp.name}</h2>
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
        <CompareToggle camp={camp} compare={compare} className="px-3" />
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
  /** 지도에서 고른 캠핑장. 두 곳부터는 바로 비교표로 보여 준다. */
  picked: CampSummary[];
  /** 같은 자리에 겹쳐 있어 골라야 하는 캠핑장 */
  overlapping: CampSummary[];
  onPick: (id: string) => void;
  onRemove: (id: string) => void;
  onClose: () => void;
  compare: Compare;
  trip: Trip;
};

export function CampSheet(props: Props) {
  const { picked, overlapping, onPick, onRemove, onClose, compare, trip } = props;
  const [first] = picked;
  // 휴대폰에서만 접는다. 접은 채로 핀을 더 고를 수 있다
  const [folded, setFolded] = useState(false);
  if (overlapping.length === 0 && !first) return null;
  return (
    <Sheet
      label="선택한 캠핑장"
      onClose={() => {
        setFolded(false);
        onClose();
      }}
      wide={overlapping.length === 0 && picked.length > 1}
    >
      {overlapping.length > 0 ? (
        <>
          <h2 className="pr-10 text-lg font-bold">
            이 자리에 캠핑장이 {overlapping.length}곳 있어요
          </h2>
          <ul className="mt-2 divide-y divide-mist">
            {overlapping.map((camp) => (
              <li key={camp.id}>
                <button
                  type="button"
                  onClick={() => onPick(camp.id)}
                  className="min-h-11 w-full py-2 text-left font-bold underline underline-offset-4"
                >
                  {camp.name}
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <>
          <button
            type="button"
            aria-expanded={!folded}
            onClick={() => setFolded(!folded)}
            className={`absolute top-2 right-14 min-h-11 px-2 text-right text-sm font-bold underline underline-offset-4 sm:hidden ${folded ? "left-0" : ""}`}
          >
            {folded ? "펼치기" : "접기"}
          </button>
          {folded && (
            <div className="-my-2 flex min-h-11 items-center gap-1.5 pr-24 sm:hidden">
              {picked.map((camp, index) => (
                <PickNumber key={camp.id} camp={camp} order={index + 1} />
              ))}
              <p className="truncate font-bold">
                {picked.length > 1 ? `고른 ${picked.length}곳 비교` : first?.name}
              </p>
            </div>
          )}
          <div className={folded ? "max-sm:hidden" : ""}>
            {picked.length > 1 ? (
              <PickCompare camps={picked} trip={trip} compare={compare} onRemove={onRemove} />
            ) : (
              first && (
                <>
                  <CampSummaryView key={first.id} camp={first} compare={compare} />
                  <p className="mt-3 text-sm">지도에서 다른 핀을 누르면 여기서 바로 비교해요.</p>
                </>
              )
            )}
          </div>
        </>
      )}
    </Sheet>
  );
}
