"use client";

import clsx from "clsx";
import { useEffect, useState } from "react";

import type { CssVarStyle } from "@/presentation/components/types";

export interface SkeletonProps {
  /** 폭. 숫자는 px, 문자열은 CSS 값 */
  width?: number | string;
  /** 높이(px) */
  height?: number;
  /** text=radius sm + 높이 기본 16, circle=radius pill + 정사각 */
  shape?: "rect" | "text" | "circle";
  /** shape=text 일 때 줄 수. 2줄 이상이면 마지막 줄 폭을 60% 로 줄인다 */
  lines?: number;
  /** 이 시간(ms) 안에 데이터가 오면 렌더하지 않는다. 깜빡임 방지 (AC-007) */
  delay?: number;
  className?: string;
}

function toCssLength(value: number | string): string {
  return typeof value === "number" ? `${value}px` : value;
}

/**
 * 로딩 자리표시자 (AC-007). 데이터가 들어올 자리의 최종 크기를 미리 차지해 레이아웃 점프를 막는다.
 *
 * **`"use client"` 인 이유:** `delay` 안에 데이터가 오면 "아무것도 렌더하지 않는다.
 * 빈 공간도 만들지 않는다" 가 스펙이다. 빈 공간까지 없애려면 DOM 자체가 없어야 하고,
 * 그건 타이머 없이는 만들 수 없다. CSS 로는 `opacity: 0` 까지만 되고 공간이 남는다.
 * 마크업만 조립하는 컴포넌트지만 이 한 가지 때문에 잎 클라이언트 컴포넌트로 둔다.
 *
 * 라벨을 붙이지 않는다(`aria-hidden`). 로딩 사실은 **감싸는 영역**이 `aria-busy` 로 알린다 —
 * 스켈레톤마다 "로딩 중" 을 읽으면 화면 하나에서 수십 번 반복된다.
 */
export function Skeleton({
  width = "100%",
  height = 16,
  shape = "rect",
  lines = 1,
  delay = 200,
  className,
}: SkeletonProps) {
  const [visible, setVisible] = useState(() => delay <= 0);

  useEffect(() => {
    if (delay <= 0) return;
    // setState 를 효과 본문이 아니라 타이머 콜백에서 부른다 — 연쇄 렌더를 만들지 않는다
    const timer = window.setTimeout(() => setVisible(true), delay);
    return () => window.clearTimeout(timer);
  }, [delay]);

  if (!visible) return null;

  // circle 은 정사각이므로 폭을 높이로 맞춘다
  const baseStyle: CssVarStyle = {
    width: shape === "circle" ? toCssLength(height) : toCssLength(width),
    height: toCssLength(height),
  };

  if (shape === "text" && lines > 1) {
    return (
      <div className={clsx("ui-skeleton-lines", className)} aria-hidden="true">
        {Array.from({ length: lines }, (_, line) => (
          <span
            key={line}
            className="ui-skeleton"
            data-shape="text"
            style={{
              width: line === lines - 1 ? "60%" : toCssLength(width),
              height: toCssLength(height),
            }}
          />
        ))}
      </div>
    );
  }

  return (
    <span
      className={clsx("ui-skeleton", className)}
      data-shape={shape}
      style={baseStyle}
      aria-hidden="true"
    />
  );
}
