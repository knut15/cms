"use server";

import { revalidatePath } from "next/cache";

import {
  createContentEntry,
  createNavigationItem,
  createSite,
  deleteContentEntry,
  deleteNavigationItem,
  deleteSite,
  moveNavigationItem,
  renameNavigationItem,
  setNavigationHidden,
  setNavigationLocked,
  updateContentEntry,
} from "@/application";
import type { ThumbnailUpload } from "@/application";
import { createDashboardDeps } from "@/composition";
import type { FormState } from "@/presentation/features/site/form-state";

/**
 * 사이트 관리 화면의 서버 액션.
 *
 * 이 앱 UI 에서만 부르는 변경이라 route handler 를 새로 만들지 않는다
 * (`features/auth/actions.ts` 와 같은 판단).
 *
 * **액션은 배선만 한다.** 폼 값을 읽고 유스케이스를 부르고 캐시를 무효화한다.
 * 검증은 도메인이, 문구는 유스케이스가 만든다 — 여기서 다시 판정하면 두 곳이 갈린다.
 */

/** 폼 값은 전부 바깥 입력이다. 문자열이 아니면 빈 문자열로 본다 — 단언하지 않는다 */
function text(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

/**
 * 올라온 이미지를 읽는다. 고르지 않았으면 `null`.
 *
 * **`File` 을 그대로 넘기지 않는다.** 브라우저 API 라 유스케이스가 알 것이 아니고,
 * 여기서 바이트로 바꿔 두면 아래 레이어는 어디서 온 이미지인지 몰라도 된다.
 *
 * 빈 파일 입력도 크기 0 인 `File` 로 온다 — 그것을 업로드로 치면 형식 오류가 난다.
 */
async function upload(
  formData: FormData,
  key: string,
): Promise<ThumbnailUpload | null> {
  const value = formData.get(key);
  if (!(value instanceof File) || value.size === 0) {
    return null;
  }
  return {
    bytes: new Uint8Array(await value.arrayBuffer()),
    type: value.type,
    size: value.size,
  };
}

/**
 * 유스케이스가 던진 예외를 화면 문구로 바꾼다.
 *
 * 정상 흐름에서는 던지지 않는다(화면 가드가 먼저 막는다). 던진다면 권한이 사라졌거나
 * 저장소가 응답하지 않은 것이고, 둘 다 사용자가 폼에서 고칠 수 있는 것이 아니다.
 * 그래도 액션이 통째로 터져 빈 화면이 되는 것보다 문구로 알리는 편이 낫다.
 *
 * **사이드바가 사이트 목록을 들고 있으므로 레이아웃 경로(`/`)도 함께 무효화한다.**
 * 그러지 않으면 사이트를 추가해도 사이드바에는 나타나지 않는다.
 */
async function run(
  action: () => Promise<FormState>,
  paths: readonly string[],
): Promise<FormState> {
  try {
    const result = await action();
    if (result.ok) {
      for (const path of paths) {
        revalidatePath(path);
      }
      revalidatePath("/", "layout");
    }
    return result;
  } catch (error) {
    const detail = error instanceof Error ? error.message : "알 수 없는 오류";
    return { ok: false, message: `저장하지 못했습니다: ${detail}` };
  }
}

export async function createSiteAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  return run(
    () =>
      createSite(createDashboardDeps(), {
        name: text(formData, "name"),
        slug: text(formData, "slug"),
      }),
    ["/sites"],
  );
}

export async function deleteSiteAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  return run(
    () => deleteSite(createDashboardDeps(), text(formData, "id")),
    ["/sites"],
  );
}

export async function createNavigationAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const siteSlug = text(formData, "siteSlug");
  return run(
    () =>
      createNavigationItem(createDashboardDeps(), {
        siteSlug,
        name: text(formData, "name"),
        slug: text(formData, "slug"),
      }),
    ["/sites", `/sites/${siteSlug}`],
  );
}

