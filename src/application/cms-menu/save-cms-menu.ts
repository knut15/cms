import { requireAdmin } from "@/application/auth/session";
import type { CmsMenuActionResult } from "@/application/cms-menu/dto";
import type { DashboardDeps } from "@/application/ports";
import { validateMenuSettings } from "@/domain/cms-menu/menu-setting";

/** 판정 코드 → 문구. `Record` 라 코드가 늘면 타입체크가 빠진 문구를 잡는다 */
const MESSAGE: Record<"unknown-key" | "locked-hidden" | "empty", string> = {
  "unknown-key": "알 수 없는 메뉴가 들어 있습니다. 화면을 새로고침해 주세요.",
  "locked-hidden": "설정 메뉴는 숨길 수 없습니다. 숨기면 되돌릴 방법이 없습니다.",
  empty: "구성할 메뉴가 없습니다.",
};

/**
 * 사이드바 구성을 저장한다.
 *
 * 카탈로그(어떤 항목이 존재하는가)와 잠금 목록(무엇을 숨길 수 없는가)은
 * **화면이 넘긴다.** 그 둘은 라우트의 성질이고, 유스케이스가 라우트를 알면
 * 화면을 하나 추가할 때마다 이 레이어를 고쳐야 한다.
 */
export async function saveCmsMenu(
  deps: DashboardDeps,
  input: {
    items: readonly { key: string; visible: boolean }[];
    catalogKeys: readonly string[];
    lockedKeys: readonly string[];
  },
): Promise<CmsMenuActionResult> {
  await requireAdmin(deps);

  const validated = validateMenuSettings(
    input.items,
    input.catalogKeys,
    input.lockedKeys,
  );
  if (!validated.ok) {
    return { ok: false, message: MESSAGE[validated.error] };
  }

  await deps.cmsMenu.saveSettings(validated.value);
  return { ok: true, message: "메뉴 구성을 저장했습니다." };
}
