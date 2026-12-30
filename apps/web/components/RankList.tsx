import { type RankedCamp, rankCamps } from "@modakpin/camp-data";
import type { CampSummary } from "@modakpin/types";
import Link from "next/link";
import { useMemo, useState } from "react";
import { campRegion, isLocated, type Located } from "@/lib/campText";
import { type ChosenOrigin, roadText } from "@/lib/origins";
import type { useRoads } from "@/lib/useRoads";
import { type Compare, CompareToggle } from "./CompareToggle";
import { Sheet } from "./Sheet";

const PAGE = 20;
const NAME = "min-h-11 content-center text-left font-bold underline underline-offset-4";

type RowsProps = {
  ranked: RankedCamp[];
  origins: ChosenOrigin[];
  compare: Compare;
  onSelect: (camp: Located) => void;
};

function Rows({ ranked, origins, compare, onSelect }: RowsProps) {
  const [count, setCount] = useState(PAGE);
  return (
    <>
      <ol aria-label="추천 순서" className="mt-2 divide-y divide-mist">
        {ranked.slice(0, count).map(({ camp, roads }) => (
          <li key={camp.id} className="py-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                {isLocated(camp) ? (
                  <button type="button" onClick={() => onSelect(camp)} className={NAME}>
                    {camp.name}
                  </button>
                ) : (
                  <Link href={`/camp/${camp.id}/`} prefetch={false} className={`block ${NAME}`}>
                    {camp.name}
                  </Link>
                )}
                <p className="text-sm">{campRegion(camp)}</p>
              </div>
              <CompareToggle camp={camp} compare={compare} className="shrink-0 px-3 text-sm" />
            </div>
            <ul className="mt-2 space-y-1">
              {origins.map((origin, index) => (
                <li key={origin.code} className="flex items-start gap-1.5 text-sm">
                  <img src={origin.icon} alt="" className="size-5 shrink-0" />
                  <span className="min-w-0 flex-1 break-words">{origin.label}</span>
                  <span className="max-w-[65%] text-right font-bold tabular-nums">
                    {roadText(roads[index] ?? null, origin, camp)}
                  </span>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
      {count < ranked.length && (
        <button
          type="button"
          onClick={() => setCount(count + PAGE)}
          className="mt-2 min-h-11 w-full rounded-md border-2 border-night font-bold"
        >
          더 보기
        </button>
      )}
    </>
  );
}

type Props = Omit<RowsProps, "ranked"> & {
  /** 조건을 통과한 캠핑장 */
  camps: CampSummary[];
  roads: ReturnType<typeof useRoads>;
  onClose: () => void;
};

/** 고른 출발지에서 가까운 순서로 캠핑장을 보여 준다. */
export function RankList({ camps, roads: { roads, failed, retry }, onClose, ...rest }: Props) {
  const ranked = useMemo(() => roads && rankCamps(camps, roads), [camps, roads]);
  const several = rest.origins.length > 1;
  return (
    <Sheet label="가까운 순 목록" onClose={onClose}>
      <h2 className="pr-10 text-lg font-bold">
        {several ? "모두에게 덜 먼 순" : `${rest.origins[0]?.label}에서 가까운 순`}
      </h2>
      <p className="mt-1 text-sm">
        {several && "제일 오래 걸리는 사람의 시간이 짧은 순서예요. "}
        시·군·구청에서 차로 출발해 막히지 않을 때 기준이에요. 휴장한 곳은 뺐어요.
      </p>
      {failed ? (
        <div role="alert" className="mt-3">
          <p>거리 정보를 불러오지 못했어요.</p>
          <button
            type="button"
            onClick={retry}
            className="mt-2 min-h-11 rounded-md bg-ember px-5 font-bold text-white"
          >
            다시 시도
          </button>
        </div>
      ) : !ranked ? (
        <p role="status" className="mt-3">
          거리를 불러오는 중이에요
        </p>
      ) : ranked.length === 0 ? (
        <p className="mt-3">조건에 맞는 캠핑장이 없어요. 조건을 줄여 보세요.</p>
      ) : (
        // 순서가 바뀌면 처음 20곳부터 다시 보여 준다
        <Rows key={ranked.map(({ camp }) => camp.id).join()} ranked={ranked} {...rest} />
      )}
      <p className="mt-3 text-xs">
        도로 정보:{" "}
        <a href="https://www.openstreetmap.org/copyright" className="underline underline-offset-2">
          © OpenStreetMap contributors (ODbL)
        </a>
      </p>
    </Sheet>
  );
}
