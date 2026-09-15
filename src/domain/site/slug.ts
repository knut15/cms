/**
 * 주소(슬러그)와 이름의 공용 검증.
 *
 * **사이트와 메뉴가 같은 규칙을 쓴다.** 둘 다 URL 조각이 되고 같은 자리에서 같은 이유로
 * 거부돼야 한다. 규칙을 두 벌로 나누면 한쪽만 고쳐지고, 그 차이는 주소가 만들어진 뒤에야
 * 드러난다.
 */

/** 허용하는 모양. 하이픈으로 시작·끝나거나 연속 하이픈은 안 된다 */
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const NAME_MAX = 40;
const SLUG_MAX = 40;

/**
 * 입력을 슬러그 모양으로 정규화한다.
 *
 * 사람은 `Design System` 이라고 적고 주소로는 `design-system` 을 기대한다.
 * 정규화에 실패해 빈 문자열이 나올 수 있으므로 **검증을 대신하지 않는다.**
 */
export function normalizeSlug(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** 검증 실패의 이유. 문구는 바깥 레이어가 붙인다 — 도메인은 판정만 한다 */
export type SlugDraftError =
  | "name-empty"
  | "name-too-long"
  | "slug-empty"
  | "slug-invalid"
  | "slug-too-long"
  | "slug-duplicate";

/** 이름과 주소 한 쌍. 사이트는 `name` 을, 메뉴는 `label` 을 이 값에서 가져간다 */
export interface SlugDraft {
  readonly name: string;
  readonly slug: string;
}

export type SlugDraftResult =
  | { readonly ok: true; readonly value: SlugDraft }
  | { readonly ok: false; readonly error: SlugDraftError };

/**
 * 이름·주소 입력을 판정한다.
 *
 * `existingSlugs` 를 인자로 받는다 — 도메인은 저장소를 모른다.
 * 중복 판정을 리포지터리에 맡기면 DB 제약 위반 메시지가 화면까지 그대로 올라온다.
 */
export function validateSlugDraft(
  input: { name: string; slug: string },
  existingSlugs: readonly string[],
): SlugDraftResult {
  const name = input.name.trim();
  if (name === "") {
    return { ok: false, error: "name-empty" };
  }
  if (name.length > NAME_MAX) {
    return { ok: false, error: "name-too-long" };
  }

  // 주소를 비워 두면 이름에서 만든다. 한글 이름이면 정규화 결과가 비어 직접 입력해야 한다
  const slug = normalizeSlug(input.slug === "" ? name : input.slug);
  if (slug === "") {
    return { ok: false, error: "slug-empty" };
  }
  if (slug.length > SLUG_MAX) {
    return { ok: false, error: "slug-too-long" };
  }
  if (!SLUG_PATTERN.test(slug)) {
    return { ok: false, error: "slug-invalid" };
  }
  if (existingSlugs.includes(slug)) {
    return { ok: false, error: "slug-duplicate" };
  }

  return { ok: true, value: { name, slug } };
}
