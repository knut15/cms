import { notFound } from "next/navigation";
import type { CSSProperties } from "react";

import type { SiteNavigationDto } from "@/application";
import { getSiteNavigation } from "@/application";
import { createDashboardDeps } from "@/composition";
import Link from "next/link";

import { Card } from "@/presentation/components/Card";
import { EmptyState } from "@/presentation/components/EmptyState";
import { requireSession } from "@/presentation/features/auth/require-session";
import { createNavigationAction } from "@/presentation/features/site/actions";
import { MenuRow } from "@/presentation/features/site/MenuRow";
import { PRIMARY_BUTTON } from "@/presentation/features/site/form-styles";
import { SlugForm } from "@/presentation/features/site/SlugForm";

/** 삭제 경고. 위험을 색 하나로만 말하지 않도록 문장 자체가 결과를 적는다 */
/**
 * 포인트 색 버튼을 링크에 쓴다.
 *
 * `PRIMARY_BUTTON` 은 `<button>` 용이라 `display` 가 없다 — `<a>` 에 그대로 주면
 * inline 이라 높이가 먹지 않는다. 색·모서리는 그대로 두고 배치만 더한다.
 */
const PRIMARY_LINK: CSSProperties = {
  ...PRIMARY_BUTTON,
  display: "inline-flex",
  alignItems: "center",
  textDecoration: "none",
};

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
 * `/sites/[site]` 화면 — 한 사이트의 **메뉴**를 추가·삭제한다.
 *
 * 데이터 조회를 `Suspense` 로 나누지 않는다 — 사이트를 찾지 못하면 추가 폼의 대상조차
 * 정해지지 않아 부분 렌더에 의미가 없다.
 */
export async function SiteNavigationScreen({ siteSlug }: { siteSlug: string }) {
  await requireSession();

  const dto = await getSiteNavigation(createDashboardDeps(), siteSlug);
  // 주소를 잘못 친 것은 오류가 아니다. not-found 로 보낸다
  if (dto === null) {
    notFound();
  }

  return (
    <div style={PAGE_STYLE}>
      <Card
        title="메뉴 추가"
        description={`'${dto.site.name}' 사이트의 상단 메뉴와 이 관리 화면에 함께 나타납니다.`}
      >
        <SlugForm
          action={createNavigationAction}
          siteSlug={dto.site.slug}
          idPrefix={`nav-${dto.site.slug}`}
          nameLabel="메뉴 이름"
          namePlaceholder="예: Archive"
          slugPlaceholder="archive"
          submitLabel="메뉴 추가"
          hint="주소는 소문자·숫자·하이픈만 쓸 수 있고 사이트 경로가 됩니다. 비워 두면 이름에서 만듭니다."
        />
      </Card>

      <Card
        title="메뉴 관리"
        description={`총 ${dto.menus.length}개 · 위아래 화살표로 순서를 바꿉니다`}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "var(--space-3)",
          }}
        >
          {/* 되돌릴 수 없는 동작이라 목록 위에 한 번 못박는다. 행마다 반복하면
              같은 말이 다섯 번 나와 아무도 읽지 않는다 */}
          <p style={WARNING_STYLE}>
            메뉴 삭제시 하위 모든 컨텐츠도 삭제됩니다.
          </p>

          <MenuList dto={dto} />
        </div>
      </Card>

      {dto.hasPresets ? (
        <Card
          title="프리셋"
          description="사진 프리셋과 소개 글은 글 목록이 아니라 전용 화면에서 고칩니다"
        >
          {/* 이 카드에 하나뿐인 동작이라 가운데 두고 포인트 색을 준다 */}
          <div
            style={{
              display: "flex",
              justifyContent: "center",
              padding: "var(--space-4)",
            }}
          >
            <Link
              href={`/sites/${dto.site.slug}/presets`}
              style={PRIMARY_LINK}
            >
              프리셋 편집
            </Link>
          </div>
        </Card>
      ) : null}
    </div>
  );
}

/**
 * 메뉴 목록.
 *
 * 순서를 바꾸고 이름을 고치고 지우는 일이 한 줄 안에서 일어난다 — 표로 두면
 * 칸마다 폼이 들어가 정렬이 무너진다 (`MenuRow` 주석 참조).
 */
function MenuList({ dto }: { dto: SiteNavigationDto }) {
  if (dto.menus.length === 0) {
    return (
      <EmptyState
        variant="no-data"
        title="메뉴가 없습니다"
        description="위의 '메뉴 추가' 로 첫 메뉴를 만드세요."
        size="sm"
      />
    );
  }

  return (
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
      {dto.menus.map((menu, index) => (
        <MenuRow
          key={menu.item.id}
          siteSlug={dto.site.slug}
          id={menu.item.id}
          slug={menu.item.slug}
          label={menu.item.label}
          hidden={menu.item.hidden}
          locked={menu.item.locked}
          entryCount={menu.entryCount}
          publishedCount={menu.publishedCount}
          first={index === 0}
          last={index === dto.menus.length - 1}
        />
      ))}
    </ul>
  );
}
