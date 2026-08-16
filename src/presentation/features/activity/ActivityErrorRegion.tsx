"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { ErrorPanel } from "@/presentation/components/ErrorPanel";

/**
 * 피드 영역만 치환하는 에러 패널 (AC-008). header·filter 는 남는다.
 * 재시도는 `router.refresh()` — 현재 검색 파라미터를 유지한 채 다시 조회한다.
 */
export function ActivityErrorRegion() {
  const router = useRouter();
  const [retrying, startTransition] = useTransition();

  return (
    <ErrorPanel
      title="활동을 불러오지 못했습니다"
      description="잠시 후 다시 시도해 주세요."
      retrying={retrying}
      onRetry={() => startTransition(() => router.refresh())}
    />
  );
}
