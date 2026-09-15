import { notFound } from "next/navigation";
import type { CSSProperties } from "react";

import type { MenuEntriesDto } from "@/application";
import { getMenuEntries } from "@/application";
import { createDashboardDeps } from "@/composition";
import type { ContentEntry } from "@/domain/site/entry";
import { ENTRY_SECTION_LABEL } from "@/domain/site/entry";
import { Card } from "@/presentation/components/Card";
import { EmptyState } from "@/presentation/components/EmptyState";
import { RelativeTime } from "@/presentation/components/RelativeTime";
import { StatusBadge } from "@/presentation/components/StatusBadge";
import { requireSession } from "@/presentation/features/auth/require-session";
import { deleteEntryAction } from "@/presentation/features/site/actions";
import { DeleteForm } from "@/presentation/features/site/DeleteForm";
import { EntryForm } from "@/presentation/features/site/EntryForm";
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

const SUMMARY_STYLE: CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: "var(--space-3)",
  padding: "var(--space-3) var(--space-4)",
  cursor: "pointer",
};

const TITLE_STYLE: CSSProperties = {
  flex: "1 1 auto",
  minWidth: 0,
  fontSize: "var(--font-size-body)",
  fontWeight: "var(--font-weight-medium)",
  color: "var(--color-text-primary)",
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
};

const TITLE_COLUMN_STYLE: CSSProperties = {
  display: "flex",
  flex: "1 1 auto",
  minWidth: 0,
  flexDirection: "column",
  gap: "var(--space-1)",
};

/** 섹션 배지. 사이트의 `TOOLS` 제목과 같은 값이라 대문자로 둔다 */
const SECTION_STYLE: CSSProperties = {
  padding: "1px 6px",
  borderRadius: 4,
  border: "1px solid var(--color-border-strong)",
  fontSize: "var(--font-size-caption)",
  letterSpacing: "0.04em",
  textTransform: "uppercase",
  color: "var(--color-text-secondary)",
};

const TAG_STYLE: CSSProperties = {
  padding: "1px 6px",
  borderRadius: 4,
  backgroundColor: "var(--color-bg-subtle)",
  fontSize: "var(--font-size-caption)",
  color: "var(--color-text-secondary)",
};

/** 잠김 안내. 무엇을 하면 풀리는지까지 적는다 */
const LOCKED_STYLE: CSSProperties = {
  margin: 0,
  fontSize: "var(--font-size-body-sm)",
  color: "var(--color-text-secondary)",
  lineHeight: 1.6,
};

const META_STYLE: CSSProperties = {
  fontSize: "var(--font-size-caption)",
  color: "var(--color-text-muted)",
};

const BODY_STYLE: CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: "var(--space-4)",
  padding: "0 var(--space-4) var(--space-4)",
  borderTop: "1px solid var(--color-divider)",
  paddingTop: "var(--space-4)",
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
      ) : (
        <Card
          title="새 콘텐츠"
          description={`${dto.site.name} · '${dto.menu.label}' 메뉴에 추가합니다.`}
        >
          <EntryForm
            siteSlug={dto.site.slug}
            menuSlug={dto.menu.slug}
            canUploadThumbnail={dto.canUploadThumbnail}
          />
        </Card>
      )}

      <Card
        title="콘텐츠"
        description={`총 ${dto.entries.length}건 · 공개 ${countPublished(dto)}건`}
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

/**
 * 항목의 메타 줄 — `2026-09 · 실험` 과 태그 배지.
 *
 * 값이 없는 조각은 **그리지 않는다.** 빈 자리에 `-` 나 '미지정' 을 채우면
 * 목록이 정보가 아니라 자리표시자로 가득 찬다.
 */
function EntryMeta({ entry }: { entry: ContentEntry }) {
  const section =
    entry.section === null ? null : ENTRY_SECTION_LABEL[entry.section];
  // 섹션은 사이트에서 제목으로 나뉘는 묶음이라 앞에 두고, 나머지는 한 줄로 잇는다
  const head = [entry.publishedOn, entry.category].filter(
    (part): part is string => part !== null,
  );

  if (section === null && head.length === 0 && entry.tags.length === 0) {
    return null;
  }

  return (
    <span
      style={{
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        gap: "var(--space-2)",
        fontSize: "var(--font-size-caption)",
        color: "var(--color-text-muted)",
      }}
    >
      {section !== null ? (
        <span style={SECTION_STYLE}>{section}</span>
      ) : null}
      {head.length > 0 ? <span>{head.join(" · ")}</span> : null}
      {entry.tags.map((tag) => (
        <span key={tag} style={TAG_STYLE}>
          {tag}
        </span>
      ))}
    </span>
  );
}

function countPublished(dto: MenuEntriesDto): number {
  return dto.entries.filter((entry) => entry.status === "published").length;
}

function EntryRow({
  entry,
  siteSlug,
  menuSlug,
  canUploadThumbnail,
}: {
  entry: ContentEntry;
  siteSlug: string;
  menuSlug: string;
  canUploadThumbnail: boolean;
}) {
  return (
    <details>
      <summary style={SUMMARY_STYLE}>
        <span style={TITLE_COLUMN_STYLE}>
          <span style={TITLE_STYLE}>{entry.title}</span>
          {/* 사이트 목록에 실리는 메타 줄과 같은 모양이다 — `2026-09 · 실험` */}
          <EntryMeta entry={entry} />
        </span>
        <StatusBadge
          variant={entry.status === "published" ? "active" : "draft"}
          label={entry.status === "published" ? "공개" : "초안"}
          size="sm"
        />
        <span style={META_STYLE}>
          수정 <RelativeTime at={entry.updatedAt} />
        </span>
      </summary>

      <div style={BODY_STYLE}>
        {/* key 에 updatedAt 을 넣어 **저장할 때마다 폼을 다시 마운트한다.**
            uncontrolled 폼의 defaultValue 는 첫 마운트에만 적용되므로,
            id 만 key 로 쓰면 저장 뒤에도 입력칸이 이전 값을 들고 있다 —
            특히 상태 select 가 실제 저장값과 어긋나 다음 저장에서 되돌아간다 */}
        <EntryForm
          key={`${entry.id}:${entry.updatedAt}`}
          siteSlug={siteSlug}
          menuSlug={menuSlug}
          entry={entry}
          canUploadThumbnail={canUploadThumbnail}
        />
        <DeleteForm
          action={deleteEntryAction}
          id={entry.id}
          siteSlug={siteSlug}
          menuSlug={menuSlug}
          label="콘텐츠 삭제"
          confirmTitle={`'${entry.title}' 을(를) 삭제합니다`}
          confirmDetail={
            entry.thumbnail === null
              ? `${menuSlug}/${entry.slug}.mdx 파일이 사라집니다.`
              : `${menuSlug}/${entry.slug}.mdx 파일과 등록된 썸네일이 함께 사라집니다.`
          }
        />
      </div>
    </details>
  );
}
