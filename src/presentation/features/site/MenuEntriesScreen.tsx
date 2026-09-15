import { notFound } from "next/navigation";
import type { CSSProperties } from "react";

import type { MenuEntriesDto } from "@/application";
import { getMenuEntries } from "@/application";
import { createDashboardDeps } from "@/composition";
import { Card } from "@/presentation/components/Card";
import { EmptyState } from "@/presentation/components/EmptyState";
import { requireSession } from "@/presentation/features/auth/require-session";
import { EntryRow } from "@/presentation/features/site/EntryRow";
import { NewEntryButton } from "@/presentation/features/site/NewEntryButton";
import type { SectionFilter } from "@/presentation/features/site/SectionTabs";
import {
  SectionTabs,
  matchesSection,
  parseSectionFilter,
} from "@/presentation/features/site/SectionTabs";

const PAGE_STYLE: CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: "var(--space-6)",
};

const LIST_STYLE: CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: "var(--space-3)",
  listStyle: "none",
  margin: 0,
  padding: 0,
};

const ITEM_STYLE: CSSProperties = {
  border: "1px solid var(--color-border-subtle)",
  borderRadius: "var(--radius-md)",
  background: "var(--color-bg-surface)",
};

/** 잠김 안내. 무엇을 하면 풀리는지까지 적는다 */
const LOCKED_STYLE: CSSProperties = {
  margin: 0,
  fontSize: "var(--font-size-body-sm)",
  color: "var(--color-text-secondary)",
  lineHeight: 1.6,
};

/**
 * `/sites/[site]/[menu]` 화면 — 한 메뉴의 **콘텐츠**를 추가·수정·삭제한다.
 *
 * 항목은 `<details>` 로 접어 둔다. 목록과 편집기를 다른 화면으로 나누지 않은 이유는
 * 항목 수가 적고, 고치는 동안 앞뒤 항목이 보이는 편이 낫기 때문이다.
 * 펼친 상태는 브라우저가 관리하므로 상태 관리 코드가 필요 없다.
 */
export async function MenuEntriesScreen({
  siteSlug,
  menuSlug,
  section,
}: {
  siteSlug: string;
  menuSlug: string;
  /** `?section=` 원문. 모르는 값은 "전체" 로 떨어진다 */
  section?: string;
}) {
  await requireSession();

  const dto = await getMenuEntries(createDashboardDeps(), siteSlug, menuSlug);
  if (dto === null) {
    notFound();
  }

  const filter: SectionFilter = parseSectionFilter(section);
  const visible = dto.entries.filter((entry) => matchesSection(entry, filter));

  /*
   * 편집 잠금은 **`locked` 하나가 정한다.** 사이트에서 감췄는지(`hidden`)와는 무관하다 —
   * 감춰 두고 다듬는 것이 흔한 순서다.
   *
   * 버튼만 막고 이 화면을 열어 두면 주소로 들어와 고칠 수 있으므로 여기서도 막는다.
   */
  const locked = dto.menu.locked;

  return (
    <div style={PAGE_STYLE}>
      {locked ? (
        <Card
          title="잠긴 메뉴"
          description={`'${dto.menu.label}' 은(는) 편집이 잠겨 있습니다.`}
        >
          <p style={LOCKED_STYLE}>
            메뉴 관리 화면에서 <strong>잠금 해제</strong>를 누르면 다시 편집할 수
            있습니다. 글은 그대로 남아 있습니다.
          </p>
        </Card>
      ) : null}

      {/*
        추가 버튼을 목록 카드의 머리에 둔다. 전에는 폼이 목록 위에 펼쳐져 있어
        화면의 절반을 빈 입력칸이 차지했다 — 이 화면에서 더 자주 하는 일은
        있는 글을 고치는 쪽이다.
      */}
      <Card
        title="콘텐츠"
        description={`총 ${dto.entries.length}건 · 공개 ${countPublished(dto)}건`}
        action={
          locked ? undefined : (
            <NewEntryButton
              siteSlug={dto.site.slug}
              menuSlug={dto.menu.slug}
              menuLabel={dto.menu.label}
              siteName={dto.site.name}
              canUploadThumbnail={dto.canUploadThumbnail}
            />
          )
        }
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "var(--space-4)",
          }}
        >
          <SectionTabs
            entries={dto.entries}
            active={filter}
            basePath={`/sites/${dto.site.slug}/${dto.menu.slug}`}
          />

          {/*
            빈 상태를 두 가지로 나눈다 — 글이 아예 없는 것과 이 탭에만 없는 것은
            다음에 할 일이 다르다. 전자는 글을 써야 하고 후자는 탭을 옮기면 된다.
          */}
          {dto.entries.length === 0 ? (
            <EmptyState
              variant="no-data"
              title="콘텐츠가 없습니다"
              description="위의 '새 콘텐츠' 로 첫 항목을 추가하세요."
              size="sm"
            />
          ) : visible.length === 0 ? (
            <EmptyState
              variant="no-result"
              title="이 섹션에는 콘텐츠가 없습니다"
              description="다른 탭을 보거나, 항목의 섹션을 바꿔 보세요."
              action={{
                label: "전체 보기",
                href: `/sites/${dto.site.slug}/${dto.menu.slug}`,
              }}
              size="sm"
            />
          ) : (
            <ul style={LIST_STYLE}>
              {visible.map((entry) => (
                <li key={entry.id} style={ITEM_STYLE}>
                  <EntryRow
                    entry={entry}
                    siteSlug={dto.site.slug}
                    menuSlug={dto.menu.slug}
                    canUploadThumbnail={dto.canUploadThumbnail}
                  />
                </li>
              ))}
            </ul>
          )}
        </div>
      </Card>
    </div>
  );
}

function countPublished(dto: MenuEntriesDto): number {
  return dto.entries.filter((entry) => entry.status === "published").length;
}
