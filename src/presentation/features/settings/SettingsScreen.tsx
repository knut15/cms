import { requireSession } from "@/presentation/features/auth/require-session";
import { Suspense } from "react";
import type { CSSProperties } from "react";

import { Card } from "@/presentation/components/Card";
import { ThemeToggle } from "@/presentation/components/ThemeToggle";
import {
  DataSourceSection,
  DataSourceSkeleton,
} from "@/presentation/features/settings/DataSourceSection";
import {
  AuthSection,
  AuthSkeleton,
} from "@/presentation/features/settings/AuthSection";
import {
  SettingsAppsSection,
  SettingsAppsSkeleton,
} from "@/presentation/features/settings/SettingsAppsSection";
import {
  CmsMenuSection,
  CmsMenuSkeleton,
} from "@/presentation/features/settings/CmsMenuSection";
import {
  ContentSourceSection,
  ContentSourceSkeleton,
} from "@/presentation/features/settings/ContentSourceSection";
import {
  AdminSection,
  AdminSkeleton,
} from "@/presentation/features/settings/AdminSection";

/**
 * `## responsive` — <1024 는 카드 1열, >=1024 는 data-source:theme 를 7:5 로 나눈다.
 * Tailwind 의 `md:` 는 `globals.css` 의 `@theme inline` 에서 1024px 로 맞춰져 있다.
 */
const GRID_CLASS = "grid grid-cols-1 gap-6 md:grid-cols-12";

const SCHEMA_LIST_STYLE: CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: "var(--space-2)",
  fontSize: "var(--font-size-body-sm)",
  color: "var(--color-text-secondary)",
  paddingInlineStart: "var(--space-4)",
  listStyle: "disc",
};

/**
 * `/settings` 화면 (AC-012).
 *
 * theme·schema 는 조회가 필요 없어 즉시 렌더한다. data-source 와 apps 만
 * **각자의 `<Suspense>` 경계**를 가져 서로 독립적으로 스트리밍된다 (AC-007) —
 * apps 조회가 실패해도 data-source 는 남는다 (AC-008).
 */
export async function SettingsScreen() {
  // 화면 진입 가드. 보안 경계는 유스케이스의 requireAdmin 이고 이건 리다이렉트용이다
  await requireSession();

  return (
    <div className={GRID_CLASS}>
      <Suspense fallback={<DataSourceSkeleton className="md:col-span-7" />}>
        <DataSourceSection className="md:col-span-7" />
      </Suspense>

      <Card title="테마" className="md:col-span-5">
        <ThemeToggle variant="segmented" />
      </Card>

      <Suspense fallback={<ContentSourceSkeleton className="md:col-span-12" />}>
        <ContentSourceSection className="md:col-span-12" />
      </Suspense>

      <Suspense fallback={<CmsMenuSkeleton className="md:col-span-12" />}>
        <CmsMenuSection className="md:col-span-12" />
      </Suspense>

      <Suspense fallback={<AuthSkeleton className="md:col-span-12" />}>
        <AuthSection className="md:col-span-12" />
      </Suspense>

      <Suspense fallback={<AdminSkeleton className="md:col-span-12" />}>
        <AdminSection className="md:col-span-12" />
      </Suspense>

      <Suspense fallback={<SettingsAppsSkeleton className="md:col-span-12" />}>
        <SettingsAppsSection className="md:col-span-12" />
      </Suspense>

      <Card title="스키마 상태" className="md:col-span-12">
        <ul style={SCHEMA_LIST_STYLE}>
          <li>
            테이블 스키마는 미확정입니다. 후보 스키마는 마이그레이션 파일로만 보관 중입니다.
          </li>
          <li>지표 정의(활성 사용자 기준, 오류율 분모)는 미결정입니다.</li>
        </ul>
      </Card>
    </div>
  );
}
