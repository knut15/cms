"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo } from "react";

/** 필터의 "전체" 를 나타내는 값. 이 값을 고르면 파라미터를 URL 에서 제거한다. */
export const FILTER_ALL = "all";

export interface UseSearchParamSyncResult {
  /** 현재 값. 파라미터가 없으면 `FILTER_ALL` 로 해석한다. */
  values: Record<string, string>;
  /** 한 필터의 값을 바꾼다. FilterBar 의 `onChange` 에 그대로 넘긴다. */
  setParam: (key: string, value: string) => void;
  /** 모든 필터 파라미터를 URL 에서 제거한다. FilterBar 의 `onReset` 에 넘긴다. */
  reset: () => void;
}

/**
 * 필터 값을 URL 검색 파라미터와 양방향 동기화한다 (AC-005).
 *
 * - `router.replace(..., { scroll: false })` 를 쓴다. push 가 아닌 이유는 필터 조작마다
 *   히스토리가 쌓이면 뒤로가기가 화면을 벗어나지 못하기 때문이다.
 *   `scroll: false` 는 스크롤·포커스를 보존한다 — 값 변경으로 포커스를 잃으면 안 된다.
 * - "전체" 는 파라미터를 **제거한다.** `?app=all` 을 URL 에 남기지 않는다.
 */
export function useSearchParamSync(keys: readonly string[]): UseSearchParamSyncResult {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const keyList = keys.join("|");
  const search = searchParams.toString();

  const values = useMemo(() => {
    const params = new URLSearchParams(search);
    const result: Record<string, string> = {};
    for (const key of keyList.split("|")) {
      result[key] = params.get(key) ?? FILTER_ALL;
    }
    return result;
  }, [keyList, search]);

  const write = useCallback(
    (params: URLSearchParams) => {
      const query = params.toString();
      router.replace(query.length > 0 ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [pathname, router],
  );

  const setParam = useCallback(
    (key: string, value: string) => {
      const params = new URLSearchParams(search);
      if (value === FILTER_ALL || value.length === 0) {
        params.delete(key);
      } else {
        params.set(key, value);
      }
      write(params);
    },
    [search, write],
  );

  const reset = useCallback(() => {
    const params = new URLSearchParams(search);
    for (const key of keyList.split("|")) {
      params.delete(key);
    }
    write(params);
  }, [keyList, search, write]);

  return { values, setParam, reset };
}
