import type { Metadata } from "next";

import { MenuEntriesScreen } from "@/presentation/features/site/MenuEntriesScreen";

export const metadata: Metadata = { title: "콘텐츠" };

/**
 * `/sites/[site]/[menu]` 라우트.
 *
 * 슬러그에 해당하는 사이트나 메뉴가 없으면 화면이 `notFound()` 를 부르고
 * 가장 가까운 `not-found.tsx` 가 렌더된다.
 */
export default async function MenuEntriesPage(
  props: PageProps<"/sites/[site]/[menu]">,
) {
  const { site, menu } = await props.params;
  const { section } = await props.searchParams;
  return (
    <MenuEntriesScreen
      siteSlug={site}
      menuSlug={menu}
      section={typeof section === "string" ? section : undefined}
    />
  );
}
