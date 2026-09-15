import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";

import type { SiteRepository } from "@/domain/ports";
import type { ContentEntry, EntryDraft, EntrySection } from "@/domain/site/entry";
import { ENTRY_SECTIONS } from "@/domain/site/entry";
import type {
  NavigationDraft,
  NavigationItem,
} from "@/domain/site/navigation-item";
import type { Site, SiteDraft } from "@/domain/site/site";
import {
  CONTENT_DIR_NAME,
  SAFE_SEGMENT,
  assertSafeSegment,
  parseEntryId,
  parseNavId,
  toEntryId,
  toNavId,
} from "@/infrastructure/mdx/content-id";
import type { MetaRecord, MetaValue } from "@/infrastructure/mdx/meta-block";
import {
  MENU_META_FILE,
  parseMenuMeta,
  serializeMenuMeta,
  toDefaultLabel,
} from "@/infrastructure/mdx/menu-meta";
import { parseMdx, serializeMdx } from "@/infrastructure/mdx/meta-block";
import {
  SITE_META_FILE,
  parseSiteMeta,
  serializeSiteMeta,
  toDefaultSiteName,
} from "@/infrastructure/mdx/site-meta";

/**
 * 사이트들이 모여 있는 디렉터리를 **직접 읽고 쓰는** 포트 구현.
 *
 * ```
 * <루트>/                 ← SITES_ROOT
 *   handwork/
 *     content/            ← 이 디렉터리가 있어야 사이트로 잡힌다
 *       _site.json        ← 사이트 이름
 *       works/            ← 메뉴
 *         _meta.json      ← 메뉴 이름·순서·숨김·잠금
 *         curvez.mdx      ← 항목 (공개)
 *         _draft-me.mdx   ← 항목 (초안)
 *   scopulus-ui/
 *     content/ …
 * ```
 *
 * **초안은 `_` 로 시작하는 파일이다.** 사이트의 `listSlugs` 가 그 접두사를 이미 걸러내므로
 * 파일은 남으면서 사이트에는 나오지 않는다. 별도의 상태 필드를 파일에 적는 것보다
 * 사이트 쪽 규칙을 그대로 쓰는 편이 어긋날 여지가 적다.
 *
 * ⚠️ **로컬 전용이다.** CMS 와 사이트가 같은 파일 시스템에 있을 때만 동작한다.
 * 배포된 CMS 에서는 GitHub 구현을 쓴다.
 */

/** `Clock` 과 구조적으로 같다. application 타입을 import 하지 않으려고 함수 타입으로 받는다 */
type NowFn = () => Date;

export interface MdxRepositoryOptions {
  /** 사이트 디렉터리들이 모여 있는 부모 디렉터리의 절대 경로 */
  readonly sitesRoot: string;
  readonly now: NowFn;
}

const MDX_EXTENSION = ".mdx";
const DRAFT_PREFIX = "_";
/** 사이트가 목록에서 빼려고 둔 파일. 관리 화면에도 보이지 않는다 */
const TEMPLATE_NAME = "_template";

/** 순서가 적히지 않은 메뉴의 자리. 사이트의 `menu.ts` 와 같은 값이다 */
const ORDER_LAST = 999;

function readString(meta: MetaRecord, key: string): string | null {
  const value = meta[key];
  return typeof value === "string" && value.trim() !== "" ? value : null;
}

function readStringArray(meta: MetaRecord, key: string): readonly string[] {
  const value = meta[key];
  return Array.isArray(value) ? value : [];
}

function readSection(meta: MetaRecord): EntrySection | null {
  const raw = readString(meta, "group");
  if (raw === null) return null;
  return ENTRY_SECTIONS.find((section) => section === raw) ?? null;
}

