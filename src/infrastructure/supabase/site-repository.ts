import type { SiteRepository } from "@/domain/ports";
import type { ContentEntry, EntryDraft } from "@/domain/site/entry";
import type {
  NavigationDraft,
  NavigationItem,
} from "@/domain/site/navigation-item";
import type { Site, SiteDraft } from "@/domain/site/site";
import type { MappedRows } from "@/infrastructure/mapper";
import {
  isRow,
  mapContentEntryRow,
  mapNavigationRow,
  mapRows,
  mapSiteRow,
} from "@/infrastructure/mapper";
import type { ServerSupabaseClient } from "@/infrastructure/supabase/client";

/**
 * `supabase/migrations/0002_site_schema.sql` 에 대고 읽고 **쓰는** 포트 구현.
 *
 * ⚠️ 이 코드는 **실제 Supabase 인스턴스에 대고 검증한 적이 없다.** 프로젝트가 아직 없다.
 * 타입체크와 린트만 통과한 상태다. 목 구현(`@/infrastructure/mock/site-store`)이
 * 같은 포트를 만족하므로 화면 동작은 그쪽으로 확인한다.
 *
 * 쓰기 결과도 **외부 입력으로 취급한다.** `insert().select().single()` 의 응답을
 * `as` 로 통과시키지 않고 매퍼의 타입 가드로 좁힌다.
 */

const TABLE = {
  sites: "cms_sites",
  navigation: "cms_navigation",
  entries: "cms_entries",
} as const;

const COLUMNS = {
  sites: "id,slug,name,created_at",
  navigation: "id,site_id,slug,label,position,hidden,locked,created_at",
  entries:
    "id,nav_id,slug,title,summary,body,status,section,category,link,progress,published_on,tags,created_at,updated_at",
} as const;

/** `Clock` 과 구조적으로 같다. application 타입을 import 하지 않으려고 함수 타입으로 받는다 */
type NowFn = () => Date;

function unwrap<T>(mapped: MappedRows<T>, label: string): readonly T[] {
  if (mapped.dropped > 0) {
    console.warn(
      `[supabase] ${label}: 형태가 어긋난 행 ${mapped.dropped}건을 버렸습니다`,
    );
  }
  return mapped.items;
}

