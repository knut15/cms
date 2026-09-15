import path from "node:path";

/**
 * 사이트 루트 디렉터리 설정을 읽는 지점.
 *
 * ⚠️ 다른 config 와 마찬가지로 **서버 전용**이다. 부르는 곳은 `src/composition.ts` 하나다.
 *
 * `process.env.X` 를 **리터럴로** 적는다. 동적 접근은 빌드 시점 치환이 안 된다.
 */

export type ContentConfig =
  | {
      readonly mode: "files";
      /**
       * 사이트 디렉터리들이 모여 있는 부모 디렉터리의 절대 경로.
       * 그 아래 `<사이트>/content/` 하나하나가 관리 대상이다.
       */
      readonly sitesRoot: string;
    }
  | {
      readonly mode: "none";
      /** 왜 파일 모드가 아닌지. `/settings` 가 그대로 보여준다 */
      readonly reason: string;
    };

const ROOT_VAR = "SITES_ROOT";

function readTrimmed(value: string | undefined): string {
  return typeof value === "string" ? value.trim() : "";
}

/**
 * 콘텐츠를 파일로 다룰지 판정한다.
 *
 * **경로가 절대 경로일 때만** 파일 모드다. 상대 경로는 프로세스의 작업 디렉터리에
 * 따라 다른 곳을 가리키고, 그 차이는 파일을 엉뚱한 자리에 쓴 뒤에야 드러난다.
 */
export function readContentConfig(): ContentConfig {
  const sitesRoot = readTrimmed(process.env.SITES_ROOT);

  if (sitesRoot === "") {
    return {
      mode: "none",
      reason: `환경 변수 ${ROOT_VAR} 가 비어 있어 사이트 파일을 직접 다루지 않습니다. 사이트 디렉터리들이 모여 있는 부모 디렉터리의 절대 경로를 넣으면 그 아래 <사이트>/content 를 읽고 씁니다.`,
    };
  }

  if (!path.isAbsolute(sitesRoot)) {
    return {
      mode: "none",
      reason: `${ROOT_VAR} 가 절대 경로가 아닙니다(${sitesRoot}). 상대 경로는 실행 위치에 따라 다른 곳을 가리킵니다.`,
    };
  }

  return { mode: "files", sitesRoot };
}
