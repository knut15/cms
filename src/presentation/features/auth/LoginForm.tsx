"use client";

import { useActionState } from "react";
import type { CSSProperties } from "react";

import type { MagicLinkState } from "@/presentation/features/auth/actions";
import { requestMagicLinkAction } from "@/presentation/features/auth/actions";

const INITIAL: MagicLinkState = { ok: false, message: "" };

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
  border: "1px solid var(--color-border-default)",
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
 * 매직 링크 요청 폼.
 *
 * `useActionState` 로 서버 액션의 결과를 받는다. 성공·실패 문구는 서버가 만든다 —
 * 등록되지 않은 주소인지 여부를 화면이 판정하면 그 분기 자체가 계정 열거 통로가 된다.
 */
export function LoginForm({ next }: { next: string }) {
  const [state, formAction, pending] = useActionState(
    requestMagicLinkAction,
    INITIAL,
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
        autoComplete="email"
        required
        placeholder="admin@example.com"
        style={INPUT_STYLE}
        disabled={pending}
      />

      <button type="submit" style={BUTTON_STYLE} disabled={pending}>
        {pending ? "보내는 중…" : "로그인 링크 받기"}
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
          color: state.ok
            ? "var(--color-text-secondary)"
            : "var(--color-accent-danger)",
        }}
      >
        {state.message}
      </p>
    </form>
  );
}
