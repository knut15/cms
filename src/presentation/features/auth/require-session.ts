import { redirect } from "next/navigation";
import { cache } from "react";

import type { Admin } from "@/application";
import { getSession } from "@/application";
import { createDashboardDeps } from "@/composition";

/**
 * 화면 진입 가드.
 *
 * **각 화면 컴포넌트 맨 위에서 부른다.** 로더의 `try/catch` 안에서 부르면
 * `redirect()` 가 던지는 신호를 조회 실패로 오인해 에러 패널이 뜬다.
 *
 * 이것은 사용자 경험을 위한 가드이고, **보안 경계는 유스케이스의 `requireAdmin`** 이다.
 * 여기서 빠뜨린 화면이 있어도 데이터는 나가지 않는다.
 *
 * `cache()` 로 감싸 한 요청 안의 중복 호출을 접는다 — 화면이 여러 영역으로
 * 나뉘어 있어도 공급자에게 검증을 한 번만 요청한다.
 */
export const requireSession = cache(async (): Promise<Admin> => {
  const session = await getSession(createDashboardDeps());

  if (session.status === "authenticated") {
    return session.admin;
  }

  // 로그인은 했지만 관리자가 아닌 경우를 구분해 알린다.
  // 합치면 그 사람은 자기가 왜 못 들어가는지 모른 채 같은 계정으로 계속 시도한다.
  redirect(session.status === "forbidden" ? "/login?denied=1" : "/login");
});
