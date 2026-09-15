"use client";

import { ErrorPanel } from "@/presentation/components/ErrorPanel";

/**
 * `/sites` 와 그 하위 라우트의 **최후의 그물**이다.
 * 사이트 목록 조회 실패는 `SiteListScreen` 의 영역이 먼저 잡는다.
 *
 * 두 번째 prop 은 `reset` 이 아니라 **`retry`** 다
 * (`.curvez/research/nextjs-16.md` §1, Next.js 16.3.1 실측).
 */
export default function SitesError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  return (
    <ErrorPanel
      title="사이트 관리 화면을 불러오지 못했습니다"
      description="잠시 후 다시 시도해 주세요."
      digest={error.digest}
      onRetry={retry}
      secondaryAction={{ label: "개요로 이동", href: "/" }}
    />
  );
}
