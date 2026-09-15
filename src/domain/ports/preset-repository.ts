import type { AboutCopy, Preset, PresetDraft } from "@/domain/preset/preset";

/**
 * 사이트의 프리셋 데이터와 소개 글을 읽고 쓰는 포트.
 *
 * **`SiteRepository` 와 나눠 둔 이유는 다루는 것이 다르기 때문이다.** 저쪽은 글 목록이라
 * 추가·삭제·순서가 있고, 이쪽은 자리가 고정된 레코드 열두 개와 화면 하나의 문구다.
 * 한 포트에 묶으면 "추가할 수 없는 항목" 같은 예외가 계약 안에 생긴다.
 *
 * `ThumbnailStore` 처럼 **없을 수 있다.** 이 데이터를 가진 사이트에서만 채워진다.
 */
export interface PresetRepository {
  /** 파일에 적힌 차례 그대로. 그 차례가 곧 화면의 번호다 */
  listPresets(siteId: string): Promise<readonly Preset[]>;

  /**
   * 한 장의 글자만 고친다. 대상이 없으면 `null` —
   * 던지지 않는다. 이미 지워진 것을 고치는 것은 오류가 아니라 경합이다.
   */
  updatePreset(
    siteId: string,
    stem: string,
    draft: PresetDraft,
  ): Promise<Preset | null>;

  /** 보정 전 사진을 바꾼다. `path` 는 사이트 기준 경로다 */
  setPresetPhoto(
    siteId: string,
    stem: string,
    path: string,
  ): Promise<Preset | null>;

  readAbout(siteId: string): Promise<AboutCopy | null>;
  writeAbout(siteId: string, copy: AboutCopy): Promise<void>;
}
