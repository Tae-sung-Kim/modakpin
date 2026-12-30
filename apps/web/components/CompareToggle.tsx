import type { CampSummary } from "@modakpin/types";
import { compareLimit } from "@/lib/compare";

export type Compare = { ids: string[]; onToggle: (id: string) => void };

type ToggleProps = { camp: CampSummary; compare: Compare; className: string };

/** 비교 목록에 담고 빼는 버튼 */
export function CompareToggle({ camp, compare, className }: ToggleProps) {
  const limit = compareLimit();
  const added = compare.ids.includes(camp.id);
  const full = !added && compare.ids.length >= limit;
  const text = added ? "비교에서 빼기" : full ? `비교는 ${limit}곳까지` : "비교에 담기";
  return (
    <button
      type="button"
      aria-label={`${camp.name} ${text}`}
      aria-pressed={added}
      disabled={full}
      onClick={() => compare.onToggle(camp.id)}
      className={`min-h-11 rounded-md border-2 border-night font-bold aria-pressed:bg-night aria-pressed:text-white disabled:border-mist ${className}`}
    >
      {text}
    </button>
  );
}
