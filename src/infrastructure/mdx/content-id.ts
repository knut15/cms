/**
 * 파일 기반 구현이 쓰는 식별자 규약. 파일 모드와 GitHub 모드가 **같은 규약**을 쓴다.
 *
 * ```
 * 사이트   handwork
 * 메뉴     handwork/works
 * 항목     handwork/works/_draft-me
 * ```
 *
 * **id 에 사이트를 넣는 이유는 메뉴 이름이 사이트 안에서만 유일하기 때문이다**
 * (`domain/site/site.ts`). 두 사이트가 모두 `docs` 를 가질 수 있으므로 메뉴 이름만으로는
 * 어느 사이트의 것인지 가릴 수 없다 — 포트의 `deleteNavigation(id)` 와 `findEntry(id)` 는
 * 사이트를 따로 받지 않으니 id 자체가 사이트를 품어야 한다.
 *
 * 경로가 곧 식별자다. 저장소에 id 를 따로 적어 두는 곳이 없으니 이 규약이 어긋나면
 * 화면의 링크가 그대로 깨진다.
 */

/** 사이트 디렉터리 안에서 콘텐츠가 사는 자리. `<루트>/<사이트>/content` */
export const CONTENT_DIR_NAME = "content";

/** 경로 조각으로 쓸 수 있는 모양인지. `..` 이나 슬래시가 섞이면 디렉터리를 벗어난다 */
export const SAFE_SEGMENT = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function assertSafeSegment(value: string, label: string): void {
  if (!SAFE_SEGMENT.test(value)) {
    throw new Error(`${label}로 쓸 수 없는 값입니다: ${value}`);
  }
}

export interface NavRef {
  readonly site: string;
  readonly menu: string;
}

export interface EntryRef extends NavRef {
  /** 확장자를 뺀 파일 이름. 초안은 `_` 로 시작한다 */
  readonly fileName: string;
}

export function toNavId(site: string, menu: string): string {
  return `${site}/${menu}`;
}

export function toEntryId(
  site: string,
  menu: string,
  fileName: string,
): string {
  return `${site}/${menu}/${fileName}`;
}

/**
 * 사이트와 메뉴는 `SAFE_SEGMENT` 라 슬래시를 담지 못한다. 그래서 조각 수로 가른다 —
 * 잘못된 모양이면 던지지 않고 `null` 이다. 주소를 잘못 친 것은 오류가 아니라 not-found 다.
 */
export function parseNavId(id: string): NavRef | null {
  const parts = id.split("/");
  if (parts.length !== 2) return null;
  const [site, menu] = parts;
  if (site === "" || menu === "") return null;
  return { site, menu };
}

export function parseEntryId(id: string): EntryRef | null {
  const parts = id.split("/");
  if (parts.length !== 3) return null;
  const [site, menu, fileName] = parts;
  if (site === "" || menu === "" || fileName === "") return null;
  return { site, menu, fileName };
}
