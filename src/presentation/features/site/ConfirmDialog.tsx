"use client";

import type { CSSProperties, ReactNode } from "react";
import { useEffect, useRef } from "react";

import {
  DANGER_BUTTON,
  SECONDARY_BUTTON,
} from "@/presentation/features/site/form-styles";

export interface ConfirmDialogProps {
  open: boolean;
  /** 제목 줄. 무엇을 지우는지 이름까지 적는다 */
  title: string;
  /** 무엇이 함께 사라지는지. 수치가 있으면 수치로 적는다 */
  children: ReactNode;
  /** 실행 버튼의 글자. "메뉴 삭제" 처럼 무엇을 하는지 그대로 */
  confirmLabel: string;
  onCancel: () => void;
  /** 확인을 누른 순간. 폼 제출은 부르는 쪽이 한다 */
  onConfirm: () => void;
  pending: boolean;
}

/**
 * 되돌릴 수 없는 동작 앞에 서는 확인 창.
 *
 * **`window.confirm()` 이 아니라 `<dialog>` 다.** 브라우저 기본 확인 창은 문구를 꾸밀 수
 * 없어 "무엇이 몇 건 함께 사라지는가" 를 보여줄 수 없고, 모바일에서는 주소창 옆에 붙어
 * 어느 화면의 물음인지도 흐려진다. `<dialog open` 은 포커스 가두기·Esc 닫기·바깥 어둡게를
 * 브라우저가 해 주므로 직접 만들 것이 없다.
 *
 * **`showModal()` 로 연다.** `open` 속성만 붙이면 모달이 아니라 그냥 보이는 요소가 되어
 * 뒤쪽 버튼이 그대로 눌린다.
 */
export function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel,
  onCancel,
  onConfirm,
  pending,
}: ConfirmDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (dialog === null) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={ref}
      style={DIALOG}
      aria-labelledby="confirm-title"
      /* Esc 와 바깥 닫기도 취소로 친다. 그러지 않으면 상태만 열린 채 남는다 */
      onClose={onCancel}
      onCancel={onCancel}
    >
      <div style={BODY}>
        <h2 id="confirm-title" style={TITLE}>
          {title}
        </h2>

        <div style={DETAIL}>{children}</div>

        <p style={WARNING}>되돌릴 수 없습니다.</p>

        <div style={ACTIONS}>
          <button
            type="button"
            style={SECONDARY_BUTTON}
            onClick={onCancel}
            disabled={pending}
          >
            취소
          </button>
          <button
            type="button"
            style={DANGER_BUTTON}
            onClick={onConfirm}
            disabled={pending}
          >
            {pending ? "삭제 중…" : confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
}

/** 가운데 정렬과 뒤쪽 어둡게는 `globals.css` 가 맡는다 — 인라인으로 닿지 않는 것들이다 */
const DIALOG: CSSProperties = {
  width: "min(420px, calc(100vw - 2rem))",
  padding: 0,
  boxShadow: "var(--shadow-lg, 0 24px 48px rgb(0 0 0 / 0.35))",
  border: "1px solid var(--color-border-strong)",
  borderRadius: "var(--radius-lg)",
  background: "var(--color-bg-surface)",
  color: "var(--color-text-primary)",
};

const BODY: CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: "var(--space-3)",
  padding: "var(--space-5)",
};

const TITLE: CSSProperties = {
  margin: 0,
  fontSize: "var(--font-size-body)",
  fontWeight: "var(--font-weight-medium)",
};

const DETAIL: CSSProperties = {
  fontSize: "var(--font-size-body-sm)",
  lineHeight: 1.6,
  color: "var(--color-text-secondary)",
};

const WARNING: CSSProperties = {
  margin: 0,
  fontSize: "var(--font-size-caption)",
  color: "var(--color-text-muted)",
};

const ACTIONS: CSSProperties = {
  display: "flex",
  justifyContent: "flex-end",
  gap: "var(--space-2)",
  marginTop: "var(--space-2)",
};
