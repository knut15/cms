/**
 * 메뉴 디렉터리의 `_meta.json` — 표시 이름과 순서.
 *
 * ```json
 * { "label": "아카이브", "order": 5 }
 * ```
 *
 * **사이트와 CMS 가 같은 파일을 읽는다.** 사이트의 `shared/lib/menu.ts` 가 헤더를
 * 그릴 때 쓰고, CMS 는 그 값을 고친다. 형식이 갈리면 헤더와 관리 화면의 이름이
 * 달라지므로 파서를 양쪽에 같은 규칙으로 둔다.
 */

export const MENU_META_FILE = "_meta.json";

export interface MenuMeta {
  readonly label: string | null;
  readonly order: number | null;
  /** 사이트 메뉴에서 감출 것인가. 파일에 없으면 `false` 다 */
  readonly hidden: boolean;
  /** 관리 화면에서 편집을 막을 것인가. `hidden` 과 별개다 */
  readonly locked: boolean;
}

const EMPTY: MenuMeta = {
  label: null,
  order: null,
  hidden: false,
  locked: false,
};

/** 깨진 파일 하나가 메뉴를 사라지게 하지 않는다. 읽을 수 없으면 빈 값이다 */
export function parseMenuMeta(source: string | null): MenuMeta {
  if (source === null) return EMPTY;

  let raw: unknown;
  try {
    raw = JSON.parse(source);
  } catch {
    return EMPTY;
  }

  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return EMPTY;
  }

  const record = raw as Record<string, unknown>;
  return {
    label: typeof record.label === "string" && record.label.trim() !== ""
      ? record.label
      : null,
    order: typeof record.order === "number" ? record.order : null,
    hidden: record.hidden === true,
    locked: record.locked === true,
  };
}

/** 사람이 열어 볼 파일이라 들여쓰기를 남긴다 */
export function serializeMenuMeta(meta: MenuMeta): string {
  const body: Record<string, string | number | boolean> = {};
  if (meta.label !== null) body.label = meta.label;
  if (meta.order !== null) body.order = meta.order;
  // `false` 는 적지 않는다. 기본값을 파일에 남기면 무엇이 설정된 값인지 흐려진다
  if (meta.hidden) body.hidden = true;
  if (meta.locked) body.locked = true;
  return `${JSON.stringify(body, null, 2)}\n`;
}

/** `archive` → `Archive`. `_meta.json` 이 없을 때의 기본 표시 이름 */
export function toDefaultLabel(slug: string): string {
  return slug
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}
