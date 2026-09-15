"use client";

import { useActionState, useState } from "react";
import type { CSSProperties } from "react";

import { saveCmsMenuAction } from "@/presentation/features/settings/cms-menu-actions";
import { useNotifiedAction } from "@/presentation/features/notice/notice";
import type { FormState } from "@/presentation/features/site/form-state";
import { EMPTY_FORM_STATE } from "@/presentation/features/site/form-state";
import {
  HINT,
  PRIMARY_BUTTON,
  STACK,
  messageStyle,
} from "@/presentation/features/site/form-styles";

export interface CmsMenuFormItem {
  readonly key: string;
  readonly label: string;
  readonly visible: boolean;
  /** true 면 숨김 체크를 끌 수 없다 (설정 화면 자신) */
  readonly locked: boolean;
}

const LIST_STYLE: CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: "var(--space-2)",
  listStyle: "none",
  margin: 0,
  padding: 0,
};

const ROW_STYLE: CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: "var(--space-3)",
  padding: "var(--space-2) var(--space-3)",
  border: "1px solid var(--color-border-subtle)",
  borderRadius: "var(--radius-md)",
  background: "var(--color-bg-surface)",
};

const LABEL_STYLE: CSSProperties = {
  flex: "1 1 auto",
  fontSize: "var(--font-size-body-sm)",
  color: "var(--color-text-primary)",
};

const MOVE_BUTTON: CSSProperties = {
  width: 28,
  height: 28,
  borderRadius: "var(--radius-md)",
  border: "1px solid var(--color-border-strong)",
  background: "transparent",
  color: "var(--color-text-secondary)",
  cursor: "pointer",
  lineHeight: 1,
};

const CHECK_LABEL: CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: "var(--space-2)",
  fontSize: "var(--font-size-caption)",
  color: "var(--color-text-secondary)",
};

/**
 * CMS 사이드바 구성 폼.
 *
 * 순서와 표시 여부를 **화면 안에서 먼저 바꾸고, 저장을 눌렀을 때 한 번 보낸다.**
 * 버튼마다 서버를 부르면 위로 세 칸 옮기는 동안 사이드바가 세 번 다시 그려진다.
 *
 * 제출 값은 `key:1` / `key:0` 을 줄바꿈으로 이은 한 필드다. 항목마다 입력을 만들면
 * 순서를 별도 필드로 또 보내야 하고, 그 둘이 어긋나면 어느 쪽이 맞는지 알 수 없다.
 */
export function CmsMenuForm({ items }: { items: readonly CmsMenuFormItem[] }) {
  const [rows, setRows] = useState<readonly CmsMenuFormItem[]>(items);
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    useNotifiedAction(saveCmsMenuAction),
    EMPTY_FORM_STATE,
  );

  const move = (index: number, delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= rows.length) return;
    const next = [...rows];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    setRows(next);
  };

  const toggle = (key: string) => {
    setRows((current) =>
      current.map((row) =>
        row.key === key && !row.locked ? { ...row, visible: !row.visible } : row,
      ),
    );
  };

  const serialized = rows
    .map((row) => `${row.key}:${row.visible ? "1" : "0"}`)
    .join("\n");

  return (
    <form action={formAction} style={STACK}>
      <input type="hidden" name="items" value={serialized} />

      <ul style={LIST_STYLE}>
        {rows.map((row, index) => (
          <li key={row.key} style={ROW_STYLE}>
            <button
              type="button"
              style={MOVE_BUTTON}
              onClick={() => move(index, -1)}
              disabled={index === 0 || pending}
              aria-label={`${row.label} 위로`}
            >
              ↑
            </button>
            <button
              type="button"
              style={MOVE_BUTTON}
              onClick={() => move(index, 1)}
              disabled={index === rows.length - 1 || pending}
              aria-label={`${row.label} 아래로`}
            >
              ↓
            </button>

            <span style={LABEL_STYLE}>{row.label}</span>

            <label style={CHECK_LABEL}>
              <input
                type="checkbox"
                checked={row.visible}
                onChange={() => toggle(row.key)}
                disabled={row.locked || pending}
              />
              {row.locked ? "항상 표시" : "표시"}
            </label>
          </li>
        ))}
      </ul>

      <p style={HINT}>
        순서와 표시 여부는 저장을 눌러야 반영됩니다. 설정 메뉴는 숨길 수 없습니다 —
        숨기면 이 화면으로 돌아올 방법이 사라집니다.
      </p>

      <div style={{ display: "flex", alignItems: "center", gap: "var(--space-3)" }}>
        <button type="submit" style={PRIMARY_BUTTON} disabled={pending}>
          {pending ? "저장하는 중…" : "메뉴 구성 저장"}
        </button>

        {/* 실패만 그 자리에 남긴다. 성공은 완료 창이 알린다 */}
        {!state.ok && state.message !== "" ? (
          <p role="status" aria-live="polite" style={messageStyle(false)}>
            {state.message}
          </p>
        ) : null}
      </div>
    </form>
  );
}
