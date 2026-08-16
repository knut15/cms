/**
 * 시각 표시 유틸.
 *
 * 서버와 클라이언트가 **같은 문자열**을 만들어야 하이드레이션이 깨지지 않으므로
 * locale 과 timeZone 을 고정한다. 사용자별 타임존을 따르면 서버 렌더 결과와 어긋난다.
 * 이 프로젝트는 한국어 관리자 대시보드이므로 `ko-KR` / `Asia/Seoul` 로 고정했다.
 */

const TIME_ZONE = "Asia/Seoul";
const LOCALE = "ko-KR";

const absoluteFormatter = new Intl.DateTimeFormat(LOCALE, {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "long",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

const dayFormatter = new Intl.DateTimeFormat(LOCALE, {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "long",
  day: "numeric",
});

const dayKeyFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** "2026년 8월 16일 14:12" — `aria-label` 과 `title` 에 쓰는 절대 시각 */
export function formatAbsolute(iso: string): string {
  return absoluteFormatter.format(new Date(iso));
}

/** "2026-08-16" — 날짜 그룹 키 */
export function dayKey(iso: string): string {
  return dayKeyFormatter.format(new Date(iso));
}

/** "오늘" / "어제" / "2026년 8월 14일" */
export function formatDayLabel(iso: string, now: Date): string {
  const key = dayKey(iso);
  const todayKey = dayKeyFormatter.format(now);
  if (key === todayKey) return "오늘";

  const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  if (key === dayKeyFormatter.format(yesterday)) return "어제";

  return dayFormatter.format(new Date(iso));
}

/** "방금" / "12분 전" / "3시간 전" / "2일 전" / 그보다 오래되면 절대 날짜 */
export function formatRelative(iso: string, now: Date): string {
  const diffMs = now.getTime() - new Date(iso).getTime();
  const minutes = Math.floor(diffMs / 60000);

  if (minutes < 1) return "방금";
  if (minutes < 60) return `${minutes}분 전`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}시간 전`;

  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}일 전`;

  return dayFormatter.format(new Date(iso));
}
