import { THUMBNAIL_ERROR_MESSAGE } from "@/application/site/messages";
import type { DashboardDeps } from "@/application/ports";
import { validateThumbnailUpload } from "@/domain/site/thumbnail";

/**
 * 화면에서 올라온 이미지. 파일 객체가 아니라 **바이트와 메타만** 받는다 —
 * `File` 은 브라우저 API 라 이 레이어가 알 것이 아니고, 서버 액션이 이미 읽어 올 수 있다.
 */
export interface ThumbnailUpload {
  readonly bytes: Uint8Array;
  /** 브라우저가 붙인 MIME. 도메인이 이 값으로 형식을 판정한다 */
  readonly type: string;
  readonly size: number;
}

export type ThumbnailSaveResult =
  | { readonly ok: true; readonly path: string | null }
  | { readonly ok: false; readonly message: string };

/**
 * 이번 저장의 썸네일 경로를 정한다. **추가와 수정이 같은 규칙을 쓴다.**
 *
 * 세 갈래다.
 * - 새 이미지가 왔다 → 저장하고 그 경로를 쓴다
 * - 안 왔다 → 폼이 되돌려 준 기존 경로(`current`)를 그대로 쓴다. 제거했으면 `null` 이다
 * - 둘 다 없다 → `null` 이고, 사이트는 지금처럼 주소에서 만든 그림을 그린다
 *
 * 저장할 데가 없는 배선(`deps.thumbnails === null`)에서 이미지가 오면 거절한다 —
 * 조용히 버리면 올렸다고 생각한 그림이 영영 나타나지 않는다.
 */
export async function resolveThumbnail(
  deps: DashboardDeps,
  input: {
    siteId: string;
    menuSlug: string;
    slug: string;
    /** 폼이 들고 있던 기존 경로. 제거했으면 `null` */
    current: string | null;
    upload: ThumbnailUpload | null;
  },
): Promise<ThumbnailSaveResult> {
  if (input.upload === null) {
    return { ok: true, path: input.current };
  }

  const store = deps.thumbnails;
  if (store === null) {
    return { ok: false, message: THUMBNAIL_ERROR_MESSAGE["store-missing"] };
  }

  const validated = validateThumbnailUpload(input.upload);
  if (!validated.ok) {
    return { ok: false, message: THUMBNAIL_ERROR_MESSAGE[validated.error] };
  }

  const path = await store.save(input.siteId, input.menuSlug, input.slug, {
    bytes: input.upload.bytes,
    extension: validated.extension,
  });
  return { ok: true, path };
}

/**
 * 더는 쓰이지 않는 이미지를 치운다. **경로가 달라졌을 때만** 지운다.
 *
 * 같은 경로에 덮어쓴 경우까지 지우면 방금 저장한 파일을 지우게 된다.
 * 실패는 삼킨다 — 이미지를 못 지운 것이 글 저장을 되돌릴 이유는 아니고,
 * 남은 파일은 다음 저장에서 같은 이름으로 덮인다.
 */
export async function discardThumbnail(
  deps: DashboardDeps,
  siteId: string,
  previous: string | null,
  next: string | null,
): Promise<void> {
  if (previous === null || previous === next) return;

  const store = deps.thumbnails;
  if (store === null) return;

  await store.delete(siteId, previous).catch(() => undefined);
}
