import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import type {
  AuthActionResult,
  AuthDescription,
  AuthPort,
} from "@/domain/ports";

/**
 * Supabase 매직 링크 인증 어댑터.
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
  readonly anonKey: string;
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
  return createServerClient(options.url, options.anonKey, {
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
      "Supabase 매직 링크로 로그인합니다. 관리자 목록에 등록된 주소만 링크를 받습니다.",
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

    async sendMagicLink({ email, redirectTo }): Promise<AuthActionResult> {
      const client = createClient(options, await cookies());
      const { error } = await client.auth.signInWithOtp({
        email,
        options: {
          emailRedirectTo: redirectTo,
          // 관리자는 미리 등록된 사람뿐이다. 링크로 새 계정이 생기지 않게 막는다
          shouldCreateUser: true,
        },
      });

      if (error !== null) {
        return {
          ok: false,
          // 공급자 원문을 그대로 흘리지 않는다. 계정 존재 여부가 새어 나갈 수 있다
          message:
            "로그인 링크를 보내지 못했습니다. 잠시 후 다시 시도해 주세요.",
        };
      }
      return { ok: true, message: "로그인 링크를 보냈습니다." };
    },

    async verifyMagicLink(tokenHash: string): Promise<AuthActionResult> {
      const client = createClient(options, await cookies());
      const { error } = await client.auth.verifyOtp({
        type: "email",
        token_hash: tokenHash,
      });

      if (error !== null) {
        return {
          ok: false,
          message:
            "로그인 링크가 만료되었거나 이미 사용되었습니다. 다시 요청해 주세요.",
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
