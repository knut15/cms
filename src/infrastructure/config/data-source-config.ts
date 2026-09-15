/**
 * 환경 변수를 읽는 **유일한** 지점이다.
 *
 * ⚠️ 이 파일을 클라이언트 컴포넌트(`'use client'`)에서 import 하지 마라.
 * `SUPABASE_SECRET_KEY` 는 `NEXT_PUBLIC_` 접두사가 없어 서버에서만 값이 채워지지만,
 * 클라이언트 번들 경계 안으로 끌려 들어가면 번들러가 이 모듈을 함께 싣는다.
 * 부르는 곳은 `src/composition.ts` 하나뿐이고, 그 파일은 서버에서만 실행된다.
 *
 * `process.env.X` 를 **리터럴로** 적는다. `process.env[name]` 처럼 동적으로 읽으면
 * Next.js 가 `NEXT_PUBLIC_` 값을 빌드 시점에 치환하지 못한다.
 */

/** 어느 구현을 쓸지의 판정 결과. `mode` 로 갈라지는 판별 유니온이다 */
export type DataSourceConfig =
  | {
      readonly mode: "supabase";
      readonly url: string;
      /** secret 키 (옛 이름 service_role). RLS 를 우회하는 전권 키다 */
      readonly secretKey: string;
    }
  | {
      readonly mode: "mock";
      /** 왜 목 데이터인지. 사람이 읽는 문장이고 `/settings` 화면에 그대로 나간다 (AC-012) */
      readonly reason: string;
    };

const URL_VAR = "NEXT_PUBLIC_SUPABASE_URL";
const KEY_VAR = "SUPABASE_SECRET_KEY";

/** 값이 없거나 공백뿐이면 빈 문자열로 정규화한다 — `""` 과 `undefined` 를 같게 취급한다 */
function readTrimmed(value: string | undefined): string {
  return typeof value === "string" ? value.trim() : "";
}

/**
 * Supabase 를 쓸지 목 데이터를 쓸지 판정한다 (AC-012).
 *
 * **두 변수가 다 있고 둘 다 비어 있지 않을 때만** supabase 다.
 * 하나라도 없으면 mock 이고, 무엇이 없는지를 `reason` 에 남긴다 —
 * 화면이 "목 데이터 사용 중" 만 말하고 이유를 감추면 설정을 고칠 수 없다.
 */
export function readDataSourceConfig(): DataSourceConfig {
  const url = readTrimmed(process.env.NEXT_PUBLIC_SUPABASE_URL);
  // Supabase 가 키 이름을 바꿨다: service_role → secret. 역할은 그대로 전권 키다
  const secretKey = readTrimmed(process.env.SUPABASE_SECRET_KEY);

  const missing: string[] = [];
  if (url === "") {
    missing.push(URL_VAR);
  }
  if (secretKey === "") {
    missing.push(KEY_VAR);
  }

  if (missing.length > 0) {
    return {
      mode: "mock",
      reason: `환경 변수 ${missing.join(" · ")} 이(가) 비어 있어 목 데이터로 동작합니다. .env.local 에 두 값을 모두 채우고 개발 서버를 다시 시작하면 Supabase 로 전환됩니다.`,
    };
  }

  return { mode: "supabase", url, secretKey };
}
