import type {
  AuthActionResult,
  AuthDescription,
  AuthPort,
} from "@/domain/ports";

/**
 * 인증이 배선되지 않았을 때의 어댑터.
 *
 * 두 가지 다른 상황을 하나의 구현으로 처리한다.
 *
 * | `AUTH_DISABLED=true` | 로컬에서 화면만 보려는 경우. `localAdminEmail` 로 통과시킨다 |
 * | 설정 누락 | 아무도 통과시키지 않는다. 로그인도 불가능하다 |
 *
 * **설정 누락일 때 통과시키지 않는 것이 이 파일의 존재 이유다.** 환경 변수를 빠뜨린
 * 배포에서 인증이 조용히 꺼지면 관리자 화면이 무인증으로 공개된다.
 * 잠긴 화면은 불편이지만 열린 화면은 사고다.
 */
export interface DisabledAuthOptions {
  readonly reason: string;
  readonly allowlistCount: number;
  /**
   * `AUTH_DISABLED=true` 일 때 통과시킬 이메일. `null` 이면 아무도 통과하지 못한다.
   * allowlist 의 첫 항목을 쓰고, allowlist 마저 비면 `null` 이다.
   */
  readonly localAdminEmail: string | null;
}

export function createDisabledAuth(options: DisabledAuthOptions): AuthPort {
  const describe = (): AuthDescription => ({
    mode: "disabled",
    detail: options.reason,
    allowlistCount: options.allowlistCount,
  });

  const unavailable: AuthActionResult = {
    ok: false,
    message:
      "인증이 설정되지 않아 로그인할 수 없습니다. /settings 화면에서 무엇이 비었는지 확인하세요.",
  };

  return {
    describe,
    getSignedInEmail: async () => options.localAdminEmail,
    sendMagicLink: async () => unavailable,
    verifyMagicLink: async () => unavailable,
    signOut: async () => {
      // 유지할 세션이 없다
    },
  };
}
