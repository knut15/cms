import type { IsoDateTime } from "@/domain/shared/identifiers";
import { isThumbnailPath } from "@/domain/site/thumbnail";

/**
 * 메뉴 하나에 실리는 콘텐츠 항목.
 *
 * `@/domain/content/content-item` 의 `ContentItem` 과 다른 것이다.
 * 그쪽은 등록된 앱들의 콘텐츠를 **읽기만** 하는 대시보드 표시용이고,
 * 이쪽은 사이트 본문을 직접 쓰고 고치는 편집 대상이다.
 * 합치면 한쪽의 필드 추가가 다른 쪽 화면을 깨뜨린다.
 */
/**
 * 항목이 실리는 묶음. 사이트에서 `TOOLS` 같은 섹션 제목으로 나뉘는 단위다.
 *
 * 값이 **단수형**인 이유는 handwork 사이트의 `meta.group` 이 그렇게 적혀 있기 때문이다.
 * 화면 표기(`Products`)와 저장 값(`product`)을 나눠 두어 표기만 바꿔도 파일이 안 바뀐다.
 *
 * **카테고리와 다른 축이다.** 섹션은 세 개로 고정이고(코드가 정한다),
 * 카테고리는 사람이 직접 적는 자유 문자열이다 — 섹션은 페이지 구조라 늘어나면
 * 화면을 고쳐야 하고, 카테고리는 콘텐츠의 성질이라 쓰면서 늘어난다.
 */
export type EntrySection = "product" | "tool" | "idea";

export const ENTRY_SECTIONS: readonly EntrySection[] = [
  "product",
  "tool",
  "idea",
];

const SECTION_SET: ReadonlySet<string> = new Set<string>(ENTRY_SECTIONS);

export function isEntrySection(value: string): value is EntrySection {
  return SECTION_SET.has(value);
}

/** 화면에 보이는 이름. 값과 표기를 나눠 두면 표기만 바꿔도 저장된 값이 유지된다 */
export const ENTRY_SECTION_LABEL: Record<EntrySection, string> = {
  product: "Products",
  tool: "Tools",
  idea: "Ideas",
};

export type EntryStatus = "published" | "draft";

export const ENTRY_STATUSES: readonly EntryStatus[] = ["published", "draft"];

const STATUS_SET: ReadonlySet<string> = new Set<string>(ENTRY_STATUSES);

/** 바깥에서 온 문자열(폼 값)을 좁힌다. 단언을 쓰지 않는다 */
export function isEntryStatus(value: string): value is EntryStatus {
  return STATUS_SET.has(value);
}

/** 태그 하나의 최대 길이. 넘으면 그것은 태그가 아니라 문장이다 */
const TAG_MAX_LENGTH = 20;
/** 항목당 태그 수 상한. 목록에 배지로 늘어놓을 수 있는 한계이기도 하다 */
const TAG_MAX_COUNT = 10;

/**
 * 쉼표로 구분된 입력을 태그 목록으로 정규화한다.
 *
 * **표기는 사용자가 쓴 그대로 둔다.** 소문자로 낮추면 `iOS` 가 `ios` 가 되어
 * 화면에 잘못 표시된다. 다만 **중복 판정은 대소문자를 무시한다** — 같은 태그를
 * 대소문자만 바꿔 두 번 달 이유가 없다.
 */
export function normalizeTags(raw: string): readonly string[] {
  const seen = new Set<string>();
  const tags: string[] = [];

  for (const piece of raw.split(",")) {
    const tag = piece.trim();
    if (tag === "") continue;

    const key = tag.toLowerCase();
    if (seen.has(key)) continue;

    seen.add(key);
    tags.push(tag);
  }

  return tags;
}

