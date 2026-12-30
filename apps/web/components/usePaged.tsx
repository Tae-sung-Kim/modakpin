import { useState } from "react";

const PAGE = 20;

/** 긴 목록을 20개씩 보여 준다. 보일 항목과 "더 보기" 버튼을 준다. */
export function usePaged<T>(items: T[]) {
  const [count, setCount] = useState(PAGE);
  const more = count < items.length && (
    <button
      type="button"
      onClick={() => setCount(count + PAGE)}
      className="mt-2 min-h-11 w-full rounded-md border-2 border-night font-bold"
    >
      더 보기
    </button>
  );
  return [items.slice(0, count), more] as const;
}
