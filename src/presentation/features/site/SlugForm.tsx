"use client";

import { useActionState } from "react";

import { useNotifiedAction } from "@/presentation/features/notice/notice";
import type { FormState } from "@/presentation/features/site/form-state";
import { EMPTY_FORM_STATE } from "@/presentation/features/site/form-state";
import {
  FIELD,
  HINT,
  INPUT,
  LABEL,
  PRIMARY_BUTTON,
  ROW,
  STACK,
  messageStyle,
} from "@/presentation/features/site/form-styles";

export interface SlugFormProps {
  /** 서버 액션. 사이트 추가와 메뉴 추가가 같은 모양이라 주입받는다 */
  action: (previous: FormState, formData: FormData) => Promise<FormState>;
  /** 메뉴를 추가할 때만 필요한 소속 사이트 주소 */
  siteSlug?: string;
  /** 입력 id 가 한 화면에서 겹치지 않게 하는 접두사 */
  idPrefix: string;
  nameLabel: string;
  namePlaceholder: string;
  slugPlaceholder: string;
  submitLabel: string;
  hint: string;
}

/**
 * 이름 + 주소 한 쌍을 받는 추가 폼.
 *
 * **사이트와 메뉴가 같은 폼을 쓴다.** 입력 항목도 검증 규칙도 같아서
 * (`@/domain/site/slug`) 따로 만들면 한쪽에만 규칙이 추가되는 일이 생긴다.
 * 다른 것은 문구와 액션뿐이라 그것만 prop 으로 받는다.
 */
export function SlugForm({
  action,
  siteSlug,
  idPrefix,
  nameLabel,
  namePlaceholder,
  slugPlaceholder,
  submitLabel,
  hint,
}: SlugFormProps) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    useNotifiedAction(action),
    EMPTY_FORM_STATE,
  );

  return (
    <form action={formAction} style={STACK}>
      {siteSlug !== undefined ? (
        <input type="hidden" name="siteSlug" value={siteSlug} />
      ) : null}

      <div style={ROW}>
        <div style={{ ...FIELD, flex: "1 1 200px" }}>
          <label htmlFor={`${idPrefix}-name`} style={LABEL}>
            {nameLabel}
          </label>
          <input
            id={`${idPrefix}-name`}
            name="name"
            type="text"
            required
            maxLength={40}
            placeholder={namePlaceholder}
            style={INPUT}
            disabled={pending}
          />
        </div>

        <div style={{ ...FIELD, flex: "1 1 200px" }}>
          <label htmlFor={`${idPrefix}-slug`} style={LABEL}>
            주소 (선택)
          </label>
          <input
            id={`${idPrefix}-slug`}
            name="slug"
            type="text"
            maxLength={40}
            placeholder={slugPlaceholder}
            style={INPUT}
            disabled={pending}
          />
        </div>

        <button type="submit" style={PRIMARY_BUTTON} disabled={pending}>
          {pending ? "추가하는 중…" : submitLabel}
        </button>
      </div>

      <p style={HINT}>{hint}</p>

      {/* 결과는 live region 으로 알린다. 폼이 페이지 이동 없이 갱신되므로
          스크린리더가 변화를 알 방법이 이것뿐이다 */}
      {/* 실패만 그 자리에 남긴다. 성공은 완료 창이 알린다 */}
      {!state.ok && state.message !== "" ? (
        <p role="status" aria-live="polite" style={messageStyle(false)}>
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
