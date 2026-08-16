"use client";

import clsx from "clsx";
import { createElement, useEffect, useState } from "react";
import type { ReactNode } from "react";

import type { CssVarStyle } from "@/presentation/components/types";
import { usePrefersReducedMotion } from "@/presentation/hooks/use-prefers-reduced-motion";

/** 스펙 고정값: 6번째(index 5)부터는 지연을 더 늘리지 않는다. */
const MAX_STAGGER_INDEX = 5;

export interface RevealProps {
  children: ReactNode;
  /** 형제 순번. delay = min(index, 5) * --motion-stagger-step */
  index?: number;
  /** mount=마운트 즉시, in-view=뷰포트 진입 시 */
  trigger?: "mount" | "in-view";
  /** translateY 시작 거리(px). 생략하면 --motion-distance-reveal(12), 0 이면 fade 만 */
  distance?: number;
  /** 지속 시간(ms). 생략하면 --motion-duration-base(220) */
  duration?: number;
  /** 렌더할 태그. 부모의 시맨틱 계약을 지킨다(`<ol>` 안에서는 "li") */
  as?: keyof React.JSX.IntrinsicElements;
  className?: string;
}

/**
 * 요소 등장 애니메이션 래퍼 (AC-011).
 *
 * `prefers-reduced-motion: reduce` 대응은 **CSS 가 1순위**다 —
 * `globals.css` 의 `.ui-reveal` 이 reduce 에서 `animation: none` 이 되어
 * 처음부터 opacity 1 / transform none 으로 그려진다. JS 가 실패해도 내용은 보인다.
 *
 * `aria-hidden` 을 절대 쓰지 않는다. hidden 은 시각적 상태일 뿐이고
 * 스크린리더는 처음부터 내용을 읽을 수 있어야 한다.
 * 내부 요소가 포커스를 받으면 `:focus-within` 이 애니메이션을 끄고 즉시 visible 로 만든다.
 */
export function Reveal({
  children,
  index = 0,
  trigger = "mount",
  distance,
  duration,
  as = "div",
  className,
}: RevealProps) {
  const reduced = usePrefersReducedMotion();
  // ref 대신 state 로 노드를 잡는다 — 렌더 중에 ref 객체를 함수(createElement)에 넘기면
  // `react-hooks/refs` 가 잡고, 노드가 바뀌어도 효과가 다시 돌지 않는다
  const [node, setNode] = useState<Element | null>(null);
  const [seen, setSeen] = useState(false);

  // reduce 면 뷰포트 진입을 기다리지 않는다. 요소가 늦게 나타나면 안 된다
  const waiting = trigger === "in-view" && !seen && !reduced;

  useEffect(() => {
    if (!waiting || node === null) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setSeen(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15, rootMargin: "0px 0px -10% 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [waiting, node]);

  const staggerSteps = reduced ? 0 : Math.max(0, Math.min(index, MAX_STAGGER_INDEX));
  const style: CssVarStyle = {
    "--ui-reveal-delay": `calc(${staggerSteps} * var(--motion-stagger-step))`,
  };
  if (distance !== undefined) style["--ui-reveal-distance"] = `${distance}px`;
  if (duration !== undefined) style["--ui-reveal-duration"] = `${duration}ms`;

  // `as` 가 모든 인트린식 태그의 유니온이라 JSX 로 직접 쓰면 props 타입이 폭발한다
  // (TS2590). createElement 로 태그를 만들어 그 유니온을 피한다.
  return createElement(
    as,
    {
      ref: setNode,
      className: clsx("ui-reveal", className),
      style,
      "data-waiting": waiting ? "true" : undefined,
    },
    children,
  );
}
