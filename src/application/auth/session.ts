import type { Admin } from "@/domain/admin/admin";
import { isAllowedAdmin, normalizeEmail } from "@/domain/admin/admin";
import type { DashboardDeps } from "@/application/ports";

/**
 * 세션 판정 결과.
 *
 * **`unauthenticated` 와 `forbidden` 을 나눈다.** 합치면 allowlist 에 없는 계정으로
 * 들어온 사람에게 로그인 화면만 반복해서 보여주게 되고, 그 사람은 자기가 왜 못 들어가는지
 * 알 방법이 없어 같은 계정으로 계속 시도한다.
 */
export type SessionResult =
  | { readonly status: "authenticated"; readonly admin: Admin }
  | { readonly status: "unauthenticated" }
  | { readonly status: "forbidden"; readonly email: string };

/**
 * 지금 요청의 세션을 판정한다.
 *
 * 인증(누구인가)은 포트가, 인가(관리자인가)는 이 레이어가 한다.
 */
export async function getSession(deps: DashboardDeps): Promise<SessionResult> {
  const email = await deps.auth.getSignedInEmail();
  if (email === null) {
    return { status: "unauthenticated" };
  }

  if (!isAllowedAdmin(email, await resolveAllowlist(deps))) {
    return { status: "forbidden", email: normalizeEmail(email) };
  }

  return {
    status: "authenticated",
    admin: { id: normalizeEmail(email), email: normalizeEmail(email) },
  };
}

/**
 * 통과시킬 주소 전부 — 설정(`ADMIN_EMAILS`)과 저장소를 합친 것.
 *
 * **저장소 조회가 실패해도 설정 쪽은 살린다.** DB 가 잠깐 응답하지 않는다고
 * 관리자 전원이 잠기면, 그 상태를 고치러 들어갈 방법도 함께 사라진다.
 * 반대로 저장소만 믿고 설정을 버리면 테이블을 비운 순간 같은 일이 생긴다.
 */
async function resolveAllowlist(
  deps: DashboardDeps,
): Promise<readonly string[]> {
  try {
    const stored = await deps.admins.listAdminEmails();
    return [...deps.adminAllowlist, ...stored.map((row) => row.email)];
  } catch {
    return deps.adminAllowlist;
  }
}

/** `requireAdmin` 이 던지는 오류. 화면은 `reason` 으로 문구를 가른다 */
export class AccessDeniedError extends Error {
  readonly reason: "unauthenticated" | "forbidden";

  constructor(reason: "unauthenticated" | "forbidden") {
    super(
      reason === "unauthenticated"
        ? "로그인이 필요합니다"
        : "이 계정은 관리자로 등록되어 있지 않습니다",
    );
    this.name = "AccessDeniedError";
    this.reason = reason;
  }
}

/**
 * 유스케이스 진입부의 방어선.
 *
 * **`proxy` 의 검사만 믿지 않는다.** `proxy` 는 쿠키만 읽는 낙관적 검사라
 * 쿠키가 위조·만료됐거나 라우트가 프록시 matcher 를 비껴가면 통과한다.
 * 실제 검사는 데이터에 가장 가까운 이 지점에서 한다 —
 * Next.js 인증 가이드가 Data Access Layer 라고 부르는 자리다.
 *
 * 화면이 이미 `getSession` 으로 걸러 리다이렉트하므로 정상 흐름에서는 던지지 않는다.
 * 던진다면 그 자체가 화면 쪽 가드가 빠진 경로라는 신호다.
 */
export async function requireAdmin(deps: DashboardDeps): Promise<Admin> {
  const session = await getSession(deps);
  if (session.status === "authenticated") {
    return session.admin;
  }
  throw new AccessDeniedError(session.status);
}
