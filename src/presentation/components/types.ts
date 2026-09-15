import type { CSSProperties, ReactNode } from "react";

/**
 * presentation 내부의 공용 표시 타입.
 *
 * 도메인·애플리케이션 타입을 여기서 참조하지 않는다. UI 킷은 **표시값만** 받는 표현 계층이고,
 * 도메인 타입 → 표시값 변환은 `src/presentation/view-model/` 의 몫이다.
 * 라우트·피처 담당이 이 타입에 맞춰 값을 만들어 넘긴다.
 */

/** CSS 커스텀 프로퍼티를 담을 수 있는 인라인 스타일. 단언(`as`) 없이 쓰기 위한 타입이다. */
export type CssVarStyle = CSSProperties & {
  [key: `--${string}`]: string | number;
};

/** TopBar·AppShell 의 브레드크럼 한 칸. `href` 가 없으면 링크가 아니다. */
export interface BreadcrumbItem {
  label: string;
  href?: string;
}

/** SideNav 항목의 하위 한 칸. 아이콘 없이 들여쓰기로만 구분한다. */
export interface NavSubItem {
  id: string;
  label: string;
  href: string;
}

/** SideNav 상단 고정 메뉴 항목. */
export interface NavItem {
  id: string;
  label: string;
  href: string;
  icon: ReactNode;
  /**
   * 하위 항목. 데이터에서 오므로 비어 있을 수 있다.
   * 아이콘 레일(collapsed)에서는 렌더하지 않는다 — 들여쓰기로만 구분하는 항목이라
   * 라벨이 사라지면 서로 구별할 수 없다.
   */
  children?: NavSubItem[];
}

/** SideNav "앱" 그룹 항목. `seriesToken` 은 `--chart-series-N` 토큰 이름이다. */
export interface NavAppItem {
  appId: string;
  name: string;
  seriesToken: string;
}

/** 테마 선택값. `system` 은 `prefers-color-scheme` 에 맡긴다. */
export type ThemePreference = "system" | "light" | "dark";

/** 선 그래프 계열. `data` 는 결측을 `null` 로 둔다(보간하지 않는다). */
export interface LineSeries {
  id: string;
  name: string;
  data: (number | null)[];
  colorToken: string;
}

/** 막대 그래프 계열. */
export interface BarSeries {
  id: string;
  name: string;
  data: number[];
  colorToken: string;
}

/** 도넛 조각. 최대 6개이며 7개 이상이면 호출부가 상위 5개 + "기타" 로 접는다. */
export interface DoughnutSlice {
  id: string;
  name: string;
  value: number;
  colorToken: string;
}

/** DataTable 열 정의. */
export interface TableColumn {
  key: string;
  header: string;
  align?: "left" | "right";
  width?: string;
  numeric?: boolean;
}

/** DataTable 행. 셀 내용은 이미 렌더된 노드다. */
export type TableRow = Record<string, ReactNode>;

/** FilterBar 필터 정의. `key` 가 곧 검색 파라미터 이름이다. */
export interface FilterDefinition {
  key: string;
  label: string;
  options: { value: string; label: string }[];
}

/** ActivityFeed 항목. `at` 은 ISO 문자열이며 정렬은 호출부 책임이다. */
export interface ActivityItem {
  id: string;
  appId: string;
  appName: string;
  appColorToken: string;
  kind: string;
  message: string;
  at: string;
}

/** EmptyState / ErrorPanel 의 다음 행동. */
export interface EmptyStateAction {
  label: string;
  href?: string;
  onClick?: () => void;
}

/** StatusBadge variant. 매핑표의 정본은 `.curvez/design/components/StatusBadge.md` 다. */
export type StatusVariant =
  | "active"
  | "paused"
  | "error"
  | "draft"
  | "blocked"
  | "inactive"
  | "success"
  | "warning";
