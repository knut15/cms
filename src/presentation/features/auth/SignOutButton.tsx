"use client";

import type { CSSProperties } from "react";

import { signOutAction } from "@/presentation/features/auth/actions";

const BUTTON_STYLE: CSSProperties = {
  height: 32,
  minWidth: 24,
  padding: "0 var(--space-3)",
  borderRadius: "var(--radius-md)",
  border: "1px solid var(--color-border-default)",
  background: "transparent",
  color: "var(--color-text-secondary)",
  fontSize: "var(--font-size-caption)",
  cursor: "pointer",
};

/**
 * 로그아웃 버튼.
 *
 * `<form>` 제출로 부른다 — 링크(GET)로 만들면 메일 클라이언트나 프리페치가
 * 무심코 열어 로그인 상태를 끊을 수 있다. 상태를 바꾸는 조작은 GET 이면 안 된다.
 *
 * 인증이 꺼진 로컬에서는 로그아웃할 세션이 없으므로 렌더하지 않는다.
 */
export function SignOutButton({ visible }: { visible: boolean }) {
  if (!visible) {
    return null;
  }

  return (
    <form action={signOutAction}>
      <button type="submit" style={BUTTON_STYLE}>
        로그아웃
      </button>
    </form>
  );
}
