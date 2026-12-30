import type { CampSummary } from "@modakpin/types";
import { useState } from "react";
import { compareLimit, compareRows } from "@/lib/compare";
import { CompareTable } from "./CompareTable";
import { type Compare, CompareToggle } from "./CompareToggle";

type Props = { camps: CampSummary[]; compare: Compare; onRemove: (id: string) => void };

/** 지도에서 고른 캠핑장을 지도 위에서 바로 비교한다. 담은 목록과는 따로다. */
export function PickCompare({ camps, compare, onRemove }: Props) {
  const [hideSame, setHideSame] = useState(false);
  const rows = compareRows(camps);
  return (
    <>
      <div className="flex items-center gap-3 pr-10">
        <h2 className="text-lg font-bold">고른 {camps.length}곳 비교</h2>
        <button
          type="button"
          aria-pressed={hideSame}
          onClick={() => setHideSame(!hideSame)}
          className="min-h-11 rounded-md border border-night px-3 text-sm font-bold aria-pressed:bg-night aria-pressed:text-white"
        >
          다른 점만
        </button>
      </div>
      <CompareTable
        compact
        camps={camps}
        rows={hideSame ? rows.filter((row) => !row.same) : rows}
        above={(camp, index) => (
          <div className="flex items-center justify-between">
            <span
              aria-hidden
              className={`flex size-6 items-center justify-center rounded-full text-sm text-white ${camp.hasPower ? "bg-ember" : "bg-night"}`}
            >
              {index + 1}
            </span>
            <button
              type="button"
              aria-label={`${camp.name} 선택 풀기`}
              onClick={() => onRemove(camp.id)}
              className="size-11 text-xl leading-none"
            >
              ×
            </button>
          </div>
        )}
      >
        <tr className="border-t border-night/15 align-top">
          <td />
          {camps.map((camp) => (
            <td key={camp.id} className="px-1 py-2">
              <CompareToggle camp={camp} compare={compare} className="w-full px-1 text-xs" />
            </td>
          ))}
        </tr>
      </CompareTable>
      <p className="mt-2 text-sm">
        핀을 누르면 더해지고, {compareLimit()}곳이 넘으면 먼저 고른 곳부터 빠져요. "-"는 고캠핑에
        표시가 없다는 뜻이라 캠핑장에 확인해 주세요.
      </p>
    </>
  );
}
