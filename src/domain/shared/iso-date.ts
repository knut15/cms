import type { IsoDate, IsoDateTime } from "@/domain/shared/identifiers";

/**
 * 'YYYY-MM-DD' 문자열 위에서만 도는 날짜 산술.
 *
 * 현재 시각을 읽지 않는다 — 기준 날짜는 언제나 인자로 들어온다.
 * 인자 없는 Date 생성자와 Date.now 는 lint 가 막고, 여기서도 쓰지 않는다.
 * 계산은 전부 **UTC 자정** 기준이다. 로컬 타임존을 섞으면 같은 데이터가
 * 실행 환경에 따라 다른 날짜로 묶여 화면이 흔들린다.
 */

export const MILLIS_PER_DAY = 86_400_000;

/** 'YYYY-MM-DD' 를 UTC 자정 밀리초로. 형식이 어긋나면 NaN */
export function isoDateToUtcMillis(date: IsoDate): number {
  const parts = date.split("-");
  if (parts.length < 3) {
    return Number.NaN;
  }
  const year = Number.parseInt(parts[0], 10);
  const month = Number.parseInt(parts[1], 10);
  const day = Number.parseInt(parts[2], 10);
  if (Number.isNaN(year) || Number.isNaN(month) || Number.isNaN(day)) {
    return Number.NaN;
  }
  return Date.UTC(year, month - 1, day);
}

/** UTC 밀리초를 'YYYY-MM-DD' 로. 인자가 있는 생성자라 lint 대상이 아니다 */
export function utcMillisToIsoDate(millis: number): IsoDate {
  return new Date(millis).toISOString().slice(0, 10);
}

/** 기준 날짜에서 delta 일 만큼 이동한 날짜 */
export function addDays(date: IsoDate, delta: number): IsoDate {
  return utcMillisToIsoDate(isoDateToUtcMillis(date) + delta * MILLIS_PER_DAY);
}

/**
 * 'YYYY-MM-DD' 는 자릿수가 고정이라 사전순 비교가 곧 시간순 비교다.
 * 음수면 a 가 앞선다.
 */
export function compareIsoDate(a: IsoDate, b: IsoDate): number {
  if (a < b) {
    return -1;
  }
  if (a > b) {
    return 1;
  }
  return 0;
}

/** ISO 8601 시각에서 날짜 부분만 떼어낸다 */
export function isoDateFromDateTime(value: IsoDateTime): IsoDate {
  return value.slice(0, 10);
}
