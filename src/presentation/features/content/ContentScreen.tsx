import { requireSession } from "@/presentation/features/auth/require-session";
import { Suspense } from "react";
import type { CSSProperties } from "react";

import { CONTENT_STATUSES } from "@/domain/content/content-item";
import {
  ContentFilterSection,
  ContentFilterSkeleton,
} from "@/presentation/features/content/ContentFilterSection";
import {
  ContentTableSection,
  ContentTableSkeleton,
} from "@/presentation/features/content/ContentTableSection";
import type { RawSearchParams } from "@/presentation/view-model/search-params";
import { parseListFilter } from "@/presentation/view-model/search-params";

/** content region 의 세로 리듬. 값은 토큰에서만 온다 */
const PAGE_STYLE: CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: "var(--space-6)",
};

/**
 * `/content` 화면 (AC-005, AC-006, AC-007, AC-008).
 *
 * **영역 단위 `<Suspense>` 를 쓴다.** 필터 바와 표는 서로 다른 경계에 있어
 * 필터를 바꾸면 표만 스켈레톤이 되고 필터 바는 조작 가능한 상태로 남는다.
 * 표 경계의 `key` 에 필터 값을 넣어, 필터가 바뀌면 fallback 이 다시 뜨게 한다.
 *
 * `AppShell`·`TopBar` 는 `RouteShell` 이 이미 배선했으므로 여기서 다시 감싸지 않는다.
 */
export async function ContentScreen({ searchParams }: { searchParams: RawSearchParams }) {
  // 화면 진입 가드. 보안 경계는 유스케이스의 requireAdmin 이고 이건 리다이렉트용이다
  await requireSession();

  const filter = parseListFilter(searchParams, CONTENT_STATUSES);
  const boundaryKey = `${filter.appIds.join(",")}|${filter.statuses.join(",")}`;

  return (
    <div style={PAGE_STYLE}>
      <Suspense fallback={<ContentFilterSkeleton />}>
        <ContentFilterSection />
      </Suspense>

      <Suspense key={boundaryKey} fallback={<ContentTableSkeleton />}>
        <ContentTableSection filter={filter} />
      </Suspense>
    </div>
  );
}
