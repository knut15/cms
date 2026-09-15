/**
 * 인증 공급자와의 경계.
 *
 * **이 포트는 신원(authentication)만 다룬다.** "이 사람이 관리자인가"(authorization)는
 * `application` 이 `isAllowedAdmin` 으로 판정한다. 둘을 한 곳에 두면 인증 공급자를
 * 바꿀 때 인가 규칙까지 함께 옮겨야 한다.
 */

/** 인증이 실제로 동작하는 상태인가. `/settings` 화면이 이 값을 보여준다 */
export type AuthMode = "supabase" | "disabled";

export interface AuthDescription {
  readonly mode: AuthMode;
  /** 사람이 읽는 설명. **키 값을 담지 않는다** */
  readonly detail: string;
  /** allowlist 에 등록된 이메일 수. 주소 자체는 담지 않는다 */
  readonly allowlistCount: number;
}

/**
 * 로그인 요청·확인의 결과.
 *
 * `ok: false` 일 때도 `message` 는 **사용자에게 그대로 보여줄 수 있는 문장**이어야 한다.
 * 공급자의 원문 오류를 그대로 흘리면 계정 존재 여부 같은 것이 새어 나간다.
 */
export interface AuthActionResult {
  readonly ok: boolean;
  readonly message: string;
}

export interface AuthPort {
  /**
   * 지금 로그인한 사람의 이메일. 없으면 `null`.
   *
   * **allowlist 검사를 하지 않는다.** 여기서 걸러 버리면 "로그인은 됐는데 권한이 없다" 와
   * "로그인하지 않았다" 를 화면이 구별하지 못해, 남의 계정으로 들어온 사람에게
   * 계속 로그인 화면만 보여주게 된다.
   */
  getSignedInEmail(): Promise<string | null>;

  /**
   * 이메일과 비밀번호로 로그인한다.
   *
   * 성공하면 구현이 세션 쿠키를 쓴다 — **응답을 만들 수 있는 곳에서만** 불러야 한다
   * (서버 액션·route handler). 서버 컴포넌트 렌더 중에 부르면 쿠키 쓰기가 조용히 실패한다.
   */
  signIn(input: {
    email: string;
    password: string;
  }): Promise<AuthActionResult>;

  /** 설정 상태를 설명한다. 화면이 그대로 보여준다 */
  describe(): AuthDescription;

  signOut(): Promise<void>;
}
