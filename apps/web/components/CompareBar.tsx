import type { CampSummary } from "@modakpin/types";

type Props = {
  camps: CampSummary[];
  onRemove: (id: string) => void;
  onCompare: () => void;
};

/** 비교에 담은 캠핑장. 지도를 가리지 않게 지도 아래에 둔다. */
export function CompareBar({ camps, onRemove, onCompare }: Props) {
  if (camps.length === 0) return null;
  return (
    <section
      aria-label="비교에 담은 캠핑장"
      className="animate-rise flex items-center gap-2 bg-night px-4 py-2 text-white"
    >
      <ul className="flex min-w-0 flex-1 gap-2 overflow-x-auto">
        {camps.map((camp) => (
          <li key={camp.id} className="animate-appear shrink-0">
            <button
              type="button"
              aria-label={`${camp.name} 비교에서 빼기`}
              onClick={() => onRemove(camp.id)}
              className="flex min-h-11 items-center gap-2 rounded-full border border-white/50 px-3 text-sm"
            >
              <span className="max-w-28 truncate">{camp.name}</span>
              <span aria-hidden>×</span>
            </button>
          </li>
        ))}
      </ul>
      <button
        type="button"
        disabled={camps.length < 2}
        onClick={onCompare}
        className="min-h-11 shrink-0 rounded-md bg-ember px-4 font-bold disabled:bg-transparent disabled:px-0 disabled:text-sm disabled:font-normal"
      >
        {camps.length < 2 ? "한 곳 더 담아 보세요" : `${camps.length}곳 비교하기`}
      </button>
    </section>
  );
}
