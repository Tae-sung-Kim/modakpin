import type { NearbyCamp } from "@modakpin/camp-data";
import { campRegion } from "@/lib/campText";
import { Sheet } from "./Sheet";
import { usePaged } from "./usePaged";

type Props = {
  title: string;
  camps: NearbyCamp[];
  onSelect: (camp: NearbyCamp) => void;
  hidden: boolean;
  onClose: () => void;
};

export function NearbyList({ title, camps, onSelect, hidden, onClose }: Props) {
  const [shown, more] = usePaged(camps);
  return (
    <Sheet label="가까운 캠핑장" hidden={hidden} onClose={onClose}>
      <h2 className="pr-10 text-lg font-bold">
        {title} 캠핑장 {camps.length.toLocaleString("ko-KR")}곳
      </h2>
      {camps.length === 0 && <p className="mt-1">반경을 넓히거나 조건을 줄여 보세요.</p>}
      <ul className="mt-2 divide-y divide-mist">
        {shown.map((camp) => (
          <li key={camp.id}>
            <button
              type="button"
              onClick={() => onSelect(camp)}
              className="flex min-h-11 w-full items-center justify-between gap-3 py-2 text-left"
            >
              <span>
                <span className="block font-bold">{camp.name}</span>
                <span className="block text-sm">{campRegion(camp)}</span>
              </span>
              <span className="shrink-0 tabular-nums">{camp.distanceKm.toFixed(1)}km</span>
            </button>
          </li>
        ))}
      </ul>
      {more}
    </Sheet>
  );
}
