import type { MenuSetting } from "@/domain/cms-menu/menu-setting";

/** 설정 화면과 사이드바가 받는 값 */
export interface CmsMenuDto {
  readonly settings: readonly MenuSetting[];
}

/** 쓰기 결과. 사이트 쪽과 같은 모양이다 — 화면이 두 문구 규약을 배우지 않아도 된다 */
export interface CmsMenuActionResult {
  readonly ok: boolean;
  readonly message: string;
}
