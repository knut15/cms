/**
 * GitHub 저장소 설정을 읽는 지점.
 *
 * ⚠️ **서버 전용이다.** `GITHUB_TOKEN` 은 저장소에 쓰기 권한을 가진 비밀값이라
 * 클라이언트 번들에 들어가면 안 된다. `NEXT_PUBLIC_` 접두사를 붙이지 않는 이유가 그것이고,
 * 부르는 곳은 `src/composition.ts` 하나다.
 *
 * `process.env.X` 를 **리터럴로** 적는다. 동적 접근은 빌드 시점 치환이 안 된다.
 */

export type GithubConfig =
  | {
      readonly mode: "github";
      readonly token: string;
      /** `owner/repo` */
      readonly owner: string;
      readonly repo: string;
      readonly branch: string;
      /**
       * 저장소 루트 기준, 사이트 디렉터리들이 모여 있는 경로. 예: `apps`
       * 그 아래 `<사이트>/content/` 하나하나가 관리 대상이다.
       */
      readonly sitesRoot: string;
    }
  | {
      readonly mode: "none";
      /** 왜 GitHub 모드가 아닌지. 화면이 그대로 보여준다 */
      readonly reason: string;
    };

const TOKEN_VAR = "GITHUB_TOKEN";
const REPO_VAR = "GITHUB_REPO";
const ROOT_VAR = "GITHUB_SITES_ROOT";

function readTrimmed(value: string | undefined): string {
  return typeof value === "string" ? value.trim() : "";
}

/** 앞뒤 슬래시를 없앤다. `/apps/content/` 와 `apps/content` 를 같게 다룬다 */
function normalizePath(value: string): string {
  return value.replace(/^\/+|\/+$/g, "");
}

/**
 * GitHub 저장소에 직접 쓸지 판정한다.
 *
 * **세 값이 다 있을 때만** GitHub 모드다. 하나라도 없으면 무엇이 없는지 남긴다 —
 * "동작하지 않음" 만 알리고 이유를 감추면 설정을 고칠 수 없다.
 */
export function readGithubConfig(): GithubConfig {
  const token = readTrimmed(process.env.GITHUB_TOKEN);
  const repo = readTrimmed(process.env.GITHUB_REPO);
  const sitesRoot = normalizePath(readTrimmed(process.env.GITHUB_SITES_ROOT));

  const missing: string[] = [];
  if (token === "") missing.push(TOKEN_VAR);
  if (repo === "") missing.push(REPO_VAR);
  if (sitesRoot === "") missing.push(ROOT_VAR);

  if (missing.length > 0) {
    return {
      mode: "none",
      reason: `환경 변수 ${missing.join(" · ")} 이(가) 비어 있어 GitHub 저장소에 쓰지 않습니다.`,
    };
  }

  const [owner, name] = repo.split("/");
  if (owner === undefined || name === undefined || name === "") {
    return {
      mode: "none",
      reason: `${REPO_VAR} 형식이 올바르지 않습니다(${repo}). owner/repo 로 적으세요.`,
    };
  }

  return {
    mode: "github",
    token,
    owner,
    repo: name,
    branch: readTrimmed(process.env.GITHUB_BRANCH) || "main",
    sitesRoot,
  };
}
