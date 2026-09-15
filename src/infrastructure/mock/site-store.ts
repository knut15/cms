import type { SiteRepository } from "@/domain/ports";
import type { ContentEntry, EntryDraft } from "@/domain/site/entry";
import type {
  NavigationDraft,
  NavigationItem,
} from "@/domain/site/navigation-item";
import type { Site, SiteDraft } from "@/domain/site/site";

/**
 * 목 모드에서 쓰는 **메모리 저장소**.
 *
 * 다른 목 리포지터리와 달리 여기는 쓰기가 있다. 그래서 요청마다 다시 만들면 안 된다 —
 * `createDashboardDeps()` 는 요청마다 불리므로 어댑터 안에 상태를 두면
 * 추가한 항목이 다음 요청에서 사라진다. 상태를 `globalThis` 에 매달아
 * 개발 서버의 모듈 재평가(HMR)에도 살아남게 한다.
 *
 * **프로세스가 죽으면 전부 사라진다.** 운영 저장소가 아니라 Supabase 를 붙이기 전까지
 * 화면과 흐름을 실제로 돌려 보기 위한 것이다 — `/settings` 의 데이터 출처 표시가
 * 지금 어느 쪽인지 알려 준다.
 */

interface SiteState {
  sites: Site[];
  navigation: NavigationItem[];
  entries: ContentEntry[];
}

/**
 * 상태를 매단 키.
 *
 * 구조가 바뀌면 키도 바꾼다 — 개발 서버를 켜 둔 채 코드를 고치면 옛 모양의 상태가
 * 그대로 남아 새 코드가 없는 필드를 읽는다.
 */
const STATE_KEY = Symbol.for("cms.site.mock-state.v5");

type GlobalWithState = typeof globalThis & {
  [STATE_KEY]?: SiteState;
};

/**
 * 초기 데이터.
 *
 * HANDWORK 의 메뉴 4개는 사용자가 확정한 구성이다. 디자인 시스템은 **사이트만** 두고
 * 메뉴를 비워 둔다 — 그쪽 메뉴 구성은 아직 정해지지 않았고, 지어내면 그 값이
 * 확정된 것처럼 굳는다.
 */
function seed(now: () => Date): SiteState {
  const at = now().toISOString();

  const sites: Site[] = [
    { id: "site-handwork", slug: "handwork", name: "HANDWORK", createdAt: at },
    {
      id: "site-design-system",
      slug: "design-system",
      name: "디자인 시스템",
      createdAt: at,
    },
  ];

  const navigation: NavigationItem[] = [
    { id: "nav-works", siteId: "site-handwork", slug: "works", label: "Works", hidden: false, locked: false, createdAt: at },
    { id: "nav-cases", siteId: "site-handwork", slug: "cases", label: "Cases", hidden: false, locked: false, createdAt: at },
    { id: "nav-labs", siteId: "site-handwork", slug: "labs", label: "Labs", hidden: false, locked: false, createdAt: at },
    { id: "nav-design", siteId: "site-handwork", slug: "design", label: "Design", hidden: false, locked: false, createdAt: at },
  ];

  const entries: ContentEntry[] = [
    {
      id: "entry-works-1",
      navId: "nav-works",
      title: "브랜드 리뉴얼 프로젝트",
      summary: "아이덴티티부터 웹까지 한 번에 다시 만든 작업",
      body: "작업 개요를 여기에 적습니다.",
      status: "published",
      slug: "brand-renewal",
      section: "product",
      category: "웹앱",
      link: "https://example.com",
      progress: null,
      thumbnail: null,
      publishedOn: "2026-08",
      tags: ["next-js", "supabase"],
      createdAt: at,
      updatedAt: at,
    },
    {
      id: "entry-cases-1",
      navId: "nav-cases",
      slug: "commerce-conversion",
      title: "커머스 전환율 개선 사례",
      summary: "결제 단계를 3단계에서 1단계로 줄인 사례",
      body: "문제 정의, 가설, 결과를 적습니다.",
      status: "published",
      // 섹션도 분류도 없는 항목을 화면이 다뤄야 한다. 시드에 하나 남겨 둔다
      section: null,
      category: null,
      link: null,
      progress: null,
      thumbnail: null,
      publishedOn: "2026-08",
      tags: [],
      createdAt: at,
      updatedAt: at,
    },
    {
      id: "entry-labs-1",
      navId: "nav-labs",
      title: "실험: 스크롤 기반 인터랙션",
      summary: "발행 전 초안",
      body: "",
      status: "draft",
      slug: "scroll-interaction",
      section: "tool",
      category: "실험",
      link: null,
      progress: "진행 중",
      // 초안이라 아직 발행일이 없다
      thumbnail: null,
      publishedOn: null,
      tags: ["prototype", "research"],
      createdAt: at,
      updatedAt: at,
    },
  ];

  return { sites, navigation, entries };
}

function readState(now: () => Date): SiteState {
  const holder = globalThis as GlobalWithState;
  const existing = holder[STATE_KEY];
  if (existing !== undefined) {
    return existing;
  }
  const created = seed(now);
  holder[STATE_KEY] = created;
  return created;
}

