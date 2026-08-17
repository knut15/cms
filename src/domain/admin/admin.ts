/**
 * 관리자 신원.
 *
 * 이 프로젝트의 인가 모델은 **역할이 아니라 allowlist** 다. 관리자는 소수이고
 * 서로 다른 권한을 갖지 않으므로, 역할 테이블·권한 매트릭스를 두면 파일만 늘고
 * 경계는 생기지 않는다. 관리 대상이 늘어 권한이 갈리기 시작하면 그때 나눈다.
 */
export interface Admin {
  /** 인증 공급자가 준 식별자. 이메일이 바뀌어도 유지된다 */
  readonly id: string;
  readonly email: string;
}

/**
 * 이메일을 비교 가능한 형태로 정규화한다.
 *
 * 대소문자를 무시하는 이유: 사용자가 `Kim@example.com` 으로 로그인해도
 * allowlist 에 `kim@example.com` 이 있으면 같은 사람이다. 메일박스 이름의
 * 대소문자 구분은 RFC 상 서버 재량이지만 실제로 구분하는 공급자는 거의 없고,
 * 여기서 구분하면 "분명 등록했는데 못 들어간다" 가 된다.
 */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/**
 * 이 이메일이 관리자인가.
 *
 * **allowlist 가 비면 아무도 통과하지 못한다.** 빈 목록을 "제한 없음" 으로 읽으면
 * 환경 변수를 빠뜨린 배포가 관리자 화면을 전부 공개해 버린다.
 * 설정 누락은 잠기는 쪽으로 떨어져야 한다 — 되돌리기 비용이 비대칭이다.
 */
export function isAllowedAdmin(
  email: string,
  allowlist: readonly string[],
): boolean {
  const normalized = normalizeEmail(email);
  if (normalized === "") {
    return false;
  }
  return allowlist.some((entry) => normalizeEmail(entry) === normalized);
}
