import clsx from "clsx";
import Link from "next/link";
import type { ReactNode } from "react";

import { EmptyState } from "@/presentation/components/EmptyState";
import { ErrorPanel } from "@/presentation/components/ErrorPanel";
import { Skeleton } from "@/presentation/components/Skeleton";
import type { TableColumn, TableRow } from "@/presentation/components/types";

/** state:loading 의 셀별 스켈레톤 폭. 스펙 고정값이다 */
const SKELETON_WIDTHS = ["60%", "40%", "20%", "24%", "16%"] as const;
const SKELETON_ROWS = 8;

export interface DataTableProps {
  /** 열 정의. `numeric=true` 면 tabular-nums 를 적용한다 */
  columns: TableColumn[];
  /** 행 데이터. 셀 내용은 이미 렌더된 노드다 */
  rows: TableRow[];
  /** React key. 인덱스를 쓰지 않는다 */
  rowKey: (row: TableRow) => string;
  /** 표의 목적. 시각적으로 숨기고 스크린리더에만 노출한다 */
  caption: string;
  /** 있으면 행 전체가 링크. 없으면 행은 정적이다 */
  rowHref?: (row: TableRow) => string | undefined;
  /** comfortable=행 높이 48, compact=행 높이 40 */
  density?: "comfortable" | "compact";
  /** 헤더를 스크롤에 고정 */
  stickyHeader?: boolean;
  /**
   * states 표의 loading / error. props 표에는 없지만 `rows` 만으로는
   * "아직 안 왔다" 와 "0건" 을 구분할 수 없어 호출부가 알려줘야 한다.
   */
  state?: "default" | "loading" | "error";
  /**
   * rows 가 0건일 때 렌더할 노드.
   * **variant(no-data / no-result) 판정은 호출 화면의 몫이다** (AC-006).
   */
  emptyState?: ReactNode;
  /** state="error" 일 때 표 전체를 치환할 노드 */
  errorPanel?: ReactNode;
  className?: string;
}

/**
 * 목록 표. **정렬 없음, 페이지네이션 없음.** 표시 전용이며 행 선택·인라인 편집도 없다.
 *
 * 훅이 없으므로 서버 컴포넌트다. `rowKey`·`rowHref` 는 함수 prop 이지만
 * 서버 컴포넌트끼리는 경계를 넘지 않으므로 문제가 없다.
 *
 * 행을 `<a>` 로 감싸지 않는다 — 표 시맨틱이 깨진다. 첫 셀 안의 `<a>` 를
 * CSS `::after` 로 행 전체까지 확장한다.
 */
export function DataTable({
  columns,
  rows,
  rowKey,
  caption,
  rowHref,
  density = "comfortable",
  stickyHeader = true,
  state = "default",
  emptyState,
  errorPanel,
  className,
}: DataTableProps) {
  // state:error — 헤더만 남기면 열 이름이 데이터가 있다는 오해를 준다. 표 전체를 치환한다
  if (state === "error") {
    return (
      <div className={clsx("ui-table-wrap", className)}>
        <div className="ui-table__error-wrap">
          {errorPanel ?? (
            <ErrorPanel title="목록을 불러오지 못했습니다" description="잠시 후 다시 시도해 주세요." />
          )}
        </div>
      </div>
    );
  }

  const isLoading = state === "loading";
  const isEmpty = !isLoading && rows.length === 0;

  return (
    <div className={clsx("ui-table-wrap", className)}>
      <div className="ui-table-scroll">
        <table
          className="ui-table"
          data-density={density}
          data-sticky={stickyHeader ? "true" : "false"}
          aria-busy={isLoading}
        >
          <caption className="sr-only">{caption}</caption>

          <thead>
            <tr>
              {columns.map((column) => (
                <th
                  key={column.key}
                  scope="col"
                  style={column.width !== undefined ? { width: column.width } : undefined}
                  data-align={column.align}
                >
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {isLoading
              ? Array.from({ length: SKELETON_ROWS }, (_, rowIndex) => (
                  <tr key={`skeleton-${rowIndex}`}>
                    {columns.map((column, cellIndex) => (
                      <td key={column.key} data-label={column.header}>
                        <Skeleton
                          width={SKELETON_WIDTHS[cellIndex % SKELETON_WIDTHS.length]}
                          height={16}
                          shape="text"
                        />
                      </td>
                    ))}
                  </tr>
                ))
              : null}

            {isEmpty ? (
              <tr className="ui-table__empty">
                <td colSpan={columns.length}>
                  {emptyState ?? (
                    <EmptyState
                      variant="no-data"
                      title="아직 표시할 항목이 없습니다"
                      size="sm"
                    />
                  )}
                </td>
              </tr>
            ) : null}

            {!isLoading && !isEmpty
              ? rows.map((row) => {
                  const href = rowHref?.(row);
                  return (
                    <tr key={rowKey(row)} data-linked={href !== undefined ? "true" : undefined}>
                      {columns.map((column, cellIndex) => (
                        <td
                          key={column.key}
                          data-label={column.header}
                          data-align={column.align}
                          data-numeric={column.numeric ? "true" : undefined}
                        >
                          {cellIndex === 0 && href !== undefined ? (
                            <Link className="ui-table__rowlink" href={href}>
                              {row[column.key]}
                            </Link>
                          ) : (
                            row[column.key]
                          )}
                        </td>
                      ))}
                    </tr>
                  );
                })
              : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
