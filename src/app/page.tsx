import { OverviewScreen } from "@/presentation/features/overview/OverviewScreen";

/**
 * `/` — 개요 (screen-id `overview`).
 *
 * **얇게 유지한다** (`.curvez/architecture.md` 의 `## 권고`). 데이터를 조립하거나 계산하지 않고
 * 피처 컴포넌트를 배치하기만 한다. 조회와 배선(`createDashboardDeps`)은
 * `src/presentation/features/overview/loader.ts` 가 맡는다.
 *
 * `force-dynamic` 인 이유: 이 화면의 값은 전부 요청 시점 데이터다.
 * `cacheComponents` 가 꺼져 있어 `'use cache'` 를 쓸 수 없고, 캐시 전략을 정할 근거도 없다.
 * 잘못 캐시하면 낡은 지표가 보이지만 캐시하지 않으면 느려질 뿐이다 — 되돌리기 비용이 비대칭이다.
 */
export const dynamic = "force-dynamic";

export default function Page() {
  return <OverviewScreen />;
}
