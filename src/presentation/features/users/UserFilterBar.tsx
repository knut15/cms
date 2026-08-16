"use client";

import { FilterBar } from "@/presentation/components/FilterBar";
import type { FilterDefinition } from "@/presentation/components/types";
import { useSearchParamSync } from "@/presentation/hooks/use-search-param-sync";
import {
  FILTER_PARAM_APP,
  FILTER_PARAM_STATUS,
} from "@/presentation/view-model/search-params";

const KEYS = [FILTER_PARAM_APP, FILTER_PARAM_STATUS] as const;

export interface UserFilterBarProps {
  filters: FilterDefinition[];
  fieldState?: Record<string, "loading" | "error">;
}

/**
 * `/users` 의 필터 바 (AC-005). 값의 출처는 URL 검색 파라미터다 —
 * 서버가 내려준 값을 상태로 복사하지 않는다.
 */
export function UserFilterBar({ filters, fieldState }: UserFilterBarProps) {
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
