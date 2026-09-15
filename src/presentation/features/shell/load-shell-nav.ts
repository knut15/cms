import { cache } from "react";

import type { SiteLinkDto } from "@/application";
import { getCmsMenu, getSiteLinks, resolveMenuOrder } from "@/application";
import { createDashboardDeps } from "@/composition";
import { NAV_CATALOG_KEYS } from "@/presentation/components/nav-catalog";

/**
 * 루트 레이아웃이 사이드바를 그리는 데 필요한 값.
 *
 * **실패해도 화면을 막지 않는다.** 이 조회는 로그인 화면을 포함한 모든 요청에서 돌고,
 * 권한이 없으면 유스케이스가 던진다. 그때 레이아웃이 함께 무너지면 로그인조차 못 한다 —
 * 그래서 실패를 잡아 카탈로그 기본값으로 되돌린다. 보호는 각 화면의 가드가 한다.
 *
 * `cache()` 로 감싸 한 요청 안의 중복 호출을 접는다.
 */
export interface ShellNav {
  readonly menuKeys: readonly string[];
  readonly siteLinks: readonly SiteLinkDto[];
}

type Deps = ReturnType<typeof createDashboardDeps>;

async function loadMenuKeys(deps: Deps): Promise<readonly string[]> {
  try {
    const dto = await getCmsMenu(deps);
    return resolveMenuOrder(dto.settings, NAV_CATALOG_KEYS);
  } catch {
    // 저장된 구성을 못 읽으면 카탈로그 순서 그대로다. 사이드바가 사라지는 것보다 낫다
    return NAV_CATALOG_KEYS;
  }
}

async function loadSiteLinks(deps: Deps): Promise<readonly SiteLinkDto[]> {
  try {
    return await getSiteLinks(deps);
  } catch {
    // 하위 목록만 비고 "사이트" 항목 자체는 남는다 — 거기서 다시 시도할 수 있다
    return [];
  }
}

export const loadShellNav = cache(async (): Promise<ShellNav> => {
  const deps = createDashboardDeps();

  const [menuKeys, siteLinks] = await Promise.all([
    loadMenuKeys(deps),
    loadSiteLinks(deps),
  ]);

  return { menuKeys, siteLinks };
});
