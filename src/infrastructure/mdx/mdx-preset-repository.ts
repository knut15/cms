import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import type { PresetRepository } from "@/domain/ports";
import type { AboutCopy, Preset, PresetDraft } from "@/domain/preset/preset";
import {
  ABOUT_FILE,
  PRESETS_FILE,
  applyDraft,
  parseAbout,
  parsePresets,
  replacePreset,
  serializeAbout,
  serializePresets,
} from "@/infrastructure/mdx/preset-json";
import {
  CONTENT_DIR_NAME,
  assertSafeSegment,
} from "@/infrastructure/mdx/content-id";

/**
 * 사이트의 `content/presets.json` · `content/about.json` 을 직접 읽고 쓰는 구현.
 *
 * 사이트가 그 파일을 **import 한다.** 그래서 저장하면 다음 빌드에 그대로 실린다 —
 * 사이트 코드를 고칠 일이 없다.
 */

export interface MdxPresetOptions {
  /** 사이트 디렉터리들이 모여 있는 부모 디렉터리의 절대 경로 */
  readonly sitesRoot: string;
}

export function createMdxPresetRepository(
  options: MdxPresetOptions,
): PresetRepository {
  const filePath = (site: string, name: string): string => {
    assertSafeSegment(site, "사이트 주소");
    return path.join(options.sitesRoot, site, CONTENT_DIR_NAME, name);
  };

  const read = (site: string, name: string): Promise<string | null> =>
    readFile(filePath(site, name), "utf8").catch(() => null);

  async function listPresets(site: string): Promise<readonly Preset[]> {
    return parsePresets(await read(site, PRESETS_FILE));
  }

  /** 한 장을 바꿔 파일 전체를 다시 쓴다. 열두 줄짜리 파일이라 통째로 쓰는 편이 단순하다 */
  async function change(
    site: string,
    stem: string,
    apply: (preset: Preset) => Preset,
  ): Promise<Preset | null> {
    const result = replacePreset(await listPresets(site), stem, apply);
    if (result === null) return null;

    await writeFile(
      filePath(site, PRESETS_FILE),
      serializePresets(result.presets),
      "utf8",
    );
    return result.updated;
  }

  return {
    listPresets,

    updatePreset: (site, stem, draft: PresetDraft) =>
      change(site, stem, (preset) => applyDraft(preset, draft)),

    setPresetPhoto: (site, stem, photo) =>
      change(site, stem, (preset) => ({ ...preset, before: photo })),

    async readAbout(site: string): Promise<AboutCopy | null> {
      return parseAbout(await read(site, ABOUT_FILE));
    },

    async writeAbout(site: string, copy: AboutCopy): Promise<void> {
      await writeFile(filePath(site, ABOUT_FILE), serializeAbout(copy), "utf8");
    },
  };
}
