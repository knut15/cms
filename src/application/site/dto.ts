import type { ContentEntry } from "@/domain/site/entry";
import type { NavigationItem } from "@/domain/site/navigation-item";
import type { Site } from "@/domain/site/site";

/**
 * 사이트 관리 화면이 받는 값.
 *
 * 도메인 객체를 그대로 담는다 — 전부 직렬화 가능한 평범한 객체이고,
 * 한 번 더 옮겨 적으면 필드가 늘 때마다 두 곳을 고쳐야 한다.
 */

/** 사이트 한 곳과 그 규모. `/sites` 목록이 쓴다 */
export interface SiteSummaryDto {
  readonly site: Site;
  readonly menuCount: number;
  readonly entryCount: number;
}

/** `/sites` 화면이 받는 전부 */
export interface SiteListDto {
  readonly sites: readonly SiteSummaryDto[];
}

/** 메뉴 한 칸과 그 메뉴에 달린 항목 수 */
export interface MenuSummaryDto {
  readonly item: NavigationItem;
  readonly entryCount: number;
  readonly publishedCount: number;
}

/** `/sites/[site]` 화면이 받는 전부 */
export interface SiteNavigationDto {
  readonly site: Site;
  readonly menus: readonly MenuSummaryDto[];
  /**
   * 이 사이트가 프리셋 데이터를 갖고 있는가. 가진 사이트에만 그 화면으로 가는 길을 둔다 —
   * 없는 사이트에 링크를 두면 눌러서 not-found 를 보게 된다.
   */
  readonly hasPresets: boolean;
}

/** `/sites/[site]/[menu]` 화면이 받는 전부 */
export interface MenuEntriesDto {
  readonly site: Site;
  readonly menu: NavigationItem;
  readonly entries: readonly ContentEntry[];
  /**
   * 썸네일을 등록할 수 있는 배선인가. 목·Supabase 모드에는 이미지를 둘 데가 없다.
   *
   * **화면이 직접 `deps` 를 보지 않게 하려고 여기 담는다.** 없는 기능의 입력을
   * 내보이면 눌러 본 뒤에야 안 된다는 것을 알게 된다.
   */
  readonly canUploadThumbnail: boolean;
}

/** 사이드바가 쓰는 최소 정보. 화면 데이터와 달리 **실패해도 화면을 막지 않는다** */
export interface SiteLinkDto {
  readonly slug: string;
  readonly name: string;
}

/**
 * 쓰기 유스케이스의 결과.
 *
 * **예외로 실패를 알리지 않는다.** 폼 검증 실패는 예외적인 상황이 아니라
 * 정상적인 흐름이고, 화면은 그 문구를 입력 옆에 그대로 보여줘야 한다.
 * 권한 없음만 예외(`AccessDeniedError`)로 남긴다 — 그건 화면이 고칠 수 있는 게 아니다.
 */
export interface SiteActionResult {
  readonly ok: boolean;
  readonly message: string;
}
