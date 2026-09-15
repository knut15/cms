import type { Clock, DashboardDeps } from "@/application";
import { createAuthAdapters } from "@/infrastructure/auth";
import { readAuthConfig } from "@/infrastructure/config/auth-config";
import { readContentConfig } from "@/infrastructure/config/content-config";
import { readGithubConfig } from "@/infrastructure/config/github-config";
import { readDataSourceConfig } from "@/infrastructure/config/data-source-config";
import { createGithubSiteRepository } from "@/infrastructure/github/github-site-repository";
import { createGithubPresetRepository } from "@/infrastructure/github/github-preset-repository";
import { createGithubThumbnailStore } from "@/infrastructure/github/github-thumbnail-store";
import { createMdxSiteRepository } from "@/infrastructure/mdx/mdx-site-repository";
import { createMdxPresetRepository } from "@/infrastructure/mdx/mdx-preset-repository";
import { createMdxThumbnailStore } from "@/infrastructure/mdx/mdx-thumbnail-store";
import { createMockAdapters } from "@/infrastructure/mock";
import { createSupabaseAdapters } from "@/infrastructure/supabase";

/**
 * 컴포지션 루트 — **유일한 배선 지점**이다.
 *
 * 이 파일만 `@/infrastructure/**` 를 import 할 수 있다
 * (`.curvez/architecture.md` 의 `## 예외`). 프레임워크와 화면은 여전히 금지고 lint 가 막는다.
 *
 * 여기에는 **배선만** 둔다. 100줄을 넘으면 배선 외의 로직이 들어간 것이니 그때 분할한다.
 *
 * ⚠️ 서버 전용이다. `@/infrastructure/config` 가 service role 키를 읽으므로
 * 클라이언트 컴포넌트에서 이 파일을 import 하면 안 된다.
 */

/** `Clock` 의 실제 구현. 도메인·유스케이스는 시각을 직접 읽지 않고 이것을 주입받는다 */
const systemClock: Clock = {
  now: () => new Date(),
};

/**
 * 대시보드 유스케이스가 쓸 구현체를 고르고 묶는다 (AC-012).
 *
 * Supabase 환경변수가 **둘 다** 있으면 Supabase 구현, 하나라도 없으면 목 구현이다.
 * 판정 자체는 `@/infrastructure/config` 가 하고 여기서는 결과만 읽는다 —
 * 환경 변수를 읽는 지점을 하나로 좁혀 두어야 키가 어디로 새는지 추적할 수 있다.
 */
export function createDashboardDeps(): DashboardDeps {
  const config = readDataSourceConfig();
  const content = readContentConfig();
  const github = readGithubConfig();
  // 인증 배선은 데이터 배선과 **독립이다.** Supabase 를 데이터로 쓰면서 인증만 꺼 둘 수도,
  // 목 데이터를 보면서 실제 로그인을 요구할 수도 있다. 두 판정을 묶으면 그 조합이 사라진다.
  const { auth, adminAllowlist } = createAuthAdapters(readAuthConfig());

  /**
   * 사이트 콘텐츠만 따로 갈아끼운다. 지표·사용자·활동은 그대로 둔다 —
   * 관리 대상이 서로 다른 곳에 살기 때문이다. 사이트 글은 저장소의
   * `<루트>/<사이트>/content/*.mdx` 에 있고 나머지는 DB(또는 목)에 있다.
   *
   * **GitHub 이 파일보다 먼저다.** 둘 다 설정돼 있으면 배포된 환경에서도 동작하는 쪽을
   * 쓴다 — 로컬 경로는 그 환경에 존재하지 않는다.
   */
  const contentSource =
    github.mode === "github"
      ? {
          kind: "github" as const,
          // 토큰은 넣지 않는다. 어디에 쓰는지 확인할 값만 남긴다
          detail: `${github.owner}/${github.repo} · ${github.branch} · ${github.sitesRoot}`,
        }
      : content.mode === "files"
        ? { kind: "files" as const, detail: content.sitesRoot }
        : {
            kind: "none" as const,
            detail: `${github.reason} ${content.reason}`,
          };

  const sites =
    github.mode === "github"
      ? createGithubSiteRepository({
          token: github.token,
          owner: github.owner,
          repo: github.repo,
          branch: github.branch,
          sitesRoot: github.sitesRoot,
          now: () => systemClock.now(),
        })
      : content.mode === "files"
        ? createMdxSiteRepository({
            sitesRoot: content.sitesRoot,
            now: () => systemClock.now(),
          })
        : null;

  /** 글과 **같은 자리**를 고른다. 글은 GitHub 에 쓰면서 이미지만 로컬에 두면 짝이 어긋난다 */
  const thumbnails =
    github.mode === "github"
      ? createGithubThumbnailStore({
          token: github.token,
          owner: github.owner,
          repo: github.repo,
          branch: github.branch,
          sitesRoot: github.sitesRoot,
        })
      : content.mode === "files"
        ? createMdxThumbnailStore({ sitesRoot: content.sitesRoot })
        : null;

  /**
   * 사이트의 구조화된 데이터. 글·이미지와 **같은 자리**에서 읽는다 —
   * 글은 GitHub 에 쓰면서 데이터만 로컬을 보면 한 사이트가 두 곳으로 갈린다.
   *
   * 배선이 있어도 그 사이트에 파일이 없으면 화면은 뜨지 않는다(`getPresetScreen`).
   */
  const presets =
    github.mode === "github"
      ? createGithubPresetRepository({
          token: github.token,
          owner: github.owner,
          repo: github.repo,
          branch: github.branch,
          sitesRoot: github.sitesRoot,
        })
      : content.mode === "files"
        ? createMdxPresetRepository({ sitesRoot: content.sitesRoot })
        : null;

  if (config.mode === "supabase") {
    const adapters = createSupabaseAdapters({
      url: config.url,
      secretKey: config.secretKey,
      now: () => systemClock.now(),
    });
    return {
      ...adapters,
      sites: sites ?? adapters.sites,
      thumbnails,
      presets,
      contentSource,
      clock: systemClock,
      auth,
      adminAllowlist,
    };
  }

  const adapters = createMockAdapters({
    now: () => systemClock.now(),
    reason: config.reason,
  });
  return {
    ...adapters,
    sites: sites ?? adapters.sites,
    thumbnails,
    presets,
    contentSource,
    clock: systemClock,
    auth,
    adminAllowlist,
  };
}
