"use client";

import { useActionState } from "react";

import type { AboutCopy } from "@/domain/preset/preset";
import { joinParagraphs } from "@/domain/preset/preset";
import { useNotifiedAction } from "@/presentation/features/notice/notice";
import { updateAboutAction } from "@/presentation/features/preset/actions";
import type { FormState } from "@/presentation/features/site/form-state";
import { EMPTY_FORM_STATE } from "@/presentation/features/site/form-state";
import {
  FIELD,
  HINT,
  INPUT,
  LABEL,
  PRIMARY_BUTTON,
  STACK,
  TEXTAREA,
  messageStyle,
} from "@/presentation/features/site/form-styles";

export interface AboutFormProps {
  siteSlug: string;
  /** 파일이 없으면 `null`. 그때는 빈 폼으로 시작해 저장하면 파일이 생긴다 */
  about: AboutCopy | null;
  onSaved?: () => void;
}

/**
 * 소개 화면(`/about`)의 제목과 설명을 고치는 폼.
 *
 * **제목의 줄바꿈을 살린다.** 어디서 줄을 나눌지가 그 화면에서는 뜻이라 입력도
 * 여러 줄을 받는다 — 한 줄짜리 입력으로 두면 그 정보를 적을 데가 없다.
 *
 * 문단은 **빈 줄로 나눈다.** 문단마다 입력을 두면 개수를 늘리고 줄이는 조작이 붙는데,
 * 이 화면의 문단은 둘이고 늘어날 일이 드물다.
 */
export function AboutForm({ siteSlug, about, onSaved }: AboutFormProps) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    useNotifiedAction(updateAboutAction, onSaved),
    EMPTY_FORM_STATE,
  );

  return (
    <form action={formAction} style={STACK}>
      <input type="hidden" name="siteSlug" value={siteSlug} />

      <div style={FIELD}>
        <label htmlFor="about-title" style={LABEL}>
          제목
        </label>
        <textarea
          id="about-title"
          name="title"
          required
          rows={2}
          maxLength={40}
          defaultValue={about?.title ?? ""}
          placeholder={"도시 이름은\n색의 이름이다"}
          style={{ ...TEXTAREA, minHeight: 72 }}
          disabled={pending}
        />
        <p style={HINT}>줄을 바꾼 그대로 화면에 나옵니다. 40자까지입니다.</p>
      </div>

      <div style={FIELD}>
        <label htmlFor="about-body" style={LABEL}>
          설명
        </label>
        <textarea
          id="about-body"
          name="body"
          required
          rows={8}
          defaultValue={about === null ? "" : joinParagraphs(about.paragraphs)}
          placeholder={"첫 문단.\n\n빈 줄을 두면 다음 문단이 됩니다."}
          style={TEXTAREA}
          disabled={pending}
        />
        <p style={HINT}>빈 줄이 문단을 나눕니다. 한 문단은 300자까지입니다.</p>
      </div>

      <div style={FIELD}>
        <label htmlFor="about-meta-title" style={LABEL}>
          브라우저 탭 제목
        </label>
        <input
          id="about-meta-title"
          name="metaTitle"
          type="text"
          required
          defaultValue={about?.metaTitle ?? ""}
          placeholder="열두 도시의 색 — satinhaze"
          style={INPUT}
          disabled={pending}
        />
      </div>

      <div style={FIELD}>
        <label htmlFor="about-meta-description" style={LABEL}>
          공유 설명
        </label>
        <input
          id="about-meta-description"
          name="metaDescription"
          type="text"
          maxLength={200}
          defaultValue={about?.metaDescription ?? ""}
          placeholder="검색 결과와 공유 카드에 나오는 한 줄"
          style={INPUT}
          disabled={pending}
        />
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: "var(--space-3)" }}>
        <button type="submit" style={PRIMARY_BUTTON} disabled={pending}>
          {pending ? "저장하는 중…" : "저장"}
        </button>

        {!state.ok && state.message !== "" ? (
          <p role="status" aria-live="polite" style={messageStyle(false)}>
            {state.message}
          </p>
        ) : null}
      </div>
    </form>
  );
}
