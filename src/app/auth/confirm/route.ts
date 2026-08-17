import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { confirmMagicLink } from "@/application";
import { createDashboardDeps } from "@/composition";

/**
 * `/auth/confirm` — 메일 링크가 돌아오는 지점.
 *
 * **서버 액션이 아니라 route handler 인 이유:** 이 URL 은 메일 클라이언트가 여는
 * 외부 진입점이다. 서버 액션은 이 앱 UI 에서 부르는 것이고 공개 계약이 아니다.
 *
 * 세션 쿠키는 `verifyOtp` 가 이 응답에 쓴다. Route handler 는 렌더 중이 아니라
 * 쿠키를 쓸 수 있다 — 서버 컴포넌트에서 같은 일을 하면 조용히 실패한다.
 */
export async function GET(request: NextRequest): Promise<NextResponse> {
  const { searchParams, origin } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash") ?? "";

  // 경로만 허용한다. 절대 URL 을 그대로 받으면 로그인 직후 외부 도메인으로 튕기는
  // 오픈 리다이렉트가 된다 — 메일 링크는 공격자가 값을 정할 수 있는 통로다.
  const rawNext = searchParams.get("next") ?? "/";
  const next = rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/";

  const result = await confirmMagicLink(createDashboardDeps(), tokenHash);

  if (!result.ok) {
    const failed = new URL("/login", origin);
    failed.searchParams.set("expired", "1");
    return NextResponse.redirect(failed);
  }

  return NextResponse.redirect(new URL(next, origin));
}
