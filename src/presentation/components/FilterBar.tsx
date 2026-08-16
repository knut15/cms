"use client";

import clsx from "clsx";
import { useId } from "react";

import { Skeleton } from "@/presentation/components/Skeleton";
import type { FilterDefinition } from "@/presentation/components/types";
import { FILTER_ALL } from "@/presentation/hooks/use-search-param-sync";

export interface FilterBarProps {
  /** 필터 정의. `key` 가 곧 검색 파라미터 이름(`app`, `status`)이다 */
  filters: FilterDefinition[];
  /** 현재 값. 서버에서 `searchParams` 로 받아 넘긴다 */
  value: Record<string, string>;
  /** 선택 시 호출. 구현은 `router.replace(pathname + "?" + params)` */
  onChange: (key: string, value: string) => void;
  /** 전체 초기화. 모든 필터 파라미터를 URL 에서 제거한다 */
  onReset: () => void;
  /** 결과 건수. null 이면 건수 줄을 렌더하지 않는다(로딩 중) */
  resultCount?: number | null;
  /**
   * 필터별 상태. states 표의 loading(옵션 목록 미도착) / error(옵션 조회 실패)를
   * 표현하기 위한 것으로, props 표에는 없지만 `filters` 만으로는 유도할 수 없다.
   */
  fieldState?: Record<string, "loading" | "error">;
  className?: string;
}

/**
 * 앱·상태 필터. 값은 **URL 검색 파라미터와 양방향 동기화한다** (AC-005).
 *
 * 커스텀 콤보박스를 만들지 않는다 — 옵션이 10개 이하이고 검색이 필요 없다.
 * 네이티브 `<select>` + 보이는 `<label>` 이면 라벨·키보드·모바일 처리가 전부 공짜다.
 *
 * FilterBar 자체는 애니메이션하지 않는다(조작 대상이 움직이면 안 된다).
 * "필터 초기화" 버튼의 등장만 fade 한다.
 */
export function FilterBar({
  filters,
  value,
  onChange,
  onReset,
  resultCount = null,
  fieldState,
  className,
}: FilterBarProps) {
  const baseId = useId();
  const hasActive = filters.some((filter) => {
    const current = value[filter.key];
    return current !== undefined && current !== FILTER_ALL && current.length > 0;
  });

  return (
    <form
      role="search"
      className={clsx("ui-filterbar", className)}
      onSubmit={(event) => event.preventDefault()}
    >
      {filters.map((filter) => {
        const current = value[filter.key] ?? FILTER_ALL;
        const active = current !== FILTER_ALL && current.length > 0;
        const status = fieldState?.[filter.key];
        const fieldId = `${baseId}-${filter.key}`;
        // 옵션이 1개 이하면 고를 것이 없다. 숨기지 않는다 — 사라지면 레이아웃이 흔들린다
        const disabled = status === "error" || filter.options.length <= 1;

        return (
          <div
            key={filter.key}
            className="ui-filterbar__field"
            data-active={active ? "true" : "false"}
          >
            <label className="ui-filterbar__label" htmlFor={fieldId}>
              {filter.label}
            </label>

            {status === "loading" ? (
              <Skeleton width={160} height={36} />
            ) : (
              <select
                id={fieldId}
                name={filter.key}
                className="ui-select"
                value={current}
                disabled={disabled}
                onChange={(event) => onChange(filter.key, event.target.value)}
              >
                {filter.options.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            )}

            {status === "error" ? (
              <span className="ui-filterbar__error">목록을 불러오지 못했습니다</span>
            ) : null}
          </div>
        );
      })}

      <div className="ui-filterbar__tail">
        {resultCount !== null ? (
          <span className="ui-filterbar__count">{resultCount}건</span>
        ) : null}
        {hasActive ? (
          <button
            type="button"
            className="ui-button--text ui-filterbar__reset"
            onClick={onReset}
          >
            필터 초기화
          </button>
        ) : null}
      </div>
    </form>
  );
}
