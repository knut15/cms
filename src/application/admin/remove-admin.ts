import { requireAdmin } from "@/application/auth/session";
import type { AdminActionResult } from "@/application/admin/dto";
import type { DashboardDeps } from "@/application/ports";
import { isAllowedAdmin, normalizeEmail } from "@/domain/admin/admin";

/**
 * 관리자를 제거한다.
 *
 * **환경 변수 관리자는 지울 수 없다.** 그 목록은 배포 설정이라 앱이 고칠 수 없고,
 * 지운 척하면 화면과 실제가 어긋난다. 저장소에 없는 주소를 지우라는 요청도
 * 같은 이유로 거부한다.
 */
export async function removeAdmin(
  deps: DashboardDeps,
  email: string,
): Promise<AdminActionResult> {
  await requireAdmin(deps);

  const target = normalizeEmail(email);
  if (target === "") {
    return { ok: false, message: "지울 주소가 비어 있습니다." };
  }

  if (isAllowedAdmin(target, deps.adminAllowlist)) {
    return {
      ok: false,
      message:
        "설정(ADMIN_EMAILS)에서 온 관리자는 화면에서 지울 수 없습니다. 환경 변수를 고쳐야 합니다.",
    };
  }

  const stored = await deps.admins.listAdminEmails();
  if (!stored.some((row) => normalizeEmail(row.email) === target)) {
    return { ok: true, message: "이미 제거된 관리자입니다." };
  }

  await deps.admins.removeAdminEmail(target);
  return { ok: true, message: `${target} 을(를) 관리자에서 제거했습니다.` };
}
