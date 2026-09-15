"use client";

import { useActionState } from "react";
import type { CSSProperties } from "react";

import { signInAction } from "@/presentation/features/auth/actions";
import type { LoginState } from "@/presentation/features/auth/login-state";
import { EMPTY_LOGIN_STATE } from "@/presentation/features/auth/login-state";

const FORM_STYLE: CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: "var(--space-3)",
};

const LABEL_STYLE: CSSProperties = {
  fontSize: "var(--font-size-caption)",
  fontWeight: "var(--font-weight-medium)",
  color: "var(--color-text-secondary)",
};

const INPUT_STYLE: CSSProperties = {
  height: 44,
  padding: "0 var(--space-3)",
  borderRadius: "var(--radius-md)",
  border: "1px solid var(--color-border-strong)",
  background: "var(--color-bg-canvas)",
  color: "var(--color-text-primary)",
  fontSize: "var(--font-size-body)",
};

const BUTTON_STYLE: CSSProperties = {
  height: 44,
  borderRadius: "var(--radius-md)",
  border: "none",
  background: "var(--color-accent-primary)",
  color: "var(--color-text-on-accent)",
  fontSize: "var(--font-size-body)",
  fontWeight: "var(--font-weight-medium)",
  cursor: "pointer",
};

/**
 * 이메일·비밀번호 로그인 폼.
 *
 * 실패 문구는 서버가 만들고 **언제나 같다** — 등록되지 않은 주소인지, 비밀번호가
 * 틀렸는지를 화면이 구분해 보여 주면 그 차이가 계정 열거 통로가 된다.
 */
export function LoginForm({ next }: { next: string }) {
  const [state, formAction, pending] = useActionState<LoginState, FormData>(
    signInAction,
    EMPTY_LOGIN_STATE,
  );

  return (
    <form action={formAction} style={FORM_STYLE}>
      <input type="hidden" name="next" value={next} />

      <label htmlFor="login-email" style={LABEL_STYLE}>
        관리자 이메일
      </label>
      <input
        id="login-email"
        name="email"
        type="email"
        autoComplete="username"
        required
        placeholder="admin@example.com"
        style={INPUT_STYLE}
        disabled={pending}
      />

      <label htmlFor="login-password" style={LABEL_STYLE}>
        비밀번호
      </label>
      <input
        id="login-password"
        name="password"
        type="password"
        autoComplete="current-password"
        required
        style={INPUT_STYLE}
        disabled={pending}
      />

      <button type="submit" style={BUTTON_STYLE} disabled={pending}>
        {pending ? "확인하는 중…" : "로그인"}
      </button>

      {/* 결과는 live region 으로 알린다. 폼이 페이지 이동 없이 갱신되므로
          스크린리더가 변화를 알 방법이 이것뿐이다 */}
      <p
        role="status"
        aria-live="polite"
        style={{
          minHeight: "1.5em",
          margin: 0,
          fontSize: "var(--font-size-body-sm)",
          color: "var(--color-status-danger)",
        }}
      >
        {state.message}
      </p>
    </form>
  );
}
