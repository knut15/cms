import { cache } from "react";

import { getOverview } from "@/application";
import type { OverviewDto } from "@/application";
import { createDashboardDeps } from "@/composition";

/**
 * `/` 화면의 데이터 진입점.
 *
 * **`page.tsx` 가 아니라 여기서 배선한다.** `src/app/` 은 라우팅 결정만 하고,
 * 데이터를 가져오는 것은 피처 컴포넌트의 몫이다 (`.curvez/architecture.md` 의 `## 권고`).
 * `@/composition` 은 아키텍처의 `## 예외` 가 지정한 유일한 배선 지점이라 import 할 수 있다 —
 * `@/infrastructure/**` 를 직접 참조하면 ARCH-013 위반이다.
 *
 * `cache()` 로 감싸는 이유: 영역(KPI·추이·구성·비교·앱 요약·최근 활동)마다 자기 데이터를
 * 직접 가져오게 두면 한 요청에서 유스케이스가 여섯 번 돈다. React 의 요청 단위
 * 메모이제이션이 같은 요청 안의 호출을 하나로 접어 준다 — 영역은 상위에서 prop 을
 * 길게 내려받지 않고도 각자 호출할 수 있다.
 *
 * **캐시는 요청 범위뿐이다.** `'use cache'` 를 쓰지 않는다 (`cacheComponents` 가 꺼져 있고,
 * 이 데이터는 요청 시점 데이터다).
 */
export const loadOverview = cache(
  (): Promise<OverviewDto> => getOverview(createDashboardDeps()),
);
