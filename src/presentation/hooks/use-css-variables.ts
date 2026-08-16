"use client";

import { useEffect, useState } from "react";

function readVariables(tokens: readonly string[]): Record<string, string> {
  if (typeof document === "undefined") return {};
  const computed = getComputedStyle(document.documentElement);
  const result: Record<string, string> = {};
  for (const token of tokens) {
    result[token] = computed.getPropertyValue(token).trim();
  }
  return result;
}

/**
 * CSS 변수의 **해석된 실제 값**을 읽는다.
 *
 * 필요한 이유: Chart.js 는 canvas 에 그리므로 `var(--chart-series-1)` 문자열을 이해하지 못한다.
 * `getComputedStyle` 로 실제 색을 뽑아 옵션에 주입해야 한다.
 *
 * 테마가 바뀌면 다시 읽는다. 감시 대상은 두 개다.
 * 1. `<html data-theme>` 속성 변경 — 사용자 토글 (MutationObserver)
 * 2. `prefers-color-scheme` 변경 — OS 설정 (matchMedia)
 *
 * `tokens` 배열의 참조 동일성에 의존하지 않는다. 호출부가 인라인 배열을 넘겨도
 * 무한 루프가 나지 않도록 문자열 키로 비교한다.
 */
export function useCssVariables(tokens: readonly string[]): Record<string, string> {
  const tokenKey = tokens.join("|");
  /*
   * 초기값은 **반드시 빈 객체**다. 렌더 중에 `getComputedStyle` 을 부르면 안 된다.
   *
   * 서버에는 document 가 없어 `{}` 를 돌려주는데 클라이언트 첫 렌더에서 실제 값을 읽으면
   * 두 결과가 달라져 하이드레이션 불일치가 난다. React 가 그 서브트리를 교체하는 순간
   * canvas 가 DOM 에서 떨어진 채로 Chart.js 인스턴스가 만들어지고,
   * `update()` → `bindResponsiveEvents()` → `detached()` → `getMaximumSize()` 에서
   * `canvas.parentNode` 가 null 이라 터진다.
   * 값은 마운트 후 effect 에서만 읽는다. 그때까지 차트는 `ready === false` 로 스켈레톤을 그린다.
   */
  const [values, setValues] = useState<Record<string, string>>({});

  useEffect(() => {
    const list = tokenKey.split("|");
    /*
     * 값이 그대로면 setState 를 하지 않는다.
     *
     * `readVariables` 는 호출할 때마다 **새 객체**를 만든다. 그대로 setState 하면
     * 내용이 같아도 참조가 달라져 리렌더가 일어나고, 차트 옵션 객체가 새로 만들어져
     * react-chartjs-2 가 `chart.update()` 를 부른다. 마운트 직후 이 리렌더가
     * 항상 한 번 발생했고, StrictMode 의 이중 마운트와 겹치면 이미 DOM 에서 떨어져 나간
     * canvas 에 update 가 걸려 Chart.js 가 `getMaximumSize` 에서 터졌다
     * (TypeError: Cannot read properties of null (reading 'ownerDocument')).
     */
    const read = () =>
      setValues((prev) => {
        const next = readVariables(list);
        const same = list.every((token) => prev[token] === next[token]);
        return same ? prev : next;
      });
    read();

    const observer = new MutationObserver(read);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    const mql = window.matchMedia("(prefers-color-scheme: dark)");
    mql.addEventListener("change", read);

    return () => {
      observer.disconnect();
      mql.removeEventListener("change", read);
    };
  }, [tokenKey]);

  return values;
}