export function createMdxSiteRepository(
  options: MdxRepositoryOptions,
): SiteRepository {
  const { sitesRoot } = options;

  /** 파일 시스템에는 사이트 생성 시각이 없다. 조회 시각으로 채운다 */
  const timestamp = (): string => options.now().toISOString();

  const contentDir = (site: string): string => {
    assertSafeSegment(site, "사이트 주소");
    return path.join(sitesRoot, site, CONTENT_DIR_NAME);
  };

  const siteMetaPath = (site: string): string =>
    path.join(contentDir(site), SITE_META_FILE);

  const menuDir = (site: string, menu: string): string => {
    assertSafeSegment(menu, "메뉴 이름");
    return path.join(contentDir(site), menu);
  };

  const entryPath = (site: string, menu: string, fileName: string): string =>
    path.join(menuDir(site, menu), `${fileName}${MDX_EXTENSION}`);

  const metaPath = (site: string, menu: string): string =>
    path.join(menuDir(site, menu), MENU_META_FILE);

  /** 디렉터리 안의 하위 디렉터리 이름. 경로 조각으로 못 쓸 이름은 뺀다 */
  async function listSubdirectories(dir: string): Promise<readonly string[]> {
    const entries = await readdir(dir, { withFileTypes: true }).catch(() => []);
    return entries
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .filter((name) => SAFE_SEGMENT.test(name))
      .sort();
  }

  async function readSite(slug: string): Promise<Site | null> {
    // `content/` 가 있어야 사이트다. 루트 아래의 다른 디렉터리는 사이트가 아니다
    const menus = await readdir(contentDir(slug)).catch(() => null);
    if (menus === null) return null;

    const meta = parseSiteMeta(
      await readFile(siteMetaPath(slug), "utf8").catch(() => null),
    );
    return {
      id: slug,
      slug,
      name: meta.name ?? toDefaultSiteName(slug),
      createdAt: timestamp(),
    };
  }

  /** 메뉴의 `_meta.json`. 없으면 빈 값이다 */
  async function readMeta(site: string, menu: string) {
    return parseMenuMeta(
      await readFile(metaPath(site, menu), "utf8").catch(() => null),
    );
  }

  async function writeMeta(
    site: string,
    menu: string,
    meta: {
      label: string | null;
      order: number | null;
      hidden: boolean;
      locked: boolean;
    },
  ): Promise<void> {
    await mkdir(menuDir(site, menu), { recursive: true });
    await writeFile(metaPath(site, menu), serializeMenuMeta(meta), "utf8");
  }

  /** 한 메뉴의 `.mdx` 파일 이름 목록. `_template` 만 뺀다 */
  async function listFileNames(
    site: string,
    menu: string,
  ): Promise<readonly string[]> {
    const names = await readdir(menuDir(site, menu)).catch(() => [] as string[]);
    return names
      .filter((name) => name.endsWith(MDX_EXTENSION))
      .map((name) => name.slice(0, -MDX_EXTENSION.length))
      .filter((name) => name !== TEMPLATE_NAME)
      .sort();
  }

  async function readEntry(
    site: string,
    menu: string,
    fileName: string,
  ): Promise<ContentEntry | null> {
    const source = await readFile(
      entryPath(site, menu, fileName),
      "utf8",
    ).catch(() => null);
    if (source === null) {
      return null;
    }

    const { meta, body } = parseMdx(source);
    const isDraft = fileName.startsWith(DRAFT_PREFIX);
    const slug = isDraft ? fileName.slice(DRAFT_PREFIX.length) : fileName;
    const at = timestamp();

    return {
      id: toEntryId(site, menu, fileName),
      navId: toNavId(site, menu),
      slug,
      // 제목이 비어 있으면 파일 이름을 쓴다 — 목록에서 사라지는 것보다 낫다
      title: readString(meta, "title") ?? slug,
      summary: readString(meta, "summary") ?? "",
      body,
      status: isDraft ? "draft" : "published",
      section: readSection(meta),
      category: readString(meta, "role"),
      link: readString(meta, "link"),
      progress: readString(meta, "status"),
      publishedOn: readString(meta, "date"),
      tags: readStringArray(meta, "tags"),
      thumbnail: readString(meta, "thumbnail"),
      // 파일 시스템의 생성 시각을 따로 읽지 않는다. 목록 정렬은 파일 이름순이다
      createdAt: at,
      updatedAt: at,
    };
  }

  /** 도메인 값 → handwork 의 meta 키. 키 이름과 순서는 사이트의 템플릿을 따른다 */
  function toMeta(
    draft: EntryDraft,
  ): Readonly<Record<string, MetaValue | null>> {
    return {
      title: draft.title,
      summary: draft.summary,
      date: draft.publishedOn,
      role: draft.category,
      status: draft.progress,
      group: draft.section,
      link: draft.link,
      thumbnail: draft.thumbnail,
      tags: draft.tags,
    };
  }

  async function writeEntry(
    site: string,
    menu: string,
    draft: EntryDraft,
  ): Promise<ContentEntry> {
    assertSafeSegment(draft.slug, "주소");
    const fileName =
      draft.status === "draft" ? `${DRAFT_PREFIX}${draft.slug}` : draft.slug;

    await mkdir(menuDir(site, menu), { recursive: true });
    await writeFile(
      entryPath(site, menu, fileName),
      serializeMdx(toMeta(draft), draft.body),
      "utf8",
    );

    const written = await readEntry(site, menu, fileName);
    if (written === null) {
      throw new Error("파일을 썼지만 다시 읽지 못했습니다");
    }
    return written;
  }

  /** 한 사이트의 메뉴 목록. `_meta.json` 이 정한 순서대로다 */
  async function listMenus(site: string): Promise<readonly NavigationItem[]> {
    const names = await listSubdirectories(contentDir(site));

    // 표시 이름과 순서는 `_meta.json` 이 정한다. 사이트 헤더도 같은 파일을 읽는다
    const menus = await Promise.all(
      names.map(async (name) => {
        const meta = await readMeta(site, name);
        return {
          item: {
            id: toNavId(site, name),
            siteId: site,
            slug: name,
            label: meta.label ?? toDefaultLabel(name),
            hidden: meta.hidden,
            locked: meta.locked,
            createdAt: timestamp(),
          },
          // 순서가 없는 메뉴는 뒤로 보낸다
          order: meta.order ?? ORDER_LAST,
        };
      }),
    );

    return menus
      .sort((a, b) =>
        a.order !== b.order
          ? a.order - b.order
          : a.item.slug.localeCompare(b.item.slug),
      )
      .map((menu) => menu.item);
  }

  /**
   * 메뉴의 `_meta.json` 을 한 필드만 바꿔 다시 쓴다.
   *
   * 없는 메뉴면 `null` 이다 — 이미 지워진 메뉴를 고치는 것은 오류가 아니라 경합이다.
   * 네 갈래(이름·숨김·잠금·순서)가 전부 "읽고 한 칸만 고쳐 쓴다" 라 여기로 모았다.
   */
  async function patchMeta(
    siteId: string,
    slug: string,
    patch: Partial<{
      label: string | null;
      order: number | null;
      hidden: boolean;
      locked: boolean;
    }>,
  ): Promise<NavigationItem | null> {
    const menus = await listMenus(siteId);
    const target = menus.find((menu) => menu.slug === slug);
    if (target === undefined) return null;

    const current = await readMeta(siteId, slug);
    await writeMeta(siteId, slug, {
      label: patch.label ?? current.label,
      order: patch.order ?? current.order,
      hidden: patch.hidden ?? current.hidden,
      locked: patch.locked ?? current.locked,
    });

    return {
      ...target,
      label: patch.label ?? target.label,
      hidden: patch.hidden ?? target.hidden,
      locked: patch.locked ?? target.locked,
    };
  }

  return {
    async listSites(): Promise<readonly Site[]> {
      const names = await listSubdirectories(sitesRoot);
      const sites = await Promise.all(names.map(readSite));
      // 파일 시스템에는 생성 순서가 없다. 주소순이 유일하게 안정적인 차례다
      return sites.filter((site): site is Site => site !== null);
    },

    async findSiteBySlug(slug: string): Promise<Site | null> {
      return SAFE_SEGMENT.test(slug) ? readSite(slug) : null;
    },

    /**
     * `<루트>/<주소>/content/` 를 만든다. **사이트 디렉터리 자체는 이미 있어도 된다** —
     * 앱이 먼저 생기고 콘텐츠가 나중에 붙는 순서가 흔하다.
     */
    async createSite(draft: SiteDraft): Promise<Site> {
      assertSafeSegment(draft.slug, "사이트 주소");

      const existing = await readSite(draft.slug);
      if (existing !== null) {
        throw new Error(`이미 같은 주소의 사이트가 있습니다: ${draft.slug}`);
      }

      await mkdir(contentDir(draft.slug), { recursive: true });
      await writeFile(
        siteMetaPath(draft.slug),
        serializeSiteMeta({ name: draft.name }),
        "utf8",
      );

      return {
        id: draft.slug,
        slug: draft.slug,
        name: draft.name,
        createdAt: timestamp(),
      };
    },

    /**
     * **`content/` 만 지운다. 사이트 디렉터리는 건드리지 않는다** — 그 안에는 앱 소스가 있다.
     *
     * 메뉴와 글이 **함께 사라진다**(포트 계약). 전에는 메뉴가 남아 있으면 거절했는데,
     * 그러면 글이 한 편이라도 있는 사이트는 화면에서 영영 지울 수 없었다 —
     * 지우려면 글을 하나씩 비우고 메뉴를 하나씩 지워야 했고, 그것이 실제로 막혔다.
     * 되돌릴 수 없는 동작을 막는 일은 화면의 확인 절차가 맡는다.
     */
    async deleteSite(id: string): Promise<void> {
      if ((await readSite(id)) === null) return;
      await rm(contentDir(id), { recursive: true, force: true });
    },

    listNavigation: (siteId: string) => listMenus(siteId),

    async findNavigation(
      siteId: string,
      slug: string,
    ): Promise<NavigationItem | null> {
      const menus = await listMenus(siteId);
      return menus.find((menu) => menu.slug === slug) ?? null;
    },

    async createNavigation(
      siteId: string,
      draft: NavigationDraft,
    ): Promise<NavigationItem> {
      if ((await readSite(siteId)) === null) {
        throw new Error("사이트를 찾을 수 없습니다");
      }
      assertSafeSegment(draft.slug, "메뉴 주소");

      // 표시 이름을 파일로 남긴다. 사이트 헤더가 이 값을 읽는다
      await writeMeta(siteId, draft.slug, {
        label: draft.label,
        order: null,
        hidden: false,
        locked: false,
      });

      return {
        id: toNavId(siteId, draft.slug),
        siteId,
        slug: draft.slug,
        label: draft.label,
        hidden: false,
        locked: false,
        createdAt: timestamp(),
      };
    },

    renameNavigation: (siteId, slug, label) =>
      patchMeta(siteId, slug, { label }),

    setNavigationHidden: (siteId, slug, hidden) =>
      patchMeta(siteId, slug, { hidden }),

    setNavigationLocked: (siteId, slug, locked) =>
      patchMeta(siteId, slug, { locked }),

    async reorderNavigation(
      siteId: string,
      slugs: readonly string[],
    ): Promise<void> {
      // 1 부터 매긴다. 0 을 쓰면 "값 없음" 과 구별되지 않는다
      for (const [index, slug] of slugs.entries()) {
        await patchMeta(siteId, slug, { order: index + 1 });
      }
    },

    /**
     * 메뉴 디렉터리를 통째로 지운다 — **그 안의 글도 함께 사라진다**(포트 계약).
     *
     * 전에는 글이 한 편이라도 있으면 거절했다. 안전해 보였지만 실제로는 글이 있는 메뉴를
     * 화면에서 지울 방법이 없다는 뜻이었고, 그래서 메뉴 삭제가 늘 실패했다.
     * 무엇이 함께 사라지는지 보여주고 한 번 더 확인받는 일은 화면의 몫이다.
     */
    async deleteNavigation(id: string): Promise<void> {
      const ref = parseNavId(id);
      if (ref === null) return;
      await rm(menuDir(ref.site, ref.menu), { recursive: true, force: true });
    },

    /**
     * `navIds` 가 비면 **모든 사이트의** 모든 메뉴다. `/sites` 목록이 그렇게 부른다.
     */
    async listEntries({
      navIds,
    }: {
      navIds: readonly string[];
    }): Promise<readonly ContentEntry[]> {
      const refs =
        navIds.length > 0
          ? navIds
              .map(parseNavId)
              .filter((ref): ref is NonNullable<typeof ref> => ref !== null)
          : (
              await Promise.all(
                (await this.listSites()).map((site) => listMenus(site.id)),
              )
            )
              .flat()
              .map((menu) => ({ site: menu.siteId, menu: menu.slug }));

      const result: ContentEntry[] = [];
      for (const ref of refs) {
        for (const fileName of await listFileNames(ref.site, ref.menu)) {
          const entry = await readEntry(ref.site, ref.menu, fileName);
          if (entry !== null) {
            result.push(entry);
          }
        }
      }
      return result;
    },

    async findEntry(id: string): Promise<ContentEntry | null> {
      const ref = parseEntryId(id);
      if (ref === null) return null;
      return readEntry(ref.site, ref.menu, ref.fileName);
    },

    async createEntry(navId, draft): Promise<ContentEntry> {
      const ref = parseNavId(navId);
      if (ref === null) {
        throw new Error(`메뉴를 찾을 수 없습니다: ${navId}`);
      }

      // 같은 주소의 반대 상태 파일을 치운다 (github 구현과 같은 이유)
      const written = await writeEntry(ref.site, ref.menu, draft);
      const opposite =
        draft.status === "draft" ? draft.slug : `${DRAFT_PREFIX}${draft.slug}`;
      await rm(entryPath(ref.site, ref.menu, opposite), { force: true });
      return written;
    },

    async updateEntry(
      id: string,
      draft: EntryDraft,
    ): Promise<ContentEntry | null> {
      const ref = parseEntryId(id);
      if (ref === null) return null;

      const existing = await readEntry(ref.site, ref.menu, ref.fileName);
      if (existing === null) return null;

      const written = await writeEntry(ref.site, ref.menu, draft);
      // 주소나 공개 상태가 바뀌면 파일 이름이 달라진다. 옛 파일을 남기면 글이 둘이 된다
      if (written.id !== id) {
        await rm(entryPath(ref.site, ref.menu, ref.fileName), { force: true });
      }
      return written;
    },

    async deleteEntry(id: string): Promise<void> {
      const ref = parseEntryId(id);
      if (ref === null) return;
      await rm(entryPath(ref.site, ref.menu, ref.fileName), { force: true });
    },
  };
}
