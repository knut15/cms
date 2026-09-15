import type { IsoDateTime } from "@/domain/shared/identifiers";

/**
 * 관리 대상 사이트 한 곳 (HANDWORK · 디자인 시스템 …).
 *
 * 관리 구조는 **사이트 > 메뉴 > 콘텐츠** 세 층이다. 사이트를 층으로 두지 않고
 * 메뉴를 최상위에 두면 두 번째 사이트가 생기는 순간 메뉴 이름이 서로 부딪힌다
 * (두 사이트 모두 `works` 를 쓸 수 있어야 한다).
 *
 * `slug` 는 관리 화면의 경로(`/sites/<slug>`)이고 `id` 가 식별자다.
 * 주소를 고쳐도 그 사이트의 메뉴가 미아가 되지 않게 둘을 나눠 둔다.
 */
export interface Site {
  readonly id: string;
  readonly slug: string;
  /** 화면에 보이는 이름 */
  readonly name: string;
  readonly createdAt: IsoDateTime;
}

/** 저장할 값. id·시각은 저장소가 채운다 — 도메인은 시각을 만들지 않는다 */
export interface SiteDraft {
  readonly name: string;
  readonly slug: string;
}
