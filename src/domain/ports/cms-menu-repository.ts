import type { MenuSetting } from "@/domain/cms-menu/menu-setting";

/**
 * CMS 사이드바 구성 저장소 포트.
 *
 * 구성은 **통째로** 저장한다. 항목별로 저장하면 순서를 바꾸는 한 번의 조작이
 * 여러 번의 쓰기가 되고, 그중 하나가 실패하면 순서가 반쯤 바뀐 상태로 남는다.
 */
export interface CmsMenuRepository {
  listSettings(): Promise<readonly MenuSetting[]>;
  saveSettings(settings: readonly MenuSetting[]): Promise<void>;
}