export interface ContentEntry {
  readonly id: string;
  /**
   * 주소이자 **파일 이름**이다 (`content/<메뉴>/<slug>.mdx`).
   *
   * 저장소가 만들지 않고 사람이 정한다 — 파일 이름이 바뀌면 그 글의 주소가 바뀌고,
   * 자동 생성에 맡기면 제목을 고칠 때마다 주소가 따라 움직인다.
   */
  readonly slug: string;
  /** 소속 메뉴의 `NavigationItem.id`. 슬러그가 아니다 */
  readonly navId: string;
  readonly title: string;
  /** 목록에 한 줄로 보이는 요약. 비어 있어도 된다 */
  readonly summary: string;
  /** 본문. 비어 있어도 된다 */
  readonly body: string;
  readonly status: EntryStatus;
  /** 섹션. `null` 은 "고르지 않음" 이다 */
  readonly section: EntrySection | null;
  /**
   * 카테고리. **직접 입력하는 자유 문자열**이다 (웹앱 · 개발 도구 · 실험 …).
   *
   * 목록으로 관리하지 않는다 — 분류가 쓰면서 늘어나는 종류라, 미리 등록해야만
   * 쓸 수 있게 하면 글 쓰다 말고 설정 화면으로 가야 한다.
   * `null` 은 "적지 않음" 이다.
   */
  readonly category: string | null;
  /**
   * 외부 링크. works 항목에만 쓴다 (handwork 의 `meta.link`).
   * `null` 이면 meta 에 아예 적지 않는다.
   */
  readonly link: string | null;
  /**
   * 진행 상태 문구. labs 항목에 쓴다 (handwork 의 `meta.status`, 예: "진행 중").
   *
   * CMS 의 `status`(공개·초안)와 **다른 것이다.** 이쪽은 사이트에 보이는 글이고,
   * 저쪽은 사이트에 내보낼지 말지다.
   */
  readonly progress: string | null;
  /**
   * 발행 시점. `'YYYY-MM'` 이고 `null` 은 "아직 공개한 적 없음" 이다.
   *
   * **사람이 입력하지 않는다.** 항목이 처음 공개될 때 시스템이 적는다 —
   * 배포일은 관찰되는 사실이지 고르는 값이 아니고, 손으로 적게 하면
   * 실제 공개 시점과 어긋난 값이 남는다.
   *
   * 한 번 적힌 값은 초안으로 되돌려도 지우지 않는다. 잠시 내렸다 다시 올린 글의
   * 배포일이 바뀌면 그 목록은 시간순으로 읽을 수 없게 된다.
   */
  readonly publishedOn: string | null;
  /** 자유 태그. 순서는 입력한 대로다 — 정렬하면 사용자가 정한 우선순위가 사라진다 */
  readonly tags: readonly string[];
  /**
   * 직접 등록한 썸네일의 사이트 기준 경로. `null` 은 **"등록하지 않음"** 이고,
   * 그때 사이트는 지금처럼 주소에서 만든 그림을 그린다 (`@/domain/site/thumbnail`).
   */
  readonly thumbnail: string | null;
  readonly createdAt: IsoDateTime;
  readonly updatedAt: IsoDateTime;
}

/**
 * 저장할 값. id 와 수정 시각은 저장소가 채운다.
 *
 * `publishedOn` 은 **유스케이스가** 채운다 — 언제 적히는지가 규칙(처음 공개될 때)이고,
 * 그 규칙은 도메인이 판정하지만 시각 자체는 주입받아야 하기 때문이다.
 */
export interface EntryDraft {
  readonly slug: string;
  readonly title: string;
  readonly summary: string;
  readonly body: string;
  readonly status: EntryStatus;
  readonly section: EntrySection | null;
  readonly category: string | null;
  readonly link: string | null;
  readonly progress: string | null;
  readonly publishedOn: string | null;
  readonly tags: readonly string[];
  /** 등록한 썸네일 경로. `null` 이면 meta 에 아예 적지 않는다 */
  readonly thumbnail: string | null;
}

export type EntryDraftError =
  | "title-empty"
  | "title-too-long"
  | "summary-too-long"
  | "status-invalid"
  | "slug-empty"
  | "slug-invalid"
  | "section-invalid"
  | "category-too-long"
  | "link-invalid"
  | "progress-too-long"
  | "tag-too-long"
  | "too-many-tags"
  | "thumbnail-invalid";

/** 검증을 통과한 입력. `publishedOn` 은 유스케이스가 얹는다 */
export type EntryContent = Omit<EntryDraft, "publishedOn">;

export type EntryDraftResult =
  | { readonly ok: true; readonly value: EntryContent }
  | { readonly ok: false; readonly error: EntryDraftError };

const TITLE_MAX = 120;
const SUMMARY_MAX = 300;
/** 카테고리 한 줄의 상한. 넘으면 그것은 분류가 아니라 설명이다 */
const CATEGORY_MAX = 30;
const PROGRESS_MAX = 30;

