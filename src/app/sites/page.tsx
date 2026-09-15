import type { Metadata } from "next";

import { SiteListScreen } from "@/presentation/features/site/SiteListScreen";

export const metadata: Metadata = { title: "사이트" };

/**
 * 관리 화면은 캐시하지 않는다.
 *
 * 이 페이지는 `searchParams` 를 읽지 않아 기본값으로는 정적 프리렌더 대상이 된다.
 * 그러면 빌드 시점의 사이트 목록이 배포에 굳는다 — 인증이 켜지면 쿠키를 읽어
 * 자연히 동적이 되지만, 그 부수 효과에 기대지 않고 명시한다.
 */
export const dynamic = "force-dynamic";

export default function SitesPage() {
  return <SiteListScreen />;
}
