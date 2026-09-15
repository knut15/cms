import { createHash } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";

import type { ThumbnailStore } from "@/domain/ports";
import type { ThumbnailFile, ThumbnailImage } from "@/domain/site/thumbnail";
import {
  THUMBNAIL_DIGEST_LENGTH,
  THUMBNAIL_DIR,
  THUMBNAIL_TYPES,
  isThumbnailPath,
  toThumbnailPath,
} from "@/domain/site/thumbnail";
import {
  assertSafeSegment,
  SAFE_SEGMENT,
} from "@/infrastructure/mdx/content-id";

/**
 * 썸네일을 사이트의 `public/thumbnails/` 에 직접 쓰는 구현.
 *
 * ```
 * <루트>/handwork/
 *   content/works/agent-lab.mdx        ← thumbnail: "/thumbnails/works/agent-lab.png"
 *   public/thumbnails/works/agent-lab.png
 * ```
 *
 * `content/` 의 형제로 `public/` 을 둔다 — Next.js 사이트가 그 디렉터리를 주소 루트로
 * 서빙하므로, 파일에 적은 `/thumbnails/…` 가 그대로 사이트의 이미지 주소가 된다.
 */

export interface MdxThumbnailOptions {
  /** 사이트 디렉터리들이 모여 있는 부모 디렉터리의 절대 경로 */
  readonly sitesRoot: string;
}

/** 사이트가 주소 루트로 서빙하는 디렉터리 */
const PUBLIC_DIR_NAME = "public";

/** 내용에서 뽑은 지문. 같은 그림이면 같은 값이라 덮어써도 주소가 그대로다 */
function digestOf(bytes: Uint8Array): string {
  return createHash("sha256")
    .update(bytes)
    .digest("hex")
    .slice(0, THUMBNAIL_DIGEST_LENGTH);
}

/** 확장자 → MIME. 저장할 때의 표(`THUMBNAIL_TYPES`)를 뒤집는다 */
const CONTENT_TYPE: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(THUMBNAIL_TYPES).map(([mime, extension]) => [
    extension,
    mime,
  ]),
);

export function createMdxThumbnailStore(
  options: MdxThumbnailOptions,
): ThumbnailStore {
  const publicDir = (site: string): string => {
    assertSafeSegment(site, "사이트 주소");
    return path.join(options.sitesRoot, site, PUBLIC_DIR_NAME);
  };

  /**
   * 사이트 기준 경로를 실제 파일 경로로 푼다.
   *
   * **모양을 먼저 확인한다.** 이 값은 파일에서 읽히거나 주소로 들어오므로, 검사 없이
   * 이어 붙이면 `..` 하나로 사이트 디렉터리 밖을 가리킨다.
   */
  const resolve = (site: string, sitePath: string): string | null => {
    if (!isThumbnailPath(sitePath)) return null;
    return path.join(publicDir(site), sitePath);
  };

  return {
    async save(
      site: string,
      menuSlug: string,
      slug: string,
      image: ThumbnailImage,
    ): Promise<string> {
      assertSafeSegment(menuSlug, "메뉴 이름");
      assertSafeSegment(slug, "주소");

      const dir = path.join(publicDir(site), THUMBNAIL_DIR, menuSlug);
      await mkdir(dir, { recursive: true });

      /*
       * **옛 파일을 여기서 치우지 않는다.** 이름에 내용 지문이 붙어 그림이 바뀌면 경로도
       * 바뀌므로, 무엇이 옛 것인지는 글에 적힌 경로를 아는 쪽이 정확히 안다
       * (`discardThumbnail`). 확장자만 보고 지우면 지문이 다른 같은 형식 파일을 놓친다.
       */
      const sitePath = toThumbnailPath(
        menuSlug,
        slug,
        image.extension,
        digestOf(image.bytes),
      );
      await writeFile(path.join(publicDir(site), sitePath), image.bytes);
      return sitePath;
    },

    async delete(site: string, sitePath: string): Promise<void> {
      const filePath = resolve(site, sitePath);
      if (filePath === null) return;
      await rm(filePath, { force: true });
    },

    async read(site: string, sitePath: string): Promise<ThumbnailFile | null> {
      if (!SAFE_SEGMENT.test(site)) return null;

      const filePath = resolve(site, sitePath);
      if (filePath === null) return null;

      const bytes = await readFile(filePath).catch(() => null);
      if (bytes === null) return null;

      const extension = path.extname(filePath).slice(1);
      const contentType = CONTENT_TYPE[extension];
      // 경로 검사가 확장자를 이미 좁혔으므로 여기서 모르는 형식이 나올 수 없다
      if (contentType === undefined) return null;

      return { bytes, contentType };
    },
  };
}