/** 파일 이름으로 쓸 수 있는 모양. 경로 조각이 되므로 점과 슬래시를 허용하지 않는다 */
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** 입력을 슬러그 모양으로 정규화한다. `@/domain/site/slug` 와 같은 규칙이다 */
function normalizeSlug(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * http(s) 링크인지 본다.
 *
 * `javascript:` 같은 스킴을 거르는 것이 목적이다 — 이 값은 사이트의 `<a href>` 로 나간다.
 */
function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * 항목 입력을 판정한다. 추가와 수정이 같은 규칙을 쓴다 —
 * 두 벌로 나누면 한쪽만 고쳐지고 그 차이는 저장된 뒤에야 드러난다.
 */
export function validateEntryDraft(input: {
  slug: string;
  title: string;
  summary: string;
  body: string;
  status: string;
  /** 빈 문자열이면 "고르지 않음" 이다. 폼의 빈 선택지가 그 값을 보낸다 */
  section: string;
  /** 직접 입력한 분류. 빈 문자열이면 "적지 않음" 이다 */
  category: string;
  /** 외부 링크. 빈 문자열이면 적지 않는다 */
  link: string;
  /** 진행 상태 문구. 빈 문자열이면 적지 않는다 */
  progress: string;
  /** 쉼표로 구분한 원문. 정규화는 이 함수가 한다 */
  tags: string;
  /**
   * 이미 등록된 썸네일 경로. 빈 문자열이면 "없음" 이다.
   *
   * **사람이 타이핑하는 값이 아니다.** 업로드가 만든 경로를 폼이 그대로 되돌려 보내고,
   * 제거하면 빈 문자열이 온다. 그래도 바깥에서 온 문자열이므로 모양을 확인한다.
   */
  thumbnail: string;
}): EntryDraftResult {
  // 파일 이름이 되는 값이라 먼저 본다. 어긋난 슬러그는 쓸 수 없는 경로를 만든다
  const slug = normalizeSlug(input.slug);
  if (slug === "") {
    return { ok: false, error: "slug-empty" };
  }
  if (!SLUG_PATTERN.test(slug)) {
    return { ok: false, error: "slug-invalid" };
  }

  const title = input.title.trim();
  if (title === "") {
    return { ok: false, error: "title-empty" };
  }
  if (title.length > TITLE_MAX) {
    return { ok: false, error: "title-too-long" };
  }

  const summary = input.summary.trim();
  if (summary.length > SUMMARY_MAX) {
    return { ok: false, error: "summary-too-long" };
  }

  if (!isEntryStatus(input.status)) {
    return { ok: false, error: "status-invalid" };
  }

  const rawSection = input.section.trim();
  if (rawSection !== "" && !isEntrySection(rawSection)) {
    return { ok: false, error: "section-invalid" };
  }
  const section = rawSection === "" ? null : rawSection;

  const rawCategory = input.category.trim();
  if (rawCategory.length > CATEGORY_MAX) {
    return { ok: false, error: "category-too-long" };
  }
  const category = rawCategory === "" ? null : rawCategory;

  const rawLink = input.link.trim();
  if (rawLink !== "" && !isHttpUrl(rawLink)) {
    return { ok: false, error: "link-invalid" };
  }
  const link = rawLink === "" ? null : rawLink;

  const rawProgress = input.progress.trim();
  if (rawProgress.length > PROGRESS_MAX) {
    return { ok: false, error: "progress-too-long" };
  }
  const progress = rawProgress === "" ? null : rawProgress;

  const tags = normalizeTags(input.tags);
  if (tags.some((tag) => tag.length > TAG_MAX_LENGTH)) {
    return { ok: false, error: "tag-too-long" };
  }
  if (tags.length > TAG_MAX_COUNT) {
    return { ok: false, error: "too-many-tags" };
  }

  const rawThumbnail = input.thumbnail.trim();
  if (rawThumbnail !== "" && !isThumbnailPath(rawThumbnail)) {
    return { ok: false, error: "thumbnail-invalid" };
  }
  const thumbnail = rawThumbnail === "" ? null : rawThumbnail;

  return {
    ok: true,
    value: {
      slug,
      title,
      summary,
      body: input.body.trim(),
      status: input.status,
      section,
      category,
      link,
      progress,
      tags,
      thumbnail,
    },
  };
}

/**
 * 공개 시점을 정한다.
 *
 * **이미 적힌 값이 있으면 그대로 둔다.** 없고 지금 공개되는 항목일 때만 적는다.
 * `now` 를 인자로 받는 이유는 도메인이 시각을 만들지 않기 때문이다.
 */
export function resolvePublishedOn(input: {
  current: string | null;
  status: EntryStatus;
  now: Date;
}): string | null {
  if (input.current !== null) {
    return input.current;
  }
  if (input.status !== "published") {
    return null;
  }
  return input.now.toISOString().slice(0, 7);
}
