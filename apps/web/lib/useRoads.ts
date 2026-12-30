import { loadRoads } from "@modakpin/camp-data";
import type { Roads } from "@modakpin/types";
import { useEffect, useState } from "react";
import type { ChosenOrigin } from "./origins.ts";

// 출발지를 더하거나 순서를 바꿔도 이미 받은 파일은 다시 받지 않는다
const cache = new Map<string, Promise<Roads>>();

function roadsFrom(code: string) {
  const cached = cache.get(code);
  if (cached) return cached;
  const loading = loadRoads("", code);
  cache.set(code, loading);
  loading.catch(() => cache.delete(code));
  return loading;
}

type Result = { key: string; roads: Roads[] | null };

/** 출발지마다 전 캠핑장까지의 거리를 받는다. 다 받을 때까지 roads는 null이다. */
export function useRoads(codes: string[]) {
  const key = codes.join();
  const [result, setResult] = useState<Result>({ key: "", roads: [] });
  const [attempt, setAttempt] = useState(0);

  // biome-ignore lint/correctness/useExhaustiveDependencies: attempt가 바뀌면 다시 시도한다
  useEffect(() => {
    if (!key) return;
    let cancelled = false;
    const finish = (roads: Roads[] | null) => {
      if (!cancelled) setResult({ key, roads });
    };
    Promise.all(key.split(",").map(roadsFrom)).then(finish, () => finish(null));
    return () => {
      cancelled = true;
    };
  }, [key, attempt]);

  const current = result.key === key;
  return {
    roads: current ? result.roads : null,
    failed: current && !result.roads,
    retry() {
      setResult({ key: "", roads: [] });
      setAttempt((n) => n + 1);
    },
  };
}

/** 고른 출발지와 거기서 잰 거리 */
export type Trip = ReturnType<typeof useRoads> & { origins: ChosenOrigin[] };
