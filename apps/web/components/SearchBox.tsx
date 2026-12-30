import { searchCamps } from "@modakpin/camp-data";
import type { CampSummary } from "@modakpin/types";
import Link from "next/link";
import { useMemo, useState } from "react";
import { campRegion } from "@/lib/campText";

const ITEM = "flex min-h-11 w-full flex-col justify-center px-4 py-2 text-left hover:bg-mist";

type Located = CampSummary & { lat: number; lng: number };
const isLocated = (camp: CampSummary): camp is Located => camp.lat !== null && camp.lng !== null;

type Props = { camps: CampSummary[]; onSelect: (camp: Located) => void };

export function SearchBox({ camps, onSelect }: Props) {
  const [text, setText] = useState("");
  const results = useMemo(() => searchCamps(camps, text), [camps, text]);

  return (
    <search className="relative z-20 block bg-night px-4 pb-2">
      <input
        type="search"
        aria-label="캠핑장 이름이나 지역 검색"
        placeholder="캠핑장 이름이나 지역"
        value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => event.key === "Escape" && setText("")}
        className="min-h-11 w-full rounded-md bg-white px-4 text-base text-night sm:max-w-md"
      />
      {text.trim() && (
        <div className="absolute inset-x-4 top-full max-h-[50dvh] overflow-y-auto rounded-md bg-white text-night shadow-lg sm:max-w-md">
          {results.length === 0 ? (
            <p className="px-4 py-3">찾는 캠핑장이 없어요. 이름 일부나 시·군으로 찾아보세요.</p>
          ) : (
            <ul aria-label="검색 결과" className="divide-y divide-mist">
              {results.map((camp) => {
                const content = (
                  <>
                    <span className="font-bold">{camp.name}</span>
                    <span className="text-sm">
                      {campRegion(camp)}
                      {!isLocated(camp) && " (지도 위치 없음, 상세 페이지로 이동)"}
                    </span>
                  </>
                );
                return (
                  <li key={camp.id}>
                    {isLocated(camp) ? (
                      <button
                        type="button"
                        className={ITEM}
                        onClick={() => {
                          setText("");
                          onSelect(camp);
                        }}
                      >
                        {content}
                      </button>
                    ) : (
                      <Link href={`/camp/${camp.id}/`} prefetch={false} className={ITEM}>
                        {content}
                      </Link>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </search>
  );
}
