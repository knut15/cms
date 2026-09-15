import { requireAdmin } from "@/application/auth/session";
import type { AdminActionResult } from "@/application/admin/dto";
import type { DashboardDeps } from "@/application/ports";
import { validateAdminEmail } from "@/domain/admin/admin-entry";

/** 판정 코드 → 문구. `Record` 라 코드가 늘면 타입체크가 빠진 문구를 잡는다 */
const MESSAGE: Record<"empty" | "invalid" | "duplicate", string> = {
  empty: "이메일 주소를 입력해 주세요.",
  invalid: "이메일 주소 형식이 올바르지 않습니다.",
  duplicate: "이미 등록된 관리자입니다.",
};

/**
 * 관리자를 추가한다.
 *
 * 중복 판정에 **환경 변수 목록도 포함한다** — 거기 있는 주소를 저장소에 또 넣으면
 * 화면에 같은 사람이 두 줄로 보이고, 한쪽을 지워도 계속 들어와진다.
 */
export async function addAdmin(
  deps: DashboardDeps,
  email: string,
): Promise<AdminActionResult> {
  await requireAdmin(deps);

  const stored = await deps.admins.listAdminEmails();
  const existing = [
    ...deps.adminAllowlist,
    ...stored.map((row) => row.email),
  ];

  const validated = validateAdminEmail(email, existing);
  if (!validated.ok) {
    return { ok: false, message: MESSAGE[validated.error] };
  }

  await deps.admins.addAdminEmail(validated.value);
  return {
    ok: true,
    message: `${validated.value} 을(를) 관리자로 추가했습니다. 그 주소로 로그인할 수 있습니다.`,
  };
}
