/**
 * 사진 프리셋 한 장 — city-presets 사이트의 열두 색.
 *
 * **글(`ContentEntry`)과 다른 것이다.** 글은 사람이 늘리고 줄이는 목록이지만 프리셋은
 * 자리가 정해진 레코드다. 번호가 곧 순서이고(새벽에서 밤으로), 그 순서가 화면에 찍힌다.
 * 그래서 추가·삭제가 없고 **내용을 고치는 것만** 있다.
 *
 * 값의 정본은 사이트의 `content/presets.json` 이다. 색 보정 수치는 여기 없다 —
 * 그쪽은 `presets/grade.py` 가 정본이고 파이썬이 만든다.
 */

export interface Preset {
  /**
   * 식별자이자 보정 후 사진 이름의 접두(`<stem>-after.webp`).
   * `01-oslo` 처럼 **번호가 앞에 붙는다** — 그 번호가 목록의 자리다.
   */
  readonly stem: string;
  /** 도시 이름. 화면에 큰 글씨로 나온다 */
  readonly name: string;
  /** 언제의 빛인가. `겨울 흐린 날` 처럼 짧게 */
  readonly mood: string;
  /** 그 색이 걸린 사진이 어떤 시간으로 보이는가 */
  readonly note: string;
  /** 보정 전 사진의 사이트 기준 경로 */
  readonly before: string;
}

/** 저장할 값. `stem` 과 `before` 는 고르는 것이 아니라 정해져 있다 */
export interface PresetDraft {
  readonly name: string;
  readonly mood: string;
  readonly note: string;
}

export type PresetError =
  | "name-empty"
  | "name-too-long"
  | "mood-too-long"
  | "note-too-long";

export type PresetResult =
  | { readonly ok: true; readonly value: PresetDraft }
  | { readonly ok: false; readonly error: PresetError };

const NAME_MAX = 20;
/** `비 오는 흐린 날` 정도가 들어간다. 넘으면 카드의 오른쪽 끝에서 줄이 접힌다 */
const MOOD_MAX = 20;
/** 사진 아래 한두 줄. 넘으면 그것은 설명이 아니라 글이다 */
const NOTE_MAX = 60;

export function validatePresetDraft(input: {
  name: string;
  mood: string;
  note: string;
}): PresetResult {
  const name = input.name.trim();
  if (name === "") {
    return { ok: false, error: "name-empty" };
  }
  if (name.length > NAME_MAX) {
    return { ok: false, error: "name-too-long" };
  }

  const mood = input.mood.trim();
  if (mood.length > MOOD_MAX) {
    return { ok: false, error: "mood-too-long" };
  }

  const note = input.note.trim();
  if (note.length > NOTE_MAX) {
    return { ok: false, error: "note-too-long" };
  }

  return { ok: true, value: { name, mood, note } };
}

/**
 * 소개 화면(`/about`)의 글.
 *
 * 제목의 줄바꿈은 **값의 일부다.** 어디서 줄을 나눌지가 그 화면에서는 뜻이라
 * 코드가 정하지 않는다.
 */
export interface AboutCopy {
  readonly title: string;
  readonly paragraphs: readonly string[];
  /** 브라우저 탭과 공유 카드에 나가는 제목 */
  readonly metaTitle: string;
  readonly metaDescription: string;
}

export type AboutError =
  | "title-empty"
  | "title-too-long"
  | "paragraphs-empty"
  | "paragraph-too-long"
  | "meta-title-empty"
  | "meta-description-too-long";

export type AboutResult =
  | { readonly ok: true; readonly value: AboutCopy }
  | { readonly ok: false; readonly error: AboutError };

const TITLE_MAX = 40;
const PARAGRAPH_MAX = 300;
const META_DESCRIPTION_MAX = 200;

/**
 * 문단은 **빈 줄로 나눈다.** 폼에서 한 칸에 적고, 빈 줄이 문단 경계가 된다 —
 * 문단마다 입력을 두면 개수를 늘리고 줄이는 조작이 따라붙는다.
 */
export function splitParagraphs(raw: string): readonly string[] {
  return raw
    .split(/\n\s*\n/)
    .map((part) => part.trim())
    .filter((part) => part !== "");
}

export function joinParagraphs(paragraphs: readonly string[]): string {
  return paragraphs.join("\n\n");
}

export function validateAboutCopy(input: {
  title: string;
  body: string;
  metaTitle: string;
  metaDescription: string;
}): AboutResult {
  // 제목은 줄바꿈을 살린다. 앞뒤 공백만 덜어낸다
  const title = input.title.trim();
  if (title === "") {
    return { ok: false, error: "title-empty" };
  }
  if (title.length > TITLE_MAX) {
    return { ok: false, error: "title-too-long" };
  }

  const paragraphs = splitParagraphs(input.body);
  if (paragraphs.length === 0) {
    return { ok: false, error: "paragraphs-empty" };
  }
  if (paragraphs.some((part) => part.length > PARAGRAPH_MAX)) {
    return { ok: false, error: "paragraph-too-long" };
  }

  const metaTitle = input.metaTitle.trim();
  if (metaTitle === "") {
    return { ok: false, error: "meta-title-empty" };
  }

  const metaDescription = input.metaDescription.trim();
  if (metaDescription.length > META_DESCRIPTION_MAX) {
    return { ok: false, error: "meta-description-too-long" };
  }

  return {
    ok: true,
    value: { title, paragraphs, metaTitle, metaDescription },
  };
}
