import type { ListFilter } from "@/application";

/**
 * URL 검색 파라미터 ↔ 목록 필터.
 *
 * 규약은 `.curvez/decisions.md` 의 D-004 가 정본이다.
 *
 * - 파라미터 이름은 `app`, `status`
 * - 다중 선택은 쉼표 구분 (`?app=weather,stamp&status=published,draft`)
 * - 없거나 비면 **전체** (계약의 "빈 배열 = 전체" 와 일치)
 * - 계약에 없는 값은 **무시하고 전체로 떨어뜨린다.** 예외를 던지지 않는다 —
 *   관리자가 URL 을 손으로 고칠 수 있고, 오타 하나로 화면이 죽으면 안 된다
 */

/** `page.tsx` 의 `searchParams` 를 await 한 결과의 형태. */
export type RawSearchParams = Record<string, string | string[] | undefined>;

export const FILTER_PARAM_APP = "app";
export const FILTER_PARAM_STATUS = "status";

/** 파라미터 하나를 쉼표 구분 목록으로 읽는다. 배열로 와도(같은 키 반복) 받아들인다. */
function readList(raw: string | string[] | undefined): readonly string[] {
  if (raw === undefined) return [];
  const joined = Array.isArray(raw) ? raw.join(",") : raw;
  return joined
    .split(",")
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
}

/**
 * 검색 파라미터에서 목록 필터를 만든다.
 *
 * `allowedStatuses` 에 없는 상태는 버린다. 전부 버려지면 빈 배열 = 전체가 되어
 * 화면이 죽는 대신 필터 없는 목록을 보여준다.
 */
export function parseListFilter(
  params: RawSearchParams,
  allowedStatuses: readonly string[],
): ListFilter {
  const appIds = readList(params[FILTER_PARAM_APP]);
  const statuses = readList(params[FILTER_PARAM_STATUS]).filter((value) =>
    allowedStatuses.includes(value),
  );
  return { appIds, statuses };
}

/** `appIds` 만 쓰는 화면(활동 피드)용. */
export function parseAppFilter(params: RawSearchParams): { appIds: readonly string[] } {
  return { appIds: readList(params[FILTER_PARAM_APP]) };
}

/**
 * 필터를 URL 쿼리 문자열로 되돌린다. 빈 값은 파라미터 자체를 빼서
 * "전체" 일 때 주소가 깨끗하게 남게 한다.
 */
export function toSearchQuery(filter: {
  appIds: readonly string[];
  statuses?: readonly string[];
}): string {
  const search = new URLSearchParams();
  if (filter.appIds.length > 0) search.set(FILTER_PARAM_APP, filter.appIds.join(","));
  if (filter.statuses && filter.statuses.length > 0) {
    search.set(FILTER_PARAM_STATUS, filter.statuses.join(","));
  }
  const query = search.toString();
  return query.length > 0 ? `?${query}` : "";
}
