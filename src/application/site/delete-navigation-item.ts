import { requireAdmin } from "@/application/auth/session";
import type { SiteActionResult } from "@/application/site/dto";
import { discardThumbnail } from "@/application/site/thumbnail-upload";
import type { DashboardDeps } from "@/application/ports";

/**
 * 메뉴를 삭제한다. **그 메뉴의 항목도 함께 사라진다** (포트 계약).
 *
 * 삭제 대상을 사이트 범위로 다시 확인한다 — 화면이 넘긴 id 를 그대로 믿으면
 * 다른 사이트의 메뉴를 지우는 요청도 통과한다.
 *
 * 딸린 글의 **썸네일 이미지까지 치운다.** 글은 메뉴 디렉터리와 함께 사라지지만
 * 이미지는 `public/` 에 따로 살아서, 남겨 두면 아무도 가리키지 않는 파일이 쌓인다.
 */
export async function deleteNavigationItem(
  deps: DashboardDeps,
  input: { siteSlug: string; id: string },
): Promise<SiteActionResult> {
  await requireAdmin(deps);

  const site = await deps.sites.findSiteBySlug(input.siteSlug);
  if (site === null) {
    return { ok: false, message: "사이트를 찾을 수 없습니다." };
  }

  const menus = await deps.sites.listNavigation(site.id);
  const target = menus.find((item) => item.id === input.id);
  if (target === undefined) {
    return { ok: true, message: "이미 삭제된 메뉴입니다." };
  }

  // 지우기 **전에** 읽는다. 지운 뒤에는 어떤 이미지가 딸려 있었는지 알 수 없다
  const entries = await deps.sites.listEntries({ navIds: [target.id] });

  await deps.sites.deleteNavigation(target.id);

  for (const entry of entries) {
    await discardThumbnail(deps, site.id, entry.thumbnail, null);
  }

  const count = entries.length;
  return {
    ok: true,
    message:
      count === 0
        ? `메뉴 '${target.label}' 을(를) 삭제했습니다.`
        : `메뉴 '${target.label}' 과(와) 글 ${count}건을 삭제했습니다.`,
  };
}
