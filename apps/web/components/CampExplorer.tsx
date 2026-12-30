"use client";

import "ol/ol.css";
import { filterCamps, findCampsNear, loadCamps, loadOrigins } from "@modakpin/camp-data";
import type { CampMap, CircleArea } from "@modakpin/map-core";
import type { CampSummary, Origin } from "@modakpin/types";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { addPick, compareLimit } from "@/lib/compare";
import { parseUrl, toQuery, type UrlState } from "@/lib/filter";
import { chooseOrigins } from "@/lib/origins";
import { useRoads } from "@/lib/useRoads";
import { CampSheet } from "./CampSheet";
import { CompareBar } from "./CompareBar";
import { CompareDialog } from "./CompareDialog";
import { FilterBar } from "./FilterBar";
import { NearbyList } from "./NearbyList";
import { OriginDialog } from "./OriginDialog";
import { RankList } from "./RankList";
import { SearchBox } from "./SearchBox";

const MY_LOCATION_RADIUS_KM = 30;

/** 모바일에서는 정보 창이 지도 아래쪽을 가린다. 넓은 화면(sm 이상)은 옆에 떠서 가리지 않는다. */
const sheetInset = () => (window.innerWidth < 640 ? 280 : 0);

const MAP_BUTTON =
  "min-h-11 rounded-md bg-white px-4 font-bold shadow aria-pressed:bg-ember aria-pressed:text-white";

const COMPARE_HASH = "#compare";

type Area = CircleArea & { title: string };

/** 지금 주소를 읽어 바뀐 것만 고쳐 쓴다. 지도 콜백에서도 옛 값을 쓰지 않는다. */
function updateUrl(change: (now: UrlState) => Partial<UrlState>) {
  const now = parseUrl(new URLSearchParams(window.location.search));
  const query = toQuery({ ...now, ...change(now) });
  const { pathname, hash } = window.location;
  window.history.replaceState(null, "", (query || pathname) + hash);
}

const pick = (id: string) =>
  updateUrl(({ pickIds }) => ({ pickIds: addPick(pickIds, id, compareLimit()) }));
const unpick = (id: string) =>
  updateUrl(({ pickIds }) => ({ pickIds: pickIds.filter((other) => other !== id) }));
const clearPicks = () => updateUrl(() => ({ pickIds: [] }));