/** 충돌하지 않는 식별자. `crypto.randomUUID` 는 Node 18+ 와 브라우저 모두에 있다 */
function newId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID()}`;
}

export function createMockSiteRepository(now: () => Date): SiteRepository {
  const state = () => readState(now);

  /** 메뉴를 지울 때 항목까지 함께 지운다. 사이트 삭제도 이 경로를 탄다 */
  const removeNavigation = (current: SiteState, navIds: readonly string[]) => {
    const targets = new Set(navIds);
    current.navigation = current.navigation.filter(
      (item) => !targets.has(item.id),
    );
    current.entries = current.entries.filter(
      (entry) => !targets.has(entry.navId),
    );
  };

  return {
    listSites: () => Promise.resolve([...state().sites]),

    findSiteBySlug: (slug) =>
      Promise.resolve(state().sites.find((site) => site.slug === slug) ?? null),

    createSite: (draft: SiteDraft) => {
      const site: Site = {
        id: newId("site"),
        slug: draft.slug,
        name: draft.name,
        createdAt: now().toISOString(),
      };
      state().sites.push(site);
      return Promise.resolve(site);
    },

    deleteSite: (id) => {
      const current = state();
      current.sites = current.sites.filter((site) => site.id !== id);
      // 사이트가 사라지면 그 메뉴와 항목은 어느 화면에서도 보이지 않는다 (포트 계약)
      removeNavigation(
        current,
        current.navigation
          .filter((item) => item.siteId === id)
          .map((item) => item.id),
      );
      return Promise.resolve();
    },

    listNavigation: (siteId) =>
      Promise.resolve(
        state().navigation.filter((item) => item.siteId === siteId),
      ),

    findNavigation: (siteId, slug) =>
      Promise.resolve(
        state().navigation.find(
          (item) => item.siteId === siteId && item.slug === slug,
        ) ?? null,
      ),

    createNavigation: (siteId, draft: NavigationDraft) => {
      const item: NavigationItem = {
        id: newId("nav"),
        siteId,
        slug: draft.slug,
        label: draft.label,
        hidden: false,
        locked: false,
        createdAt: now().toISOString(),
      };
      state().navigation.push(item);
      return Promise.resolve(item);
    },

    renameNavigation: (siteId, slug, label) => {
      const current = state();
      const index = current.navigation.findIndex(
        (item) => item.siteId === siteId && item.slug === slug,
      );
      if (index === -1) {
        return Promise.resolve(null);
      }
      const updated: NavigationItem = { ...current.navigation[index], label };
      current.navigation[index] = updated;
      return Promise.resolve(updated);
    },

    setNavigationHidden: (siteId, slug, hidden) => {
      const current = state();
      const index = current.navigation.findIndex(
        (item) => item.siteId === siteId && item.slug === slug,
      );
      if (index === -1) {
        return Promise.resolve(null);
      }
      const updated: NavigationItem = { ...current.navigation[index], hidden };
      current.navigation[index] = updated;
      return Promise.resolve(updated);
    },

    setNavigationLocked: (siteId, slug, locked) => {
      const current = state();
      const index = current.navigation.findIndex(
        (item) => item.siteId === siteId && item.slug === slug,
      );
      if (index === -1) {
        return Promise.resolve(null);
      }
      const updated: NavigationItem = { ...current.navigation[index], locked };
      current.navigation[index] = updated;
      return Promise.resolve(updated);
    },

    reorderNavigation: (siteId, slugs) => {
      const current = state();
      const rank = new Map(slugs.map((slug, index) => [slug, index]));
      current.navigation = [...current.navigation].sort((a, b) => {
        if (a.siteId !== b.siteId) return 0;
        return (rank.get(a.slug) ?? 999) - (rank.get(b.slug) ?? 999);
      });
      void siteId;
      return Promise.resolve();
    },

    deleteNavigation: (id) => {
      removeNavigation(state(), [id]);
      return Promise.resolve();
    },

    listEntries: ({ navIds }) =>
      Promise.resolve(
        // 빈 배열은 "전체" 다 (포트 계약)
        navIds.length === 0
          ? [...state().entries]
          : state().entries.filter((entry) => navIds.includes(entry.navId)),
      ),

    findEntry: (id) =>
      Promise.resolve(state().entries.find((entry) => entry.id === id) ?? null),

    createEntry: (navId, draft: EntryDraft) => {
      const at = now().toISOString();
      const entry: ContentEntry = {
        id: newId("entry"),
        navId,
        slug: draft.slug,
        title: draft.title,
        summary: draft.summary,
        body: draft.body,
        status: draft.status,
        section: draft.section,
        category: draft.category,
        link: draft.link,
        progress: draft.progress,
        publishedOn: draft.publishedOn,
        tags: draft.tags,
        thumbnail: draft.thumbnail,
        createdAt: at,
        updatedAt: at,
      };
      state().entries.push(entry);
      return Promise.resolve(entry);
    },

    updateEntry: (id, draft: EntryDraft) => {
      const current = state();
      const index = current.entries.findIndex((entry) => entry.id === id);
      if (index === -1) {
        return Promise.resolve(null);
      }
      const updated: ContentEntry = {
        ...current.entries[index],
        slug: draft.slug,
        title: draft.title,
        summary: draft.summary,
        body: draft.body,
        status: draft.status,
        section: draft.section,
        category: draft.category,
        link: draft.link,
        progress: draft.progress,
        publishedOn: draft.publishedOn,
        tags: draft.tags,
        thumbnail: draft.thumbnail,
        updatedAt: now().toISOString(),
      };
      current.entries[index] = updated;
      return Promise.resolve(updated);
    },

    deleteEntry: (id) => {
      const current = state();
      current.entries = current.entries.filter((entry) => entry.id !== id);
      return Promise.resolve();
    },
  };
}
