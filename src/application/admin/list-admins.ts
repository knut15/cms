import { requireAdmin } from "@/application/auth/session";
import type { AdminListDto } from "@/application/admin/dto";
import type { DashboardDeps } from "@/application/ports";
import type { AdminEntry } from "@/domain/admin/admin-entry";
import { normalizeEmail } from "@/domain/admin/admin";

/**
 * 관리자 목록을 만든다. **환경 변수와 저장소를 합친다.**
 *
 * 같은 주소가 양쪽에 있으면 `env` 로 본다 — 화면에서 지울 수 없다는 사실이
 * 더 중요한 정보이기 때문이다. 지울 수 있다고 표시했는데 지워도 계속 들어와지면
 * 그 화면은 거짓말을 한 것이 된다.
 */
export async function listAdmins(
  deps: DashboardDeps,
): Promise<AdminListDto> {
  await requireAdmin(deps);

  const fromEnv = deps.adminAllowlist.map(normalizeEmail).filter((e) => e !== "");
  const envSet = new Set(fromEnv);

  const stored = await deps.admins.listAdminEmails();

  const entries: AdminEntry[] = [
    ...fromEnv.map((email): AdminEntry => ({
      email,
      source: "env",
      addedAt: null,
    })),
    ...stored
      .filter((row) => !envSet.has(normalizeEmail(row.email)))
      .map((row): AdminEntry => ({
        email: normalizeEmail(row.email),
        source: "store",
        addedAt: row.addedAt,
      })),
  ];

  return { entries, persistent: deps.dataSource.describe().kind !== "mock" };
}
