import type { Metadata } from "next";

import { ActivityScreen } from "@/presentation/features/activity/ActivityScreen";

export const metadata: Metadata = { title: "활동" };

/**
 * `/activity` 라우트. 얇게 유지한다 — `searchParams` 만 읽어 인자로 넘긴다.
 * `searchParams` 를 읽으므로 동적 렌더링이며 캐시하지 않는다.
 */
export default async function ActivityPage(props: PageProps<"/activity">) {
  return <ActivityScreen searchParams={await props.searchParams} />;
}
