"use client";

import { useCallback, useSyncExternalStore } from "react";

/**
 * 미디어 쿼리 구독. 서버 스냅샷은 항상 `false` 다.
 *
 * `useSyncExternalStore` 를 쓰는 이유: `useState` + `useEffect` 조합은 첫 페인트가
 * 반드시 `false` 로 그려졌다가 한 프레임 뒤에 바뀌어 레이아웃이 튄다.
 */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const mql = window.matchMedia(query);
      mql.addEventListener("change", onChange);
      return () => mql.removeEventListener("change", onChange);
    },
    [query],
  );

  const getSnapshot = useCallback(() => window.matchMedia(query).matches, [query]);
  const getServerSnapshot = useCallback(() => false, []);

  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
