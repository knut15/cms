import type { AboutCopy, Preset, PresetDraft } from "@/domain/preset/preset";

/**
 * 사이트의 `content/presets.json` · `content/about.json` 을 읽고 쓰는 규칙.
 *
 * **파싱만 여기 둔다. 파일을 여닫는 일은 구현이 한다** — 파일 모드는 디스크를 읽고
 * GitHub 모드는 API 를 치지만, 깨진 파일을 어떻게 다룰지는 두 곳이 같아야 한다.
 *
 * 깨진 파일 하나가 화면을 통째로 비우지 않게 **읽기는 모두 관대하다.** 모르는 키는
 * 버리고, 빠진 키는 빈 값으로 둔다. 대신 **쓰기는 우리가 만든 모양만** 내보낸다.
 */

export const PRESETS_FILE = "presets.json";
export const ABOUT_FILE = "about.json";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function text(row: Record<string, unknown>, key: string): string {
  const value = row[key];
  return typeof value === "string" ? value : "";
}

/** 사람이 열어 볼 파일이라 들여쓰기를 남긴다. 사이트가 import 하는 파일이기도 하다 */
function serialize(value: unknown): string {
  return `${JSON.stringify(value, null, 2)}\n`;
}

function parse(source: string | null): unknown {
  if (source === null) return null;
  try {
    return JSON.parse(source);
  } catch {
    return null;
  }
}

/**
 * **`stem` 이 없는 줄은 버린다.** 그것이 식별자라 없으면 고칠 대상을 가리킬 수 없고,
 * 화면에 띄워 봐야 저장이 어디로 갈지 알 수 없다.
 */
export function parsePresets(source: string | null): readonly Preset[] {
  const raw = parse(source);
  if (!Array.isArray(raw)) return [];

  const presets: Preset[] = [];
  for (const row of raw) {
    if (!isRecord(row)) continue;
    const stem = text(row, "stem");
    if (stem === "") continue;

    presets.push({
      stem,
      name: text(row, "name"),
      mood: text(row, "mood"),
      note: text(row, "note"),
      before: text(row, "before"),
    });
  }
  return presets;
}

export function serializePresets(presets: readonly Preset[]): string {
  return serialize(presets);
}

/** 한 장을 갈아 끼운 새 목록. 대상이 없으면 `null` */
export function replacePreset(
  presets: readonly Preset[],
  stem: string,
  change: (preset: Preset) => Preset,
): { readonly presets: readonly Preset[]; readonly updated: Preset } | null {
  const index = presets.findIndex((preset) => preset.stem === stem);
  if (index === -1) return null;

  const updated = change(presets[index]);
  const next = [...presets];
  next[index] = updated;
  return { presets: next, updated };
}

export function applyDraft(preset: Preset, draft: PresetDraft): Preset {
  return { ...preset, name: draft.name, mood: draft.mood, note: draft.note };
}

export function parseAbout(source: string | null): AboutCopy | null {
  const raw = parse(source);
  if (!isRecord(raw)) return null;

  const paragraphs = Array.isArray(raw.paragraphs)
    ? raw.paragraphs.filter((part): part is string => typeof part === "string")
    : [];

  return {
    title: text(raw, "title"),
    paragraphs,
    metaTitle: text(raw, "metaTitle"),
    metaDescription: text(raw, "metaDescription"),
  };
}

export function serializeAbout(copy: AboutCopy): string {
  return serialize({
    title: copy.title,
    paragraphs: copy.paragraphs,
    metaTitle: copy.metaTitle,
    metaDescription: copy.metaDescription,
  });
}
