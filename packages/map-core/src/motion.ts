/** 움직임 줄이기를 켠 사람에게는 0을 준다. */
export const motionMs = (ms: number) =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : ms;
