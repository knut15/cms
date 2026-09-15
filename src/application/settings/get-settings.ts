import { requireAdmin } from "@/application/auth/session";
import type { DashboardDeps } from "@/application/ports";
import type { SettingsDto } from "@/application/settings/dto";
import { nowIsoDateTime } from "@/application/time";

/**
 * `/settings` 화면의 데이터를 만든다 (AC-012).
 *
 * 환경변수 판정은 infrastructure 가 하고, 유스케이스는 포트가 알려준 결과만 옮긴다 —
 * application 은 `process.env` 를 읽지 않는다.
 */
export async function getSettings(deps: DashboardDeps): Promise<SettingsDto> {
  // 방어선. `proxy` 의 낙관적 검사와 화면 가드가 모두 비껴가도 여기서 멈춘다
  await requireAdmin(deps);
  const described = deps.dataSource.describe();
  const apps = await deps.apps.listApps();
  return {
    generatedAt: nowIsoDateTime(deps.clock),
    auth: deps.auth.describe(),
    dataSource: { kind: described.kind, detail: described.detail },
    contentSource: deps.contentSource,
    apps,
  };
}
