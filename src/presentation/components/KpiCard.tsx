import clsx from "clsx";
import Link from "next/link";
import type { ElementType } from "react";

import {
  IconArrowDown,
  IconArrowRight,
  IconArrowUp,
} from "@/presentation/components/icons";
import { Skeleton } from "@/presentation/components/Skeleton";

export interface KpiCardProps {
  /** 지표 이름. 예 "총 활성 사용자" */
  label: string;
  /** 이미 포맷된 표시값. 컴포넌트는 값을 포맷하지 않는다 */
  value: string;
  /** 전일 대비 변화율(%). `0` 은 변화없음, `null` 은 비교 대상 없음 */
  delta: number | null;
  /** true 면 증가가 나쁨(오류율). 색·아이콘 의미가 뒤집힌다 */
  invertDelta?: boolean;
  /** 있으면 카드 전체가 링크가 된다 */
  href?: string;
  /** 지표 정의 보조 문구 */
  hint?: string;
  /** true 면 value size=--font-size-title, 카드 padding=--space-4 */
  compact?: boolean;
  /**
   * states 표의 loading / error 를 표현하기 위한 상태.
   * props 표에는 없지만 두 상태 모두 값에서 유도할 수 없어 호출부가 알려줘야 한다.
   */
  state?: "default" | "loading" | "error";
  className?: string;
}

function formatDelta(delta: number): string {
  const sign = delta > 0 ? "+" : "-";
  return `전일 대비 ${sign}${Math.abs(delta).toFixed(1)}%`;
}

/**
 * 지표 1개와 전일 대비 증감을 보여준다 (AC-001).
 *
 * 증가/감소/변화없음을 **값·아이콘·텍스트 세 채널**로 구분한다.
 * delta 는 아이콘만으로 읽히면 안 되므로 텍스트를 항상 DOM 에 둔다. 아이콘은 `aria-hidden`.
 *
 * 훅이 없으므로 서버 컴포넌트다. 값 갱신 crossfade 는 `key={value}` 재마운트 +
 * CSS `ui-fade-in` 으로 처리한다 — 숫자 카운트업은 쓰지 않는다(읽는 도중 값이 변해 오독을 만든다).
 */
export function KpiCard({
  label,
  value,
  delta,
  invertDelta = false,
  href,
  hint,
  compact = false,
  state = "default",
  className,
}: KpiCardProps) {
  const isUp = delta !== null && delta > 0;
  const isDown = delta !== null && delta < 0;

  let tone: "good" | "bad" | "neutral" | "muted" = "neutral";
  if (isUp) tone = invertDelta ? "bad" : "good";
  if (isDown) tone = invertDelta ? "good" : "bad";
  if (state === "error") tone = "muted";

  let DeltaIcon: ElementType | null = null;
  if (isUp) DeltaIcon = IconArrowUp;
  else if (isDown) DeltaIcon = IconArrowDown;
  else if (delta === 0) DeltaIcon = IconArrowRight;

  let deltaText = "비교할 전일 데이터 없음";
  if (delta === 0) deltaText = "전일 대비 변화 없음";
  else if (delta !== null) deltaText = formatDelta(delta);
  if (state === "error") deltaText = "불러오지 못했습니다";

  const body = (
    <>
      <span className="ui-kpi__label">{label}</span>

      {state === "loading" ? (
        <Skeleton width={96} height={32} />
      ) : (
        <span key={value} className="ui-kpi__value">
          {state === "error" ? "—" : value}
        </span>
      )}

      {state === "loading" ? (
        <Skeleton width={120} height={16} />
      ) : (
        <span className="ui-kpi__delta" data-tone={tone}>
          {state !== "error" && DeltaIcon !== null ? (
            <DeltaIcon width={16} height={16} />
          ) : null}
          {deltaText}
        </span>
      )}

      {hint !== undefined ? <span className="ui-kpi__label">{hint}</span> : null}
    </>
  );

  const classes = clsx("ui-kpi", compact && "ui-kpi--compact", className);

  if (href !== undefined) {
    // 카드 전체가 하나의 링크다. 안에 중첩 링크를 두지 않는다.
    // 이름은 내용(label + value + delta 문구)이 만든다 — aria-label 로 덮어쓰면 값이 사라진다.
    return (
      <Link className={classes} href={href} aria-busy={state === "loading"}>
        {body}
      </Link>
    );
  }

  return (
    <section
      className={classes}
      role="group"
      aria-label={label}
      aria-busy={state === "loading"}
    >
      {body}
    </section>
  );
}
