import type { Metadata } from "next";

import { SiteNavigationScreen } from "@/presentation/features/site/SiteNavigationScreen";

export const metadata: Metadata = { title: "사이트 메뉴" };

/**
 * `/sites/[site]` 라우트. `site` 는 사이트의 슬러그다.
 *
 * **얇게 유지한다** (`.curvez/architecture.md` `## 권고`) — 파라미터만 읽어 넘긴다.
 */
export default async function SiteNavigationPage(
  props: PageProps<"/sites/[site]">,
) {
  const { site } = await props.params;
  return <SiteNavigationScreen siteSlug={site} />;
}