export function createSupabaseSiteRepository(
  client: ServerSupabaseClient,
  now: NowFn,
): SiteRepository {
  return {
    async listSites(): Promise<readonly Site[]> {
      const { data, error } = await client
        .from(TABLE.sites)
        .select(COLUMNS.sites)
        .order("created_at", { ascending: true });

      if (error !== null) {
        throw new Error(`사이트 목록을 읽지 못했습니다: ${error.message}`);
      }
      return unwrap(mapRows(data, mapSiteRow), TABLE.sites);
    },

    async findSiteBySlug(slug: string): Promise<Site | null> {
      const { data, error } = await client
        .from(TABLE.sites)
        .select(COLUMNS.sites)
        .eq("slug", slug)
        .maybeSingle();

      if (error !== null) {
        throw new Error(`사이트를 찾지 못했습니다: ${error.message}`);
      }
      return isRow(data) ? mapSiteRow(data) : null;
    },

    async createSite(draft: SiteDraft): Promise<Site> {
      const { data, error } = await client
        .from(TABLE.sites)
        .insert({
          slug: draft.slug,
          name: draft.name,
          created_at: now().toISOString(),
        })
        .select(COLUMNS.sites)
        .single();

      if (error !== null) {
        throw new Error(`사이트를 추가하지 못했습니다: ${error.message}`);
      }
      const mapped = isRow(data) ? mapSiteRow(data) : null;
      if (mapped === null) {
        throw new Error("사이트를 추가했지만 응답을 해석하지 못했습니다");
      }
      return mapped;
    },

    async deleteSite(id: string): Promise<void> {
      // 메뉴와 항목은 스키마의 on delete cascade 가 함께 지운다 (0002 마이그레이션)
      const { error } = await client.from(TABLE.sites).delete().eq("id", id);

      if (error !== null) {
        throw new Error(`사이트를 삭제하지 못했습니다: ${error.message}`);
      }
    },

    async listNavigation(siteId: string): Promise<readonly NavigationItem[]> {
      const { data, error } = await client
        .from(TABLE.navigation)
        .select(COLUMNS.navigation)
        .eq("site_id", siteId)
        .order("position", { ascending: true })
        .order("created_at", { ascending: true });

      if (error !== null) {
        throw new Error(`메뉴 목록을 읽지 못했습니다: ${error.message}`);
      }
      return unwrap(mapRows(data, mapNavigationRow), TABLE.navigation);
    },

    async findNavigation(
      siteId: string,
      slug: string,
    ): Promise<NavigationItem | null> {
      const { data, error } = await client
        .from(TABLE.navigation)
        .select(COLUMNS.navigation)
        .eq("site_id", siteId)
        .eq("slug", slug)
        .maybeSingle();

      if (error !== null) {
        throw new Error(`메뉴를 찾지 못했습니다: ${error.message}`);
      }
      return isRow(data) ? mapNavigationRow(data) : null;
    },

    async createNavigation(
      siteId: string,
      draft: NavigationDraft,
    ): Promise<NavigationItem> {
      const { data, error } = await client
        .from(TABLE.navigation)
        .insert({
          site_id: siteId,
          slug: draft.slug,
          label: draft.label,
          created_at: now().toISOString(),
        })
        .select(COLUMNS.navigation)
        .single();

      if (error !== null) {
        throw new Error(`메뉴를 추가하지 못했습니다: ${error.message}`);
      }
      const mapped = isRow(data) ? mapNavigationRow(data) : null;
      if (mapped === null) {
        throw new Error("메뉴를 추가했지만 응답을 해석하지 못했습니다");
      }
      return mapped;
    },

    async renameNavigation(
      siteId: string,
      slug: string,
      label: string,
    ): Promise<NavigationItem | null> {
      const { data, error } = await client
        .from(TABLE.navigation)
        .update({ label })
        .eq("site_id", siteId)
        .eq("slug", slug)
        .select(COLUMNS.navigation)
        .maybeSingle();

      if (error !== null) {
        throw new Error(`메뉴 이름을 바꾸지 못했습니다: ${error.message}`);
      }
      return isRow(data) ? mapNavigationRow(data) : null;
    },

    async setNavigationHidden(
      siteId: string,
      slug: string,
      hidden: boolean,
    ): Promise<NavigationItem | null> {
      const { data, error } = await client
        .from(TABLE.navigation)
        .update({ hidden })
        .eq("site_id", siteId)
        .eq("slug", slug)
        .select(COLUMNS.navigation)
        .maybeSingle();

      if (error !== null) {
        throw new Error(`메뉴 표시를 바꾸지 못했습니다: ${error.message}`);
      }
      return isRow(data) ? mapNavigationRow(data) : null;
    },

    async setNavigationLocked(
      siteId: string,
      slug: string,
      locked: boolean,
    ): Promise<NavigationItem | null> {
      const { data, error } = await client
        .from(TABLE.navigation)
        .update({ locked })
        .eq("site_id", siteId)
        .eq("slug", slug)
        .select(COLUMNS.navigation)
        .maybeSingle();

      if (error !== null) {
        throw new Error(`편집 잠금을 바꾸지 못했습니다: ${error.message}`);
      }
      return isRow(data) ? mapNavigationRow(data) : null;
    },

    async reorderNavigation(
      siteId: string,
      slugs: readonly string[],
    ): Promise<void> {
      for (const [index, slug] of slugs.entries()) {
        const { error } = await client
          .from(TABLE.navigation)
          .update({ position: index + 1 })
          .eq("site_id", siteId)
          .eq("slug", slug);

        if (error !== null) {
          throw new Error(`메뉴 순서를 바꾸지 못했습니다: ${error.message}`);
        }
      }
    },

    async deleteNavigation(id: string): Promise<void> {
      const { error } = await client
        .from(TABLE.navigation)
        .delete()
        .eq("id", id);

      if (error !== null) {
        throw new Error(`메뉴를 삭제하지 못했습니다: ${error.message}`);
      }
    },

    async listEntries({
      navIds,
    }: {
      navIds: readonly string[];
    }): Promise<readonly ContentEntry[]> {
      const base = client
        .from(TABLE.entries)
        .select(COLUMNS.entries)
        .order("created_at", { ascending: true });

      // 빈 배열은 "전체" 다. `.in()` 에 그대로 넘기면 0건이 나온다
      const { data, error } =
        navIds.length === 0 ? await base : await base.in("nav_id", [...navIds]);

      if (error !== null) {
        throw new Error(`항목 목록을 읽지 못했습니다: ${error.message}`);
      }
      return unwrap(mapRows(data, mapContentEntryRow), TABLE.entries);
    },

    async findEntry(id: string): Promise<ContentEntry | null> {
      const { data, error } = await client
        .from(TABLE.entries)
        .select(COLUMNS.entries)
        .eq("id", id)
        .maybeSingle();

      if (error !== null) {
        throw new Error(`항목을 찾지 못했습니다: ${error.message}`);
      }
      return isRow(data) ? mapContentEntryRow(data) : null;
    },

    async createEntry(navId: string, draft: EntryDraft): Promise<ContentEntry> {
      const at = now().toISOString();
      const { data, error } = await client
        .from(TABLE.entries)
        .insert({
          nav_id: navId,
          slug: draft.slug,
          title: draft.title,
          summary: draft.summary,
          body: draft.body,
          status: draft.status,
          section: draft.section,
          category: draft.category,
          link: draft.link,
          progress: draft.progress,
          published_on: draft.publishedOn,
          tags: draft.tags,
          created_at: at,
          updated_at: at,
        })
        .select(COLUMNS.entries)
        .single();

      if (error !== null) {
        throw new Error(`항목을 추가하지 못했습니다: ${error.message}`);
      }
      const mapped = isRow(data) ? mapContentEntryRow(data) : null;
      if (mapped === null) {
        throw new Error("항목을 추가했지만 응답을 해석하지 못했습니다");
      }
      return mapped;
    },

    async updateEntry(
      id: string,
      draft: EntryDraft,
    ): Promise<ContentEntry | null> {
      const { data, error } = await client
        .from(TABLE.entries)
        .update({
          slug: draft.slug,
          title: draft.title,
          summary: draft.summary,
          body: draft.body,
          status: draft.status,
          section: draft.section,
          category: draft.category,
          link: draft.link,
          progress: draft.progress,
          published_on: draft.publishedOn,
          tags: draft.tags,
          updated_at: now().toISOString(),
        })
        .eq("id", id)
        .select(COLUMNS.entries)
        .maybeSingle();

      if (error !== null) {
        throw new Error(`항목을 수정하지 못했습니다: ${error.message}`);
      }
      // 대상이 없으면 `data` 가 null 이다. 던지지 않는다 — 경합이지 오류가 아니다
      return isRow(data) ? mapContentEntryRow(data) : null;
    },

    async deleteEntry(id: string): Promise<void> {
      const { error } = await client.from(TABLE.entries).delete().eq("id", id);

      if (error !== null) {
        throw new Error(`항목을 삭제하지 못했습니다: ${error.message}`);
      }
    },
  };
}
