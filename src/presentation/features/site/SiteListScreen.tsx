import { Suspense } from "react";
import type { CSSProperties } from "react";

import type { SiteListDto } from "@/application";
import { getSiteList } from "@/application";
import { createDashboardDeps } from "@/composition";
import { Card } from "@/presentation/components/Card";
import { EmptyState } from "@/presentation/components/EmptyState";
import { ErrorPanel } from "@/presentation/components/ErrorPanel";
import { Skeleton } from "@/presentation/components/Skeleton";
import { requireSession } from "@/presentation/features/auth/require-session";
import { createSiteAction } from "@/presentation/features/site/actions";
import { SiteRow } from "@/presentation/features/site/SiteRow";
import { SlugForm } from "@/presentation/features/site/SlugForm";

/** 화면의 세로 리듬. 값은 토큰에서만 온다 */
/** 삭제 경고. 위험을 색 하나로만 말하지 않도록 문장 자체가 결과를 적는다 */
const WARNING_STYLE: CSSProperties = {
  margin: 0,
  fontSize: "var(--font-size-body-sm)",
  color: "var(--color-status-danger)",
};

const PAGE_STYLE: CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: "var(--space-6)",
};

/**
 * `/sites` 화면 — 관리 대상 **사이트**를 추가·삭제한다.
 *
 * 한 사이트의 메뉴 구성은 `/sites/<slug>` 로, 메뉴별 콘텐츠는
 * `/sites/<slug>/<menu>` 로 넘어간다. 세 층을 한 화면에 넣으면
 * 사이트가 늘어날수록 무엇을 고치는 중인지 알 수 없게 된다.
 *
 * `AppShell`·`TopBar` 는 `RouteShell` 이 이미 배선했으므로 여기서 다시 감싸지 않는다.
 */
export async function SiteListScreen() {
  // 화면 진입 가드. 보안 경계는 유스케이스의 requireAdmin 이고 이건 리다이렉트용이다
  await requireSession();

  return (
    <div style={PAGE_STYLE}>
      <Card
        title="사이트 추가"
        description="사이트마다 메뉴와 콘텐츠를 따로 관리합니다."
      >
        <SlugForm
          action={createSiteAction}
          idPrefix="site"
          nameLabel="사이트 이름"
          namePlaceholder="예: 디자인 시스템"
          slugPlaceholder="design-system"
          submitLabel="사이트 추가"
          hint="주소는 소문자·숫자·하이픈만 쓸 수 있고 관리 경로가 됩니다 (예: /sites/design-system). 비워 두면 이름에서 만듭니다."
        />
      </Card>

      <Suspense fallback={<SiteTableSkeleton />}>
        <SiteSection />
      </Suspense>
    </div>
  );
}

export function SiteTableSkeleton() {
  return (
    <Card title="사이트">
      <Skeleton height={56} />
      <Skeleton height={56} />
    </Card>
  );
}

/** **이 컴포넌트만** 데이터를 가져온다. 조회 실패는 이 영역만 에러 패널로 치환한다 */
async function SiteSection() {
  const dto = await loadSiteList();
  if (dto === null) {
    return (
      <ErrorPanel
        variant="region"
        title="사이트를 불러오지 못했습니다"
        description="잠시 후 다시 시도해 주세요."
      />
    );
  }
  return <SiteTable dto={dto} />;
}

/**
 * 조회 실패를 `null` 로 바꾼다.
 *
 * **JSX 를 try/catch 안에서 만들지 않는다** — 잡는 대상은 이 await 하나로 좁힌다
 * (`features/content/ContentTableSection` 과 같은 규약).
 */
async function loadSiteList(): Promise<SiteListDto | null> {
  try {
    return await getSiteList(createDashboardDeps());
  } catch {
    return null;
  }
}

/** 사이트 목록. 표가 아니라 카드 행이다 (`SiteRow` 주석 참조) */
function SiteTable({ dto }: { dto: SiteListDto }) {
  return (
    <Card title="사이트" description={`총 ${dto.sites.length}개`}>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "var(--space-3)",
        }}
      >
        {/* 되돌릴 수 없는 동작이라 목록 위에 한 번 못박는다 */}
        <p style={WARNING_STYLE}>
          사이트 삭제시 하위 모든 메뉴와 컨텐츠도 삭제됩니다.
        </p>

        {dto.sites.length === 0 ? (
          <EmptyState
            variant="no-data"
            title="사이트가 없습니다"
            description="위의 '사이트 추가' 로 첫 사이트를 만드세요."
            size="sm"
          />
        ) : (
          <ul
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "var(--space-3)",
              listStyle: "none",
              margin: 0,
              padding: 0,
            }}
          >
            {dto.sites.map((entry) => (
              <SiteRow
                key={entry.site.id}
                id={entry.site.id}
                slug={entry.site.slug}
                name={entry.site.name}
                menuCount={entry.menuCount}
                entryCount={entry.entryCount}
              />
            ))}
          </ul>
        )}
      </div>
    </Card>
  );
}
