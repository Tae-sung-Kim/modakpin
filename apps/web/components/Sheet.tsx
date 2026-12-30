import { type ReactNode, useEffect, useRef } from "react";

type Props = {
  label: string;
  onClose: () => void;
  wide?: boolean;
  /** 닫지 않고 잠시 감춘다. 펼친 줄과 스크롤 위치가 남는다. */
  hidden?: boolean;
  children: ReactNode;
};

/** 지도 위에 뜨는 정보 창. 모바일은 아래에 붙고, 넓은 화면은 왼쪽 아래에 뜬다. */
export function Sheet({ label, onClose, wide, hidden = false, children }: Props) {
  const ref = useRef<HTMLElement>(null);
  // 열리면 키보드와 화면 낭독기가 바로 내용으로 간다
  useEffect(() => {
    if (!hidden) ref.current?.focus({ preventScroll: true });
  }, [hidden]);

  return (
    <aside
      ref={ref}
      aria-label={label}
      tabIndex={-1}
      className={`animate-rise absolute inset-x-0 bottom-0 z-10 overflow-y-auto rounded-t-2xl bg-white p-4 shadow-[0_-4px_24px_rgb(30_42_74/0.25)] outline-none sm:bottom-4 sm:left-4 sm:rounded-2xl ${hidden ? "invisible" : ""} ${wide ? "max-h-[65%] sm:max-h-[75%] sm:w-[28rem]" : "max-h-[60%] sm:w-96"}`}
    >
      <button
        type="button"
        aria-label="닫기"
        onClick={onClose}
        className="absolute top-2 right-2 size-11 text-2xl leading-none"
      >
        ×
      </button>
      {children}
    </aside>
  );
}
