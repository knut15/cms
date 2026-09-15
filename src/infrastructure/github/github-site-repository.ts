import type { SiteRepository } from "@/domain/ports";
import type {
  ContentEntry,
  EntryDraft,
  EntrySection,
} from "@/domain/site/entry";
import { ENTRY_SECTIONS } from "@/domain/site/entry";
import type {
  NavigationDraft,
  NavigationItem,
} from "@/domain/site/navigation-item";
import type { Site, SiteDraft } from "@/domain/site/site";
import type { GithubClient } from "@/infrastructure/github/github-client";
import { createGithubClient } from "@/infrastructure/github/github-client";
import {
  CONTENT_DIR_NAME,
  SAFE_SEGMENT,
  assertSafeSegment,
  parseEntryId,
  parseNavId,
  toEntryId,
  toNavId,
} from "@/infrastructure/mdx/content-id";
import {
  MENU_META_FILE,
  parseMenuMeta,
  serializeMenuMeta,
  toDefaultLabel,
} from "@/infrastructure/mdx/menu-meta";
import type { MetaRecord, MetaValue } from "@/infrastructure/mdx/meta-block";
import { parseMdx, serializeMdx } from "@/infrastructure/mdx/meta-block";
import {
  SITE_META_FILE,
  parseSiteMeta,
  serializeSiteMeta,
  toDefaultSiteName,
} from "@/infrastructure/mdx/site-meta";

/**
 * GitHub 저장소의 사이트 루트를 읽고 쓰는 포트 구현.
 *
 * ```
 * <루트>/                 ← GITHUB_SITES_ROOT (예: apps)
 *   handwork/content/ …
 *   scopulus-ui/content/ …
 * ```
 *
 * **저장이 곧 커밋이다.** Contents API 의 쓰기 한 번이 커밋 한 건을 만들므로,
 * 화면에 따로 커밋 버튼을 두지 않는다. 사이트가 push 를 감지해 배포하면
 * 저장 몇 분 뒤 공개 사이트에 반영된다.
 *
 * 파일 모드(`@/infrastructure/mdx/mdx-site-repository`)와 **같은 파일 형식·같은 id 규약**을
 * 쓴다. 로컬에서 파일로 쓰던 글과 배포된 CMS 에서 API 로 쓴 글이 구별되지 않아야 한다.
 */

/** `Clock` 과 구조적으로 같다. application 타입을 import 하지 않으려고 함수 타입으로 받는다 */
type NowFn = () => Date;

export interface GithubRepositoryOptions {
  readonly token: string;
  readonly owner: string;
  readonly repo: string;
  readonly branch: string;
  /** 저장소 루트 기준, 사이트 디렉터리들이 모여 있는 경로. 예: `apps` */
  readonly sitesRoot: string;
  readonly now: NowFn;
}

const MDX_EXTENSION = ".mdx";
const DRAFT_PREFIX = "_";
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

