import Link from "next/link";
import type { CSSProperties } from "react";

import type { ContentEntry, EntrySection } from "@/domain/site/entry";
import { ENTRY_SECTIONS, ENTRY_SECTION_LABEL } from "@/domain/site/entry";

/**
 * 섹션 탭.
 *
 * **상태를 URL 에 둔다** (`?section=tool`). 클라이언트 state 로 두면 새로고침에
 * 사라지고 링크로 공유할 수 없다 — 다른 목록 화면(`/content`·`/users`)도 같은 규약이다.
 *
 * 그래서 이 컴포넌트는 클라이언트 컴포넌트가 아니다. 링크 몇 개가 전부다.
 */

/** 탭 하나가 가리키는 값. `null` 은 "전체", `""` 는 섹션을 고르지 않은 항목 */
export type SectionFilter = EntrySection | "none" | null;

/** 바깥에서 온 검색 파라미터를 좁힌다. 모르는 값은 "전체" 로 떨어뜨린다 */
export function parseSectionFilter(raw: string | undefined): SectionFilter {
  if (raw === undefined || raw === "" || raw === "all") return null;
  if (raw === "none") return "none";
  return ENTRY_SECTIONS.find((section) => section === raw) ?? null;
}

/** 이 항목이 선택된 탭에 속하는가 */
export function matchesSection(
  entry: ContentEntry,
  filter: SectionFilter,
): boolean {
  if (filter === null) return true;
  if (filter === "none") return entry.section === null;
  return entry.section === filter;
}

const LIST_STYLE: CSSProperties = {
  display: "flex",
  flexWrap: "wrap",
  gap: "var(--space-1)",
  padding: 2,
  borderRadius: "var(--radius-md)",
  backgroundColor: "var(--color-bg-subtle)",
  listStyle: "none",
  margin: 0,
};

function tabStyle(active: boolean, empty: boolean): CSSProperties {
  return {
    display: "inline-flex",
    alignItems: "center",
    gap: "var(--space-2)",
    height: 32,
    padding: "0 var(--space-3)",
    borderRadius: "var(--radius-md)",
    background: active ? "var(--color-bg-surface)" : "none",
    color: active
      ? "var(--color-text-primary)"
      : empty
        ? "var(--color-text-muted)"
        : "var(--color-text-secondary)",
    fontSize: "var(--font-size-body-sm)",
    fontWeight: active
      ? "var(--font-weight-medium)"
      : "var(--font-weight-regular)",
    textDecoration: "none",
  };
}

const COUNT_STYLE: CSSProperties = {
  fontSize: "var(--font-size-caption)",
  fontVariantNumeric: "tabular-nums",
};

interface TabSpec {
  readonly key: string;
  readonly label: string;
  readonly filter: SectionFilter;
}

/**
 * 탭 구성. **건수가 0 이어도 그린다.**
 *
 * 0 건인 탭을 숨기면 글을 넣을 때마다 탭이 나타났다 사라져 자리가 흔들린다.
 * 대신 흐리게 표시해 비어 있다는 것을 보여 준다.
 */
function buildTabs(): readonly TabSpec[] {
  return [
    { key: "all", label: "전체", filter: null },
    ...ENTRY_SECTIONS.map((section) => ({
      key: section,
      label: ENTRY_SECTION_LABEL[section],
      filter: section as SectionFilter,
    })),
    { key: "none", label: "미분류", filter: "none" as SectionFilter },
  ];
}

export function SectionTabs({
  entries,
  active,
  basePath,
}: {
  entries: readonly ContentEntry[];
  active: SectionFilter;
  /** 탭 링크의 경로. 검색 파라미터만 바꾼다 */
  basePath: string;
}) {
  return (
    <nav aria-label="섹션">
      <ul style={LIST_STYLE}>
        {buildTabs().map((tab) => {
          const count = entries.filter((entry) =>
            matchesSection(entry, tab.filter),
          ).length;
          const isActive = tab.filter === active;
          const href =
            tab.filter === null ? basePath : `${basePath}?section=${tab.key}`;

          return (
            <li key={tab.key}>
              <Link
                href={href}
                /*
                 * **최상단으로 올리지 않는다.** 탭은 같은 화면 안에서 목록만
                 * 바꾸는 조작이라, 스크롤이 튀면 방금 보던 자리를 잃는다.
                 * Next 의 Link 는 기본값이 `scroll: true` 라 명시해야 한다.
                 */
                scroll={false}
                style={tabStyle(isActive, count === 0)}
                aria-current={isActive ? "page" : undefined}
              >
                {tab.label}
                <span style={COUNT_STYLE}>{count}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
