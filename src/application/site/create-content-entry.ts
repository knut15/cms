import { requireAdmin } from "@/application/auth/session";
import type { SiteActionResult } from "@/application/site/dto";
import { ENTRY_ERROR_MESSAGE } from "@/application/site/messages";
import type { ThumbnailUpload } from "@/application/site/thumbnail-upload";
import { resolveThumbnail } from "@/application/site/thumbnail-upload";
import type { DashboardDeps } from "@/application/ports";
import { resolvePublishedOn, validateEntryDraft } from "@/domain/site/entry";

/**
 * 메뉴에 항목을 추가한다.
 *
 * 메뉴는 **사이트 범위의 슬러그로** 찾는다 — 화면이 아는 것이 주소이고,
 * 슬러그는 사이트 안에서만 유일하기 때문이다.
 *
 * 공개 상태로 추가하면 그 시점이 발행일로 적힌다. 초안이면 비어 있다.
 */
export async function createContentEntry(
  deps: DashboardDeps,
  input: {
    siteSlug: string;
    menuSlug: string;
    slug: string;
    title: string;
    summary: string;
    body: string;
    status: string;
    section: string;
    category: string;
    link: string;
    progress: string;
    tags: string;
    /** 이미 등록된 경로. 추가 폼에서는 늘 빈 문자열이다 */
    thumbnail: string;
    /** 이번에 올린 이미지. 없으면 `null` */
    thumbnailUpload: ThumbnailUpload | null;
  },
): Promise<SiteActionResult> {
  await requireAdmin(deps);

  const site = await deps.sites.findSiteBySlug(input.siteSlug);
  if (site === null) {
    return { ok: false, message: "사이트를 찾을 수 없습니다." };
  }

  const menu = await deps.sites.findNavigation(site.id, input.menuSlug);
  if (menu === null) {
    return { ok: false, message: "메뉴를 찾을 수 없습니다." };
  }

  const validated = validateEntryDraft(input);
  if (!validated.ok) {
    return { ok: false, message: ENTRY_ERROR_MESSAGE[validated.error] };
  }

  // 이미지는 **글보다 먼저** 저장한다. 글에 적을 경로가 저장 결과에서 나오기 때문이다
  const thumbnail = await resolveThumbnail(deps, {
    siteId: site.id,
    menuSlug: menu.slug,
    slug: validated.value.slug,
    current: validated.value.thumbnail,
    upload: input.thumbnailUpload,
  });
  if (!thumbnail.ok) {
    return { ok: false, message: thumbnail.message };
  }

  const created = await deps.sites.createEntry(menu.id, {
    ...validated.value,
    thumbnail: thumbnail.path,
    publishedOn: resolvePublishedOn({
      current: null,
      status: validated.value.status,
      now: deps.clock.now(),
    }),
  });
  return { ok: true, message: `'${created.title}' 을(를) 추가했습니다.` };
}
