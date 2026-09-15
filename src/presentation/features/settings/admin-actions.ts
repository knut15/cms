"use server";

import { revalidatePath } from "next/cache";

import { addAdmin, removeAdmin } from "@/application";
import { createDashboardDeps } from "@/composition";
import type { FormState } from "@/presentation/features/site/form-state";

/**
 * 관리자 추가·제거 서버 액션.
 *
 * **액션은 배선만 한다.** 이메일 검증과 "환경 변수 관리자는 못 지운다" 판정은
 * 유스케이스와 도메인이 한다 — 화면이 다시 판정하면 두 곳이 갈린다.
 */

function text(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

async function run(action: () => Promise<FormState>): Promise<FormState> {
  try {
    const result = await action();
    if (result.ok) {
      // 관리자 목록은 설정 화면에만 나오지만, 세션 판정도 이 목록을 쓴다
      revalidatePath("/settings");
    }
    return result;
  } catch (error) {
    const detail = error instanceof Error ? error.message : "알 수 없는 오류";
    return { ok: false, message: `저장하지 못했습니다: ${detail}` };
  }
}

export async function addAdminAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  return run(() => addAdmin(createDashboardDeps(), text(formData, "email")));
}

export async function removeAdminAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  return run(() =>
    removeAdmin(createDashboardDeps(), text(formData, "email")),
  );
}
