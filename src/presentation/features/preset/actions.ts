"use server";

import { revalidatePath } from "next/cache";

import type { ThumbnailUpload } from "@/application";
import { updateAbout, updatePreset } from "@/application";
import { createDashboardDeps } from "@/composition";
import type { FormState } from "@/presentation/features/site/form-state";

/**
 * 프리셋 화면의 서버 액션. **배선만 한다** (`features/site/actions.ts` 와 같은 태도).
 *
 * 사이트가 이 파일들을 import 하므로 저장하면 다음 빌드에 실린다. 개발 서버는
 * 파일이 바뀌면 알아서 다시 그린다.
 */

function text(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

/** 빈 파일 입력도 크기 0 인 `File` 로 온다 — 그것을 업로드로 치면 형식 오류가 난다 */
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

async function run(
  action: () => Promise<FormState>,
  siteSlug: string,
): Promise<FormState> {
  try {
    const result = await action();
    if (result.ok) {
      revalidatePath(`/sites/${siteSlug}/presets`);
    }
    return result;
  } catch (error) {
    const detail = error instanceof Error ? error.message : "알 수 없는 오류";
    return { ok: false, message: `저장하지 못했습니다: ${detail}` };
  }
}

export async function updatePresetAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const siteSlug = text(formData, "siteSlug");
  const photo = await upload(formData, "photo");
  return run(
    () =>
      updatePreset(createDashboardDeps(), {
        siteSlug,
        stem: text(formData, "stem"),
        name: text(formData, "name"),
        mood: text(formData, "mood"),
        note: text(formData, "note"),
        photo,
      }),
    siteSlug,
  );
}

export async function updateAboutAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const siteSlug = text(formData, "siteSlug");
  return run(
    () =>
      updateAbout(createDashboardDeps(), {
        siteSlug,
        title: text(formData, "title"),
        body: text(formData, "body"),
        metaTitle: text(formData, "metaTitle"),
        metaDescription: text(formData, "metaDescription"),
      }),
    siteSlug,
  );
}
