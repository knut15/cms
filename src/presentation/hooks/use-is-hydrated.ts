"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};
const getSnapshot = () => true;
const getServerSnapshot = () => false;

/**
 * 하이드레이션이 끝났는지.
 *
 * `useState(false)` + `useEffect(() => setState(true))` 로 만들지 않는다 —
 * 효과 본문에서 동기 setState 를 부르면 연쇄 렌더가 생기고 `react-hooks/set-state-in-effect`
 * 가 잡는다. `useSyncExternalStore` 는 서버 스냅샷(false)과 클라이언트 스냅샷(true)을
 * React 가 직접 전환해 주므로 같은 결과를 상태 없이 얻는다.
 */
export function useIsHydrated(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
