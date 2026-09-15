import type {
  ContentEntry,
  EntrySection,
  EntryStatus,
} from "@/domain/site/entry";
import { ENTRY_SECTIONS, ENTRY_STATUSES } from "@/domain/site/entry";
import type { NavigationItem } from "@/domain/site/navigation-item";
import type { Site } from "@/domain/site/site";
import type { Row } from "@/infrastructure/mapper/row";
import {
  readIsoDateTime,
  readText,
  readTextOrEmpty,
  readUnion,
} from "@/infrastructure/mapper/row";

/**
 * `supabase/migrations/0002_site_schema.sql` 의 행 → 도메인 객체 번역.
 *
 * 다른 매퍼와 같은 규약이다. 필수 컬럼이 어긋나면 `null` 을 내 그 행을 버린다.
 * `summary`·`body` 는 비어 있어도 되는 값이라 `readTextOrEmpty` 로 읽는다 —
 * 빈 본문 때문에 항목이 통째로 사라지면 편집할 방법이 없어진다.
 */

const STATUSES: readonly EntryStatus[] = ENTRY_STATUSES;
const SECTIONS: readonly EntrySection[] = ENTRY_SECTIONS;

/**
 * `text[]` 컬럼을 문자열 배열로 좁힌다.
 *
 * 배열이 아니거나 문자열이 아닌 원소는 **그 원소만** 버린다. 태그 하나가 깨졌다고
 * 항목 전체를 버리면 편집할 방법이 사라진다 — 필수 컬럼과 달리 태그는 없어도 되는 값이다.
 */
function readTags(row: Row, key: string): readonly string[] {
  const value = row[key];
  if (!Array.isArray(value)) {
    return [];
  }
  const list: readonly unknown[] = value;
  return list.filter((item): item is string => typeof item === "string");
}

export function mapSiteRow(row: Row): Site | null {
  const id = readText(row, "id");
  const slug = readText(row, "slug");
  const name = readText(row, "name");
  const createdAt = readIsoDateTime(row, "created_at");

  if (id === null || slug === null || name === null || createdAt === null) {
    return null;
  }
  return { id, slug, name, createdAt };
}

export function mapNavigationRow(row: Row): NavigationItem | null {
  const id = readText(row, "id");
  const siteId = readText(row, "site_id");
  const slug = readText(row, "slug");
  const label = readText(row, "label");
  const createdAt = readIsoDateTime(row, "created_at");

  if (
    id === null ||
    siteId === null ||
    slug === null ||
    label === null ||
    createdAt === null
  ) {
    return null;
  }
  return {
    id,
    siteId,
    slug,
    label,
    hidden: row.hidden === true,
    locked: row.locked === true,
    createdAt,
  };
}

export function mapContentEntryRow(row: Row): ContentEntry | null {
  const id = readText(row, "id");
  const navId = readText(row, "nav_id");
  const title = readText(row, "title");
  const status = readUnion(row, "status", STATUSES);
  const createdAt = readIsoDateTime(row, "created_at");
  const updatedAt = readIsoDateTime(row, "updated_at");

  if (
    id === null ||
    navId === null ||
    title === null ||
    status === null ||
    createdAt === null ||
    updatedAt === null
  ) {
    return null;
  }

  return {
    id,
    navId,
    slug: readText(row, "slug") ?? id,
    title,
    summary: readTextOrEmpty(row, "summary"),
    body: readTextOrEmpty(row, "body"),
    status,
    // 섹션·분류·발행일은 없어도 되는 값이라 어긋나면 "없음" 으로 떨어뜨린다
    section: readUnion(row, "section", SECTIONS),
    category: readText(row, "category"),
    link: readText(row, "link"),
    progress: readText(row, "progress"),
    publishedOn: readText(row, "published_on"),
    tags: readTags(row, "tags"),
    // 썸네일은 사이트의 `public/` 에 두는 것이라 이 테이블에 자리가 없다.
    // 늘 "등록 없음" 이고, 사이트는 주소에서 만든 그림을 쓴다
    thumbnail: null,
    createdAt,
    updatedAt,
  };
}
