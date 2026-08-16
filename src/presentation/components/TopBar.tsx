"use client";

import clsx from "clsx";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";

import { IconClose, IconMenu } from "@/presentation/components/icons";
import { Skeleton } from "@/presentation/components/Skeleton";
import { ThemeToggle } from "@/presentation/components/ThemeToggle";
import type { BreadcrumbItem } from "@/presentation/components/types";

/** AppShell 이 라우트 전환 후 포커스를 옮길 대상 */
export const PAGE_TITLE_ID = "page-title";

export interface TopBarProps {
  /** 페이지 제목. `<h1>` 으로 렌더한다. 문서당 1개 */
  title: string;
  /** 제목 위 한 줄. `href` 없는 마지막 항목은 링크가 아니다 */
  breadcrumb?: BreadcrumbItem[];
  /** 제목 우측 뱃지 슬롯 */
  titleBadge?: ReactNode;
  /** 우측 액션 슬롯. ThemeToggle 왼쪽에 놓인다 */
  actions?: ReactNode;
  /** 햄버거 클릭. <1024 에서만 렌더된다. 없으면 햄버거를 그리지 않는다 */
  onMenuClick?: () => void;
  /** 드로어 열림 여부. 햄버거의 `aria-expanded` 와 라벨을 동기화한다 */
  menuOpen?: boolean;
  /** states 표의 loading(title 미확정). props 표에는 없어 상태 prop 으로 받는다 */
  titleLoading?: boolean;
  className?: string;
}

/**
 * 상단 바. 페이지 제목(h1)·브레드크럼·테마 토글을 담는다.
 *
 * `"use client"` 인 이유: `onMenuClick` 이 함수 prop 이고 state:scrolled 가
 * 스크롤 위치를 구독해야 한다.
 *
 * 포커스를 가로채지 않는다 — 라우트 전환 후 h1 으로 옮기는 것은 AppShell 이 한다.
 * 제목을 링크로 만들지 않는다.
 */
export function TopBar({
  title,
  breadcrumb = [],
  titleBadge,
  actions,
  onMenuClick,
  menuOpen = false,
  titleLoading = false,
  className,
}: TopBarProps) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 0);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      role="banner"
      className={clsx("ui-topbar", className)}
      data-scrolled={scrolled ? "true" : "false"}
    >
      {onMenuClick !== undefined ? (
        <button
          type="button"
          className="ui-iconbutton ui-topbar__menu"
          aria-label={menuOpen ? "메뉴 닫기" : "메뉴 열기"}
          aria-expanded={menuOpen}
          onClick={onMenuClick}
        >
          {menuOpen ? <IconClose width={20} height={20} /> : <IconMenu width={20} height={20} />}
        </button>
      ) : null}

      <div className="ui-topbar__titles">
        {breadcrumb.length > 0 ? (
          <nav className="ui-topbar__breadcrumb" aria-label="현재 위치">
            <ol>
              {breadcrumb.map((crumb, index) => (
                <li key={`${crumb.label}-${index}`}>
                  {crumb.href !== undefined ? (
                    <Link href={crumb.href}>{crumb.label}</Link>
                  ) : (
                    <span>{crumb.label}</span>
                  )}
                </li>
              ))}
            </ol>
          </nav>
        ) : null}

        <div className="ui-topbar__title-row">
          {titleLoading ? (
            <Skeleton width={160} height={24} />
          ) : (
            <h1 id={PAGE_TITLE_ID} className="ui-topbar__title" tabIndex={-1}>
              {title}
            </h1>
          )}
          {titleBadge}
        </div>
      </div>

      <div className="ui-topbar__actions">
        {actions}
        <ThemeToggle />
      </div>
    </header>
  );
}
