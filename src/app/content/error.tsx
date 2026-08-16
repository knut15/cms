"use client";

import { ErrorPanel } from "@/presentation/components/ErrorPanel";

/**
 * `/content` 의 **최후의 그물**이다. AC-008 의 영역 단위 에러는
 * `ContentTableSection` 이 try/catch 로 먼저 잡는다 — 여기까지 오면 화면 전체가 치환된다.
 *
 * 두 번째 prop 은 `reset` 이 아니라 **`retry`** 다
 * (`.curvez/research/nextjs-16.md` §1, Next.js 16.3.1 실측).
 */
export default function ContentError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  return (
    <ErrorPanel
      title="콘텐츠 화면을 불러오지 못했습니다"
      description="잠시 후 다시 시도해 주세요."
      digest={error.digest}
      onRetry={retry}
      secondaryAction={{ label: "개요로 이동", href: "/" }}
    />
  );
}
