import type { IsoDateTime } from "@/domain/shared/identifiers";

/**
 * allowlist 에 등록된 관리자 한 명.
 *
 * `Admin`(로그인한 사람)과 다른 것이다. 저쪽은 **지금 들어와 있는 신원**이고
 * 이쪽은 **들어올 수 있는 주소**다. 아직 한 번도 로그인하지 않은 주소도 여기 있을 수 있다.
 */
export interface AdminEntry {
  readonly email: string;
  /**
   * 어디서 온 항목인가.
   *
   * - `env` — `ADMIN_EMAILS` 환경 변수. **화면에서 지울 수 없다**
   * - `store` — 저장소에 등록. 화면에서 추가·삭제한다
   *
   * 둘을 구분하는 이유는 **잠기지 않게 하기 위해서다.** 저장소를 비워도 환경 변수
   * 관리자는 남아 있어야 아무도 못 들어가는 상태가 생기지 않는다.
   */
  readonly source: "env" | "store";
  /** 저장소에 등록된 항목만 있다. 환경 변수 항목은 `null` */
  readonly addedAt: IsoDateTime | null;
}

export type AdminEmailError = "empty" | "invalid" | "duplicate";

export type AdminEmailResult =
  | { readonly ok: true; readonly value: string }
  | { readonly ok: false; readonly error: AdminEmailError };

/**
 * 이메일 모양만 본다. 실제로 받을 수 있는 주소인지는 **링크를 보내 봐야** 알 수 있고,
 * 그 확인은 로그인 절차가 이미 하고 있다 — 여기서 더 엄격한 규칙을 세우면
 * 쓸 수 있는 주소를 거부하는 쪽으로만 틀린다.
 */
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateAdminEmail(
  raw: string,
  existing: readonly string[],
): AdminEmailResult {
  const email = raw.trim().toLowerCase();
  if (email === "") {
    return { ok: false, error: "empty" };
  }
  if (!EMAIL_PATTERN.test(email)) {
    return { ok: false, error: "invalid" };
  }
  if (existing.some((entry) => entry.trim().toLowerCase() === email)) {
    return { ok: false, error: "duplicate" };
  }
  return { ok: true, value: email };
}
