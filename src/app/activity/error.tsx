"use client";

import { ErrorPanel } from "@/presentation/components/ErrorPanel";

/**
 * `/activity` 의 최후의 그물. 영역 단위 에러는 `ActivityFeedSection` 이 먼저 잡는다 (AC-008).
 * 두 번째 prop 은 `reset` 이 아니라 **`retry`** 다 (`.curvez/research/nextjs-16.md` §1).
 */
export default function ActivityError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  return (
    <ErrorPanel
      title="활동 화면을 불러오지 못했습니다"
      description="잠시 후 다시 시도해 주세요."
      digest={error.digest}
      onRetry={retry}
      secondaryAction={{ label: "개요로 이동", href: "/" }}
    />
  );
}
