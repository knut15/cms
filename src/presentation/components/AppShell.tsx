"use client";

import clsx from "clsx";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

import {
  IconActivity,
  IconContent,
  IconOverview,
  IconSettings,
  IconUsers,
} from "@/presentation/components/icons";
import { SideNav } from "@/presentation/components/SideNav";
import { PAGE_TITLE_ID, TopBar } from "@/presentation/components/TopBar";
import type {
  BreadcrumbItem,
  NavAppItem,
  NavItem,
} from "@/presentation/components/types";
import { useMediaQuery } from "@/presentation/hooks/use-media-query";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** 상단 고정 메뉴. 순서는 SideNav 스펙이 고정한다 */
const NAV_ITEMS: NavItem[] = [
  { id: "overview", label: "개요", href: "/", icon: <IconOverview /> },
  { id: "content", label: "콘텐츠", href: "/content", icon: <IconContent /> },
  { id: "users", label: "사용자", href: "/users", icon: <IconUsers /> },
  { id: "activity", label: "활동", href: "/activity", icon: <IconActivity /> },
  { id: "settings", label: "설정", href: "/settings", icon: <IconSettings /> },
];

export interface AppShellProps {
  /** main 영역에 렌더할 화면 내용 */
  children: ReactNode;
  /** TopBar 에 넘길 페이지 제목 */
  title: string;
  /** TopBar 상단 경로. 비어 있으면 렌더하지 않는다 */
  breadcrumb?: BreadcrumbItem[];
  /** TopBar 우측에 ThemeToggle 앞으로 끼워 넣을 액션 */
  headerActions?: ReactNode;
  /** main 콘텐츠 최대 폭. activity/settings 는 960 */
  maxWidth?: 960 | 1440;
  /** SideNav "앱" 그룹에 나열할 항목 */
  apps?: NavAppItem[];
  /** SideNav 앱 그룹의 로딩·에러 상태 */
  appsState?: "loading" | "error";
  className?: string;
}

/**
 * 사이드바 + 헤더 + 콘텐츠 3영역 레이아웃. 모든 화면이 이 안에 들어간다.
 *
 * 셸 자체는 로딩·에러·비활성 상태를 갖지 않는다 — 그것들은 children 영역이 갖는다.
 * 셸은 어떤 상태에서도 유지된다 (AC-008).
 *
 * 반응형(AC-013): >=1280 사이드바 240 고정 / 1024~1279 아이콘 레일 64 /
 * <1024 드로어(햄버거 + 스크림 + 포커스 트랩). 드로어가 닫혀 있어도 **DOM 에서 제거하지 않고**
 * `inert` 로 비활성화한다 — 그래야 슬라이드 인이 가능하고 보조기기 트리에서도 사라진다.
 */
export function AppShell({
  children,
  title,
  breadcrumb = [],
  headerActions,
  maxWidth = 1440,
  apps,
  appsState,
  className,
}: AppShellProps) {
  const pathname = usePathname();
  const isDrawer = useMediaQuery("(max-width: 1023px)");
  const isRail = useMediaQuery("(min-width: 1024px) and (max-width: 1279px)");
  const [open, setOpen] = useState(false);
  const sidebarRef = useRef<HTMLDivElement | null>(null);
  const firstRender = useRef(true);

  const closeDrawer = useCallback(() => {
    setOpen(false);
    document.querySelector<HTMLElement>(".ui-topbar__menu")?.focus();
  }, []);

  // 라우트가 바뀌면 드로어를 닫고 포커스를 새 화면의 h1 으로 옮긴다.
  // 애니메이션 완료를 기다리지 않는다 — 기다리면 키보드 사용자가 320ms 를 잃는다.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    setOpen(false);
    document.getElementById(PAGE_TITLE_ID)?.focus();
  }, [pathname]);

  // 드로어 열림: 포커스를 사이드바 안에 가두고 body 스크롤을 잠근다
  useEffect(() => {
    if (!isDrawer || !open) return;
    const node = sidebarRef.current;
    if (node === null) return;

    const list = () => Array.from(node.querySelectorAll<HTMLElement>(FOCUSABLE));
    list()[0]?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeDrawer();
        return;
      }
      if (event.key !== "Tab") return;
      const focusables = list();
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [isDrawer, open, closeDrawer]);

  return (
    <div className={clsx("ui-shell", className)} data-drawer={open ? "open" : "closed"}>
      <a className="ui-shell__skip" href="#main">
        본문으로 건너뛰기
      </a>

      <div className="ui-shell__sidebar" ref={sidebarRef} inert={isDrawer && !open}>
        <SideNav
          items={NAV_ITEMS}
          apps={apps}
          appsState={appsState}
          collapsed={isRail}
          currentPath={pathname}
        />
      </div>

      {isDrawer && open ? (
        <button
          type="button"
          className="ui-shell__scrim"
          aria-label="메뉴 닫기"
          onClick={closeDrawer}
        />
      ) : null}

      <div className="ui-shell__main">
        <TopBar
          title={title}
          breadcrumb={breadcrumb}
          actions={headerActions}
          onMenuClick={isDrawer ? () => setOpen((value) => !value) : undefined}
          menuOpen={open}
        />
        <main id="main" className="ui-shell__content" data-max-width={maxWidth}>
          {children}
        </main>
      </div>
    </div>
  );
}
