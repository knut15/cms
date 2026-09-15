import type { ContentEntry, EntryDraft } from "@/domain/site/entry";
import type {
  NavigationDraft,
  NavigationItem,
} from "@/domain/site/navigation-item";
import type { Site, SiteDraft } from "@/domain/site/site";

/**
 * 사이트 > 메뉴 > 콘텐츠 저장소 포트.
 *
 * **이 프로젝트에서 쓰기를 하는 유일한 포트다.** 나머지 리포지터리는 조회만 한다.
 * 세 층을 포트 하나로 둔 이유는 삭제가 층을 넘나들기 때문이다 — 사이트를 지우면
 * 메뉴와 항목이 함께 사라져야 하고, 그 보장을 세 포트로 쪼개면 어느 쪽도 책임지지 않는다.
 *
 * `id` 와 시각은 구현이 채운다 — 도메인·유스케이스는 `crypto.randomUUID()` 도
 * `new Date()` 도 부르지 않는다.
 */
export interface SiteRepository {
  /** 생성 순서(오름차순)로 돌려준다. 화면이 다시 정렬하지 않는다 */
  listSites(): Promise<readonly Site[]>;
  findSiteBySlug(slug: string): Promise<Site | null>;
  createSite(draft: SiteDraft): Promise<Site>;
  /** 그 사이트의 메뉴와 항목도 함께 지운다 */
  deleteSite(id: string): Promise<void>;

  /** 한 사이트의 메뉴. 슬러그는 **사이트 안에서만** 유일하다 */
  listNavigation(siteId: string): Promise<readonly NavigationItem[]>;
  findNavigation(siteId: string, slug: string): Promise<NavigationItem | null>;
  createNavigation(
    siteId: string,
    draft: NavigationDraft,
  ): Promise<NavigationItem>;
  /**
   * 메뉴의 표시 이름을 바꾼다. **주소(슬러그)는 그대로다.**
   *
   * 주소까지 바꾸면 그 메뉴의 모든 글 URL 이 함께 바뀐다 — 이름을 고치는 일과
   * 주소를 옮기는 일은 되돌리는 비용이 다르므로 섞지 않는다.
   *
   * 대상이 없으면 `null`.
   */
  renameNavigation(
    siteId: string,
    slug: string,
    label: string,
  ): Promise<NavigationItem | null>;

  /**
   * 메뉴를 사이트에서 감추거나 다시 보인다. **글은 건드리지 않는다.**
   *
   * 대상이 없으면 `null`.
   */
  setNavigationHidden(
    siteId: string,
    slug: string,
    hidden: boolean,
  ): Promise<NavigationItem | null>;

  /** 메뉴의 콘텐츠를 편집 가능/불가로 바꾼다. 사이트 노출과는 무관하다 */
  setNavigationLocked(
    siteId: string,
    slug: string,
    locked: boolean,
  ): Promise<NavigationItem | null>;

  /**
   * 메뉴 순서를 통째로 다시 매긴다. `slugs` 의 차례가 곧 순서다.
   *
   * **하나씩 올리고 내리지 않는다.** 인접한 둘을 맞바꾸는 방식은 한쪽 쓰기가
   * 실패하면 두 메뉴가 같은 자리를 갖게 된다. 전체를 다시 쓰면 그런 중간 상태가 없다.
   */
  reorderNavigation(siteId: string, slugs: readonly string[]): Promise<void>;

  /** 메뉴에 달린 항목도 함께 지운다. 남겨 두면 어느 화면에서도 보이지 않는 유령이 된다 */
  deleteNavigation(id: string): Promise<void>;

  /** `navIds` 가 빈 배열이면 "전체" 다. 생성 순서(오름차순)로 돌려준다 */
  listEntries(query: { navIds: readonly string[] }): Promise<readonly ContentEntry[]>;
  findEntry(id: string): Promise<ContentEntry | null>;
  createEntry(navId: string, draft: EntryDraft): Promise<ContentEntry>;
  /** 대상이 없으면 `null`. 던지지 않는다 — 이미 지워진 항목을 고치는 것은 오류가 아니라 경합이다 */
  updateEntry(id: string, draft: EntryDraft): Promise<ContentEntry | null>;
  deleteEntry(id: string): Promise<void>;
}
