import { cache } from "react";

import { getAppDashboard } from "@/application";
import type { AppDashboardDto } from "@/application";
import { createDashboardDeps } from "@/composition";

/**
 * `/apps/[appId]` 화면의 데이터 진입점.
 *
 * `getAppDashboard` 는 **없는 앱에 `null` 을 돌려준다. 예외를 던지지 않는다** (AC-003) —
 * 404 로 바꿀지는 라우트의 결정이고 유스케이스는 프레임워크를 모른다.
 *
 * `cache()` 로 요청 단위 메모이제이션을 건다. `page.tsx` 의 404 판정과 각 영역의 조회가
 * 같은 `appId` 로 이 함수를 여러 번 부르지만 실제 조회는 요청당 한 번이다.
 */
export const loadAppDashboard = cache(
  (appId: string): Promise<AppDashboardDto | null> =>
    getAppDashboard(createDashboardDeps(), appId),
);

/** 404 판정 결과. 조회 자체가 실패하면 "모른다" 이고, 그때는 404 로 내리지 않는다 */
export type AppPresence = "found" | "missing" | "unknown";

/**
 * appId 가 존재하는 앱인지 판정한다 (AC-003).
 *
 * 조회가 **실패**했을 때 `missing` 으로 떨어뜨리지 않는 이유: 일시적인 조회 실패를
 * 404 로 바꾸면 존재하는 앱이 사라진 것처럼 보이고, 영역 단위 에러 패널(AC-008)로
 * 복구할 기회도 없어진다. 실패는 `unknown` 으로 두고 화면이 영역별 에러를 그리게 한다.
 */
export async function resolveAppPresence(appId: string): Promise<AppPresence> {
  try {
    return (await loadAppDashboard(appId)) === null ? "missing" : "found";
  } catch {
    return "unknown";
  }
}
