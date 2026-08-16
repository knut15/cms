import type { Metadata } from "next";

import { SettingsScreen } from "@/presentation/features/settings/SettingsScreen";

export const metadata: Metadata = { title: "설정" };

/**
 * 이 화면은 `searchParams` 를 읽지 않아 기본값이면 빌드 시점에 정적 생성된다.
 * 그러면 AC-012 의 데이터 원본 판정(환경 변수)이 **빌드 시점 값으로 고정**되어,
 * 배포 뒤 `.env` 를 채워도 화면이 계속 "목 데이터 사용 중" 을 말한다.
 * 요청 시점 값이어야 하므로 동적 렌더링으로 고정한다 — 캐시하지 않는 쪽을 고른다.
 */
export const dynamic = "force-dynamic";

/**
 * `/settings` 라우트. 얇게 유지한다 — 피처 컴포넌트를 배치만 한다.
 * 데이터 원본 판정(AC-012)은 요청마다 달라질 수 있으므로 캐시하지 않는다.
 */
export default function SettingsPage() {
  return <SettingsScreen />;
}
