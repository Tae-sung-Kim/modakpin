"use client";

import { useEffect, useRef } from "react";

type Props = { unit: string | undefined; width: number; height: number };

/** 카카오 애드핏 광고. 광고 단위 ID가 없으면 아무것도 그리지 않는다. */
export function AdSlot({ unit, width, height }: Props) {
  const slot = useRef<HTMLElement>(null);

  // 스크립트가 실행될 때 페이지의 광고 자리를 찾으므로, 페이지를 옮길 때마다 새로 넣는다
  useEffect(() => {
    if (!unit) return;
    const script = document.createElement("script");
    script.async = true;
    script.src = "https://t1.daumcdn.net/kas/static/ba.min.js";
    slot.current?.append(script);
    return () => script.remove();
  }, [unit]);

  if (!unit) return null;
  return (
    <aside ref={slot} aria-label="광고" className="mt-8 flex justify-center">
      <ins
        className="kakao_ad_area"
        style={{ display: "none" }}
        data-ad-unit={unit}
        data-ad-width={width}
        data-ad-height={height}
      />
    </aside>
  );
}
