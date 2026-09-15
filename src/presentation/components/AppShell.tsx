"use client";

import clsx from "clsx";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

import { findNavCatalogItem } from "@/presentation/components/nav-catalog";
import { SideNav } from "@/presentation/components/SideNav";
import { PAGE_TITLE_ID, TopBar } from "@/presentation/components/TopBar";
import type { NavAppItem, NavItem } from "@/presentation/components/types";
import { useMediaQuery } from "@/presentation/hooks/use-media-query";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

export interface AppShellProps {
  /** main 영역에 렌더할 화면 내용 */
  children: ReactNode;
  /** TopBar 에 넘길 페이지 제목 */
  title: string;
  /** 뒤로 갈 곳. 있으면 제목 왼쪽에 화살표가 생긴다 */
  backHref?: string;
  /** 뒤로가기 버튼의 접근성 라벨 */
  backLabel?: string;
  /** TopBar 우측에 ThemeToggle 앞으로 끼워 넣을 액션 */
  headerActions?: ReactNode;
  /** main 콘텐츠 최대 폭. activity/settings 는 960 */
  maxWidth?: 960 | 1440;
  /**
   * 사이드바에 그릴 항목의 키와 순서. 설정 화면에서 정하고 레이아웃이 내려보낸다.
   * 카탈로그에 없는 키는 버린다 — 저장된 옛 구성이 사라진 화면을 가리킬 수 있다.
   */
  menuKeys: readonly string[];
  /** "사이트" 항목 아래에 나열할 사이트. 데이터에서 오므로 비어 있을 수 있다 */
  siteLinks?: readonly { slug: string; name: string }[];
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
  menuKeys,
  siteLinks = [],
  title,
  backHref,
  backLabel,
  headerActions,
  maxWidth = 1440,
  apps,
  appsState,
  className,
}: AppShellProps) {
  const pathname = usePathname();

  // 카탈로그(코드) + 순서·표시(설정) + 사이트 목록(데이터)을 여기서 합친다.
  // 셋을 각각 아는 곳이 달라서 합치는 자리도 한 곳이어야 한다
  const navItems: NavItem[] = menuKeys.flatMap((key) => {
    const item = findNavCatalogItem(key);
    if (item === undefined) return [];
    if (key !== "sites") return [item];
    return [
      {
        ...item,
        children: siteLinks.map((site) => ({
          id: site.slug,
          label: site.name,
          href: `/sites/${site.slug}`,
        })),
      },
    ];
  });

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
          items={navItems}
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
          backHref={backHref}
          backLabel={backLabel}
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
