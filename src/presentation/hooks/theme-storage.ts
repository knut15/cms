import type { ThemePreference } from "@/presentation/components/types";

/**
 * 테마 선택의 저장 키와 FOUC 방지 스크립트.
 *
 * 이 파일에는 `"use client"` 를 붙이지 않는다 — `layout.tsx`(서버)와
 * `use-theme.ts`(클라이언트)가 **같은 키**를 써야 하므로 양쪽에서 import 할 수 있어야 한다.
 */

export const THEME_STORAGE_KEY = "cms.theme";

export function isThemePreference(value: unknown): value is ThemePreference {
  return value === "system" || value === "light" || value === "dark";
}

/**
 * `<head>` 에 인라인으로 넣어 렌더 전에 실행할 스크립트.
 *
 * 서버는 사용자의 선택을 모르므로 첫 페인트가 OS 설정으로 그려지고, 하이드레이션 뒤에
 * 사용자 선택으로 바뀌면서 화면 전체가 깜빡인다. 이 스크립트가 파싱 시점에
 * `document.documentElement.dataset.theme` 을 세팅해 그 한 프레임을 없앤다.
 *
 * `system` 이면 속성을 지운다 — 그래야 `prefers-color-scheme` 이 결정한다.
 * localStorage 접근이 막힌 환경(프라이빗 모드)에서는 조용히 아무것도 하지 않는다.
 */
export const THEME_INIT_SCRIPT = `(function(){try{var v=localStorage.getItem(${JSON.stringify(
  THEME_STORAGE_KEY,
)});if(v==="light"||v==="dark"){document.documentElement.dataset.theme=v;}else{delete document.documentElement.dataset.theme;}}catch(e){}})();`;
