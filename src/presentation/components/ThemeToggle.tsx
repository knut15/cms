"use client";

import clsx from "clsx";
import { useRef } from "react";
import type { ComponentType, SVGProps } from "react";

import { IconMonitor, IconMoon, IconSun } from "@/presentation/components/icons";
import type { ThemePreference } from "@/presentation/components/types";
import { useTheme } from "@/presentation/hooks/use-theme";

const ORDER: ThemePreference[] = ["system", "light", "dark"];

const LABELS: Record<ThemePreference, string> = {
  system: "시스템",
  light: "라이트",
  dark: "다크",
};

const ICONS: Record<ThemePreference, ComponentType<SVGProps<SVGSVGElement>>> = {
  system: IconMonitor,
  light: IconSun,
  dark: IconMoon,
};

export interface ThemeToggleProps {
  /** icon=TopBar 용 버튼 1개, segmented=설정 화면용 3분할 */
  variant?: "icon" | "segmented";
  /** 제어 컴포넌트로 쓸 때의 현재 값 */
  value?: ThemePreference;
  /** 없으면 내부 상태로 동작한다 */
  onChange?: (v: "system" | "light" | "dark") => void;
  className?: string;
}

/**
 * 라이트/다크(+시스템) 전환. `<html data-theme>` 를 바꾸고 선택을 localStorage 에 남긴다.
 *
 * 토글 스위치(`role="switch"`)를 쓰지 않는다 — 값이 3개라 이진 스위치로 표현할 수 없다.
 * segmented 는 라디오 그룹이므로 Tab 으로 그룹에 한 번 들어가고 좌우 화살표로 값을 옮긴다.
 *
 * state:disabled — 하이드레이션 전에는 localStorage 를 못 읽어 현재 값을 모른다.
 * 버튼을 **렌더는 하되** `aria-disabled` 로 조작만 막는다. 숨기면 폭이 변해 레이아웃이 점프한다.
 */
export function ThemeToggle({
  variant = "icon",
  value = "system",
  onChange,
  className,
}: ThemeToggleProps) {
  const { theme, setTheme, hydrated } = useTheme();
  const controlled = onChange !== undefined;
  const current = controlled ? value : theme;
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const apply = (next: ThemePreference) => {
    if (!hydrated) return;
    setTheme(next);
    onChange?.(next);
  };

  if (variant === "icon") {
    const Icon = ICONS[current];
    const next = ORDER[(ORDER.indexOf(current) + 1) % ORDER.length];

    return (
      <button
        type="button"
        className={clsx("ui-iconbutton", className)}
        aria-label={`테마 전환 (현재: ${LABELS[current]})`}
        aria-disabled={hydrated ? undefined : "true"}
        onClick={() => apply(next)}
      >
        <Icon width={20} height={20} />
      </button>
    );
  }

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const delta =
      event.key === "ArrowRight" || event.key === "ArrowDown"
        ? 1
        : event.key === "ArrowLeft" || event.key === "ArrowUp"
          ? -1
          : 0;
    if (delta === 0) return;
    event.preventDefault();
    const index = (ORDER.indexOf(current) + delta + ORDER.length) % ORDER.length;
    apply(ORDER[index]);
    itemRefs.current[index]?.focus();
  };

  return (
    <div
      role="radiogroup"
      aria-label="테마"
      className={clsx("ui-segmented", className)}
      onKeyDown={onKeyDown}
    >
      {ORDER.map((option, index) => (
        <button
          key={option}
          type="button"
          role="radio"
          ref={(node) => {
            itemRefs.current[index] = node;
          }}
          className="ui-segmented__item"
          aria-checked={current === option}
          aria-disabled={hydrated ? undefined : "true"}
          tabIndex={current === option ? 0 : -1}
          onClick={() => apply(option)}
        >
          {LABELS[option]}
        </button>
      ))}
    </div>
  );
}
