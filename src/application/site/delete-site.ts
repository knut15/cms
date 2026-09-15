import { requireAdmin } from "@/application/auth/session";
import type { SiteActionResult } from "@/application/site/dto";
import { discardThumbnail } from "@/application/site/thumbnail-upload";
import type { DashboardDeps } from "@/application/ports";

/**
 * 사이트를 삭제한다. **그 사이트의 메뉴와 항목도 함께 사라진다** (포트 계약).
 *
 * 삭제 확인은 화면의 몫이다. 유스케이스가 되묻기 시작하면 스크립트에서 부를 수 없게 된다.
 */
export async function deleteSite(
  deps: DashboardDeps,
  id: string,
): Promise<SiteActionResult> {
  await requireAdmin(deps);

  const sites = await deps.sites.listSites();
  const target = sites.find((site) => site.id === id);
  if (target === undefined) {
    // 이미 지워진 것을 다시 지우는 것은 실패가 아니다. 결과는 같다
    return { ok: true, message: "이미 삭제된 사이트입니다." };
  }

  // 지우기 **전에** 읽는다. 지운 뒤에는 어떤 이미지가 딸려 있었는지 알 수 없다
  const menus = await deps.sites.listNavigation(id);
  const entries =
    menus.length === 0
      ? []
      : await deps.sites.listEntries({ navIds: menus.map((menu) => menu.id) });

  await deps.sites.deleteSite(id);

  for (const entry of entries) {
    await discardThumbnail(deps, id, entry.thumbnail, null);
  }

  return {
    ok: true,
    message: `사이트 '${target.name}' 과(와) 메뉴 ${menus.length}개 · 글 ${entries.length}건을 삭제했습니다.`,
  };
}
