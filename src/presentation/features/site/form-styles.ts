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

/**
 * 버튼 크기는 **두 값 중 하나다.** 각 버튼이 자기 높이를 따로 적으면 나란히 놓았을 때
 * 하나만 작아지는 일이 생긴다 — 실제로 창 바닥의 닫기(32)와 저장(40)이 어긋났다.
 *
 * `md` 는 목록 줄에 여럿이 늘어서는 자리, `lg` 는 폼의 제출 줄이다.
 */
const SIZE_MD: CSSProperties = { height: 32, padding: "0 var(--space-3)" };
const SIZE_LG: CSSProperties = { height: 40, padding: "0 var(--space-4)" };

export const PRIMARY_BUTTON: CSSProperties = {
  ...SIZE_LG,
  display: "inline-flex",
  alignItems: "center",
  borderRadius: "var(--radius-md)",
  border: "none",
  background: "var(--color-accent-primary)",
  color: "var(--color-text-on-accent)",
  fontSize: "var(--font-size-body-sm)",
  fontWeight: "var(--font-weight-medium)",
  cursor: "pointer",
};

export const DANGER_BUTTON: CSSProperties = {
  ...SIZE_MD,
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
  ...SIZE_MD,
  display: "inline-flex",
  alignItems: "center",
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

/**
 * 큰 중립 버튼. **주 버튼(`PRIMARY_BUTTON`)과 나란히 설 때 쓴다** —
 * 크기가 다르면 한 줄에 선 두 버튼의 아래위가 어긋나 보인다.
 */
export const SECONDARY_BUTTON_LG: CSSProperties = {
  ...SECONDARY_BUTTON,
  ...SIZE_LG,
};

/**
 * 창 안 폼의 저장 줄. **아래에 붙어 따라다닌다**(`sticky`).
 *
 * 폼이 길어 창 안쪽이 스크롤되는데, 버튼이 본문 끝에 있으면 저장하려고 매번 끝까지
 * 내려야 한다. 붙여 두면 어디를 보고 있든 저장이 손에 닿는다.
 *
 * 음수 마진으로 **창 본문의 좌우 여백까지 채운다.** 안 그러면 가로로 짧은 띠가 떠서
 * 아래에 무엇이 더 있는 것처럼 보인다. `bottom` 의 음수도 같은 이유 — 본문 아래
 * 여백만큼 더 내려가 창 바닥에 닿는다.
 *
 * 배경을 주지 않으면 스크롤된 입력칸이 뒤로 비쳐 지나간다.
 */
export const STICKY_ACTIONS: CSSProperties = {
  position: "sticky",
  bottom: "calc(var(--space-6) * -1)",
  zIndex: 1,
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  gap: "var(--space-2)",
  marginInline: "calc(var(--space-6) * -1)",
  marginBlockEnd: "calc(var(--space-6) * -1)",
  padding: "var(--space-4) var(--space-6)",
  borderTop: "1px solid var(--color-divider)",
  background: "var(--color-bg-elevated)",
};
