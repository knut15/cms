import type { Metadata } from "next";

import { PresetScreen } from "@/presentation/features/preset/PresetScreen";

export const metadata: Metadata = { title: "프리셋" };

/**
 * `/sites/[site]/presets` 라우트.
 *
 * **얇게 유지한다** (`.curvez/architecture.md` `## 권고`) — 파라미터만 읽어 넘긴다.
 * 프리셋 데이터가 없는 사이트면 화면이 `notFound()` 를 부른다.
 */
export default async function PresetPage(
  props: PageProps<"/sites/[site]/presets">,
) {
  const { site } = await props.params;
  return <PresetScreen siteSlug={site} />;
}
