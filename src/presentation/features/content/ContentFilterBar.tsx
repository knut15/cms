"use client";

import { FilterBar } from "@/presentation/components/FilterBar";
import type { FilterDefinition } from "@/presentation/components/types";
import { useSearchParamSync } from "@/presentation/hooks/use-search-param-sync";
import {
  FILTER_PARAM_APP,
  FILTER_PARAM_STATUS,
} from "@/presentation/view-model/search-params";

/** 이 화면이 URL 에 남기는 파라미터. `.curvez/decisions.md` D-004 가 정본이다 */
const KEYS = [FILTER_PARAM_APP, FILTER_PARAM_STATUS] as const;

export interface ContentFilterBarProps {
  /** 옵션 목록. 서버에서 앱 목록을 읽어 만들어 넘긴다(직렬화 가능한 값만) */
  filters: FilterDefinition[];
  /** 옵션 조회 실패 표시 */
  fieldState?: Record<string, "loading" | "error">;
}

/**
 * `/content` 의 필터 바 (AC-005).
 *
 * 값의 출처는 **URL 검색 파라미터**다 — 서버가 내려준 초기값을 상태로 복사하지 않는다.
 * 복사하면 뒤로가기·새로고침에서 URL 과 화면이 어긋난다.
 * 쓰기는 `useSearchParamSync` 의 `router.replace(..., { scroll: false })` 가 맡는다.
 */
export function ContentFilterBar({ filters, fieldState }: ContentFilterBarProps) {
  const { values, setParam, reset } = useSearchParamSync(KEYS);

  return (
    <FilterBar
      filters={filters}
      value={values}
      onChange={setParam}
      onReset={reset}
      fieldState={fieldState}
    />
  );
}
