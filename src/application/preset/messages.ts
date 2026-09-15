import type { AboutError, PresetError } from "@/domain/preset/preset";

/** 도메인이 낸 판정 코드를 사람이 읽는 문구로 바꾼다 (`site/messages` 와 같은 태도) */
export const PRESET_ERROR_MESSAGE: Record<PresetError, string> = {
  "name-empty": "이름을 입력해 주세요.",
  "name-too-long": "이름은 20자를 넘을 수 없습니다.",
  "mood-too-long": "분위기는 20자를 넘을 수 없습니다.",
  "note-too-long": "설명은 60자를 넘을 수 없습니다.",
};

export const ABOUT_ERROR_MESSAGE: Record<AboutError, string> = {
  "title-empty": "제목을 입력해 주세요.",
  "title-too-long": "제목은 40자를 넘을 수 없습니다.",
  "paragraphs-empty": "설명을 한 문단 이상 입력해 주세요.",
  "paragraph-too-long": "한 문단은 300자를 넘을 수 없습니다.",
  "meta-title-empty": "브라우저 탭 제목을 입력해 주세요.",
  "meta-description-too-long": "공유 설명은 200자를 넘을 수 없습니다.",
};