export function CampExplorer() {
  const target = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<CampMap | null>(null);
  const [camps, setCamps] = useState<CampSummary[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [overlapIds, setOverlapIds] = useState<string[]>([]);
  const [area, setArea] = useState<Area | null>(null);
  const [drawing, setDrawing] = useState(false);
  const [notice, setNotice] = useState("");
  // 공유한 링크와 뒤로 가기로도 비교표가 열리게 주소의 #compare에 남긴다
  const [comparing, setComparing] = useState(
    () => typeof window !== "undefined" && window.location.hash === COMPARE_HASH,
  );

  const [origins, setOrigins] = useState<Origin[] | null>(null);
  const [originsFailed, setOriginsFailed] = useState(false);
  const [choosingOrigin, setChoosingOrigin] = useState(false);
  const [ranking, setRanking] = useState(false);

  // 조건, 비교 목록, 지도에서 고른 곳, 출발지는 주소에만 둔다. 공유하거나, 상세 페이지에 갔다가 뒤로 와도 그대로다
  const searchParams = useSearchParams();
  const { filter, compareIds, pickIds, from } = useMemo(
    () => parseUrl(searchParams),
    [searchParams],
  );
  const compared = compareIds.flatMap((id) => camps?.find((camp) => camp.id === id) ?? []);
  const picked = pickIds.flatMap((id) => camps?.find((camp) => camp.id === id) ?? []);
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

  // 고른 곳은 조건에 맞지 않아도 핀을 보여 준다
  const pinned = useMemo(() => {
    const hidden = camps?.filter((camp) => pickIds.includes(camp.id) && !visible?.includes(camp));
    return hidden?.length ? [...(visible ?? []), ...hidden] : visible;
  }, [camps, visible, pickIds]);
  useEffect(() => {
    if (map && pinned) map.setCamps(pinned);
  }, [map, pinned]);

  useEffect(() => map?.setPicked(pickIds), [map, pickIds]);

  // 출발지를 쓸 때만 목록을 받는다
  const needsOrigins = (choosingOrigin || from.length > 0) && !origins && !originsFailed;
  useEffect(() => {
    if (needsOrigins) loadOrigins("").then(setOrigins, () => setOriginsFailed(true));
  }, [needsOrigins]);
  const chosenOrigins = useMemo(() => chooseOrigins(from, origins ?? []), [from, origins]);
  useEffect(() => map?.setOrigins(chosenOrigins), [map, chosenOrigins]);
  const roads = useRoads(chosenOrigins.map(({ code }) => code));
  // 출발지 목록을 못 받아도 거리를 보여 줄 수 없다
  const trip = {
    origins: chosenOrigins,
    roads: roads.roads,
    failed: roads.failed || (originsFailed && from.length > 0),
    retry() {
      setOriginsFailed(false);
      roads.retry();
    },
  };

  // 고른 핀을 다시 누르면 빠진다
  useEffect(
    () =>
      map?.onSelectCamp((ids) => {
        const [id, ...others] = ids;
        setOverlapIds(others.length ? ids : []);
        if (!id || others.length) return;
        const { pickIds } = parseUrl(new URLSearchParams(window.location.search));
        if (pickIds.includes(id)) unpick(id);
        else pick(id);
      }),
    [map],
  );
  const overlapping = camps?.filter((camp) => overlapIds.includes(camp.id)) ?? [];

  // 캠핑장을 고르면 목록 대신 그 정보를 보여 주고, 닫으면 목록으로 돌아온다
  const listVisible = picked.length === 0 && overlapping.length === 0;
  const rankOpen = ranking && chosenOrigins.length > 0;
  const rankVisible = rankOpen && listVisible;

  const nearby = useMemo(() => area && visible && findCampsNear(visible, area), [area, visible]);

  function showOnMap({ id, lat, lng }: { id: string; lat: number; lng: number }) {
    setOverlapIds([]);
    pick(id);
    map?.flyTo({ lat, lng, bottomInset: sheetInset() });
  }

  function clearArea() {
    map?.clearDraw();
    setDrawing(false);
    setArea(null);
    setRanking(false);
    setNotice("");
    setOverlapIds([]);
    clearPicks();
  }

  function drawArea() {
    clearArea();
    if (drawing || !map) return;
    setDrawing(true);
    map.startCircleDraw((circle) => {
      setDrawing(false);
      setArea({ ...circle, title: `반경 ${circle.radiusKm.toFixed(1)}km 안` });
    });
  }

  function findNearMe() {
    clearArea();
    setNotice("내 위치를 찾는 중이에요");
    // 위치는 이 브라우저 안에서만 쓰고 서버로 보내지 않는다
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const center = { lat: coords.latitude, lng: coords.longitude };
        setNotice("");
        setArea({
          ...center,
          radiusKm: MY_LOCATION_RADIUS_KM,
          title: `내 위치에서 ${MY_LOCATION_RADIUS_KM}km 안`,
        });
        map?.flyTo({ ...center, zoom: 10, bottomInset: sheetInset() });
      },
      () => setNotice("내 위치를 알 수 없어요. 위치 권한을 허용하거나 반경을 직접 그려 보세요"),
      { timeout: 10_000, maximumAge: 60_000 },
    );
  }

  function closeOrigins() {
    setChoosingOrigin(false);
    // 비교 창에서 열었으면 비교로 돌아간다
    if (chosenOrigins.length === 0 || comparing) return;
    // 지도에서 고른 곳은 그대로 두고 목록만 바꾼다
    map?.clearDraw();
    setDrawing(false);
    setArea(null);
    setRanking(true);
  }

  function showCompare(open: boolean) {
    const { pathname, search } = window.location;
    window.history.replaceState(null, "", pathname + search + (open ? COMPARE_HASH : ""));
    setComparing(open);
  }

  function toggleCompare(id: string) {
    // 목록에서 사라진 캠핑장의 id는 이때 함께 버린다
    const ids = compared.map((camp) => camp.id);
    const compareIds = ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id];
    updateUrl(() => ({ compareIds }));
  }

  const compare = { ids: compared.map((camp) => camp.id), onToggle: toggleCompare };

  function retry() {
    setFailed(false);
    setAttempt((n) => n + 1);
  }

  return (
    <>
      <SearchBox camps={camps ?? []} onSelect={showOnMap} />
      <FilterBar filter={filter} onChange={(next) => updateUrl(() => ({ filter: next }))} />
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

        <ul
          aria-label="지도 범례"
          className="absolute bottom-3 left-3 rounded-md bg-white/95 px-3 py-2 text-sm shadow"
        >
          <li className="flex items-center gap-2">
            <span className="size-3 rounded-full bg-ember" />
            전기 사용 가능
          </li>
          <li className="mt-1 flex items-center gap-2">
            <span className="size-3 rounded-full bg-night" />
            전기는 캠핑장 확인 필요
          </li>
          {chosenOrigins.map(({ code, label, icon }) => (
            <li key={code} className="mt-1 flex items-center gap-1.5">
              <img src={icon} alt="" className="-ml-0.5 size-4" />
              {label.startsWith("출발지") ? label : `${label} (출발지)`}
            </li>
          ))}
        </ul>

        {map && camps && (
          <div className="absolute top-16 right-3 flex flex-col items-end gap-2">
            <button type="button" onClick={() => setChoosingOrigin(true)} className={MAP_BUTTON}>
              {chosenOrigins.length ? `출발지 ${chosenOrigins.length}곳` : "출발지"}
            </button>
            {chosenOrigins.length > 0 && (
              <button
                type="button"
                aria-pressed={rankVisible}
                onClick={() => {
                  clearArea();
                  setRanking(!rankVisible);
                }}
                className={MAP_BUTTON}
              >
                {chosenOrigins.length > 1 ? "덜 먼 순" : "가까운 순"}
              </button>
            )}
            <button type="button" onClick={findNearMe} className={MAP_BUTTON}>
              내 주변
            </button>
            <button type="button" aria-pressed={drawing} onClick={drawArea} className={MAP_BUTTON}>
              {drawing ? "그리기 취소" : "반경 그리기"}
            </button>
          </div>
        )}
        {(drawing || notice) && (
          <p
            role="alert"
            className="absolute inset-x-4 bottom-24 mx-auto w-fit rounded-lg bg-night px-4 py-2 text-white"
          >
            {drawing ? "가운데를 누른 채 끌어서 원을 그려 주세요" : notice}
          </p>
        )}

        {rankOpen && visible && (
          <RankList
            hidden={!listVisible}
            camps={visible}
            trip={trip}
            compare={compare}
            onSelect={showOnMap}
            onClose={() => setRanking(false)}
          />
        )}
        {area && nearby && (
          <NearbyList
            key={`${area.lat},${area.lng},${area.radiusKm}`}
            hidden={!listVisible}
            title={area.title}
            camps={nearby}
            onSelect={showOnMap}
            onClose={clearArea}
          />
        )}
        <CampSheet
          compare={compare}
          trip={trip}
          picked={picked}
          overlapping={overlapping}
          onPick={(id) => {
            setOverlapIds([]);
            pick(id);
          }}
          onRemove={unpick}
          onClose={() => (overlapping.length ? setOverlapIds([]) : clearPicks())}
        />
      </section>
      <CompareBar camps={compared} onRemove={toggleCompare} onCompare={() => showCompare(true)} />
      {choosingOrigin && (
        <OriginDialog
          origins={origins}
          chosen={chosenOrigins}
          failed={originsFailed}
          onRetry={() => setOriginsFailed(false)}
          onAdd={(code) =>
            updateUrl(({ from }) => ({
              // 목록에 없는 코드가 자리를 차지하지 않게 이때 버린다
              from: [
                ...from.filter((origin) => origins?.some(({ code }) => code === origin.code)),
                { code, name: "" },
              ],
            }))
          }
          onRename={(code, name) =>
            updateUrl(({ from }) => ({
              from: from.map((origin) => (origin.code === code ? { code, name } : origin)),
            }))
          }
          onRemove={(code) =>
            updateUrl(({ from }) => ({ from: from.filter((origin) => origin.code !== code) }))
          }
          onClose={closeOrigins}
        />
      )}
      {comparing && compared.length > 1 && (
        <CompareDialog
          camps={compared}
          trip={trip}
          onChooseOrigin={() => setChoosingOrigin(true)}
          onClose={() => showCompare(false)}
        />
      )}
    </>
  );
}
