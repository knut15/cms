/**
 * GitHub Contents API 의 얇은 래퍼.
 *
 * 이 파일만 네트워크를 안다. 리포지터리 구현은 여기서 나온 값을 도메인 객체로 옮기기만 한다.
 *
 * ⚠️ 토큰을 들고 있으므로 **서버에서만** 부른다.
 *
 * 문서: https://docs.github.com/rest/repos/contents
 */

export interface GithubClientOptions {
  readonly token: string;
  readonly owner: string;
  readonly repo: string;
  readonly branch: string;
}

/** 디렉터리 목록의 한 줄 */
export interface GithubEntry {
  readonly name: string;
  readonly path: string;
  readonly sha: string;
  readonly type: "file" | "dir";
}

/** 파일 하나의 내용과 sha. sha 는 수정·삭제할 때 되돌려 줘야 한다 */
export interface GithubFile {
  readonly content: string;
  readonly sha: string;
}

/** 텍스트로 디코드하지 않은 파일. 이미지처럼 글자가 아닌 것에 쓴다 */
export interface GithubBinaryFile {
  readonly bytes: Uint8Array;
  readonly sha: string;
}

const API_ROOT = "https://api.github.com";
const GRAPHQL_ENDPOINT = "https://api.github.com/graphql";

/**
 * 디렉터리의 **모든 파일 내용을 한 번에** 가져오는 쿼리.
 *
 * Contents API 는 파일 하나에 요청 하나라, 글이 38건이면 38번을 친다(실측 10초).
 * GraphQL 은 트리와 blob 을 한 요청으로 내려주므로 같은 일이 한 번에 끝난다.
 */
const TREE_QUERY = `query($owner:String!,$repo:String!,$expression:String!){
  repository(owner:$owner,name:$repo){
    object(expression:$expression){
      ... on Tree {
        entries {
          name
          type
          object { ... on Blob { text isTruncated } }
        }
      }
    }
  }
}`;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readString(row: Record<string, unknown>, key: string): string | null {
  const value = row[key];
  return typeof value === "string" ? value : null;
}

