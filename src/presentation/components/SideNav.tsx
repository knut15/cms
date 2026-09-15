import clsx from "clsx";
import Link from "next/link";

import { Skeleton } from "@/presentation/components/Skeleton";
import type {
  CssVarStyle,
  NavAppItem,
  NavItem,
} from "@/presentation/components/types";

export interface SideNavProps {
  /** 상단 고정 메뉴. 순서 = 개요/콘텐츠/사용자/활동/설정 */
  items: NavItem[];
  /** "앱" 그룹 항목. 비어 있으면 그룹 자체를 렌더하지 않는다 */
  apps?: NavAppItem[];
  /** true 면 아이콘 전용 레일(폭 64). 라벨 숨김 */
  collapsed?: boolean;
  /** 현재 경로. 서버에서 넘기거나 `usePathname()` 결과 */
  currentPath: string;
  /**
   * 앱 그룹의 states 표 상태. props 표에는 없지만
   * `apps` 기본값이 `[]` 라 loading/error 를 값으로 구분할 수 없다.
   */
  appsState?: "loading" | "error";
  className?: string;
}

/** `/` 는 완전 일치, 나머지는 prefix 일치 */
function isCurrent(currentPath: string, href: string): boolean {
  if (href === "/") return currentPath === "/";
  return currentPath === href || currentPath.startsWith(`${href}/`);
}

/**
 * 좌측 네비게이션. **현재 경로를 시각적으로 표시한다** (AC-010).
 *
 * 현재 항목은 색만으로 표시하지 않는다 — 좌측 인디케이터 바 + 글자 굵기 +
 * `aria-current="page"` 세 채널을 같이 쓴다.
 *
 * 훅을 쓰지 않으므로 자체적으로는 서버 컴포넌트다. 실제로는 AppShell(클라이언트)이
 * import 하므로 클라이언트 번들에 함께 들어간다 — `"use client"` 를 여기에 적지 않는 이유는
 * 이 컴포넌트가 서버에서 렌더될 여지를 남겨두기 위해서다(currentPath 를 prop 으로 받는다).
 *
 * 네비 항목은 비활성화하지 않는다. 갈 수 없는 화면은 렌더하지 않는다.
 */
export function SideNav({
  items,
  apps = [],
  collapsed = false,
  currentPath,
  appsState,
  className,
}: SideNavProps) {
  return (
    <nav
      className={clsx("ui-nav", className)}
      aria-label="주요 메뉴"
      data-collapsed={collapsed ? "true" : "false"}
    >
      <ul className="ui-nav__list">
        {items.map((item) => {
          const current = isCurrent(currentPath, item.href);
          return (
            <li key={item.id}>
              <Link
                className="ui-nav__item"
                href={item.href}
                aria-current={current ? "page" : undefined}
                /* 라벨이 보이는 상태에서는 aria-label 을 중복 지정하지 않는다 */
                aria-label={collapsed ? item.label : undefined}
                title={collapsed ? item.label : undefined}
              >
                {current ? <span className="ui-nav__indicator" aria-hidden="true" /> : null}
                <span className="ui-nav__icon">{item.icon}</span>
                <span className="ui-nav__label">{item.label}</span>
              </Link>

              {/* 하위 항목은 아이콘 레일에서 렌더하지 않는다 — 라벨로만 구별되는 항목이라
                  라벨이 숨겨지면 서로 같은 칸이 된다 */}
              {!collapsed && item.children !== undefined && item.children.length > 0 ? (
                <ul className="ui-nav__sublist">
                  {item.children.map((child) => {
                    const childCurrent = isCurrent(currentPath, child.href);
                    return (
                      <li key={child.id}>
                        <Link
                          className="ui-nav__item ui-nav__item--sub"
                          href={child.href}
                          aria-current={childCurrent ? "page" : undefined}
                        >
                          {childCurrent ? (
                            <span className="ui-nav__indicator" aria-hidden="true" />
                          ) : null}
                          <span className="ui-nav__label">{child.label}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              ) : null}
            </li>
          );
        })}
      </ul>

      {appsState === "loading" ? (
        /* 상단 고정 메뉴는 정적이므로 항상 즉시 렌더한다. 앱 그룹 자리만 스켈레톤이다 */
        <div className="ui-nav__list" aria-busy="true">
          <Skeleton height={40} />
          <Skeleton height={40} />
        </div>
      ) : null}

      {appsState === "error" ? (
        /* 네비게이션은 항상 동작해야 하므로 실패를 조용히 축소 표시한다. 재시도 버튼을 두지 않는다 */
        <p className="ui-nav__error">앱 목록을 불러오지 못했습니다</p>
      ) : null}

      {appsState === undefined && apps.length > 0 ? (
        <div>
          <p className="ui-nav__group-label">앱</p>
          <ul className="ui-nav__list">
            {apps.map((app) => {
              const href = `/apps/${app.appId}`;
              const current = isCurrent(currentPath, href);
              const dotStyle: CssVarStyle = {
                backgroundColor: `var(${app.seriesToken})`,
              };
              return (
                <li key={app.appId}>
                  <Link
                    className="ui-nav__item"
                    href={href}
                    aria-current={current ? "page" : undefined}
                    aria-label={collapsed ? app.name : undefined}
                    title={collapsed ? app.name : undefined}
                  >
                    {current ? (
                      <span className="ui-nav__indicator" aria-hidden="true" />
                    ) : null}
                    <span className="ui-nav__dot" style={dotStyle} aria-hidden="true" />
                    <span className="ui-nav__label">{app.name}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </nav>
  );
}
