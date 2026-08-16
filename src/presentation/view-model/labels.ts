import type { ActivityLevel } from "@/domain/activity/activity-event";
import type { AppStatus } from "@/domain/app/app";
import type { ContentStatus } from "@/domain/content/content-item";
import type { UserStatus } from "@/domain/user/user";

/**
 * 도메인 값 → 화면 라벨.
 *
 * 값과 라벨은 다른 것이다. 값은 도메인·DB·URL 검색 파라미터가 공유하는 식별자라 하나여야 하고,
 * 라벨은 화면 언어라 바뀌어도 아무것도 깨지지 않는다.
 * 근거는 `.curvez/decisions.md` 의 D-002·D-003 이다.
 */

export const CONTENT_STATUS_LABEL: Readonly<Record<ContentStatus, string>> = {
  published: "게시됨",
  draft: "초안",
  archived: "보관됨",
};

export const USER_STATUS_LABEL: Readonly<Record<UserStatus, string>> = {
  active: "활성",
  dormant: "휴면",
  blocked: "차단",
};

export const APP_STATUS_LABEL: Readonly<Record<AppStatus, string>> = {
  active: "정상",
  paused: "일시중지",
  error: "오류",
};

export const ACTIVITY_LEVEL_LABEL: Readonly<Record<ActivityLevel, string>> = {
  info: "정보",
  warning: "경고",
  error: "오류",
};

/** `StatusBadge` 의 톤. 도메인 상태를 시각 강조 단계로 옮긴다. */
export type StatusTone = "neutral" | "positive" | "warning" | "danger";

export const CONTENT_STATUS_TONE: Readonly<Record<ContentStatus, StatusTone>> = {
  published: "positive",
  draft: "neutral",
  archived: "neutral",
};

export const USER_STATUS_TONE: Readonly<Record<UserStatus, StatusTone>> = {
  active: "positive",
  dormant: "neutral",
  blocked: "danger",
};

export const APP_STATUS_TONE: Readonly<Record<AppStatus, StatusTone>> = {
  active: "positive",
  paused: "warning",
  error: "danger",
};

export const ACTIVITY_LEVEL_TONE: Readonly<Record<ActivityLevel, StatusTone>> = {
  info: "neutral",
  warning: "warning",
  error: "danger",
};

/**
 * KPI 키 → 화면 라벨.
 *
 * 유스케이스가 이미 `label` 을 담아 내려주므로 기본값은 그쪽을 쓴다.
 * 이 표는 화면이 라벨을 덮어써야 할 때만 쓴다.
 */
export const METRIC_LABEL: Readonly<Record<string, string>> = {
  appCount: "등록 앱",
  activeUsers: "활성 사용자",
  sessions: "세션",
  requests: "요청",
  errorRate: "오류율",
  retention: "리텐션",
};
