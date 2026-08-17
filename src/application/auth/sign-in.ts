import { isAllowedAdmin, normalizeEmail } from "@/domain/admin/admin";
import type { AuthActionResult } from "@/domain/ports";
import type { DashboardDeps } from "@/application/ports";

/**
 * 매직 링크 발송을 요청한다.
 *
 * **allowlist 검사를 발송 전에 한다.** 등록되지 않은 주소로 메일을 보내면
 * (1) 이 도메인에 관리자 화면이 있다는 사실을 모르는 사람에게 알리고
 * (2) 아무 주소나 넣어 메일 발송을 시킬 수 있는 통로가 된다.
 *
 * 다만 **응답 문구는 등록 여부와 무관하게 같다.** 다르면 그 차이로
 * "이 주소가 관리자인가" 를 물어볼 수 있다 — 계정 열거(enumeration)가 된다.
 */
export async function requestMagicLink(
  deps: DashboardDeps,
  input: { readonly email: string; readonly redirectTo: string },
): Promise<AuthActionResult> {
  const email = normalizeEmail(input.email);

  const sameAnswer: AuthActionResult = {
    ok: true,
    message:
      "관리자로 등록된 주소라면 로그인 링크를 보냈습니다. 메일함을 확인해 주세요.",
  };

  if (email === "" || !email.includes("@")) {
    return { ok: false, message: "이메일 주소를 확인해 주세요." };
  }

  if (!isAllowedAdmin(email, deps.adminAllowlist)) {
    return sameAnswer;
  }

  const result = await deps.auth.sendMagicLink({
    email,
    redirectTo: input.redirectTo,
  });

  // 발송 실패는 알린다. 여기서까지 같은 문구를 주면 설정이 틀렸을 때
  // 관리자가 메일을 영원히 기다리게 된다.
  return result.ok ? sameAnswer : result;
}

/** 메일 링크로 돌아온 토큰을 세션으로 바꾼다 */
export async function confirmMagicLink(
  deps: DashboardDeps,
  tokenHash: string,
): Promise<AuthActionResult> {
  if (tokenHash.trim() === "") {
    return { ok: false, message: "로그인 링크가 올바르지 않습니다." };
  }
  return deps.auth.verifyMagicLink(tokenHash);
}

export async function signOut(deps: DashboardDeps): Promise<void> {
  await deps.auth.signOut();
}

/** `/settings` 가 보여줄 인증 설정 상태. **키도 이메일 주소도 담지 않는다** */
export function describeAuth(deps: DashboardDeps) {
  return deps.auth.describe();
}
