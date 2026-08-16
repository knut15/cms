"use client";

import { formatAbsolute, formatRelative } from "@/presentation/components/datetime";
import { useIsHydrated } from "@/presentation/hooks/use-is-hydrated";

export interface RelativeTimeProps {
  /** ISO 문자열 */
  at: string;
  className?: string;
}

/**
 * 상대 시각 표시.
 *
 * 상대 시각은 서버 렌더 시각과 클라이언트 시각이 달라 하이드레이션 불일치를 만든다.
 * `suppressHydrationWarning` 으로 덮지 않고 **2단계 렌더**를 쓴다 —
 * 첫 렌더(서버 = 하이드레이션)는 절대 시각을 그리고, 하이드레이션이 끝나면 상대 시각으로 바꾼다.
 * 단계 전환은 `useIsHydrated()`(useSyncExternalStore)가 맡는다.
 *
 * `aria-label` 과 `title` 에는 항상 절대 시각 원문을 둔다. "3시간 전" 은 그 자체로 모호하다.
 */
export function RelativeTime({ at, className }: RelativeTimeProps) {
  const hydrated = useIsHydrated();
  const absolute = formatAbsolute(at);
  const text = hydrated ? formatRelative(at, new Date()) : absolute;

  return (
    <time className={className} dateTime={at} title={absolute} aria-label={absolute}>
      {text}
    </time>
  );
}
