"use server";

import { redirect } from "next/navigation";

import { signIn, signOut } from "@/application";
import { createDashboardDeps } from "@/composition";
import type { LoginState } from "@/presentation/features/auth/login-state";

/**
 * 로그인·로그아웃 서버 액션.
 *
 * 폼 제출은 서버 액션으로 처리한다 — 이 앱 UI 에서만 부르는 동작이고,
 * 엔드포인트를 새로 만들지 않아도 타입이 호출부와 이어진다.
 *
 * **세션 쿠키는 이 액션이 실행되는 동안 쓰인다.** 서버 컴포넌트 렌더 중에 같은 일을
 * 하면 쿠키 쓰기가 조용히 실패하므로, 로그인은 반드시 액션이나 route handler 에서 한다.
 */

/** 경로만 허용한다. 절대 URL 을 그대로 받으면 외부 도메인으로 튕기는 통로가 된다 */
function safeNext(raw: FormDataEntryValue | null): string {
  if (typeof raw !== "string") {
    return "/";
  }
  return raw.startsWith("/") && !raw.startsWith("//") ? raw : "/";
}

function text(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

export async function signInAction(
  _previous: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const result = await signIn(createDashboardDeps(), {
    email: text(formData, "email"),
    password: text(formData, "password"),
  });

  if (!result.ok) {
    return { ok: false, message: result.message };
  }

  // 성공하면 그 자리에서 보낸다. 화면이 "성공" 문구를 보여 줄 이유가 없다
  redirect(safeNext(formData.get("next")));
}

export async function signOutAction(): Promise<void> {
  await signOut(createDashboardDeps());
  redirect("/login");
}
