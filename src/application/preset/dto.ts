import type { AboutCopy, Preset } from "@/domain/preset/preset";

/** `/sites/[site]/presets` 화면이 받는 전부 */
export interface PresetScreenDto {
  readonly siteSlug: string;
  readonly siteName: string;
  readonly presets: readonly Preset[];
  /** 소개 글. 파일이 없으면 `null` 이고 화면은 그 사실을 적는다 */
  readonly about: AboutCopy | null;
  /**
   * 사진을 둘 데가 있는 배선인가. 없으면 사진 칸을 내보이지 않는다
   * (`MenuEntriesDto.canUploadThumbnail` 과 같은 판단).
   */
  readonly canUploadPhoto: boolean;
}
