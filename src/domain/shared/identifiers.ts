/**
 * 식별자와 시각 표현의 공용 별칭.
 *
 * `AppId` 를 리터럴 유니온으로 만들지 않는다 — 앱 목록은 데이터에서 오고
 * 화면은 N개를 처리해야 한다 (`.curvez/requirements.md` 의 "등록된 앱").
 */

/** 앱 식별자. 'weather' · 'stamp' 는 데이터일 뿐 타입이 아니다 */
export type AppId = string;

/** 'YYYY-MM-DD' */
export type IsoDate = string;

/** ISO 8601 문자열. DTO 에는 Date 객체가 아니라 이 타입이 들어간다 */
export type IsoDateTime = string;
