import type { Clock } from "@/application/ports";
import type { IsoDate, IsoDateTime } from "@/domain/shared";

/**
 * 주입받은 `Clock` 을 DTO 에 담을 수 있는 문자열로 바꾼다.
 *
 * **DTO 에는 `Date` 객체를 넣지 않는다** — 클라이언트 컴포넌트로 내려가는 값은
 * 직렬화 가능해야 한다. 기준은 언제나 UTC 다. 로컬 타임존을 쓰면 서버와 브라우저의
 * "오늘" 이 갈려 같은 데이터가 다른 날짜로 묶인다.
 */

export function nowIsoDateTime(clock: Clock): IsoDateTime {
  return clock.now().toISOString();
}

export function nowIsoDate(clock: Clock): IsoDate {
  return clock.now().toISOString().slice(0, 10);
}
