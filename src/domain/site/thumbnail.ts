/**
 * 항목에 직접 등록하는 썸네일 이미지.
 *
 * **등록하지 않아도 된다.** 비어 있으면 사이트가 지금처럼 slug 에서 만든 그림을 그린다
 * (handwork 의 `WorkGlyph`). 이 값은 그 자동 그림을 **대신할 때만** 쓰인다.
 *
 * 저장 위치는 사이트의 `public/thumbnails/<메뉴>/<주소>-<지문>.<확장자>` 이고, 파일에 적히는
 * 값은 사이트 기준 절대 경로(`/thumbnails/works/agent-lab-3f2a9c01.png`)다 — 사이트가
 * 그대로 `src` 에 넣어 쓸 수 있는 모양이어야 한다.
 *
 * `thumbnails/` 아래로 모으는 이유는 **지울 것을 가려내기 위해서다.** 사이트의
 * `public/` 에는 사람이 손으로 둔 파일이 이미 있고, CMS 가 관리하는 것을 한 디렉터리에
 * 모아 두어야 그 밖을 건드리지 않는다고 말할 수 있다.
 */

/** CMS 가 관리하는 이미지가 사는 자리. 사이트 `public/` 기준이다 */
export const THUMBNAIL_DIR = "thumbnails";

/**
 * 파일 이름에 붙는 내용 지문의 길이.
 *
 * **이미지를 바꾸면 주소도 바뀌어야 한다.** 같은 이름에 덮어쓰면 주소가 그대로라
 * 브라우저·이미지 최적화·CDN 이 저마다 들고 있는 옛 그림을 계속 내놓는다 —
 * 파일은 바뀌었는데 화면만 안 바뀌고, 고칠 방법은 캐시를 비우는 것뿐이다.
 * 실제로 그렇게 됐다(그림을 교체한 항목만 옛 것으로 보이고, 새로 등록한 항목은 정상).
 *
 * 내용에서 뽑은 지문을 이름에 넣으면 같은 그림은 같은 주소, 다른 그림은 다른 주소가 된다.
 * 8자면 한 항목이 갈아 끼우는 몇십 장 안에서 겹칠 일이 없다.
 */
export const THUMBNAIL_DIGEST_LENGTH = 8;

/**
 * 받아들이는 이미지 형식. **래스터만 받는다** —
 * SVG 는 스크립트를 품을 수 있고, 썸네일로 올릴 것은 화면 갈무리나 사진이다.
 */
export const THUMBNAIL_TYPES: Readonly<Record<string, string>> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/avif": "avif",
};

/** 저장된 파일에 붙을 수 있는 확장자 전부. 형식을 바꿔 올릴 때 옛 파일을 찾는 데 쓴다 */
export const THUMBNAIL_EXTENSIONS: readonly string[] = Object.values(
  THUMBNAIL_TYPES,
);

/**
 * 한 장의 상한. 카드에 들어가는 그림이라 이보다 클 이유가 없고,
 * GitHub 모드에서는 이 바이트가 그대로 커밋에 실린다.
 */
export const THUMBNAIL_MAX_BYTES = 2 * 1024 * 1024;

/** 저장할 이미지. 바이트와 확장자만 있으면 어디든 쓸 수 있다 */
export interface ThumbnailImage {
  readonly bytes: Uint8Array;
  /** 점 없는 소문자 확장자. `THUMBNAIL_TYPES` 의 값 중 하나다 */
  readonly extension: string;
}

/** 읽어 온 이미지. 미리보기 응답이 그대로 쓴다 */
export interface ThumbnailFile {
  readonly bytes: Uint8Array;
  /** `image/png` 같은 MIME. 응답 헤더에 그대로 나간다 */
  readonly contentType: string;
}

export type ThumbnailError = "type-unsupported" | "too-large";

export type ThumbnailResult =
  | { readonly ok: true; readonly extension: string }
  | { readonly ok: false; readonly error: ThumbnailError };

/**
 * 올라온 파일을 받아들일지 판정한다.
 *
 * **MIME 으로 본다. 파일 이름의 확장자를 믿지 않는다** — 이름은 누구나 바꿔 붙일 수 있고,
 * 저장할 확장자는 우리가 형식에서 정한다. 그래야 `.png` 라고 적힌 실행 파일이
 * 사이트의 `public/` 에 들어앉는 일이 없다.
 */
export function validateThumbnailUpload(input: {
  type: string;
  size: number;
}): ThumbnailResult {
  const extension = THUMBNAIL_TYPES[input.type.toLowerCase()];
  if (extension === undefined) {
    return { ok: false, error: "type-unsupported" };
  }
  if (input.size > THUMBNAIL_MAX_BYTES) {
    return { ok: false, error: "too-large" };
  }
  return { ok: true, extension };
}

/**
 * 저장에 쓸 사이트 기준 경로를 만든다. 메뉴와 주소는 이미 슬러그 규칙을 통과한 값이다.
 *
 * `digest` 는 이미지 내용에서 뽑은 지문이고 **구현이 계산한다** — 도메인은 해시 함수를
 * 고르지 않는다. 이름 규칙만 여기서 정한다.
 */
export function toThumbnailPath(
  menuSlug: string,
  slug: string,
  extension: string,
  digest: string,
): string {
  return `/${THUMBNAIL_DIR}/${menuSlug}/${slug}-${digest}.${extension}`;
}

/**
 * 파일에 적힌 썸네일 경로가 **우리가 쓴 모양인지** 본다.
 *
 * 이 값은 저장소의 파일 경로가 되고 미리보기 응답의 대상이 된다. 바깥에서 온 문자열을
 * 그대로 경로에 이어 붙이면 `..` 하나로 디렉터리를 벗어나므로, 통과 조건을 좁게 잡는다 —
 * `/thumbnails/<메뉴>/<이름>.<확장자>` 정확히 그 모양만 받는다.
 *
 * 이름 자리는 슬러그 규칙 그대로라 **지문이 붙은 이름과 붙지 않은 이름을 둘 다** 받는다.
 * 지문을 쓰기 전에 등록한 그림이 이미 사이트에 있고, 그것들도 계속 열려야 한다.
 */
const THUMBNAIL_PATH = new RegExp(
  `^/${THUMBNAIL_DIR}/[a-z0-9]+(?:-[a-z0-9]+)*/[a-z0-9]+(?:-[a-z0-9]+)*\\.(?:${THUMBNAIL_EXTENSIONS.join("|")})$`,
);

export function isThumbnailPath(value: string): boolean {
  return THUMBNAIL_PATH.test(value);
}
