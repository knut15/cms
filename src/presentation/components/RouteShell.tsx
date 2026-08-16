"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { AppShell } from "@/presentation/components/AppShell";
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
export function RouteShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const meta = resolveMeta(pathname);

  return (
    <AppShell title={meta.title} breadcrumb={meta.breadcrumb} maxWidth={meta.maxWidth}>
      <PageTransition routeKey={pathname}>{children}</PageTransition>
    </AppShell>
  );
}
