import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import type {
  AuthActionResult,
  AuthDescription,
  AuthPort,
} from "@/domain/ports";

/**
 * Supabase 이메일·비밀번호 인증 어댑터.
 *
 * ⚠️ **서버 전용이다.** `next/headers` 의 `cookies()` 를 쓰므로 서버 컴포넌트·서버 액션·
 * Route Handler 안에서만 동작한다. 이 파일이 프레임워크(`next/headers`)를 참조하는 것은
 * infrastructure 레이어라 허용된다 — 도메인·애플리케이션에서는 lint 가 막는다.
 *
 * `getAll`/`setAll` 을 둘 다 구현하는 이유: 토큰 갱신 결과를 응답에 다시 써야 한다.
 * 구버전의 `get`/`set`/`remove` 는 경계 상황을 놓쳐 임의 로그아웃·세션 조기 종료를 만든다.
 */
export interface SupabaseAuthOptions {
  readonly url: string;
  /** anon 키. service role 키를 여기 넣으면 안 된다 */
  /** publishable 키 (옛 이름 anon). 브라우저 세션에 실리는 공개 키다 */
  readonly publishableKey: string;
  readonly allowlistCount: number;
}

/**
 * 서버 컴포넌트에서는 쿠키를 쓸 수 없다.
 *
 * Next.js 는 렌더 도중의 쿠키 쓰기를 막는다. 토큰 갱신이 일어나면 여기서 조용히 실패하는데,
 * 그래도 되는 이유는 `src/proxy.ts` 가 모든 요청에서 세션을 갱신해 응답에 쿠키를 쓰기 때문이다.
 * **프록시가 없으면 세션이 만료된 뒤 되살아나지 않는다.**
 */
function createClient(options: SupabaseAuthOptions, cookieStore: Awaited<ReturnType<typeof cookies>>) {
  return createServerClient(options.url, options.publishableKey, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (cookiesToSet) => {
        try {
          for (const { name, value, options: cookieOptions } of cookiesToSet) {
            cookieStore.set(name, value, cookieOptions);
          }
        } catch {
          // 서버 컴포넌트에서 호출된 경우다. 위 주석 참조 — 프록시가 갱신을 맡는다
        }
      },
    },
  });
}

export function createSupabaseAuth(options: SupabaseAuthOptions): AuthPort {
  const describe = (): AuthDescription => ({
    mode: "supabase",
    detail:
      "Supabase 이메일·비밀번호로 로그인합니다. 관리자 목록에 등록된 주소만 통과합니다.",
    allowlistCount: options.allowlistCount,
  });

  return {
    describe,

    async getSignedInEmail(): Promise<string | null> {
      const client = createClient(options, await cookies());
      // `getUser()` 를 쓴다. `getSession()` 은 쿠키의 값을 그대로 믿어
      // 위조된 쿠키를 통과시킬 수 있다 — `getUser()` 는 공급자에게 검증을 요청한다.
      const { data, error } = await client.auth.getUser();
      if (error !== null || data.user === null) {
        return null;
      }
      const email = data.user.email;
      return typeof email === "string" && email !== "" ? email : null;
    },

    async signIn({ email, password }): Promise<AuthActionResult> {
      const client = createClient(options, await cookies());
      const { error } = await client.auth.signInWithPassword({
        email,
        password,
      });

      if (error !== null) {
        /*
         * 원문을 서버 로그에만 남긴다. 화면에는 뭉갠 문구를 준다 —
         * 여기서는 원문이 **계정 존재 여부를 알려 준다**(없는 계정과 틀린 비밀번호의
         * 응답이 다를 수 있다). 발송 실패와 달리 이쪽은 열거 통로가 된다.
         */
        console.error("[auth] signInWithPassword 실패", {
          status: error.status,
          code: error.code,
          message: error.message,
        });

        if (error.status === 429) {
          return {
            ok: false,
            message:
              "시도가 너무 잦습니다. 잠시 뒤에 다시 시도해 주세요.",
          };
        }
        return {
          ok: false,
          message: "이메일 또는 비밀번호가 올바르지 않습니다.",
        };
      }
      return { ok: true, message: "로그인되었습니다." };
    },

    async signOut(): Promise<void> {
      const client = createClient(options, await cookies());
      await client.auth.signOut();
    },
  };
}
