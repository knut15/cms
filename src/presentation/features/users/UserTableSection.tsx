import type { CSSProperties } from "react";

import type { ListFilter, UserListDto } from "@/application";
import { getUserList } from "@/application";
import { createDashboardDeps } from "@/composition";
import { DataTable } from "@/presentation/components/DataTable";
import { EmptyState } from "@/presentation/components/EmptyState";
import { toUserRows, USER_COLUMNS, userRowKey } from "@/presentation/features/users/columns";
import { UserErrorRegion } from "@/presentation/features/users/UserErrorRegion";

const COUNT_STYLE: CSSProperties = {
  fontSize: "var(--font-size-body-sm)",
  color: "var(--color-text-secondary)",
};

const SECTION_STYLE: CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: "var(--space-3)",
};

/** 필터 변경 뒤 건수를 `aria-live="polite"` 로 읽는다 (users.md a11y:announce) */
function ResultCount({ count, filterApplied }: { count: number; filterApplied: boolean }) {
  return (
    <p style={COUNT_STYLE} aria-live="polite">
      {filterApplied ? `필터 적용 · 총 ${count}건` : `총 ${count}건`}
    </p>
  );
}

/** 표 영역의 로딩 fallback (AC-007). 필터 바는 이 경계 밖이라 남는다 */
export function UserTableSkeleton() {
  return (
    <div style={SECTION_STYLE}>
      <p style={COUNT_STYLE}>&nbsp;</p>
      <DataTable
        columns={USER_COLUMNS}
        rows={[]}
        rowKey={userRowKey}
        caption="사용자 목록"
        state="loading"
      />
    </div>
  );
}

/**
 * 사용자 표 영역. 이 컴포넌트만 데이터를 가져온다.
 * 조회 실패는 여기서 잡아 표 영역만 치환한다 (AC-008).
 */
export async function UserTableSection({ filter }: { filter: ListFilter }) {
  const dto = await loadUserList(filter);
  if (dto === null) return <UserErrorRegion />;
  return <UserTable dto={dto} />;
}

/** 조회 실패를 `null` 로 바꾼다. JSX 를 try/catch 안에서 만들지 않는다 */
async function loadUserList(filter: ListFilter): Promise<UserListDto | null> {
  try {
    return await getUserList(createDashboardDeps(), filter);
  } catch {
    return null;
  }
}

function UserTable({ dto }: { dto: UserListDto }) {
  const isEmpty = dto.items.length === 0;
  const noData = isEmpty && dto.totalBeforeFilter === 0;

  const emptyState = noData ? (
    <EmptyState
      variant="no-data"
      title="등록된 사용자가 없습니다"
      description="앱에서 사용자가 생기면 여기에 표시됩니다."
      size="sm"
    />
  ) : (
    <EmptyState
      variant="no-result"
      title="조건에 맞는 사용자가 없습니다"
      description="필터를 바꾸거나 초기화해 보세요."
      action={{ label: "필터 초기화", href: "/users" }}
      size="sm"
    />
  );

  return (
    <div style={SECTION_STYLE}>
      <ResultCount count={dto.items.length} filterApplied={dto.filterApplied} />
      <DataTable
        columns={USER_COLUMNS}
        rows={toUserRows(dto.items, dto.apps)}
        rowKey={userRowKey}
        caption="사용자 목록"
        emptyState={emptyState}
      />
    </div>
  );
}
