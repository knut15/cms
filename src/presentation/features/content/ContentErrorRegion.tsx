"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { ErrorPanel } from "@/presentation/components/ErrorPanel";

/**
 * 표 영역만 치환하는 에러 패널 (AC-008). 필터 바·헤더는 그대로 남는다.
 *
 * `"use client"` 인 이유는 `ErrorPanel.onRetry` 가 함수 prop 이라 서버 경계를 넘지 못해서다.
 * 재시도는 `router.refresh()` 다 — **현재 URL 검색 파라미터를 그대로 유지한 채** 서버 컴포넌트만
 * 다시 렌더한다(`.curvez/design/screens/content.md` state:error).
 */
export function ContentErrorRegion() {
  const router = useRouter();
  const [retrying, startTransition] = useTransition();

  return (
    <ErrorPanel
      title="콘텐츠 목록을 불러오지 못했습니다"
      description="잠시 후 다시 시도해 주세요."
      retrying={retrying}
      onRetry={() => startTransition(() => router.refresh())}
    />
  );
}
