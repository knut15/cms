import { createHash } from "node:crypto";

import type { ThumbnailStore } from "@/domain/ports";
import type { ThumbnailFile, ThumbnailImage } from "@/domain/site/thumbnail";
import {
  THUMBNAIL_DIGEST_LENGTH,
  THUMBNAIL_TYPES,
  isThumbnailPath,
  toThumbnailPath,
} from "@/domain/site/thumbnail";
import type { GithubClient } from "@/infrastructure/github/github-client";
import { createGithubClient } from "@/infrastructure/github/github-client";
import {
  assertSafeSegment,
  SAFE_SEGMENT,
} from "@/infrastructure/mdx/content-id";

/**
 * 썸네일을 저장소의 `<사이트>/public/thumbnails/` 에 커밋하는 구현.
 *
 * 파일 모드와 **같은 자리에 같은 이름으로** 둔다. 로컬에서 올린 이미지와 배포된 CMS 에서
 * 올린 이미지가 사이트 입장에서 구별되지 않아야 한다.
 *
 * ⚠️ **이미지 바이트가 그대로 커밋에 실린다.** 저장소가 그만큼 무거워지므로 도메인이
 * 정한 상한(`THUMBNAIL_MAX_BYTES`)이 곧 저장소 증가분의 상한이다.
 */

export interface GithubThumbnailOptions {
  readonly token: string;
  readonly owner: string;
  readonly repo: string;
  readonly branch: string;
  /** 저장소 루트 기준, 사이트 디렉터리들이 모여 있는 경로 */
  readonly sitesRoot: string;
}

/** 사이트가 주소 루트로 서빙하는 디렉터리 */
const PUBLIC_DIR_NAME = "public";

/** 내용에서 뽑은 지문. 파일 모드와 **같은 계산**이라 두 모드가 같은 이름을 만든다 */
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

export function createGithubThumbnailStore(
  options: GithubThumbnailOptions,
): ThumbnailStore {
  const client: GithubClient = createGithubClient({
    token: options.token,
    owner: options.owner,
    repo: options.repo,
    branch: options.branch,
  });

  const publicPath = (site: string): string => {
    assertSafeSegment(site, "사이트 주소");
    return `${options.sitesRoot}/${site}/${PUBLIC_DIR_NAME}`;
  };

  /** 사이트 기준 경로를 저장소 경로로 푼다. 모양이 어긋나면 `null` */
  const resolve = (site: string, sitePath: string): string | null =>
    isThumbnailPath(sitePath) ? `${publicPath(site)}${sitePath}` : null;

  /** 있으면 지운다. 없는 것을 지우는 것은 오류가 아니다 */
  async function removeAt(path: string, message: string): Promise<void> {
    const existing = await client.readBinaryFile(path).catch(() => null);
    if (existing === null) return;
    await client.deleteFile(path, existing.sha, message);
  }

  return {
    async save(
      site: string,
      menuSlug: string,
      slug: string,
      image: ThumbnailImage,
    ): Promise<string> {
      assertSafeSegment(menuSlug, "메뉴 이름");
      assertSafeSegment(slug, "주소");

      const sitePath = toThumbnailPath(
        menuSlug,
        slug,
        image.extension,
        digestOf(image.bytes),
      );
      const path = `${publicPath(site)}${sitePath}`;

      /*
       * 같은 그림을 다시 올리면 지문도 같아 같은 파일에 닿는다. 그때는 sha 가 필요하다.
       *
       * **옛 파일을 여기서 치우지 않는다.** 그림이 바뀌면 경로가 바뀌므로 무엇이 옛 것인지는
       * 글에 적힌 경로를 아는 쪽이 정확히 안다 (`discardThumbnail`).
       */
      const existing = await client.readBinaryFile(path).catch(() => null);
      if (existing === null) {
        await client.writeBinaryFile(
          path,
          image.bytes,
          `content(${site}/${menuSlug}): 썸네일 등록 ${slug}`,
        );
      }

      return sitePath;
    },

    async delete(site: string, sitePath: string): Promise<void> {
      const path = resolve(site, sitePath);
      if (path === null) return;
      await removeAt(path, `content(${site}): 썸네일 삭제`);
    },

    async read(site: string, sitePath: string): Promise<ThumbnailFile | null> {
      if (!SAFE_SEGMENT.test(site)) return null;

      const path = resolve(site, sitePath);
      if (path === null) return null;

      const file = await client.readBinaryFile(path).catch(() => null);
      if (file === null) return null;

      const extension = sitePath.slice(sitePath.lastIndexOf(".") + 1);
      const contentType = CONTENT_TYPE[extension];
      // 경로 검사가 확장자를 이미 좁혔으므로 여기서 모르는 형식이 나올 수 없다
      if (contentType === undefined) return null;

      return { bytes: file.bytes, contentType };
    },
  };
}