/** 도메인 값 → handwork 의 meta 키. 파일 모드와 같은 순서·키를 쓴다 */
function toMeta(draft: EntryDraft): Readonly<Record<string, MetaValue | null>> {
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

export function createGithubSiteRepository(
  options: GithubRepositoryOptions,
): SiteRepository {
  const client: GithubClient = createGithubClient({
    token: options.token,
    owner: options.owner,
    repo: options.repo,
    branch: options.branch,
  });

  /** 저장소에는 사이트 생성 시각이 없다. 조회 시각으로 채운다 */
  const timestamp = (): string => options.now().toISOString();

  const contentPath = (site: string): string => {
    assertSafeSegment(site, "사이트 주소");
    return `${options.sitesRoot}/${site}/${CONTENT_DIR_NAME}`;
  };

  const siteMetaPath = (site: string): string =>
    `${contentPath(site)}/${SITE_META_FILE}`;

  const menuPath = (site: string, menu: string): string => {
    assertSafeSegment(menu, "메뉴 이름");
    return `${contentPath(site)}/${menu}`;
  };

  const filePath = (site: string, menu: string, fileName: string): string =>
    `${menuPath(site, menu)}/${fileName}${MDX_EXTENSION}`;

  const metaPath = (site: string, menu: string): string =>
    `${menuPath(site, menu)}/${MENU_META_FILE}`;

  /** 디렉터리 안의 하위 디렉터리 이름. 경로 조각으로 못 쓸 이름은 뺀다 */
  async function listSubdirectories(path: string): Promise<readonly string[]> {
    const entries = await client.listDirectory(path);
    return entries
      .filter((entry) => entry.type === "dir")
      .map((entry) => entry.name)
      .filter((name) => SAFE_SEGMENT.test(name))
      .sort();
  }

  async function readSite(slug: string): Promise<Site | null> {
    // `content/` 가 있어야 사이트다. 루트 아래의 다른 디렉터리는 사이트가 아니다
    const entries = await client.listDirectory(contentPath(slug));
    if (entries.length === 0) return null;

    const file = await client.readFile(siteMetaPath(slug));
    const meta = parseSiteMeta(file?.content ?? null);
    return {
      id: slug,
      slug,
      name: meta.name ?? toDefaultSiteName(slug),
      createdAt: timestamp(),
    };
  }

  /** 메뉴의 `_meta.json` 과 그 sha. 없으면 빈 값이다 */
  async function readMeta(site: string, menu: string) {
    const file = await client.readFile(metaPath(site, menu));
    return { meta: parseMenuMeta(file?.content ?? null), sha: file?.sha };
  }

  /** 한 메뉴의 `.mdx` 파일 이름 목록. `_template` 은 뺀다 */
  async function listFileNames(
    site: string,
    menu: string,
  ): Promise<readonly string[]> {
    const entries = await client.listDirectory(menuPath(site, menu));
    return entries
      .filter((entry) => entry.type === "file")
      .map((entry) => entry.name)
      .filter((name) => name.endsWith(MDX_EXTENSION))
      .map((name) => name.slice(0, -MDX_EXTENSION.length))
      .filter((name) => name !== TEMPLATE_NAME)
      .sort();
  }

  /** 파일 내용 → 도메인 객체. 단건 조회와 목록 조회가 같은 변환을 쓴다 */
  function toEntry(
    site: string,
    menu: string,
    fileName: string,
    source: string,
  ): ContentEntry {
    const { meta, body } = parseMdx(source);
    const isDraft = fileName.startsWith(DRAFT_PREFIX);
    const slug = isDraft ? fileName.slice(DRAFT_PREFIX.length) : fileName;
    const at = timestamp();

    return {
      id: toEntryId(site, menu, fileName),
      navId: toNavId(site, menu),
      slug,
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
      createdAt: at,
      updatedAt: at,
    };
  }

  async function readEntry(
    site: string,
    menu: string,
    fileName: string,
  ): Promise<ContentEntry | null> {
    const file = await client.readFile(filePath(site, menu, fileName));
    return file === null ? null : toEntry(site, menu, fileName, file.content);
  }

  /** 쓰기 한 번 = 커밋 한 건. 메시지에 무엇을 왜 바꿨는지 남긴다 */
  function commitMessage(action: string, scope: string, slug: string): string {
    return `content(${scope}): ${action} ${slug}`;
  }

  /**
   * 이번 저장이 **무엇을 한 것인지** 정한다.
   *
   * 파일 관점에서는 초안을 공개하는 것도 주소를 바꾸는 것도 똑같이 "새 파일 쓰기" 라
   * 그대로 두면 이력에 전부 `추가` 로 남는다. 나중에 로그를 읽는 사람에게는
   * 그 셋이 전혀 다른 사건이다.
   */
  function describeChange(
    previous: ContentEntry | null,
    draft: EntryDraft,
  ): string {
    if (previous === null) {
      return "추가";
    }
    if (previous.slug !== draft.slug) {
      return "주소 변경";
    }
    if (previous.status !== draft.status) {
      return draft.status === "published" ? "공개" : "비공개";
    }
    return "수정";
  }

  async function writeEntry(
    site: string,
    menu: string,
    draft: EntryDraft,
    /** 커밋 메시지에 쓸 동작. 없으면 파일 존재 여부로 정한다 */
    action?: string,
  ): Promise<ContentEntry> {
    assertSafeSegment(draft.slug, "주소");
    const fileName =
      draft.status === "draft" ? `${DRAFT_PREFIX}${draft.slug}` : draft.slug;
    const path = filePath(site, menu, fileName);

    // 이미 있으면 sha 가 필요하다. 없으면 새 파일이다
    const existing = await client.readFile(path);
    await client.writeFile(
      path,
      serializeMdx(toMeta(draft), draft.body),
      commitMessage(
        action ?? (existing === null ? "추가" : "수정"),
        `${site}/${menu}`,
        draft.slug,
      ),
      existing?.sha,
    );

    const written = await readEntry(site, menu, fileName);
    if (written === null) {
      throw new Error("파일을 썼지만 다시 읽지 못했습니다");
    }
    return written;
  }

  async function deleteFileAt(
    site: string,
    menu: string,
    fileName: string,
    action: string,
  ): Promise<void> {
    const path = filePath(site, menu, fileName);
    const existing = await client.readFile(path);
    if (existing === null) {
      return;
    }
    await client.deleteFile(
      path,
      existing.sha,
      commitMessage(action, `${site}/${menu}`, fileName),
    );
  }

  /** 한 사이트의 메뉴 목록. `_meta.json` 이 정한 순서대로다 */
  async function listMenus(site: string): Promise<readonly NavigationItem[]> {
    const names = await listSubdirectories(contentPath(site));

    // 표시 이름과 순서는 `_meta.json` 이 정한다. 사이트 헤더도 같은 파일을 읽는다
    const menus = await Promise.all(
      names.map(async (name) => {
        const { meta } = await readMeta(site, name);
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
   * 메뉴의 `_meta.json` 을 한 필드만 바꿔 다시 커밋한다. 없는 메뉴면 `null` 이다.
   *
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
    action: string,
  ): Promise<NavigationItem | null> {
    const menus = await listMenus(siteId);
    const target = menus.find((menu) => menu.slug === slug);
    if (target === undefined) return null;

    const { meta, sha } = await readMeta(siteId, slug);
    await client.writeFile(
      metaPath(siteId, slug),
      serializeMenuMeta({
        label: patch.label ?? meta.label,
        order: patch.order ?? meta.order,
        hidden: patch.hidden ?? meta.hidden,
        locked: patch.locked ?? meta.locked,
      }),
      `content(${siteId}/${slug}): ${action}`,
      sha,
    );

    return {
      ...target,
      label: patch.label ?? target.label,
      hidden: patch.hidden ?? target.hidden,
      locked: patch.locked ?? target.locked,
    };
  }

  return {
    async listSites(): Promise<readonly Site[]> {
      const names = await listSubdirectories(options.sitesRoot);
      const sites = await Promise.all(names.map(readSite));
      // 저장소에는 생성 순서가 없다. 주소순이 유일하게 안정적인 차례다
      return sites.filter((site): site is Site => site !== null);
    },

    async findSiteBySlug(slug: string): Promise<Site | null> {
      return SAFE_SEGMENT.test(slug) ? readSite(slug) : null;
    },

    /**
     * **git 에는 빈 디렉터리가 없다.** `_site.json` 커밋 한 건이 곧 사이트를 만든다 —
     * 그 파일이 있어야 `content/` 가 저장소에 존재하게 된다.
     */
    async createSite(draft: SiteDraft): Promise<Site> {
      assertSafeSegment(draft.slug, "사이트 주소");

      if ((await readSite(draft.slug)) !== null) {
        throw new Error(`이미 같은 주소의 사이트가 있습니다: ${draft.slug}`);
      }

      await client.writeFile(
        siteMetaPath(draft.slug),
        serializeSiteMeta({ name: draft.name }),
        `content(${draft.slug}): 사이트 추가`,
      );

      return {
        id: draft.slug,
        slug: draft.slug,
        name: draft.name,
        createdAt: timestamp(),
      };
    },

    /**
     * 사이트의 메뉴를 전부 지우고 `_site.json` 까지 지운다 — **글도 함께 사라진다**(포트 계약).
     *
     * 파일 모드는 디렉터리 하나를 지우면 끝나지만 Contents API 에는 디렉터리 삭제가 없어
     * 파일마다 커밋이 하나씩 생긴다. 사이트를 지우는 일이 잦지 않아 그대로 두었다 —
     * 잦아지면 Git Data API 로 트리를 만들어 한 커밋으로 묶어야 한다.
     */
    async deleteSite(id: string): Promise<void> {
      if ((await readSite(id)) === null) return;

      for (const menu of await listMenus(id)) {
        await this.deleteNavigation(menu.id);
      }

      const meta = await client.readFile(siteMetaPath(id));
      if (meta !== null) {
        await client.deleteFile(
          siteMetaPath(id),
          meta.sha,
          `content(${id}): 사이트 삭제`,
        );
      }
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

      /*
       * **git 에는 빈 디렉터리가 없다.** 메뉴를 만들려면 파일이 하나 있어야 하고,
       * 사이트가 이미 `_template.mdx` 를 그 자리에 쓰고 있다 — 목록에서 빠지는
       * 파일이라 새 메뉴가 빈 채로 보인다.
       */
      await client.writeFile(
        `${menuPath(siteId, draft.slug)}/${TEMPLATE_NAME}${MDX_EXTENSION}`,
        serializeMdx(
          {
            title: "제목",
            summary: "한 줄 요약. 목록 카드에 3줄까지 보인다.",
            date: null,
            role: null,
            status: null,
            group: null,
            link: null,
            tags: [],
          },
          "## 무엇을 만들었나\n",
        ),
        `content(${siteId}/${draft.slug}): 메뉴 추가`,
      );

      // 표시 이름을 파일로 남긴다. 사이트 헤더가 이 값을 읽는다
      await client.writeFile(
        metaPath(siteId, draft.slug),
        serializeMenuMeta({
          label: draft.label,
          order: null,
          hidden: false,
          locked: false,
        }),
        `content(${siteId}/${draft.slug}): 메뉴 이름 설정`,
      );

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
      // 순서는 건드리지 않는다. 이름만 바꾸는 일이다
      patchMeta(siteId, slug, { label }, `메뉴 이름 변경 ${label}`),

    setNavigationHidden: (siteId, slug, hidden) =>
      patchMeta(
        siteId,
        slug,
        { hidden },
        `메뉴 ${hidden ? "숨김" : "표시"}`,
      ),

    setNavigationLocked: (siteId, slug, locked) =>
      patchMeta(
        siteId,
        slug,
        { locked },
        `편집 ${locked ? "잠금" : "허용"}`,
      ),

    async reorderNavigation(
      siteId: string,
      slugs: readonly string[],
    ): Promise<void> {
      /*
       * 메뉴마다 커밋 한 건이 생긴다. Contents API 는 여러 파일을 한 번에 쓰지 못한다.
       * 순서를 바꾸는 일이 잦지 않아 그대로 두었다 — 잦아지면 Git Data API 로
       * 트리를 만들어 한 커밋으로 묶어야 한다.
       */
      for (const [index, slug] of slugs.entries()) {
        // 1 부터 매긴다. 0 을 쓰면 "값 없음" 과 구별되지 않는다
        await patchMeta(
          siteId,
          slug,
          { order: index + 1 },
          `메뉴 순서 ${index + 1}`,
        );
      }
    },

    /**
     * 메뉴의 글을 전부 지우고 메뉴 자신도 지운다 — **글도 함께 사라진다**(포트 계약).
     *
     * 전에는 글이 한 편이라도 있으면 거절했고, 그 탓에 메뉴 삭제가 늘 실패했다.
     * 무엇이 함께 사라지는지 보여주고 확인받는 일은 화면의 몫이다.
     *
     * 파일마다 커밋이 하나씩 생긴다. Contents API 에 디렉터리 삭제가 없다.
     */
    async deleteNavigation(id: string): Promise<void> {
      const ref = parseNavId(id);
      if (ref === null) return;

      for (const fileName of await listFileNames(ref.site, ref.menu)) {
        await deleteFileAt(ref.site, ref.menu, fileName, "메뉴 삭제");
      }
      await deleteFileAt(ref.site, ref.menu, TEMPLATE_NAME, "메뉴 삭제");
      // `_meta.json` 은 .mdx 가 아니라 별도로 지운다
      const meta = await client.readFile(metaPath(ref.site, ref.menu));
      if (meta !== null) {
        await client.deleteFile(
          metaPath(ref.site, ref.menu),
          meta.sha,
          `content(${ref.site}/${ref.menu}): 메뉴 삭제`,
        );
      }
    },

    /** `navIds` 가 비면 **모든 사이트의** 모든 메뉴다. `/sites` 목록이 그렇게 부른다 */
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
        /*
         * **한 메뉴를 한 요청으로 읽는다.** 파일마다 Contents API 를 치면
         * 글 38건에 38번이고 실측 10초였다. GraphQL 은 트리와 내용을 함께 준다.
         */
        const files = await client.readTree(menuPath(ref.site, ref.menu));
        for (const file of files) {
          if (!file.name.endsWith(MDX_EXTENSION)) continue;
          const fileName = file.name.slice(0, -MDX_EXTENSION.length);
          if (fileName === TEMPLATE_NAME) continue;
          result.push(toEntry(ref.site, ref.menu, fileName, file.text));
        }
      }
      result.sort((left, right) => left.id.localeCompare(right.id));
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

      /*
       * **같은 주소의 반대 상태 파일을 먼저 치운다.**
       *
       * 초안은 `_slug.mdx`, 공개는 `slug.mdx` 라 상태가 다르면 파일 이름도 다르다.
       * 그대로 두면 한 글이 파일 두 개로 갈라져 목록에 같은 제목이 두 번 뜬다 —
       * 실제로 그렇게 됐다(`test.mdx` 와 `_test.mdx` 가 공존).
       */
      const written = await writeEntry(ref.site, ref.menu, draft);
      const opposite =
        draft.status === "draft" ? draft.slug : `${DRAFT_PREFIX}${draft.slug}`;
      await deleteFileAt(ref.site, ref.menu, opposite, "이전 상태 파일 정리");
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

      const action = describeChange(existing, draft);
      const written = await writeEntry(ref.site, ref.menu, draft, action);
      /*
       * 주소나 공개 상태가 바뀌면 파일 이름이 달라진다. 옛 파일을 남기면 글이 둘이 된다.
       * **커밋이 두 건 생긴다** — Contents API 는 파일 이동을 한 번에 하지 못한다.
       * 한 커밋으로 묶으려면 Git Data API(tree·commit)로 내려가야 하고,
       * 그 복잡도는 이름을 바꾸는 빈도에 비해 크다.
       *
       * 두 번째 커밋 메시지에 같은 동작 이름을 넣어 **한 쌍이라는 것이 보이게** 한다.
       */
      if (written.id !== id) {
        await deleteFileAt(
          ref.site,
          ref.menu,
          ref.fileName,
          `${action} — 이전 파일 정리`,
        );
      }
      return written;
    },

    async deleteEntry(id: string): Promise<void> {
      const ref = parseEntryId(id);
      if (ref === null) return;
      await deleteFileAt(ref.site, ref.menu, ref.fileName, "삭제");
    },
  };
}