export function createGithubClient(options: GithubClientOptions) {
  const { token, owner, repo, branch } = options;

  async function request(
    method: "GET" | "PUT" | "DELETE",
    path: string,
    body?: Record<string, unknown>,
  ): Promise<{ status: number; data: unknown }> {
    const url = `${API_ROOT}/repos/${owner}/${repo}/contents/${path}`;
    const query = method === "GET" ? `?ref=${encodeURIComponent(branch)}` : "";

    const response = await fetch(`${url}${query}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      // 관리 화면은 언제나 최신을 봐야 한다. 캐시된 목록은 방금 쓴 글을 감춘다
      cache: "no-store",
    });

    const data: unknown = await response.json().catch(() => null);
    return { status: response.status, data };
  }

  /**
   * 응답에서 사람이 읽을 오류 문구를 뽑는다.
   *
   * **토큰을 문구에 넣지 않는다.** GitHub 가 돌려주는 message 만 쓴다 —
   * 이 문구는 화면에 그대로 나가고 화면 캡처로 새어 나갈 수 있다.
   */
  function errorMessage(status: number, data: unknown): string {
    const detail = isRecord(data) ? readString(data, "message") : null;
    if (status === 401 || status === 403) {
      return `GitHub 권한이 없습니다(${status}). 토큰의 contents 쓰기 권한을 확인하세요.${detail === null ? "" : ` — ${detail}`}`;
    }
    if (status === 404) {
      return `GitHub 에서 찾을 수 없습니다(404). 저장소·브랜치·경로를 확인하세요.${detail === null ? "" : ` — ${detail}`}`;
    }
    if (status === 409) {
      return "다른 곳에서 먼저 바뀌었습니다. 목록을 새로고침하고 다시 시도하세요.";
    }
    return `GitHub 요청이 실패했습니다(${status}).${detail === null ? "" : ` — ${detail}`}`;
  }

  /**
   * 디렉터리 안 파일들의 이름과 내용. 경로가 없으면 빈 배열이다.
   *
   * 내용이 잘린 파일(`isTruncated`)은 **빼지 않고 빈 문자열로** 둔다 — 목록에서
   * 사라지면 고칠 방법이 없어진다. 그런 크기의 글은 콘텐츠에서 생기지 않는다.
   */
  async function readTree(
    path: string,
  ): Promise<readonly { name: string; text: string }[]> {
    const response = await fetch(GRAPHQL_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        query: TREE_QUERY,
        variables: { owner, repo, expression: `${branch}:${path}` },
      }),
      cache: "no-store",
    });

    const data: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      throw new Error(errorMessage(response.status, data));
    }
    if (!isRecord(data)) {
      return [];
    }

    // GraphQL 은 200 으로 오면서 errors 를 담을 수 있다. 조용히 빈 목록으로 넘기지 않는다
    const errors = data.errors;
    if (Array.isArray(errors) && errors.length > 0) {
      const first = errors[0];
      const detail = isRecord(first) ? readString(first, "message") : null;
      throw new Error(
        `GitHub 조회에 실패했습니다.${detail === null ? "" : ` — ${detail}`}`,
      );
    }

    const repository = isRecord(data.data) ? data.data.repository : null;
    const object = isRecord(repository) ? repository.object : null;
    // 경로가 없으면 object 가 null 이다 — 아직 안 만든 메뉴는 오류가 아니다
    if (!isRecord(object) || !Array.isArray(object.entries)) {
      return [];
    }

    const files: { name: string; text: string }[] = [];
    for (const raw of object.entries) {
      if (!isRecord(raw)) continue;
      if (readString(raw, "type") !== "blob") continue;
      const name = readString(raw, "name");
      if (name === null) continue;
      const blob = isRecord(raw.object) ? raw.object : null;
      files.push({
        name,
        text: blob === null ? "" : (readString(blob, "text") ?? ""),
      });
    }
    return files;
  }

  return {
    readTree,

    /** 디렉터리 목록. 경로가 없으면 **빈 배열**이다 — 아직 안 만든 메뉴는 오류가 아니다 */
    async listDirectory(path: string): Promise<readonly GithubEntry[]> {
      const { status, data } = await request("GET", path);
      if (status === 404) {
        return [];
      }
      if (status !== 200 || !Array.isArray(data)) {
        throw new Error(errorMessage(status, data));
      }

      const entries: GithubEntry[] = [];
      for (const raw of data) {
        if (!isRecord(raw)) continue;
        const name = readString(raw, "name");
        const entryPath = readString(raw, "path");
        const sha = readString(raw, "sha");
        const type = readString(raw, "type");
        if (name === null || entryPath === null || sha === null) continue;
        if (type !== "file" && type !== "dir") continue;
        entries.push({ name, path: entryPath, sha, type });
      }
      return entries;
    },

    /** 파일 내용. 없으면 `null` */
    async readFile(path: string): Promise<GithubFile | null> {
      const { status, data } = await request("GET", path);
      if (status === 404) {
        return null;
      }
      if (status !== 200 || !isRecord(data)) {
        throw new Error(errorMessage(status, data));
      }

      const sha = readString(data, "sha");
      const encoded = readString(data, "content");
      if (sha === null || encoded === null) {
        // 1MB 를 넘는 파일은 content 가 비어 온다. 콘텐츠 글에서는 생기지 않는다
        throw new Error("파일 내용을 읽지 못했습니다. 파일이 너무 클 수 있습니다.");
      }

      return {
        content: Buffer.from(encoded, "base64").toString("utf8"),
        sha,
      };
    },

    /**
     * 파일을 쓴다. **이 호출 하나가 커밋 한 건이다.**
     *
     * `sha` 를 주면 수정, 주지 않으면 새 파일이다. 수정인데 sha 가 틀리면 409 가 나고,
     * 그것은 다른 곳에서 먼저 바꿨다는 뜻이다 — 덮어쓰지 않고 알린다.
     */
    async writeFile(
      path: string,
      content: string,
      message: string,
      sha?: string,
    ): Promise<void> {
      const { status, data } = await request("PUT", path, {
        message,
        content: Buffer.from(content, "utf8").toString("base64"),
        branch,
        ...(sha === undefined ? {} : { sha }),
      });

      if (status !== 200 && status !== 201) {
        throw new Error(errorMessage(status, data));
      }
    },

    /**
     * 바이트를 그대로 읽는다. 없으면 `null`.
     *
     * `readFile` 과 나눠 둔 이유는 **디코드가 되돌릴 수 없기 때문이다** —
     * 이미지를 utf8 문자열로 읽으면 그 순간 바이트가 망가진다.
     */
    async readBinaryFile(path: string): Promise<GithubBinaryFile | null> {
      const { status, data } = await request("GET", path);
      if (status === 404) {
        return null;
      }
      if (status !== 200 || !isRecord(data)) {
        throw new Error(errorMessage(status, data));
      }

      const sha = readString(data, "sha");
      const encoded = readString(data, "content");
      if (sha === null || encoded === null) {
        // 1MB 를 넘으면 content 가 비어 온다. 썸네일 상한이 그보다 커서 실제로 생긴다
        throw new Error(
          "이미지를 읽지 못했습니다. 1MB 를 넘는 파일은 이 방식으로 읽을 수 없습니다.",
        );
      }

      return { bytes: Buffer.from(encoded, "base64"), sha };
    },

    /**
     * 바이트를 그대로 쓴다. 이 호출도 커밋 한 건이다.
     *
     * Contents API 는 어차피 base64 를 받으므로 텍스트 쓰기와 같은 요청이다.
     * 다른 것은 **utf8 디코드를 거치지 않는다**는 점 하나다.
     */
    async writeBinaryFile(
      path: string,
      bytes: Uint8Array,
      message: string,
      sha?: string,
    ): Promise<void> {
      const { status, data } = await request("PUT", path, {
        message,
        content: Buffer.from(bytes).toString("base64"),
        branch,
        ...(sha === undefined ? {} : { sha }),
      });

      if (status !== 200 && status !== 201) {
        throw new Error(errorMessage(status, data));
      }
    },

    /** 파일을 지운다. 이 호출도 커밋 한 건이다 */
    async deleteFile(
      path: string,
      sha: string,
      message: string,
    ): Promise<void> {
      const { status, data } = await request("DELETE", path, {
        message,
        sha,
        branch,
      });

      if (status !== 200) {
        throw new Error(errorMessage(status, data));
      }
    },
  };
}

export type GithubClient = ReturnType<typeof createGithubClient>;
