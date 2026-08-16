"use client";

import clsx from "clsx";
import type { ReactNode } from "react";

export interface PageTransitionProps {
  children: ReactNode;
  /** 현재 경로. 이 값이 바뀌면 전환이 일어난다. `usePathname()` 결과 */
  routeKey: string;
  /** fade=불투명도만, fade-up=불투명도 + translateY(--motion-distance-reveal) */
  mode?: "fade" | "fade-up";
  className?: string;
}

/**
 * 라우트 전환 애니메이션 래퍼 (AC-011). main 콘텐츠만 전환하고 사이드바·헤더는 움직이지 않는다.
 *
 * **진입 애니메이션만 구현한다.** App Router 는 exit 애니메이션을 기본 지원하지 않는다 —
 * 이전 트리는 새 라우트가 커밋되는 시점에 이미 언마운트되어 있어서 나가는 화면을
 * 잡아둘 수 있는 지점이 없다. 잡아두려면 라우트 트리를 복제해 보관하는 라이브러리가
 * 필요한데, 그러면 데이터가 두 벌 살아 있게 되고 포커스 이동이 320ms 만큼 늦어진다
 * (스펙 a11y:focus 는 "포커스 이동은 애니메이션 완료를 기다리지 않는다" 를 요구한다).
 * PageTransition.md 의 platform-diff 도 exit 를 **선택**으로 두었으므로 생략한다.
 *
 * 전환·거리·reduce 대응은 전부 CSS(`globals.css` 의 `.ui-page-transition`)가 한다.
 * 이 컴포넌트는 `routeKey` 를 key 로 걸어 재마운트를 유발하는 일만 한다.
 */
export function PageTransition({
  children,
  routeKey,
  mode = "fade-up",
  className,
}: PageTransitionProps) {
  return (
    <div
      key={routeKey}
      className={clsx("ui-page-transition", className)}
      data-mode={mode}
    >
      {children}
    </div>
  );
}
