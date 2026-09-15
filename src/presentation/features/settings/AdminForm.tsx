"use client";

import { useActionState } from "react";

import { addAdminAction } from "@/presentation/features/settings/admin-actions";
import { useNotifiedAction } from "@/presentation/features/notice/notice";
import type { FormState } from "@/presentation/features/site/form-state";
import { EMPTY_FORM_STATE } from "@/presentation/features/site/form-state";
import {
  FIELD,
  INPUT,
  LABEL,
  PRIMARY_BUTTON,
  ROW,
  STACK,
  messageStyle,
} from "@/presentation/features/site/form-styles";

/** 관리자 추가 폼. 주소만 받는다 — 권한이 갈리지 않는 allowlist 모델이다 */
export function AdminForm() {
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    useNotifiedAction(addAdminAction),
    EMPTY_FORM_STATE,
  );

  return (
    <form action={formAction} style={STACK}>
      <div style={ROW}>
        <div style={{ ...FIELD, flex: "1 1 260px" }}>
          <label htmlFor="admin-email" style={LABEL}>
            관리자 이메일
          </label>
          <input
            id="admin-email"
            name="email"
            type="email"
            required
            placeholder="admin@example.com"
            style={INPUT}
            disabled={pending}
          />
        </div>

        <button type="submit" style={PRIMARY_BUTTON} disabled={pending}>
          {pending ? "추가하는 중…" : "관리자 추가"}
        </button>
      </div>

      {/* 실패만 그 자리에 남긴다. 성공은 완료 창이 알린다 */}
      {!state.ok && state.message !== "" ? (
        <p role="status" aria-live="polite" style={messageStyle(false)}>
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
