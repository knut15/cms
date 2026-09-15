import { requireAdmin } from "@/application/auth/session";
import type { SiteActionResult } from "@/application/site/dto";
import type { DashboardDeps } from "@/application/ports";

/**
 * 메뉴를 한 칸 위나 아래로 옮긴다.
 *
 * **현재 순서를 읽어 통째로 다시 쓴다.** 두 메뉴의 값만 맞바꾸면 순서가 비어 있던
 * 메뉴들이 그대로 남아 다음 이동에서 자리가 튄다. 전체를 1..N 으로 다시 매기면
 * 한 번 옮길 때마다 목록이 정돈된다.
 */
export async function moveNavigationItem(
  deps: DashboardDeps,
  input: { siteSlug: string; slug: string; direction: "up" | "down" },
): Promise<SiteActionResult> {
  await requireAdmin(deps);

  const site = await deps.sites.findSiteBySlug(input.siteSlug);
  if (site === null) {
    return { ok: false, message: "사이트를 찾을 수 없습니다." };
  }

  const menus = await deps.sites.listNavigation(site.id);
  const slugs = menus.map((menu) => menu.slug);
  const index = slugs.indexOf(input.slug);
  if (index === -1) {
    return { ok: false, message: "메뉴를 찾을 수 없습니다." };
  }

  const target = input.direction === "up" ? index - 1 : index + 1;
  if (target < 0 || target >= slugs.length) {
    // 끝에서 더 밀어도 오류가 아니다. 버튼이 비활성이라 정상 흐름에서는 오지 않는다
    return { ok: true, message: "" };
  }

  const next = [...slugs];
  [next[index], next[target]] = [next[target], next[index]];

  await deps.sites.reorderNavigation(site.id, next);
  return { ok: true, message: "순서를 바꿨습니다." };
}
