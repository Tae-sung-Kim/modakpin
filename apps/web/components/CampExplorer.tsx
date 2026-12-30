"use client";

import "ol/ol.css";
import { filterCamps, loadCamps } from "@modakpin/camp-data";
import type { CampMap } from "@modakpin/map-core";
import type { CampFilter, CampSummary } from "@modakpin/types";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { filterToQuery, parseFilter } from "@/lib/filter";
import { CampSheet } from "./CampSheet";
import { FilterBar } from "./FilterBar";

export function CampExplorer() {
  const target = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<CampMap | null>(null);
  const [camps, setCamps] = useState<CampSummary[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // 조건은 주소에만 둔다. 주소를 복사하거나 새로 고쳐도 같은 결과가 나온다
  const searchParams = useSearchParams();
  const filter = useMemo(() => parseFilter(searchParams), [searchParams]);
  const visible = useMemo(() => camps && filterCamps(camps, filter), [camps, filter]);

  // 지도 코드는 브라우저에서만, 따로 받아 온다. 다시 시도하면 지도와 목록을 모두 새로 받는다
  // biome-ignore lint/correctness/useExhaustiveDependencies: attempt가 바뀌면 다시 시도한다
  useEffect(() => {
    let cancelled = false;
    let created: CampMap | undefined;
    const fail = () => {
      if (!cancelled) setFailed(true);
    };

    import("@modakpin/map-core").then(({ createMap }) => {
      if (cancelled || !target.current) return;
      created = createMap(target.current, { vworldKey: process.env.NEXT_PUBLIC_VWORLD_KEY });
      setMap(created);
    }, fail);
    loadCamps("").then((loaded) => {
      if (!cancelled) setCamps(loaded);
    }, fail);

    return () => {
      cancelled = true;
      created?.destroy();
      setMap(null);
    };
  }, [attempt]);

  useEffect(() => {
    if (map && visible) map.setCamps(visible);
  }, [map, visible]);

  useEffect(() => map?.onSelectCamp(setSelectedIds), [map]);
  const selected = camps?.filter((camp) => selectedIds.includes(camp.id)) ?? [];

  function changeFilter(next: CampFilter) {
    window.history.replaceState(null, "", filterToQuery(next) || window.location.pathname);
  }

  function retry() {
    setFailed(false);
    setAttempt((n) => n + 1);
  }

  return (
    <>
      <FilterBar filter={filter} onChange={changeFilter} />
      <section aria-label="캠핑장 지도" className="relative min-h-96 flex-1">
        <div ref={target} className="absolute inset-0 bg-mist" />

        {failed ? (
          <div
            role="alert"
            className="absolute inset-x-4 top-1/3 mx-auto max-w-sm rounded-lg bg-white p-5 text-center shadow-lg"
          >
            <p className="font-bold">캠핑장 목록을 불러오지 못했어요</p>
            <p className="mt-1">인터넷 연결을 확인하고 다시 시도해 주세요.</p>
            <button
              type="button"
              onClick={retry}
              className="mt-4 min-h-11 rounded-md bg-ember px-5 font-bold text-white"
            >
              다시 시도
            </button>
          </div>
        ) : (
          <p
            role="status"
            className="absolute inset-x-0 top-3 mx-auto w-fit rounded-full bg-white px-4 py-2 font-bold shadow"
          >
            {!(map && visible)
              ? "캠핑장을 불러오는 중이에요"
              : visible.length
                ? `캠핑장 ${visible.length.toLocaleString("ko-KR")}곳`
                : "조건에 맞는 캠핑장이 없어요"}
          </p>
        )}

        <ul className="absolute bottom-3 left-3 rounded-md bg-white/95 px-3 py-2 text-sm shadow">
          <li className="flex items-center gap-2">
            <span className="size-3 rounded-full bg-ember" />
            전기 사용 가능
          </li>
          <li className="mt-1 flex items-center gap-2">
            <span className="size-3 rounded-full bg-night" />
            전기는 캠핑장 확인 필요
          </li>
        </ul>

        <CampSheet
          camps={selected}
          onSelect={(id) => setSelectedIds([id])}
          onClose={() => setSelectedIds([])}
        />
      </section>
    </>
  );
}
