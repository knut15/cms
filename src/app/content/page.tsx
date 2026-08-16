import type { Metadata } from "next";

import { ContentScreen } from "@/presentation/features/content/ContentScreen";

export const metadata: Metadata = { title: "콘텐츠" };

/**
 * `/content` 라우트.
 *
 * **얇게 유지한다** (`.curvez/architecture.md` `## 권고`) — 데이터를 조립하거나 계산하지 않고
 * `searchParams` 만 읽어 피처 컴포넌트에 인자로 넘긴다.
 * `searchParams` 를 읽으므로 이 페이지는 동적 렌더링이 된다. 캐시하지 않는다 (D-004).
 */
export default async function ContentPage(props: PageProps<"/content">) {
  return <ContentScreen searchParams={await props.searchParams} />;
}
