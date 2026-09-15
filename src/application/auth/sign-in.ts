import { isAllowedAdmin, normalizeEmail } from "@/domain/admin/admin";
import type { AuthActionResult } from "@/domain/ports";
import type { DashboardDeps } from "@/application/ports";

/**
 * 이메일과 비밀번호로 로그인한다.
 *
 * **allowlist 검사를 공급자 호출 전에 한다.** 등록되지 않은 주소로는 아예
 * 시도하지 않는다 — 관리자가 아닌 계정의 비밀번호를 이 화면에서 시험해 볼 수
 * 있게 두면, 이 앱이 남의 계정을 두드리는 도구가 된다.
 *
 * 다만 **실패 문구는 언제나 같다.** 등록 여부·계정 존재 여부·비밀번호 오류를
 * 문구로 구분하면 그 차이가 곧 계정 열거(enumeration) 통로다.
 */
export async function signIn(
  deps: DashboardDeps,
  input: { readonly email: string; readonly password: string },
): Promise<AuthActionResult> {
  const email = normalizeEmail(input.email);

  const sameAnswer: AuthActionResult = {
    ok: false,
    message: "이메일 또는 비밀번호가 올바르지 않습니다.",
  };

  if (email === "" || !email.includes("@") || input.password === "") {
    return { ok: false, message: "이메일과 비밀번호를 입력해 주세요." };
  }

  // 저장소 목록도 함께 본다 — 화면에서 추가한 관리자가 로그인하지 못하면
  // 그 추가 기능은 아무 일도 하지 않은 것이 된다
  const allowlist = await resolveAllowlist(deps);
  if (!isAllowedAdmin(email, allowlist)) {
    return sameAnswer;
  }

  const result = await deps.auth.signIn({ email, password: input.password });
  return result.ok ? result : sameAnswer;
}

/**
 * 통과시킬 주소 전부. 저장소 조회가 실패하면 설정 목록만 쓴다 —
 * DB 가 멈췄다고 로그인이 통째로 막히면 그 상태를 고치러 들어갈 수도 없다.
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

export async function signOut(deps: DashboardDeps): Promise<void> {
  await deps.auth.signOut();
}

/** `/settings` 가 보여줄 인증 설정 상태. **키도 이메일 주소도 담지 않는다** */
export function describeAuth(deps: DashboardDeps) {
  return deps.auth.describe();
}
