import type { CampSummary } from "@modakpin/types";
import { useEffect, useRef, useState } from "react";
import { compareRows } from "@/lib/compare";
import { CampMemo } from "./CampMemo";
import { CompareTable } from "./CompareTable";

const TOOL =
  "min-h-11 rounded-md border border-night px-3 text-sm font-bold aria-pressed:bg-night aria-pressed:text-white";

type Props = { camps: CampSummary[]; onClose: () => void };

/** 담은 캠핑장을 한 표로 비교한다. 열리면 바로 대화상자가 된다. */
export function CompareDialog({ camps, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [hideSame, setHideSame] = useState(false);
  const [origin, setOrigin] = useState<{ lat: number; lng: number } | null>(null);
  const [notice, setNotice] = useState("");
  useEffect(() => ref.current?.showModal(), []);

  const rows = compareRows(camps, origin);
  const shown = hideSame ? rows.filter((row) => !row.same) : rows;

  function showDistance() {
    setNotice("내 위치를 찾는 중이에요");
    // 위치는 이 브라우저 안에서만 쓰고 서버로 보내지 않는다
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setOrigin({ lat: coords.latitude, lng: coords.longitude });
        setNotice("거리는 도로가 아니라 직선으로 잰 값이에요");
      },
      () => setNotice("내 위치를 알 수 없어요. 위치 권한을 허용해 주세요"),
      { timeout: 10_000, maximumAge: 60_000 },
    );
  }

  async function share() {
    // 지도에서 잠깐 고른 것은 빼고, 담은 것만 보낸다
    const link = new URL(window.location.href);
    link.searchParams.delete("pick");
    const url = link.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: "캠핑장 비교 | 모닥핀", url });
      } else {
        await navigator.clipboard.writeText(url);
        setNotice("비교 링크를 복사했어요");
      }
    } catch (error) {
      // 공유 창을 그냥 닫은 것은 실패가 아니다
      if (error instanceof DOMException && error.name === "AbortError") return;
      setNotice("링크를 공유하지 못했어요. 주소창의 주소를 복사해 주세요");
    }
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby="compare-title"
      onClose={onClose}
      className="m-auto max-h-[92dvh] w-full max-w-4xl overflow-auto rounded-2xl bg-white p-4 text-night backdrop:bg-night/60"
    >
      <div className="flex items-center justify-between">
        <h2 id="compare-title" className="text-lg font-bold">
          캠핑장 비교
        </h2>
        <button
          type="button"
          aria-label="비교 닫기"
          onClick={() => ref.current?.close()}
          className="size-11 text-2xl leading-none"
        >
          ×
        </button>
      </div>
      <div className="mt-1 flex flex-wrap gap-2">
        <button
          type="button"
          aria-pressed={hideSame}
          onClick={() => setHideSame(!hideSame)}
          className={TOOL}
        >
          똑같은 항목 숨기기
        </button>
        <button type="button" onClick={showDistance} className={TOOL}>
          내 위치에서 거리
        </button>
        <button type="button" onClick={share} className={TOOL}>
          링크 공유
        </button>
      </div>
      <p role="status" className="mt-2 text-sm empty:hidden">
        {notice}
      </p>
      <CompareTable
        camps={camps}
        rows={shown}
        above={(camp) =>
          camp.thumbnail ? (
            <img
              src={camp.thumbnail}
              alt=""
              className="mb-1 aspect-4/3 w-full rounded-md bg-mist object-cover"
            />
          ) : (
            <div className="mb-1 aspect-4/3 rounded-md bg-mist" />
          )
        }
      >
        <tr className="border-t border-night/15 align-top">
          <th scope="row" className="px-1 py-2 text-left font-normal">
            내 메모
          </th>
          {camps.map((camp) => (
            <td key={camp.id} className="px-1.5 py-2">
              <CampMemo camp={camp} />
            </td>
          ))}
        </tr>
      </CompareTable>
      <p className="mt-3 text-sm">
        색칠한 줄은 서로 다른 항목이에요. "-"는 고캠핑에 표시가 없다는 뜻이라 캠핑장에 확인해
        주세요. 요금은 공공데이터에 없어요. 메모는 이 기기에만 저장돼요.
      </p>
    </dialog>
  );
}
