"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { ErrorPanel } from "@/presentation/components/ErrorPanel";

/**
 * 한 영역만 치환하는 에러 패널 (AC-008).
 * `data-source` 는 환경변수만 보므로 조회 실패와 무관하게 유지된다 —
 * 이 패널은 그 영역 안쪽에서만 쓴다.
 */
export function SettingsErrorRegion({ title }: { title: string }) {
  const router = useRouter();
  const [retrying, startTransition] = useTransition();

  return (
    <ErrorPanel
      title={title}
      description="잠시 후 다시 시도해 주세요."
      retrying={retrying}
      onRetry={() => startTransition(() => router.refresh())}
    />
  );
}
