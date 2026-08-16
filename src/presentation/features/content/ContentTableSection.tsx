import type { CSSProperties } from "react";

import type { ContentListDto, ListFilter } from "@/application";
import { getContentList } from "@/application";
import { createDashboardDeps } from "@/composition";
import { DataTable } from "@/presentation/components/DataTable";
import { EmptyState } from "@/presentation/components/EmptyState";
import {
  CONTENT_COLUMNS,
  contentRowKey,
  toContentRows,
} from "@/presentation/features/content/columns";
import { ContentErrorRegion } from "@/presentation/features/content/ContentErrorRegion";

/** result-count region 의 타이포·색. 값은 전부 토큰에서 온다 */
const COUNT_STYLE: CSSProperties = {
  fontSize: "var(--font-size-body-sm)",
  color: "var(--color-text-secondary)",
};

const SECTION_STYLE: CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: "var(--space-3)",
};

/**
 * 결과 건수 한 줄. 필터 변경 뒤 건수를 `aria-live="polite"` 로 읽는다
 * (`.curvez/design/screens/content.md` a11y:announce).
 */
function ResultCount({ count, filterApplied }: { count: number; filterApplied: boolean }) {
  return (
    <p style={COUNT_STYLE} aria-live="polite">
      {filterApplied ? `필터 적용 · 총 ${count}건` : `총 ${count}건`}
    </p>
  );
}

/** 표 영역의 로딩 fallback (AC-007). 필터 바는 이 경계 밖이라 그대로 남는다 */
export function ContentTableSkeleton() {
  return (
    <div style={SECTION_STYLE}>
      <p style={COUNT_STYLE}>&nbsp;</p>
      <DataTable
        columns={CONTENT_COLUMNS}
        rows={[]}
        rowKey={contentRowKey}
        caption="콘텐츠 목록"
        state="loading"
      />
    </div>
  );
}

/**
 * 콘텐츠 표 영역. **이 컴포넌트만** 데이터를 가져온다.
 *
 * 조회 실패는 여기서 잡아 표 영역만 `ErrorPanel` 로 치환한다 (AC-008) —
 * 라우트의 `error.tsx` 는 최후의 그물이고, 그것만으로는 필터 바가 함께 사라진다.
 *
 * 빈 상태 두 종은 `totalBeforeFilter` 로 가른다 (AC-006).
 */
export async function ContentTableSection({ filter }: { filter: ListFilter }) {
  const dto = await loadContentList(filter);
  if (dto === null) return <ContentErrorRegion />;
  return <ContentTable dto={dto} />;
}

/**
 * 조회 실패를 `null` 로 바꾼다.
 *
 * **JSX 를 try/catch 안에서 만들지 않는다** — React 는 JSX 를 만드는 시점에 렌더하지 않으므로
 * 자식의 렌더 오류는 어차피 잡히지 않고, `react-hooks/error-boundaries` 가 이를 오류로 막는다.
 * 잡는 대상은 **이 await 하나**로 좁힌다.
 */
async function loadContentList(filter: ListFilter): Promise<ContentListDto | null> {
  try {
    return await getContentList(createDashboardDeps(), filter);
  } catch {
    return null;
  }
}

function ContentTable({ dto }: { dto: ContentListDto }) {
  const isEmpty = dto.items.length === 0;
  const noData = isEmpty && dto.totalBeforeFilter === 0;

  const emptyState = noData ? (
    <EmptyState
      variant="no-data"
      title="등록된 콘텐츠가 없습니다"
      description="콘텐츠가 추가되면 여기에 표시됩니다."
      size="sm"
    />
  ) : (
    <EmptyState
      variant="no-result"
      title="조건에 맞는 콘텐츠가 없습니다"
      description="필터를 바꾸거나 초기화해 보세요."
      action={{ label: "필터 초기화", href: "/content" }}
      size="sm"
    />
  );

  return (
    <div style={SECTION_STYLE}>
      <ResultCount count={dto.items.length} filterApplied={dto.filterApplied} />
      <DataTable
        columns={CONTENT_COLUMNS}
        rows={toContentRows(dto.items, dto.apps)}
        rowKey={contentRowKey}
        caption="콘텐츠 목록"
        emptyState={emptyState}
      />
    </div>
  );
}
