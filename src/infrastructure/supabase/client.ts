import { createClient } from "@supabase/supabase-js";

/**
 * 서버 전용 Supabase 클라이언트.
 *
 * ⚠️ 이 모듈을 클라이언트 컴포넌트(`'use client'`)에서 import 하지 마라.
 * secret 키(옛 service_role)를 들고 있고, 그 키는 RLS 를 우회한다.
 * 브라우저에 실리면 DB 전체가 열린다.
 *
 * 로그인이 없고 서버에서만 쓰므로 세션을 저장하거나 갱신하지 않는다
 * (`persistSession: false`). 세션을 켜 두면 서버 프로세스가 요청 간에 인증 상태를
 * 들고 있게 되고, 서버리스 환경에서는 그 상태가 언제 사라지는지 예측할 수 없다.
 */
export function createServerSupabaseClient(url: string, secretKey: string) {
  return createClient(url, secretKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

export type ServerSupabaseClient = ReturnType<typeof createServerSupabaseClient>;

/**
 * `/settings` 에 보여줄 출처 문자열.
 *
 * **키를 넣지 않는다.** 호스트만 남긴다 — 어느 프로젝트에 붙었는지 확인하는 데는 그것으로 충분하고,
 * 화면 캡처가 유출돼도 잃을 것이 없다.
 */
export function describeProjectHost(url: string): string {
  try {
    return new URL(url).host;
  } catch {
    return "알 수 없는 호스트";
  }
}
