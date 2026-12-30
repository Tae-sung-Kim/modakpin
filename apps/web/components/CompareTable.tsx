import type { CampSummary } from "@modakpin/types";
import Link from "next/link";
import type { ReactNode } from "react";
import type { compareRows } from "@/lib/compare";

type Props = {
  camps: CampSummary[];
  rows: ReturnType<typeof compareRows>;
  /** 이름 위에 넣을 것 */
  above?: (camp: CampSummary, index: number) => ReactNode;
  /** 지도 위 시트처럼 좁은 곳에 넣을 때 */
  compact?: boolean;
  /** 표 끝에 더할 줄 */
  children?: ReactNode;
};

/** 캠핑장을 나란히 놓은 표. 서로 다른 줄을 색칠한다. */
export function CompareTable({ camps, rows, above, compact, children }: Props) {
  return (
    <div className="mt-2 overflow-x-auto">
      <table
        className={`w-full table-fixed text-sm ${compact ? "" : "sm:text-base"}`}
        style={{ minWidth: `${4 + camps.length * 5.4}rem` }}
      >
        <thead>
          <tr className="align-top">
            <td className={compact ? "w-16" : "w-16 sm:w-28"} />
            {camps.map((camp, index) => (
              <th key={camp.id} scope="col" className="animate-appear p-1.5 text-left">
                {above?.(camp, index)}
                <Link
                  href={`/camp/${camp.id}/`}
                  prefetch={false}
                  className="inline-block min-h-11 break-keep wrap-anywhere underline underline-offset-4"
                >
                  {camp.name}
                </Link>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ id, label, values, same }) => (
            <tr
              key={id}
              className={`border-t border-night/15 align-top ${same ? "" : "bg-mist font-bold"}`}
            >
              <th scope="row" className="px-1 py-2 text-left font-normal break-keep wrap-anywhere">
                {label}
              </th>
              {values.map((value, index) => (
                <td
                  key={camps[index]?.id}
                  className="animate-appear px-1.5 py-2 break-keep wrap-anywhere"
                >
                  {value}
                </td>
              ))}
            </tr>
          ))}
          {children}
        </tbody>
      </table>
    </div>
  );
}