export async function deleteNavigationAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const siteSlug = text(formData, "siteSlug");
  return run(
    () =>
      deleteNavigationItem(createDashboardDeps(), {
        siteSlug,
        id: text(formData, "id"),
      }),
    ["/sites", `/sites/${siteSlug}`],
  );
}

export async function renameNavigationAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const siteSlug = text(formData, "siteSlug");
  return run(
    () =>
      renameNavigationItem(createDashboardDeps(), {
        siteSlug,
        slug: text(formData, "slug"),
        label: text(formData, "label"),
      }),
    ["/sites", `/sites/${siteSlug}`],
  );
}

export async function moveNavigationAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const siteSlug = text(formData, "siteSlug");
  const direction = text(formData, "direction") === "up" ? "up" : "down";
  return run(
    () =>
      moveNavigationItem(createDashboardDeps(), {
        siteSlug,
        slug: text(formData, "slug"),
        direction,
      }),
    ["/sites", `/sites/${siteSlug}`],
  );
}

export async function toggleNavigationHiddenAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const siteSlug = text(formData, "siteSlug");
  return run(
    () =>
      setNavigationHidden(createDashboardDeps(), {
        siteSlug,
        slug: text(formData, "slug"),
        hidden: text(formData, "hidden") === "true",
      }),
    ["/sites", `/sites/${siteSlug}`],
  );
}

export async function toggleNavigationLockedAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const siteSlug = text(formData, "siteSlug");
  return run(
    () =>
      setNavigationLocked(createDashboardDeps(), {
        siteSlug,
        slug: text(formData, "slug"),
        locked: text(formData, "locked") === "true",
      }),
    ["/sites", `/sites/${siteSlug}`],
  );
}

export async function createEntryAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const siteSlug = text(formData, "siteSlug");
  const menuSlug = text(formData, "menuSlug");
  const thumbnailUpload = await upload(formData, "thumbnailFile");
  return run(
    () =>
      createContentEntry(createDashboardDeps(), {
        siteSlug,
        menuSlug,
        slug: text(formData, "slug"),
        title: text(formData, "title"),
        summary: text(formData, "summary"),
        body: text(formData, "body"),
        status: text(formData, "status"),
        section: text(formData, "section"),
        category: text(formData, "category"),
        link: text(formData, "link"),
        progress: text(formData, "progress"),
        tags: text(formData, "tags"),
        thumbnail: text(formData, "thumbnail"),
        thumbnailUpload,
      }),
    [`/sites/${siteSlug}`, `/sites/${siteSlug}/${menuSlug}`],
  );
}

export async function updateEntryAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const siteSlug = text(formData, "siteSlug");
  const menuSlug = text(formData, "menuSlug");
  const thumbnailUpload = await upload(formData, "thumbnailFile");
  return run(
    () =>
      updateContentEntry(createDashboardDeps(), {
        id: text(formData, "id"),
        siteSlug,
        menuSlug,
        slug: text(formData, "slug"),
        title: text(formData, "title"),
        summary: text(formData, "summary"),
        body: text(formData, "body"),
        status: text(formData, "status"),
        section: text(formData, "section"),
        category: text(formData, "category"),
        link: text(formData, "link"),
        progress: text(formData, "progress"),
        tags: text(formData, "tags"),
        thumbnail: text(formData, "thumbnail"),
        thumbnailUpload,
      }),
    [`/sites/${siteSlug}`, `/sites/${siteSlug}/${menuSlug}`],
  );
}

export async function deleteEntryAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const siteSlug = text(formData, "siteSlug");
  const menuSlug = text(formData, "menuSlug");
  return run(
    () =>
      deleteContentEntry(createDashboardDeps(), {
        id: text(formData, "id"),
        siteSlug,
      }),
    [`/sites/${siteSlug}`, `/sites/${siteSlug}/${menuSlug}`],
  );
}
