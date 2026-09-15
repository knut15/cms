import { requireAdmin } from "@/application/auth/session";
import { PRESET_ERROR_MESSAGE } from "@/application/preset/messages";
import type { SiteActionResult } from "@/application/site/dto";
import type { ThumbnailUpload } from "@/application/site/thumbnail-upload";
import type { DashboardDeps } from "@/application/ports";
import { validatePresetDraft } from "@/domain/preset/preset";
import { validateThumbnailUpload } from "@/domain/site/thumbnail";
import { THUMBNAIL_ERROR_MESSAGE } from "@/application/site/messages";

/**
 * 프리셋 한 장의 글자와 사진을 고친다. **추가·삭제는 없다** — 자리가 정해진 열두 장이다.
 *
 * 사진은 글자와 **같은 저장을 탄다.** 따로 나누면 사진만 바꾸고 저장을 안 누르는 상태가
 * 생기고, 그때 파일에는 새 사진이 있는데 글에는 옛 경로가 남는다.
 */
export async function updatePreset(
  deps: DashboardDeps,
  input: {
    siteSlug: string;
    stem: string;
    name: string;
    mood: string;
    note: string;
    /** 이번에 올린 사진. 없으면 `null` 이고 기존 사진을 그대로 둔다 */
    photo: ThumbnailUpload | null;
  },
): Promise<SiteActionResult> {
  await requireAdmin(deps);

  const repository = deps.presets;
  if (repository === null) {
    return { ok: false, message: "이 사이트는 프리셋을 다루지 않습니다." };
  }

  const site = await deps.sites.findSiteBySlug(input.siteSlug);
  if (site === null) {
    return { ok: false, message: "사이트를 찾을 수 없습니다." };
  }

  const validated = validatePresetDraft(input);
  if (!validated.ok) {
    return { ok: false, message: PRESET_ERROR_MESSAGE[validated.error] };
  }

  const updated = await repository.updatePreset(
    site.id,
    input.stem,
    validated.value,
  );
  if (updated === null) {
    return { ok: false, message: "프리셋을 찾을 수 없습니다." };
  }

  if (input.photo === null) {
    return { ok: true, message: `'${updated.name}' 을(를) 저장했습니다.` };
  }

  const store = deps.thumbnails;
  if (store === null) {
    return { ok: false, message: THUMBNAIL_ERROR_MESSAGE["store-missing"] };
  }

  const image = validateThumbnailUpload(input.photo);
  if (!image.ok) {
    return { ok: false, message: THUMBNAIL_ERROR_MESSAGE[image.error] };
  }

  /*
   * 사진은 썸네일과 **같은 자리**에 둔다(`public/thumbnails/presets/…`).
   * 전에는 `public/demo/<stem>-before.webp` 라는 고정 이름이었는데, 이름이 고정이면
   * 그림을 바꿔도 주소가 그대로라 브라우저가 옛 그림을 계속 내놓는다.
   * 새 경로는 파일에 값으로 적히므로 사이트는 그것을 그대로 읽는다.
   */
  const photoPath = await store.save(site.id, "presets", input.stem, {
    bytes: input.photo.bytes,
    extension: image.extension,
  });

  const withPhoto = await repository.setPresetPhoto(
    site.id,
    input.stem,
    photoPath,
  );
  if (withPhoto === null) {
    return { ok: false, message: "프리셋을 찾을 수 없습니다." };
  }

  // 옛 사진은 지우지 않는다 — `public/demo/` 의 원본은 파이썬 파이프라인이 쓰는 입력이다
  return {
    ok: true,
    message: `'${withPhoto.name}' 을(를) 저장하고 사진을 바꿨습니다.`,
  };
}
