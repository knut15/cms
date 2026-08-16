"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { ErrorPanel } from "@/presentation/components/ErrorPanel";

export interface RegionErrorProps {
  /** 사용자가 읽을 문구. 화면 스펙의 state:error 문구를 그대로 넘긴다 */
  title: string;
  description?: string;
}

/**
 * 영역 단위 조회 실패 패널 (AC-008).
 *
 * `"use client"` 인 이유는 두 가지다.
 * 1. `ErrorPanel.onRetry` 가 **함수 prop** 이라 서버 경계를 넘지 못한다
 * 2. 재시도는 `router.refresh()` 로 서버 컴포넌트만 다시 그리는 동작이라 훅이 필요하다
 *
 * `router.refresh()` 를 고른 이유: 이 화면의 데이터는 전부 서버 컴포넌트가 가져온다.
 * 클라이언트에 재조회 경로를 따로 만들면 같은 조회가 두 벌이 되고, 그중 한쪽만
 * 유스케이스를 통하게 된다. `useTransition` 의 pending 을 `retrying` 으로 넘겨
 * 버튼이 스피너를 유지하게 한다.
 *
 * **화면 전체를 지우지 않는다.** 이 노드는 실패한 영역 자리에만 들어간다.
 */
export function RegionError({ title, description }: RegionErrorProps) {
  const router = useRouter();
  const [retrying, startTransition] = useTransition();

  return (
    <ErrorPanel
      title={title}
      description={description}
      retrying={retrying}
      onRetry={() => {
        startTransition(() => {
          router.refresh();
        });
      }}
    />
  );
}
