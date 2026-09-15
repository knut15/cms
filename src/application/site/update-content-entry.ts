import { requireAdmin } from "@/application/auth/session";
import type { SiteActionResult } from "@/application/site/dto";
import { ENTRY_ERROR_MESSAGE } from "@/application/site/messages";
import type { ThumbnailUpload } from "@/application/site/thumbnail-upload";
import {
  discardThumbnail,
  resolveThumbnail,
} from "@/application/site/thumbnail-upload";
import type { DashboardDeps } from "@/application/ports";
import { resolvePublishedOn, validateEntryDraft } from "@/domain/site/entry";

/**
 * 항목을 수정한다. 추가와 **같은 검증**을 쓴다 (`validateEntryDraft`).
 *
 * 발행일은 손대지 않는다 — 이미 적혀 있으면 그대로 두고, 없던 항목이 이번에
 * 공개되면 그때 적는다 (`resolvePublishedOn`).
 *
 * 대상이 이미 지워졌으면 실패로 알린다 — 조용히 새로 만들면
 * 다른 창에서 지운 항목이 되살아난다.
 */
export async function updateContentEntry(
  deps: DashboardDeps,
  input: {
    id: string;
    /** 이미지를 어느 사이트에 둘지 정한다. 항목 id 를 뜯지 않으려고 따로 받는다 */
    siteSlug: string;
    /** 이미지가 들어갈 메뉴 디렉터리 */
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
    /** 폼이 들고 있던 기존 경로. 제거했으면 빈 문자열이다 */
    thumbnail: string;
    /** 이번에 올린 이미지. 없으면 `null` */
    thumbnailUpload: ThumbnailUpload | null;
  },
): Promise<SiteActionResult> {
  await requireAdmin(deps);

  const validated = validateEntryDraft(input);
  if (!validated.ok) {
    return { ok: false, message: ENTRY_ERROR_MESSAGE[validated.error] };
  }

  // 발행일 규칙이 **기존 값**에 달려 있으므로 먼저 읽는다
  const current = await deps.sites.findEntry(input.id);
  if (current === null) {
    return {
      ok: false,
      message: "이미 삭제된 항목입니다. 목록을 새로고침해 주세요.",
    };
  }

  const site = await deps.sites.findSiteBySlug(input.siteSlug);
  if (site === null) {
    return { ok: false, message: "사이트를 찾을 수 없습니다." };
  }

  // 이미지는 **글보다 먼저** 저장한다. 글에 적을 경로가 저장 결과에서 나오기 때문이다
  const thumbnail = await resolveThumbnail(deps, {
    siteId: site.id,
    menuSlug: input.menuSlug,
    slug: validated.value.slug,
    current: validated.value.thumbnail,
    upload: input.thumbnailUpload,
  });
  if (!thumbnail.ok) {
    return { ok: false, message: thumbnail.message };
  }

  const updated = await deps.sites.updateEntry(input.id, {
    ...validated.value,
    thumbnail: thumbnail.path,
    publishedOn: resolvePublishedOn({
      current: current.publishedOn,
      status: validated.value.status,
      now: deps.clock.now(),
    }),
  });
  if (updated === null) {
    return {
      ok: false,
      message: "이미 삭제된 항목입니다. 목록을 새로고침해 주세요.",
    };
  }

  // 글을 쓴 **뒤에** 옛 이미지를 치운다. 먼저 지우면 저장이 실패했을 때 그림만 사라진다
  await discardThumbnail(deps, site.id, current.thumbnail, updated.thumbnail);

  return { ok: true, message: `'${updated.title}' 을(를) 수정했습니다.` };
}
