"use client";

import Link from "next/link";
import { useActionState, useRef, useState } from "react";
import type { CSSProperties } from "react";

import { deleteSiteAction } from "@/presentation/features/site/actions";
import { ConfirmDialog } from "@/presentation/features/site/ConfirmDialog";
import { useNotifiedAction } from "@/presentation/features/notice/notice";
import type { FormState } from "@/presentation/features/site/form-state";
import { EMPTY_FORM_STATE } from "@/presentation/features/site/form-state";
import {
  DANGER_BUTTON,
  SECONDARY_BUTTON,
  messageStyle,
} from "@/presentation/features/site/form-styles";

/**
 * 사이트 한 줄.
 *
 * `MenuRow` 와 같은 이유로 표를 쓰지 않는다 — 칸에 버튼이 들어가면 좁은 폭에서
 * 글자가 줄바꿈되어 "사이트 삭 제" 처럼 읽힌다.
 */

const ROW_STYLE: CSSProperties = {
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: "var(--space-3)",
  padding: "var(--space-3)",
  border: "1px solid var(--color-border-subtle)",
  borderRadius: "var(--radius-md)",
  background: "var(--color-bg-surface)",
};

const NAME_STYLE: CSSProperties = {
  flex: "0 0 auto",
  fontSize: "var(--font-size-body)",
  fontWeight: "var(--font-weight-medium)",
  color: "var(--color-text-primary)",
};

const SLUG_STYLE: CSSProperties = {
  flex: "0 0 auto",
  fontFamily: "var(--font-family-mono)",
  fontSize: "var(--font-size-body-sm)",
  color: "var(--color-text-secondary)",
};

const COUNT_STYLE: CSSProperties = {
  flex: "1 1 auto",
  fontSize: "var(--font-size-caption)",
  color: "var(--color-text-muted)",
  fontVariantNumeric: "tabular-nums",
};

export function SiteRow({
  id,
  slug,
  name,
  menuCount,
  entryCount,
}: {
  id: string;
  slug: string;
  name: string;
  menuCount: number;
  entryCount: number;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [asking, setAsking] = useState(false);
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    useNotifiedAction(deleteSiteAction),
    EMPTY_FORM_STATE,
  );


  return (
    <li
      style={{ display: "flex", flexDirection: "column", gap: "var(--space-2)" }}
    >
      <div style={ROW_STYLE}>
        <span style={NAME_STYLE}>{name}</span>
        <span style={SLUG_STYLE}>/{slug}</span>
        <span style={COUNT_STYLE}>
          메뉴 {menuCount} · 콘텐츠 {entryCount}
        </span>

        <Link
          href={`/sites/${slug}`}
          style={SECONDARY_BUTTON}
          aria-label={`${name} 관리`}
        >
          관리
        </Link>

        <form ref={formRef} action={formAction}>
          <input type="hidden" name="id" value={id} />
          <button
            type="button"
            style={{ ...DANGER_BUTTON, whiteSpace: "nowrap" }}
            disabled={pending}
            onClick={() => setAsking(true)}
          >
            {pending ? "삭제 중" : "사이트 삭제"}
          </button>
        </form>

        <ConfirmDialog
          open={asking}
          title={`'${name}' 사이트를 삭제합니다`}
          confirmLabel="사이트 삭제"
          pending={pending}
          onCancel={() => setAsking(false)}
          onConfirm={() => {
            setAsking(false);
            formRef.current?.requestSubmit();
          }}
        >
          메뉴 {menuCount}개와 글 {entryCount}건, 등록된 썸네일이 함께 사라집니다.
          사이트의 <code>content/</code> 디렉터리를 지우는 것이고, 앱 소스는 그대로 둡니다.
        </ConfirmDialog>
      </div>

      {!state.ok && state.message !== "" ? (
        <p
          role="status"
          aria-live="polite"
          style={{ ...messageStyle(false), margin: "0 0 0 var(--space-3)" }}
        >
          {state.message}
        </p>
      ) : null}
    </li>
  );
}
