/**
 * 인증 설정을 읽는 지점.
 *
 * ⚠️ `data-source-config.ts` 와 마찬가지로 **서버 전용**이다. 클라이언트 컴포넌트에서
 * import 하지 마라. 부르는 곳은 `src/composition.ts` 하나다.
 *
 * `process.env.X` 를 **리터럴로** 적는다. 동적 접근은 빌드 시점 치환이 안 된다.
 */

/** 인증 배선 판정 결과 */
export type AuthConfig =
  | {
      readonly mode: "supabase";
      readonly url: string;
      /**
       * **publishable 키다** (옛 이름 anon). 브라우저 세션에 실리는 공개 키다.
       * secret 키(옛 service_role)를 인증에 쓰면 안 된다 — 아래 주석 참조
       */
      readonly publishableKey: string;
      readonly allowlist: readonly string[];
    }
  | {
      readonly mode: "disabled";
      /**
       * 명시적으로 껐는가(`AUTH_DISABLED=true`), 아니면 설정이 없어서 꺼졌는가.
       *
       * **문자열 `reason` 으로 이 판정을 대신하지 않는다.** 문구를 다듬다가
       * 통과 여부가 바뀌면 그 변경은 리뷰에서 문구 수정으로만 보인다.
       */
      readonly bypass: boolean;
      /** 왜 꺼졌는지. `/settings` 가 그대로 보여준다 */
      readonly reason: string;
      readonly allowlist: readonly string[];
    };

const URL_VAR = "NEXT_PUBLIC_SUPABASE_URL";
const PUBLISHABLE_VAR = "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY";
const ALLOWLIST_VAR = "ADMIN_EMAILS";
const DISABLE_VAR = "AUTH_DISABLED";

function readTrimmed(value: string | undefined): string {
  return typeof value === "string" ? value.trim() : "";
}

/** 쉼표로 구분한 이메일 목록. 빈 항목은 버린다 */
function parseAllowlist(raw: string): readonly string[] {
  return raw
    .split(",")
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0);
}

/**
 * 인증을 어떻게 배선할지 판정한다.
 *
 * **기본값은 잠그는 쪽이다.** 설정이 없으면 `disabled` 이고, `disabled` 인 상태에서
 * 화면에 들어가려면 `AUTH_DISABLED=true` 를 **명시적으로** 켜야 한다.
 * 이 방향이 중요하다 — 환경 변수를 빠뜨린 배포는 "아무나 들어오는 관리자 화면" 이 아니라
 * "아무도 못 들어가는 화면" 이 된다. 전자는 사고고 후자는 불편이다.
 *
 * **publishable 키를 쓰는 이유:** 인증 세션은 브라우저 쿠키에 실리고 그 클라이언트는
 * 사용자 권한으로 동작해야 한다. secret 키(옛 `service_role`)는 RLS 를 우회하는
 * 전권 키라 세션 클라이언트에 쓰면 로그인한 사람이 무엇이든 할 수 있게 된다.
 * 데이터 조회용(secret)과 인증용(publishable)은 **다른 키**다.
 *
 * Supabase 가 2025 년에 키 이름을 바꿨다 — `anon` → `publishable`,
 * `service_role` → `secret`. 값의 역할은 그대로다.
 */
export function readAuthConfig(): AuthConfig {
  const allowlist = parseAllowlist(readTrimmed(process.env.ADMIN_EMAILS));
  const url = readTrimmed(process.env.NEXT_PUBLIC_SUPABASE_URL);
  // Supabase 가 키 이름을 바꿨다: anon → publishable, service_role → secret.
  // `process.env.X` 를 리터럴로 적어야 Next 가 빌드 시점에 값을 치환한다
  const publishableKey = readTrimmed(
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );
  const disabled = readTrimmed(process.env.AUTH_DISABLED).toLowerCase() === "true";

  if (disabled) {
    return {
      mode: "disabled",
      bypass: true,
      reason: `${DISABLE_VAR}=true 로 인증이 꺼져 있습니다. 로컬 개발 전용이며, 이 상태로 배포하면 관리자 화면이 무인증으로 공개됩니다.`,
      allowlist,
    };
  }

  const missing: string[] = [];
  if (url === "") {
    missing.push(URL_VAR);
  }
  if (publishableKey === "") {
    missing.push(PUBLISHABLE_VAR);
  }
  if (allowlist.length === 0) {
    missing.push(ALLOWLIST_VAR);
  }

  if (missing.length > 0) {
    return {
      mode: "disabled",
      bypass: false,
      reason: `환경 변수 ${missing.join(" · ")} 이(가) 비어 있어 로그인할 수 없습니다. 값을 채우거나, 로컬에서 화면만 보려면 ${DISABLE_VAR}=true 를 설정하세요.`,
      allowlist,
    };
  }

  return { mode: "supabase", url, publishableKey, allowlist };
}
