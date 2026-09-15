import type { AuthPort } from "@/domain/ports";
import type { AuthConfig } from "@/infrastructure/config/auth-config";
import { createDisabledAuth } from "@/infrastructure/auth/disabled-auth";
import { createSupabaseAuth } from "@/infrastructure/auth/supabase-auth";

/**
 * `AUTH_DISABLED=true` 이고 `ADMIN_EMAILS` 도 비었을 때 쓰는 로컬 전용 신원.
 *
 * `.invalid` 는 RFC 2606 이 예약한 TLD 라 실제로 존재할 수 없다.
 * 이 주소로 메일이 나가는 일도, 실제 계정과 겹치는 일도 없다.
 */
export const LOCAL_DEV_ADMIN_EMAIL = "local@dev.invalid";

/** 인증 어댑터와, 그 어댑터가 전제하는 allowlist 를 함께 낸다 */
export interface AuthAdapters {
  readonly auth: AuthPort;
  readonly adminAllowlist: readonly string[];
}

/**
 * 설정에 맞는 인증 어댑터를 고른다.
 *
 * `disabled` 인데 allowlist 가 비어 있으면 로컬 전용 신원을 allowlist 에 넣는다.
 * 그래야 `AUTH_DISABLED=true` **한 줄만으로** 로컬에서 화면을 볼 수 있다.
 * 이 경로는 `AUTH_DISABLED` 를 명시적으로 켰을 때만 열린다 — 설정 누락으로는 열리지 않는다.
 */
export function createAuthAdapters(config: AuthConfig): AuthAdapters {
  if (config.mode === "supabase") {
    return {
      auth: createSupabaseAuth({
        url: config.url,
        publishableKey: config.publishableKey,
        allowlistCount: config.allowlist.length,
      }),
      adminAllowlist: config.allowlist,
    };
  }

  const bypassing = config.bypass;
  const allowlist =
    bypassing && config.allowlist.length === 0
      ? [LOCAL_DEV_ADMIN_EMAIL]
      : config.allowlist;

  return {
    auth: createDisabledAuth({
      reason: config.reason,
      allowlistCount: config.allowlist.length,
      localAdminEmail: bypassing ? (allowlist[0] ?? null) : null,
    }),
    adminAllowlist: allowlist,
  };
}
