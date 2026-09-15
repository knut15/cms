import { toDefaultLabel } from "@/infrastructure/mdx/menu-meta";

/**
 * 사이트 `content/` 디렉터리의 `_site.json` — 그 사이트의 표시 이름.
 *
 * ```json
 * { "name": "HANDWORK" }
 * ```
 *
 * **이 파일이 곧 "여기가 사이트다" 라는 표시다.** 사이트 루트 아래를 훑을 때
 * `content/` 를 가진 디렉터리만 사이트로 치고, 이름은 이 파일에서 읽는다.
 * 파일이 없어도 사이트로는 잡힌다 — 이름만 슬러그에서 만든 기본값이 된다.
 *
 * 메뉴의 `_meta.json` 과 같은 태도다: 깨진 파일 하나가 사이트를 사라지게 하지 않는다.
 */

export const SITE_META_FILE = "_site.json";

export interface SiteMeta {
  /** 화면에 보이는 이름. 파일이 없거나 비면 `null` 이고 슬러그에서 만든다 */
  readonly name: string | null;
}

const EMPTY: SiteMeta = { name: null };

export function parseSiteMeta(source: string | null): SiteMeta {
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
    name:
      typeof record.name === "string" && record.name.trim() !== ""
        ? record.name
        : null,
  };
}

/** 사람이 열어 볼 파일이라 들여쓰기를 남긴다 */
export function serializeSiteMeta(meta: SiteMeta): string {
  const body: Record<string, string> = {};
  if (meta.name !== null) body.name = meta.name;
  return `${JSON.stringify(body, null, 2)}\n`;
}

/** `_site.json` 이 없을 때의 이름. `scopulus-ui` → `Scopulus Ui` */
export function toDefaultSiteName(slug: string): string {
  return toDefaultLabel(slug);
}
