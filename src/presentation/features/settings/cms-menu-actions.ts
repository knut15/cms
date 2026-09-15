"use server";

import { revalidatePath } from "next/cache";

import { saveCmsMenu } from "@/application";
import { createDashboardDeps } from "@/composition";
import {
  LOCKED_NAV_KEYS,
  NAV_CATALOG_KEYS,
} from "@/presentation/components/nav-catalog";
import type { FormState } from "@/presentation/features/site/form-state";

/**
 * CMS 사이드바 구성 저장 액션.
 *
 * 카탈로그와 잠금 목록을 **여기서** 유스케이스에 넘긴다 — 둘 다 라우트의 성질이고
 * `presentation` 만 아는 값이다. 폼이 보낸 목록을 그대로 믿지 않는 이유는 그 값이
 * 바깥 입력이기 때문이다. 유효성 판정은 도메인이 한다.
 */

/** 순서는 `key:visible` 을 줄바꿈으로 이은 한 필드로 온다 */
const ITEMS_FIELD = "items";

export async function saveCmsMenuAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const raw = formData.get(ITEMS_FIELD);
  if (typeof raw !== "string") {
    return { ok: false, message: "메뉴 구성을 읽지 못했습니다." };
  }

  const items = raw
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line !== "")
    .map((line) => {
      const [key, visible] = line.split(":");
      return { key: key ?? "", visible: visible === "1" };
    });

  try {
    const result = await saveCmsMenu(createDashboardDeps(), {
      items,
      catalogKeys: NAV_CATALOG_KEYS,
      lockedKeys: LOCKED_NAV_KEYS,
    });

    if (result.ok) {
      // 사이드바는 루트 레이아웃이 그린다. 레이아웃까지 무효화해야 즉시 반영된다
      revalidatePath("/", "layout");
    }
    return result;
  } catch (error) {
    const detail = error instanceof Error ? error.message : "알 수 없는 오류";
    return { ok: false, message: `저장하지 못했습니다: ${detail}` };
  }
}
