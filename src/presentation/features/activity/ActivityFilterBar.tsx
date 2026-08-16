"use client";

import { FilterBar } from "@/presentation/components/FilterBar";
import type { FilterDefinition } from "@/presentation/components/types";
import { useSearchParamSync } from "@/presentation/hooks/use-search-param-sync";
import { FILTER_PARAM_APP } from "@/presentation/view-model/search-params";

/** 이 화면은 앱 필터만 둔다. 이벤트에는 상태 개념이 없다 (activity.md filter region note) */
const KEYS = [FILTER_PARAM_APP] as const;

export interface ActivityFilterBarProps {
  filters: FilterDefinition[];
  fieldState?: Record<string, "loading" | "error">;
}

/**
 * `/activity` 의 필터 바.
 *
 * AC-005 의 대상 화면은 아니지만 app-detail 에서 `?app=` 를 달고 들어오므로
 * `/content`·`/users` 와 같은 URL 동기화 방식을 쓴다 (`.curvez/design/index.md` 커버리지 주석).
 */
export function ActivityFilterBar({ filters, fieldState }: ActivityFilterBarProps) {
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
