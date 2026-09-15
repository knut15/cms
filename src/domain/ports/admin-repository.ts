/**
 * 관리자 allowlist 저장소 포트.
 *
 * 환경 변수 쪽 목록은 **여기 없다.** 그것은 설정에서 오는 값이라 포트로 감싸지 않고
 * `DashboardDeps.adminAllowlist` 로 따로 흐른다. 이 포트가 다루는 것은
 * 화면에서 추가·삭제하는 목록뿐이다.
 */
export interface AdminRepository {
  /** 등록 순서(오름차순). 이메일은 소문자로 정규화되어 저장된다 */
  listAdminEmails(): Promise<readonly { email: string; addedAt: string }[]>;
  addAdminEmail(email: string): Promise<void>;
  removeAdminEmail(email: string): Promise<void>;
}
