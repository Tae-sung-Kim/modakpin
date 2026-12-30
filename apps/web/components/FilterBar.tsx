import type { CampFilter } from "@modakpin/types";
import type { ReactNode } from "react";
import { CAMP_TYPES } from "@/lib/filter";

type ChipProps = { pressed: boolean; onClick: () => void; children: ReactNode };

function Chip({ pressed, onClick, children }: ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className="min-h-11 shrink-0 rounded-full border border-white/50 px-4 text-white aria-pressed:border-ember aria-pressed:bg-ember aria-pressed:font-bold"
    >
      {children}
    </button>
  );
}

type Props = { filter: CampFilter; onChange: (filter: CampFilter) => void };

export function FilterBar({ filter, onChange }: Props) {
  const types = filter.types ?? [];
  const toggleType = (type: string) =>
    onChange({
      ...filter,
      types: types.includes(type) ? types.filter((t) => t !== type) : [...types, type],
    });

  return (
    <fieldset className="flex min-w-0 gap-2 overflow-x-auto bg-night px-4 pt-1 pb-3">
      <legend className="sr-only">캠핑장 조건</legend>
      <Chip
        pressed={Boolean(filter.power)}
        onClick={() => onChange({ ...filter, power: !filter.power })}
      >
        전기
      </Chip>
      <Chip pressed={Boolean(filter.pet)} onClick={() => onChange({ ...filter, pet: !filter.pet })}>
        반려견 동반
      </Chip>
      <Chip
        pressed={Boolean(filter.winter)}
        onClick={() => onChange({ ...filter, winter: !filter.winter })}
      >
        겨울 운영
      </Chip>
      <span aria-hidden className="my-2 w-px shrink-0 bg-white/40" />
      {CAMP_TYPES.map((type) => (
        <Chip key={type} pressed={types.includes(type)} onClick={() => toggleType(type)}>
          {type}
        </Chip>
      ))}
    </fieldset>
  );
}
