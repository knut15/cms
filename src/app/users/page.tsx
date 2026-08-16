import type { Metadata } from "next";

import { UsersScreen } from "@/presentation/features/users/UsersScreen";

export const metadata: Metadata = { title: "사용자" };

/**
 * `/users` 라우트. 얇게 유지한다 — `searchParams` 만 읽어 인자로 넘긴다.
 * `searchParams` 를 읽으므로 동적 렌더링이며 캐시하지 않는다 (D-004).
 */
export default async function UsersPage(props: PageProps<"/users">) {
  return <UsersScreen searchParams={await props.searchParams} />;
}
