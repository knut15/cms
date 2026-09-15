"use client";

import type { CSSProperties, ReactNode } from "react";
import { useEffect, useRef } from "react";

import { SECONDARY_BUTTON } from "@/presentation/features/site/form-styles";

export interface ModalProps {
  open: boolean;
  /** 제목 줄. 무엇을 편집하는지 이름까지 적는다 */
  title: string;
  /** 제목 아래 한 줄. 어느 사이트·메뉴의 것인지 같은 맥락을 적는다 */
  description?: string;
  onClose: () => void;
  children: ReactNode;
}

/**
 * 폼을 담는 창.
 *
 * `ConfirmDialog` 와 나눠 둔 이유는 **담는 것이 다르기 때문이다.** 저쪽은 문장 두 줄과
 * 버튼 둘이 전부라 크기가 고정이고, 이쪽은 입력이 열 몇 칸에 본문 미리보기까지 들어가
 * 화면 높이를 넘긴다 — 안쪽이 스크롤돼야 하고 머리글은 붙어 있어야 한다.
 * 껍데기를 억지로 합치면 둘 다 자기 것이 아닌 제약을 갖는다.
 *
 * **`showModal()` 로 연다.** `open` 속성만 붙이면 모달이 아니라 그냥 보이는 요소가 되어
 * 뒤쪽 버튼이 그대로 눌린다. 포커스 가두기·Esc 닫기·바깥 어둡게는 브라우저가 해 준다.
 */
export function Modal({
  open,
  title,
  description,
  onClose,
  children,
}: ModalProps) {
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
      aria-labelledby="modal-title"
      /* Esc 와 바깥 닫기도 같은 길로 보낸다. 그러지 않으면 상태만 열린 채 남는다 */
      onClose={onClose}
      onCancel={onClose}
    >
      <div style={HEADER}>
        <div style={{ minWidth: 0 }}>
          <h2 id="modal-title" style={TITLE}>
            {title}
          </h2>
          {description === undefined ? null : (
            <p style={DESCRIPTION}>{description}</p>
          )}
        </div>

        <button type="button" style={SECONDARY_BUTTON} onClick={onClose}>
          닫기
        </button>
      </div>

      <div style={BODY}>{children}</div>
    </dialog>
  );
}

/**
 * 가운데 정렬·뒤쪽 어둡게·세로 배치는 `globals.css` 가 맡는다.
 *
 * **`display` 를 인라인으로 주면 안 된다.** 닫힌 `<dialog>` 를 감추는 것은 브라우저
 * 기본 규칙(`dialog:not([open]) { display: none }`)인데, 인라인 스타일이 그것을 이겨
 * 목록의 창이 전부 펼쳐진 채 보인다. 실제로 그렇게 됐다.
 */
const DIALOG: CSSProperties = {
  /*
   * 편집 폼은 길다. 높이를 화면의 90% 로 묶고 **안쪽만** 스크롤시킨다 —
   * 묶지 않으면 창이 화면 밖으로 자라 저장 버튼에 닿을 수 없다.
   */
  width: "min(760px, calc(100vw - var(--space-8) * 2))",
  maxHeight: "min(88vh, 900px)",
  padding: 0,
  overflow: "hidden",
  /* 떠 있는 표면이다. 카드(`--shadow-card`)보다 한 단 위를 쓴다 */
  boxShadow: "var(--shadow-popover)",
  border: "1px solid var(--color-border-subtle)",
  borderRadius: "var(--radius-lg)",
  background: "var(--color-bg-elevated)",
  color: "var(--color-text-primary)",
};

/** 머리글은 붙어 있다. 길게 스크롤해도 무엇을 고치는 중인지 사라지지 않는다 */
const HEADER: CSSProperties = {
  display: "flex",
  alignItems: "flex-start",
  justifyContent: "space-between",
  gap: "var(--space-3)",
  /* `.ui-card__header` 와 같은 자리다 */
  padding: "var(--space-6) var(--space-6) var(--space-4)",
  borderBottom: "1px solid var(--color-divider)",
  background: "var(--color-bg-elevated)",
};

const TITLE: CSSProperties = {
  margin: 0,
  fontSize: "var(--font-size-body)",
  fontWeight: "var(--font-weight-medium)",
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
};

const DESCRIPTION: CSSProperties = {
  margin: "var(--space-1) 0 0",
  fontSize: "var(--font-size-caption)",
  color: "var(--color-text-muted)",
};

const BODY: CSSProperties = {
  minHeight: 0,
  overflowY: "auto",
  /* `.ui-card__body` 의 넓은 쪽과 같은 값 */
  padding: "var(--space-6)",
};
