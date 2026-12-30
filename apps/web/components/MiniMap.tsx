"use client";

import "ol/ol.css";
import type { CampMap } from "@modakpin/map-core";
import type { CampSummary } from "@modakpin/types";
import { useEffect, useRef } from "react";

type Props = { camp: CampSummary & { lat: number; lng: number } };

/** 움직이지 않는 위치 지도. 화면에 들어올 때 지도 코드를 받는다. */
export function MiniMap({ camp }: Props) {
  const target = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = target.current;
    if (!element) return;
    let cancelled = false;
    let map: CampMap | undefined;
    const observer = new IntersectionObserver(async ([entry]) => {
      if (!entry?.isIntersecting) return;
      observer.disconnect();
      const { createMap } = await import("@modakpin/map-core");
      if (cancelled) return;
      map = createMap(element, {
        center: camp,
        zoom: 13,
        vworldKey: process.env.NEXT_PUBLIC_VWORLD_KEY,
      });
      map.setCamps([camp]);
    });
    observer.observe(element);
    return () => {
      cancelled = true;
      observer.disconnect();
      map?.destroy();
    };
  }, [camp]);

  return (
    <div
      ref={target}
      role="img"
      aria-label={`${camp.name} 위치 지도`}
      className="pointer-events-none h-56 overflow-hidden rounded-lg bg-mist [&_.ol-zoom]:hidden"
    />
  );
}
