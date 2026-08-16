import { Suspense } from "react";
import type { CSSProperties } from "react";

import { USER_STATUSES } from "@/domain/user/user";
import {
  UserFilterSection,
  UserFilterSkeleton,
} from "@/presentation/features/users/UserFilterSection";
import {
  UserTableSection,
  UserTableSkeleton,
} from "@/presentation/features/users/UserTableSection";
import type { RawSearchParams } from "@/presentation/view-model/search-params";
import { parseListFilter } from "@/presentation/view-model/search-params";

const PAGE_STYLE: CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: "var(--space-6)",
};

/**
 * `/users` 화면 (AC-005, AC-006, AC-007, AC-008).
 * 구조는 `/content` 와 의도적으로 같다 (`.curvez/design/screens/users.md` content region).
 */
export function UsersScreen({ searchParams }: { searchParams: RawSearchParams }) {
  const filter = parseListFilter(searchParams, USER_STATUSES);
  const boundaryKey = `${filter.appIds.join(",")}|${filter.statuses.join(",")}`;

  return (
    <div style={PAGE_STYLE}>
      <Suspense fallback={<UserFilterSkeleton />}>
        <UserFilterSection />
      </Suspense>

      <Suspense key={boundaryKey} fallback={<UserTableSkeleton />}>
        <UserTableSection filter={filter} />
      </Suspense>
    </div>
  );
}
