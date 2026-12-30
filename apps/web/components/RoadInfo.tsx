import type { ChosenOrigin } from "@/lib/origins";

/** 거리 파일을 못 받았을 때 */
export function RoadError({ onRetry }: { onRetry: () => void }) {
  return (
    <div role="alert" className="mt-3">
      <p>거리 정보를 불러오지 못했어요.</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-2 min-h-11 rounded-md bg-ember px-5 font-bold text-white"
      >
        다시 시도
      </button>
    </div>
  );
}

/** 도로 데이터 출처. 거리를 보여 주는 곳마다 둔다. */
export function RoadCredit() {
  return (
    <p className="mt-3 text-xs">
      도로 정보:{" "}
      <a href="https://www.openstreetmap.org/copyright" className="underline underline-offset-2">
        © OpenStreetMap contributors (ODbL)
      </a>
    </p>
  );
}

/** 비교표의 거리 줄이 어디서 출발한 값인지 */
export function RoadNote({ origins }: { origins: ChosenOrigin[] }) {
  if (origins.length === 0) return null;
  return (
    <>
      <p className="mt-2 text-sm">
        거리와 시간은 시·군·구청에서 차로 출발해 막히지 않을 때 기준이에요.{" "}
        {origins.map(({ label, name }) => `${label}: ${name}`).join(", ")}
      </p>
      <RoadCredit />
    </>
  );
}
