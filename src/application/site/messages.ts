import type { EntryDraftError } from "@/domain/site/entry";
import type { SlugDraftError } from "@/domain/site/slug";
import {
  THUMBNAIL_MAX_BYTES,
  THUMBNAIL_TYPES,
  type ThumbnailError,
} from "@/domain/site/thumbnail";

/**
 * 도메인이 낸 판정 코드를 사람이 읽는 문구로 바꾼다.
 *
 * 도메인에 문구를 두지 않는 이유는 문구가 화면의 관심사이기 때문이다.
 * `Record` 로 적어 **코드가 늘면 타입체크가 빠진 문구를 잡는다.**
 *
 * 사이트와 메뉴는 같은 판정(`SlugDraftError`)을 쓰지만 **문구는 다르다** —
 * "이미 같은 주소의 사이트가 있습니다" 와 "…메뉴가 있습니다" 는 고칠 곳이 서로 다르다.
 */

export const SITE_ERROR_MESSAGE: Record<SlugDraftError, string> = {
  "name-empty": "사이트 이름을 입력해 주세요.",
  "name-too-long": "사이트 이름은 40자를 넘을 수 없습니다.",
  "slug-empty":
    "주소를 만들 수 없습니다. 영문 주소를 직접 입력해 주세요 (예: design-system).",
  "slug-invalid": "주소는 소문자·숫자·하이픈만 쓸 수 있습니다.",
  "slug-too-long": "주소는 40자를 넘을 수 없습니다.",
  "slug-duplicate": "이미 같은 주소의 사이트가 있습니다.",
};

export const NAVIGATION_ERROR_MESSAGE: Record<SlugDraftError, string> = {
  "name-empty": "메뉴 이름을 입력해 주세요.",
  "name-too-long": "메뉴 이름은 40자를 넘을 수 없습니다.",
  "slug-empty":
    "주소를 만들 수 없습니다. 영문 주소를 직접 입력해 주세요 (예: case-studies).",
  "slug-invalid": "주소는 소문자·숫자·하이픈만 쓸 수 있습니다.",
  "slug-too-long": "주소는 40자를 넘을 수 없습니다.",
  "slug-duplicate": "이 사이트에 이미 같은 주소의 메뉴가 있습니다.",
};

export const ENTRY_ERROR_MESSAGE: Record<EntryDraftError, string> = {
  "title-empty": "제목을 입력해 주세요.",
  "title-too-long": "제목은 120자를 넘을 수 없습니다.",
  "summary-too-long": "요약은 300자를 넘을 수 없습니다.",
  "status-invalid": "상태 값이 올바르지 않습니다.",
  "slug-empty":
    "주소를 만들 수 없습니다. 영문 주소를 직접 입력해 주세요 (예: my-project).",
  "slug-invalid": "주소는 소문자·숫자·하이픈만 쓸 수 있습니다.",
  "link-invalid": "링크는 http:// 또는 https:// 로 시작해야 합니다.",
  "progress-too-long": "진행 상태는 30자를 넘을 수 없습니다.",
  "section-invalid": "섹션 값이 올바르지 않습니다.",
  "category-too-long": "카테고리는 30자를 넘을 수 없습니다.",
  "tag-too-long": "태그 하나는 20자를 넘을 수 없습니다.",
  "too-many-tags": "태그는 10개까지 달 수 있습니다.",
  "thumbnail-invalid": "썸네일 경로가 올바르지 않습니다. 이미지를 다시 등록해 주세요.",
};

/**
 * 썸네일 업로드가 막히는 경우.
 *
 * `store-missing` 은 도메인이 내는 판정이 아니라 **배선의 상태**다 — 목·Supabase 모드에는
 * 이미지를 둘 데가 없다. 화면이 그 경우 업로드를 아예 감추지만, 액션이 직접 불릴 수도
 * 있으므로 문구를 갖춰 둔다.
 */
export const THUMBNAIL_ERROR_MESSAGE: Record<
  ThumbnailError | "store-missing",
  string
> = {
  "type-unsupported": `${Object.values(THUMBNAIL_TYPES).join(" · ")} 형식만 올릴 수 있습니다.`,
  "too-large": `이미지는 ${Math.round(THUMBNAIL_MAX_BYTES / 1024 / 1024)}MB 를 넘을 수 없습니다.`,
  "store-missing":
    "지금 배선에서는 이미지를 둘 곳이 없습니다. 파일 모드나 GitHub 모드에서만 썸네일을 등록할 수 있습니다.",
};
