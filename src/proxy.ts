import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * 요청 전 낙관적 검사 (Next.js 16 에서 `middleware` 가 `proxy` 로 바뀌었다).
 *
 * **이것은 방어선이 아니다.** 모든 라우트에서 돌고 prefetch 에도 걸리므로
 * DB 를 치면 안 되고, 여기서 하는 일은 **쿠키 유무만 보고 로그인 화면으로 돌리는 것**뿐이다.
 * 쿠키가 위조·만료됐는지는 판정하지 않는다.
 *
 * 실제 검사는 데이터에 가장 가까운 곳에서 한다 — `application` 의 유스케이스마다
 * `requireAdmin(deps)` 가 있고, 그것이 `auth.getUser()` 로 공급자에게 검증을 요청한다.
 * Next.js 인증 가이드가 Data Access Layer 라고 부르는 자리다.
 *
 * 이 파일은 `src/app/` 과 같은 층의 진입점이라 **presentation 레이어**로 취급한다.
 * `@/infrastructure/**` 를 참조하지 않는다 (ARCH-017).
 */

/** 로그인하지 않아도 되는 경로 */
const PUBLIC_PREFIXES = ["/login", "/auth/"] as const;

/**
 * 인증이 명시적으로 꺼져 있으면 프록시도 비켜선다.
 *
 * **이 파일이 환경 변수를 읽는 유일한 지점이고, 읽는 변수도 이것 하나다** —
 * `.curvez/architecture.md` 의 `## 예외` 에 기록된 예외다.
 * 이 값을 모르면 `AUTH_DISABLED=true` 인 로컬에서 세션 쿠키가 없어 모든 요청이
 * `/login` 으로 튕기고, 로그인 화면은 인증이 꺼져 있으니 다시 `/` 로 보내
 * **무한 리다이렉트**가 된다.
 *
 * 키를 읽지 않는다는 점이 중요하다. 이 변수는 비밀값이 아니라 스위치다.
 */
function isAuthBypassed(): boolean {
  return (process.env.AUTH_DISABLED ?? "").trim().toLowerCase() === "true";
}

/**
 * Supabase 세션 쿠키의 이름은 `sb-<project-ref>-auth-token` 이다.
 * 프로젝트 ref 를 여기서 알 수 없으므로 **모양으로** 찾는다.
 *
 * 값이 유효한지는 보지 않는다. 유효성 판정은 이 계층의 몫이 아니다.
 */
function hasSessionCookie(request: NextRequest): boolean {
  return request.cookies
    .getAll()
    .some(
      (cookie) =>
        cookie.name.startsWith("sb-") &&
        cookie.name.includes("-auth-token") &&
        cookie.value !== "",
    );
}

export function proxy(request: NextRequest): NextResponse {
  const { pathname, search } = request.nextUrl;

  if (isAuthBypassed()) {
    return NextResponse.next();
  }

  if (PUBLIC_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
    return NextResponse.next();
  }

  if (hasSessionCookie(request)) {
    return NextResponse.next();
  }

  // 로그인 뒤 원래 가려던 곳으로 돌려보내기 위해 경로를 남긴다.
  // **경로만** 담는다 — 절대 URL 을 그대로 받으면 외부 도메인으로 튕기는 통로가 된다.
  const loginUrl = new URL("/login", request.url);
  const target = `${pathname}${search}`;
  if (target !== "/") {
    loginUrl.searchParams.set("next", target);
  }
  return NextResponse.redirect(loginUrl);
}

export const config = {
  /**
   * 정적 자산과 이미지 최적화 요청은 제외한다. 그 밖에는 전부 통과시킨다 —
   * 인증에서는 프록시가 모든 라우트에서 도는 편이 낫다(빠뜨린 경로가 곧 구멍이다).
   */
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
