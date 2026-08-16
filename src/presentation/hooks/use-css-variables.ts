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
  const [values, setValues] = useState<Record<string, string>>(() => readVariables(tokens));

  useEffect(() => {
    const list = tokenKey.split("|");
    const read = () => setValues(readVariables(list));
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
