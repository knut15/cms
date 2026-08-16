"use client";

import { useCallback, useSyncExternalStore } from "react";

import type { ThemePreference } from "@/presentation/components/types";
import {
  THEME_STORAGE_KEY,
  isThemePreference,
} from "@/presentation/hooks/theme-storage";
import { useIsHydrated } from "@/presentation/hooks/use-is-hydrated";

/**
 * 테마 선택은 `<html data-theme>` 와 localStorage 라는 **외부 상태**다.
 * React state 로 복제하지 않고 작은 외부 스토어로 두고 `useSyncExternalStore` 로 구독한다 —
 * 그래야 효과 안에서 동기 setState 를 부르지 않고도 하이드레이션 후 실제 값으로 넘어간다.
 */
let listeners: (() => void)[] = [];
let cached: ThemePreference = "system";
let initialized = false;

function readStored(): ThemePreference {
  try {
    const value = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (isThemePreference(value)) return value;
  } catch {
    /* 프라이빗 모드 등. 세션 한정으로 동작하고 사용자에게 알리지 않는다 */
  }
  return "system";
}

function subscribe(onChange: () => void): () => void {
  listeners = [...listeners, onChange];
  return () => {
    listeners = listeners.filter((listener) => listener !== onChange);
  };
}

function getSnapshot(): ThemePreference {
  if (!initialized) {
    cached = readStored();
    initialized = true;
  }
  return cached;
}

/** 서버는 사용자의 선택을 모른다. 항상 `system` 으로 그리고 깜빡임은 인라인 스크립트가 막는다 */
function getServerSnapshot(): ThemePreference {
  return "system";
}

function applyTheme(value: ThemePreference): void {
  if (value === "system") {
    // 속성을 지워야 prefers-color-scheme 이 결정한다
    delete document.documentElement.dataset.theme;
    return;
  }
  document.documentElement.dataset.theme = value;
}

export interface UseThemeResult {
  /** 현재 선택값. 하이드레이션 전에는 `system` 이다 */
  theme: ThemePreference;
  /** 선택을 바꾸고 `<html data-theme>` 와 localStorage 에 반영한다 */
  setTheme: (value: ThemePreference) => void;
  /** 하이드레이션이 끝나 실제 선택값을 읽었는지. false 면 조작을 무시한다 */
  hydrated: boolean;
}

export function useTheme(): UseThemeResult {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const hydrated = useIsHydrated();

  const setTheme = useCallback((value: ThemePreference) => {
    cached = value;
    initialized = true;
    applyTheme(value);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, value);
    } catch {
      /* 저장 실패는 조용히 넘긴다. 테마는 실패해도 화면이 읽힌다 */
    }
    for (const listener of listeners) listener();
  }, []);

  return { theme, setTheme, hydrated };
}
