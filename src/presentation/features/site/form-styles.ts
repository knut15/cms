import type { CSSProperties } from "react";

/**
 * 관리 폼의 인라인 스타일.
 *
 * 값은 전부 토큰에서 온다. 새 `.ui-*` 클래스를 `globals.css` 에 추가하지 않은 이유는
 * 이 폼들이 사이트 관리 화면에서만 쓰이기 때문이다 — 공용 UI 킷에 올리는 것은
 * 두 번째 화면이 같은 모양을 요구할 때 할 일이다 (`features/auth/LoginForm` 과 같은 판단).
 */

export const FIELD: CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: "var(--space-2)",
};

export const LABEL: CSSProperties = {
  fontSize: "var(--font-size-caption)",
  fontWeight: "var(--font-weight-medium)",
  color: "var(--color-text-secondary)",
};

export const HINT: CSSProperties = {
  margin: 0,
  fontSize: "var(--font-size-caption)",
  color: "var(--color-text-muted)",
};

const CONTROL_BASE: CSSProperties = {
  padding: "0 var(--space-3)",
  borderRadius: "var(--radius-md)",
  border: "1px solid var(--color-border-strong)",
  background: "var(--color-bg-canvas)",
  color: "var(--color-text-primary)",
  fontSize: "var(--font-size-body)",
  width: "100%",
};

export const INPUT: CSSProperties = { ...CONTROL_BASE, height: 40 };

export const SELECT: CSSProperties = { ...CONTROL_BASE, height: 40 };

export const TEXTAREA: CSSProperties = {
  ...CONTROL_BASE,
  padding: "var(--space-3)",
  minHeight: 120,
  resize: "vertical",
  fontFamily: "inherit",
  lineHeight: 1.6,
};

export const PRIMARY_BUTTON: CSSProperties = {
  height: 40,
  padding: "0 var(--space-4)",
  borderRadius: "var(--radius-md)",
  border: "none",
  background: "var(--color-accent-primary)",
  color: "var(--color-text-on-accent)",
  fontSize: "var(--font-size-body-sm)",
  fontWeight: "var(--font-weight-medium)",
  cursor: "pointer",
};

export const DANGER_BUTTON: CSSProperties = {
  height: 32,
  padding: "0 var(--space-3)",
  borderRadius: "var(--radius-md)",
  border: "1px solid var(--color-border-strong)",
  background: "transparent",
  color: "var(--color-status-danger)",
  fontSize: "var(--font-size-caption)",
  cursor: "pointer",
};

export const ROW: CSSProperties = {
  display: "flex",
  flexWrap: "wrap",
  gap: "var(--space-3)",
  alignItems: "flex-end",
};

export const STACK: CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: "var(--space-4)",
};

/** 액션 결과를 알리는 live region. 성공·실패로 색만 가른다 */
export function messageStyle(ok: boolean): CSSProperties {
  return {
    margin: 0,
    minHeight: "1.4em",
    fontSize: "var(--font-size-body-sm)",
    color: ok ? "var(--color-text-secondary)" : "var(--color-status-danger)",
  };
}

/** 작성·미리보기 전환 탭. `.ui-segmented` 는 ThemeToggle 전용이라 재사용하지 않는다 */
export const TAB_BAR: CSSProperties = {
  display: "inline-flex",
  gap: "var(--space-1)",
  padding: 2,
  borderRadius: "var(--radius-md)",
  backgroundColor: "var(--color-bg-subtle)",
};

export function tabButton(active: boolean): CSSProperties {
  return {
    height: 30,
    padding: "0 var(--space-3)",
    border: "none",
    borderRadius: "var(--radius-md)",
    background: active ? "var(--color-bg-surface)" : "none",
    color: active
      ? "var(--color-text-primary)"
      : "var(--color-text-secondary)",
    fontFamily: "inherit",
    fontSize: "var(--font-size-caption)",
    fontWeight: active ? "var(--font-weight-medium)" : "var(--font-weight-regular)",
    cursor: "pointer",
  };
}

/** 미리보기 영역. 입력칸과 같은 자리를 차지해 전환할 때 화면이 튀지 않는다 */
export const PREVIEW_PANE: CSSProperties = {
  minHeight: 120,
  padding: "var(--space-3)",
  borderRadius: "var(--radius-md)",
  border: "1px solid var(--color-border-strong)",
  background: "var(--color-bg-canvas)",
};

/**
 * 중립 버튼. 주된 동작(파랑)도 위험한 동작(빨강)도 아닌 이동·보조용이다.
 *
 * 링크에도 쓴다 — `<a>` 가 버튼처럼 보여야 하는 자리가 있다(콘텐츠 편집으로 가는 링크).
 */
export const SECONDARY_BUTTON: CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  height: 32,
  padding: "0 var(--space-3)",
  borderRadius: "var(--radius-md)",
  border: "1px solid var(--color-border-strong)",
  background: "transparent",
  color: "var(--color-text-primary)",
  fontSize: "var(--font-size-body-sm)",
  fontWeight: "var(--font-weight-medium)",
  textDecoration: "none",
  whiteSpace: "nowrap",
  cursor: "pointer",
};
