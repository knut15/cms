"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { AppShell } from "@/presentation/components/AppShell";
import { SignOutButton } from "@/presentation/features/auth/SignOutButton";
import type { BreadcrumbItem } from "@/presentation/components/types";
import { PageTransition } from "@/presentation/motion/PageTransition";

interface RouteMeta {
  title: string;
  breadcrumb: BreadcrumbItem[];
  maxWidth: 960 | 1440;
}

/**
 * 경로별 셸 메타. `screens/*.md` 의 layout(제목·max-width)에서 그대로 옮겼다.
 * activity/settings 만 max-width 960 이다.
 */
const ROUTE_META: Record<string, RouteMeta> = {
  "/": { title: "개요", breadcrumb: [], maxWidth: 1440 },
  "/content": { title: "콘텐츠", breadcrumb: [], maxWidth: 1440 },
  "/users": { title: "사용자", breadcrumb: [], maxWidth: 1440 },
  "/activity": { title: "활동", breadcrumb: [], maxWidth: 960 },
  "/settings": { title: "설정", breadcrumb: [], maxWidth: 960 },
};

function resolveMeta(pathname: string): RouteMeta {
  const exact = ROUTE_META[pathname];
  if (exact !== undefined) return exact;

  if (pathname.startsWith("/apps/")) {
    return {
      // 앱 이름은 데이터에서 오므로 셸이 알 수 없다. 화면이 로드되면 라우트가 제목을 갱신한다
      title: "앱 상세",
      breadcrumb: [{ label: "개요", href: "/" }, { label: "앱 상세" }],
      maxWidth: 1440,
    };
  }

  return { title: "앱 관리 CMS", breadcrumb: [], maxWidth: 1440 };
}

/**
 * `layout.tsx` 와 `AppShell` 을 잇는 배선 어댑터.
 *
 * AppShell 은 `title`·`breadcrumb`·`maxWidth` 를 prop 으로 받는데 루트 레이아웃(서버)은
 * 현재 경로를 모른다. 이 얇은 클라이언트 래퍼가 `usePathname()` 으로 그 값을 정해 넘긴다.
 * 셸을 레이아웃에 두면 라우트 전환 때 사이드바·헤더가 재마운트되지 않아
 * PageTransition 이 main 콘텐츠만 전환한다는 스펙을 그대로 만족한다.
 *
 * **route 담당에게:** 셸이 여기 이미 있으므로 `page.tsx` 에서 AppShell 을 다시 감싸지 마라.
 * 중첩되면 `<main>`·`<header role="banner">` 랜드마크가 문서에 두 개씩 생긴다.
 */
/**
 * 관리자 셸 밖에서 그리는 경로.
 *
 * 로그인 화면에 사이드바가 있으면 아직 접근 권한이 없는 사람에게 **화면 구성과
 * 메뉴 이름을 그대로 보여주게 된다.** 그리고 셸의 네비게이션은 전부 보호된 경로라
 * 누르면 다시 로그인으로 튕겨 막다른 길이 된다.
 */
const BARE_PREFIXES = ["/login", "/auth/"] as const;

export interface RouteShellProps {
  children: ReactNode;
  /**
   * 인증이 실제로 동작하는가. 로그아웃 버튼을 그릴지 판정한다.
   *
   * 루트 레이아웃(서버)이 계산해 넘긴다 — 이 컴포넌트는 클라이언트라
   * 설정을 직접 읽을 수 없고, 읽어서도 안 된다.
   */
  authEnabled: boolean;
}

export function RouteShell({ children, authEnabled }: RouteShellProps) {
  const pathname = usePathname();

  if (BARE_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
    return <>{children}</>;
  }

  const meta = resolveMeta(pathname);

  return (
    <AppShell
      title={meta.title}
      breadcrumb={meta.breadcrumb}
      maxWidth={meta.maxWidth}
      headerActions={<SignOutButton visible={authEnabled} />}
    >
      <PageTransition routeKey={pathname}>{children}</PageTransition>
    </AppShell>
  );
}
