"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { requestMagicLink, signOut } from "@/application";
import { createDashboardDeps } from "@/composition";

/**
 * 로그인·로그아웃 서버 액션.
 *
 * 폼 제출은 서버 액션으로 처리한다 — 이 앱 UI 에서만 부르는 변경이고,
 * 엔드포인트를 새로 만들지 않아도 타입이 호출부와 이어진다.
 * 외부에서 부르는 계약이 아니므로 route handler 로 만들 이유가 없다.
 */

export interface MagicLinkState {
  readonly ok: boolean;
  readonly message: string;
}

/**
 * 매직 링크가 돌아올 절대 URL 을 만든다.
 *
 * `NEXT_PUBLIC_SITE_URL` 같은 변수를 두지 않고 요청 헤더에서 읽는다 —
 * 로컬·프리뷰·운영이 각각 다른 호스트인데 변수 하나로 고정하면
 * 프리뷰에서 로그인하면 운영으로 튕긴다.
 *
 * **`x-forwarded-host` 를 신뢰하는 범위:** 이 값은 프록시가 채운다. 조작되면
 * 링크가 엉뚱한 호스트로 만들어질 수 있으므로, Supabase 대시보드의
 * Redirect URL allowlist 로 한 번 더 막아야 한다. 그쪽이 최종 방어선이다.
 */
async function resolveRedirectTo(next: string): Promise<string> {
  const headerList = await headers();
  const host = headerList.get("x-forwarded-host") ?? headerList.get("host") ?? "localhost:3000";
  const protocol = headerList.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const url = new URL("/auth/confirm", `${protocol}://${host}`);
  if (next !== "") {
    url.searchParams.set("next", next);
  }
  return url.toString();
}

/** 경로만 허용한다. 절대 URL 을 그대로 받으면 외부 도메인으로 튕기는 통로가 된다 */
function safeNext(raw: FormDataEntryValue | null): string {
  if (typeof raw !== "string") {
    return "";
  }
  return raw.startsWith("/") && !raw.startsWith("//") ? raw : "";
}

export async function requestMagicLinkAction(
  _previous: MagicLinkState,
  formData: FormData,
): Promise<MagicLinkState> {
  const email = formData.get("email");
  if (typeof email !== "string") {
    return { ok: false, message: "이메일 주소를 입력해 주세요." };
  }

  const next = safeNext(formData.get("next"));
  const result = await requestMagicLink(createDashboardDeps(), {
    email,
    redirectTo: await resolveRedirectTo(next),
  });

  return { ok: result.ok, message: result.message };
}

export async function signOutAction(): Promise<void> {
  await signOut(createDashboardDeps());
  redirect("/login");
}
