import { nearestOrigin, searchOrigins } from "@modakpin/camp-data";
import type { Origin } from "@modakpin/types";
import { useEffect, useRef, useState } from "react";
import { type ChosenOrigin, MAX_ORIGIN_NAME, MAX_ORIGINS } from "@/lib/origins";

const BUTTON = "min-h-11 rounded-md border border-night px-3 font-bold disabled:opacity-50";

type Props = {
  /** 아직 받는 중이면 null */
  origins: Origin[] | null;
  chosen: ChosenOrigin[];
  failed: boolean;
  onRetry: () => void;
  onAdd: (code: string) => void;
  onRename: (code: string, name: string) => void;
  onRemove: (code: string) => void;
  onClose: () => void;
};

/** 출발지를 시·군·구로 고르고 이름을 붙인다. */
export function OriginDialog(props: Props) {
  const { origins, chosen, failed, onRetry, onAdd, onRename, onRemove, onClose } = props;
  const ref = useRef<HTMLDialogElement>(null);
  const [text, setText] = useState("");
  const [notice, setNotice] = useState("");
  useEffect(() => ref.current?.showModal(), []);

  const full = chosen.length >= MAX_ORIGINS;
  const results = searchOrigins(origins ?? [], text);
  const isChosen = (code: string) => chosen.some((origin) => origin.code === code);

  function add({ code, name }: Origin) {
    onAdd(code);
    setText("");
    setNotice(`${name}을(를) 넣었어요`);
  }

  function addMyLocation() {
    setNotice("내 위치를 찾는 중이에요");
    // 위치는 이 브라우저 안에서만 쓰고, 가장 가까운 시·군·구만 남긴다
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const nearest = nearestOrigin(origins ?? [], {
          lat: coords.latitude,
          lng: coords.longitude,
        });
        if (!nearest) return;
        if (isChosen(nearest.code)) setNotice(`${nearest.name}은(는) 이미 있어요`);
        else add(nearest);
      },
      () => setNotice("내 위치를 알 수 없어요. 시·군·구 이름으로 찾아 주세요"),
      { timeout: 10_000, maximumAge: 60_000 },
    );
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby="origin-title"
      onClose={onClose}
      className="m-auto max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-4 text-night backdrop:bg-night/60"
    >
      <div className="flex items-center justify-between">
        <h2 id="origin-title" className="text-lg font-bold">
          어디서 출발해요?
        </h2>
        <button
          type="button"
          aria-label="출발지 닫기"
          onClick={() => ref.current?.close()}
          className="size-11 text-2xl leading-none"
        >
          ×
        </button>
      </div>
      <p className="text-sm">
        여럿이 가면 {MAX_ORIGINS}곳까지 넣을 수 있어요. 거리는 시·군·구청 위치가 기준이에요.
      </p>

      {chosen.length > 0 && (
        <ul aria-label="고른 출발지" className="mt-3 divide-y divide-mist">
          {chosen.map(({ code, name, label, icon }, index) => (
            <li key={code} className="flex items-center gap-2 py-2">
              <img src={icon} alt="" className="size-7 shrink-0" />
              <div className="min-w-0 flex-1">
                {/* 한글 입력이 끊기지 않게 입력칸이 자기 값을 갖는다 */}
                <input
                  aria-label={`${name} 이름`}
                  defaultValue={label === `출발지 ${index + 1}` ? "" : label}
                  placeholder={`출발지 ${index + 1}`}
                  maxLength={MAX_ORIGIN_NAME}
                  onChange={(event) => onRename(code, event.target.value)}
                  className="min-h-11 w-full rounded-md border border-night/40 px-3 text-base font-bold"
                />
                <p className="mt-0.5 text-sm">{name}</p>
              </div>
              <button
                type="button"
                aria-label={`${name} 빼기`}
                onClick={() => onRemove(code)}
                className="size-11 shrink-0 text-2xl leading-none"
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
      {chosen.length > 0 && (
        <p className="text-sm">
          이름은 "민수네"처럼 바꿀 수 있어요. 링크를 공유하면 이름도 함께 보여요.
        </p>
      )}

      {failed ? (
        <div role="alert" className="mt-4">
          <p>시·군·구 목록을 불러오지 못했어요.</p>
          <button type="button" onClick={onRetry} className={`mt-2 ${BUTTON}`}>
            다시 시도
          </button>
        </div>
      ) : full ? (
        <p className="mt-4 font-bold">
          {MAX_ORIGINS}곳을 모두 골랐어요. 바꾸려면 하나를 빼 주세요.
        </p>
      ) : (
        <>
          <div className="mt-4 flex flex-wrap gap-2">
            <input
              type="search"
              aria-label="출발지 시·군·구 검색"
              placeholder="시·군·구 이름 (예: 수원)"
              value={text}
              disabled={!origins}
              onChange={(event) => setText(event.target.value)}
              className="min-h-11 min-w-48 flex-1 rounded-md border border-night px-3 text-base"
            />
            <button type="button" onClick={addMyLocation} disabled={!origins} className={BUTTON}>
              내 위치
            </button>
          </div>
          {text.trim() && results.length === 0 && (
            <p className="mt-2">찾는 곳이 없어요. "수원시"처럼 시 이름까지만 적어 보세요.</p>
          )}
          <ul aria-label="출발지 검색 결과" className="mt-2 max-h-60 overflow-y-auto empty:hidden">
            {results.map((origin) => (
              <li key={origin.code}>
                <button
                  type="button"
                  disabled={isChosen(origin.code)}
                  onClick={() => add(origin)}
                  className="min-h-11 w-full px-3 text-left hover:bg-mist disabled:opacity-50"
                >
                  {origin.name}
                  {isChosen(origin.code) && " (골랐어요)"}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      <p role="status" className="mt-2 text-sm empty:hidden">
        {notice}
      </p>
      {chosen.length > 0 && (
        <button
          type="button"
          onClick={() => ref.current?.close()}
          className="mt-4 min-h-11 w-full rounded-md bg-ember font-bold text-white"
        >
          캠핑장 보기
        </button>
      )}
    </dialog>
  );
}
