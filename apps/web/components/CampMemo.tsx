import type { CampSummary } from "@modakpin/types";
import { useState } from "react";

const memoKey = (id: string) => `memo:${id}`;

function readMemo(id: string) {
  try {
    return localStorage.getItem(memoKey(id)) ?? "";
  } catch {
    return ""; // 저장소를 막아 둔 브라우저
  }
}

/** 요금처럼 공공데이터에 없는 것을 적는 칸. 이 기기에만 저장한다. */
export function CampMemo({ camp }: { camp: CampSummary }) {
  const [memo, setMemo] = useState(() => readMemo(camp.id));

  function save(value: string) {
    setMemo(value);
    try {
      if (value) localStorage.setItem(memoKey(camp.id), value);
      else localStorage.removeItem(memoKey(camp.id));
    } catch {
      // 저장은 못 해도 화면에서는 계속 쓸 수 있다
    }
  }

  return (
    <textarea
      aria-label={`${camp.name} 메모`}
      placeholder="예: 1박 5만원"
      rows={3}
      value={memo}
      onChange={(event) => save(event.target.value)}
      className="w-full rounded border border-night/40 p-1.5 text-base font-normal"
    />
  );
}
