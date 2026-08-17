import type { Clock, DashboardDeps } from "@/application";
import { createAuthAdapters } from "@/infrastructure/auth";
import { readAuthConfig } from "@/infrastructure/config/auth-config";
import { readDataSourceConfig } from "@/infrastructure/config/data-source-config";
import { createMockAdapters } from "@/infrastructure/mock";
import { createSupabaseAdapters } from "@/infrastructure/supabase";

/**
 * 컴포지션 루트 — **유일한 배선 지점**이다.
 *
 * 이 파일만 `@/infrastructure/**` 를 import 할 수 있다
 * (`.curvez/architecture.md` 의 `## 예외`). 프레임워크와 화면은 여전히 금지고 lint 가 막는다.
 *
 * 여기에는 **배선만** 둔다. 100줄을 넘으면 배선 외의 로직이 들어간 것이니 그때 분할한다.
 *
 * ⚠️ 서버 전용이다. `@/infrastructure/config` 가 service role 키를 읽으므로
 * 클라이언트 컴포넌트에서 이 파일을 import 하면 안 된다.
 */

/** `Clock` 의 실제 구현. 도메인·유스케이스는 시각을 직접 읽지 않고 이것을 주입받는다 */
const systemClock: Clock = {
  now: () => new Date(),
};

/**
 * 대시보드 유스케이스가 쓸 구현체를 고르고 묶는다 (AC-012).
 *
 * Supabase 환경변수가 **둘 다** 있으면 Supabase 구현, 하나라도 없으면 목 구현이다.
 * 판정 자체는 `@/infrastructure/config` 가 하고 여기서는 결과만 읽는다 —
 * 환경 변수를 읽는 지점을 하나로 좁혀 두어야 키가 어디로 새는지 추적할 수 있다.
 */
export function createDashboardDeps(): DashboardDeps {
  const config = readDataSourceConfig();
  // 인증 배선은 데이터 배선과 **독립이다.** Supabase 를 데이터로 쓰면서 인증만 꺼 둘 수도,
  // 목 데이터를 보면서 실제 로그인을 요구할 수도 있다. 두 판정을 묶으면 그 조합이 사라진다.
  const { auth, adminAllowlist } = createAuthAdapters(readAuthConfig());

  if (config.mode === "supabase") {
    return {
      ...createSupabaseAdapters({
        url: config.url,
        serviceRoleKey: config.serviceRoleKey,
        now: () => systemClock.now(),
      }),
      clock: systemClock,
      auth,
      adminAllowlist,
    };
  }

  return {
    ...createMockAdapters({
      now: () => systemClock.now(),
      reason: config.reason,
    }),
    clock: systemClock,
    auth,
    adminAllowlist,
  };
}
