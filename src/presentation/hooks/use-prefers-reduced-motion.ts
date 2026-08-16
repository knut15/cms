"use client";

import { useReducedMotion } from "motion/react";

/**
 * `prefers-reduced-motion: reduce` 판정 (AC-011).
 *
 * **CSS 가 1순위다.** `globals.css` 의 `@media (prefers-reduced-motion: reduce)` 가
 * `--motion-*` duration 과 이동 거리를 죽이고, `.ui-reveal`·`.ui-page-transition` 의
 * `animation` 을 `none` 으로 만든다. JS 가 실패해도 접근성이 유지된다.
 *
 * 이 훅은 **CSS 로 표현할 수 없는 것에만** 쓴다.
 * - Chart.js 의 `animation: false` / `transitions.active.animation.duration: 0` (canvas 는 CSS 밖이다)
 * - Reveal 의 stagger delay 계산 건너뛰기
 *
 * 판정 자체는 `motion` 패키지의 `useReducedMotion()` 에 위임한다. 하이드레이션 전에는
 * `null` 을 돌려주므로 `=== true` 로 좁혀 "모르면 애니메이션을 켠 상태" 로 둔다 —
 * CSS 가 이미 껐기 때문에 실제 화면은 움직이지 않는다.
 */
export function usePrefersReducedMotion(): boolean {
  return useReducedMotion() === true;
}
