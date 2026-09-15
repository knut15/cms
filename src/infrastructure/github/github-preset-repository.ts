import type { PresetRepository } from "@/domain/ports";
import type { AboutCopy, Preset, PresetDraft } from "@/domain/preset/preset";
import type { GithubClient } from "@/infrastructure/github/github-client";
import { createGithubClient } from "@/infrastructure/github/github-client";
import {
  CONTENT_DIR_NAME,
  assertSafeSegment,
} from "@/infrastructure/mdx/content-id";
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

/**
 * 같은 두 파일을 GitHub 저장소에서 읽고 쓰는 구현.
 *
 * 파일 모드와 **같은 파서·같은 형식**을 쓴다(`preset-json`). 로컬에서 고친 파일과
 * 배포된 CMS 가 고친 파일이 사이트 입장에서 구별되지 않아야 한다.
 */

export interface GithubPresetOptions {
  readonly token: string;
  readonly owner: string;
  readonly repo: string;
  readonly branch: string;
  readonly sitesRoot: string;
}

export function createGithubPresetRepository(
  options: GithubPresetOptions,
): PresetRepository {
  const client: GithubClient = createGithubClient({
    token: options.token,
    owner: options.owner,
    repo: options.repo,
    branch: options.branch,
  });

  const filePath = (site: string, name: string): string => {
    assertSafeSegment(site, "사이트 주소");
    return `${options.sitesRoot}/${site}/${CONTENT_DIR_NAME}/${name}`;
  };

  async function listPresets(site: string): Promise<readonly Preset[]> {
    const file = await client.readFile(filePath(site, PRESETS_FILE));
    return parsePresets(file?.content ?? null);
  }

  async function change(
    site: string,
    stem: string,
    apply: (preset: Preset) => Preset,
    action: string,
  ): Promise<Preset | null> {
    const path = filePath(site, PRESETS_FILE);
    const existing = await client.readFile(path);

    const result = replacePreset(parsePresets(existing?.content ?? null), stem, apply);
    if (result === null) return null;

    await client.writeFile(
      path,
      serializePresets(result.presets),
      `content(${site}): ${action} ${stem}`,
      existing?.sha,
    );
    return result.updated;
  }

  return {
    listPresets,

    updatePreset: (site, stem, draft: PresetDraft) =>
      change(site, stem, (preset) => applyDraft(preset, draft), "프리셋 수정"),

    setPresetPhoto: (site, stem, photo) =>
      change(site, stem, (preset) => ({ ...preset, before: photo }), "프리셋 사진 교체"),

    async readAbout(site: string): Promise<AboutCopy | null> {
      const file = await client.readFile(filePath(site, ABOUT_FILE));
      return parseAbout(file?.content ?? null);
    },

    async writeAbout(site: string, copy: AboutCopy): Promise<void> {
      const path = filePath(site, ABOUT_FILE);
      const existing = await client.readFile(path);
      await client.writeFile(
        path,
        serializeAbout(copy),
        `content(${site}): 소개 글 수정`,
        existing?.sha,
      );
    },
  };
}
