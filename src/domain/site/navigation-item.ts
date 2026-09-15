import type { IsoDateTime } from "@/domain/shared/identifiers";

/**
 * 한 사이트의 메뉴 한 칸 (HANDWORK 의 works · cases · labs · design).
 *
 * `slug` 는 사이트 안에서만 유일하다. 서로 다른 사이트가 같은 `works` 를 가질 수 있어야
 * 하므로 유일성 판정은 **언제나 사이트 범위로** 한다.
 */
export interface NavigationItem {
  readonly id: string;
  /** 소속 사이트의 `Site.id`. 슬러그가 아니다 */
  readonly siteId: string;
  /** URL 조각. 소문자·숫자·하이픈만 */
  readonly slug: string;
  /** 화면에 보이는 이름 */
  readonly label: string;
  /**
   * 사이트에서 감출 것인가.
   *
   * **지우는 것과 다르다.** 글은 그대로 있고 사이트 메뉴에만 나오지 않는다 —
   * 아직 공개할 준비가 안 된 메뉴를 지웠다가 다시 만들면 그 안의 글이 사라진다.
   * 관리 화면에는 계속 보인다.
   */
  readonly hidden: boolean;
  /**
   * 관리 화면에서 콘텐츠를 고칠 수 없게 할 것인가.
   *
   * **`hidden` 과 다른 축이다.** 사이트에 감춰 두고 계속 다듬을 수도 있고,
   * 사이트에는 내보내면서 더는 손대지 않기로 할 수도 있다. 둘을 한 스위치로 묶으면
   * 그 두 조합이 사라진다.
   */
  readonly locked: boolean;
  readonly createdAt: IsoDateTime;
}

/** 저장할 값. 소속 사이트는 저장소 인자로 따로 넘긴다 */
export interface NavigationDraft {
  readonly label: string;
  readonly slug: string;
}
