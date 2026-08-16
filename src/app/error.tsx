"use client";

import { ErrorPanel } from "@/presentation/components/ErrorPanel";

/**
 * 최후의 그물.
 *
 * **두 번째 prop 은 `reset` 이 아니라 `retry` 다** — 설치된 Next.js 16.3.1 의 계약이다
 * (`.curvez/research/nextjs-16.md` §1). `reset` 으로 쓰면 `undefined` 다.
 * error boundary 는 반드시 클라이언트 컴포넌트다.
 *
 * **이 파일만으로 AC-008 을 만족하지 않는다.** 여기까지 오면 화면 전체가 패널로 바뀐다.
 * 영역 단위 에러는 각 피처의 `RegionError`(조회를 `try/catch` 로 잡아 그 영역만 치환)가 맡고,
 * 이 경계는 그 밖에서 터진 렌더 오류만 받는다.
 */
export default function ErrorPage({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  return (
    <ErrorPanel
      title="화면을 불러오지 못했습니다"
      description="잠시 후 다시 시도해 주세요."
      onRetry={retry}
      digest={error.digest}
    />
  );
}
