"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { AppShell } from "@/presentation/components/AppShell";
import { SignOutButton } from "@/presentation/features/auth/SignOutButton";
import { NoticeProvider } from "@/presentation/features/notice/notice";
import { PageTransition } from "@/presentation/motion/PageTransition";

interface RouteMeta {
  title: string;
  /** 뒤로 갈 곳. 최상위 화면에는 없다 */
  backHref?: string;
  backLabel?: string;
  maxWidth: 960 | 1440;
}

/**
 * 경로별 셸 메타. `screens/*.md` 의 layout(제목·max-width)에서 그대로 옮겼다.
 * activity/settings 만 max-width 960 이다.
 */
const ROUTE_META: Record<string, RouteMeta> = {
  "/": { title: "개요", maxWidth: 1440 },
  "/content": { title: "콘텐츠", maxWidth: 1440 },
  "/sites": { title: "사이트", maxWidth: 1440 },
  "/users": { title: "사용자", maxWidth: 1440 },
  "/activity": { title: "활동", maxWidth: 960 },
  "/settings": { title: "설정", maxWidth: 960 },
};

function resolveMeta(
  pathname: string,
  siteLinks: readonly { slug: string; name: string }[],
): RouteMeta {
  const exact = ROUTE_META[pathname];
  if (exact !== undefined) return exact;

  if (pathname.startsWith("/sites/")) {
    // 사이트·메뉴 이름은 데이터에서 오므로 셸이 알 수 없다. 슬러그를 그대로 쓴다
    const [siteSlug, menuSlug] = pathname
      .slice("/sites/".length)
      .split("/")
      .map((part) => decodeURIComponent(part));

    /*
     * 사이트 **이름**으로 제목을 만든다. 슬러그(`handwork`)는 주소이지 이름이 아니다.
     * 레이아웃이 이미 사이드바용으로 사이트 목록을 읽어 두었으므로 여기서 다시 조회하지 않는다.
     */
    const siteName =
      siteLinks.find((site) => site.slug === siteSlug)?.name ?? siteSlug;

    return menuSlug === undefined
      ? {
          title: `${siteName} 관리`,
          backHref: "/sites",
          backLabel: "사이트 목록으로",
          maxWidth: 1440,
        }
      : {
          title: `${siteName} · ${menuSlug}`,
          backHref: `/sites/${siteSlug}`,
          backLabel: `${siteName} 메뉴로`,
          maxWidth: 1440,
        };
  }

  if (pathname.startsWith("/apps/")) {
    return {
      // 앱 이름은 데이터에서 오므로 셸이 알 수 없다. 화면이 로드되면 라우트가 제목을 갱신한다
      title: "앱 상세",
      backHref: "/",
      backLabel: "개요로",
      maxWidth: 1440,
    };
  }

  return { title: "앱 관리 CMS", maxWidth: 1440 };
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
const BARE_PREFIXES = ["/login"] as const;

export interface RouteShellProps {
  children: ReactNode;
  /** 사이드바에 그릴 항목의 키와 순서. 서버(레이아웃)가 설정에서 읽어 넘긴다 */
  menuKeys: readonly string[];
  /** "사이트" 항목의 하위 목록. 조회에 실패하면 빈 배열이고 사이드바는 그대로 동작한다 */
  siteLinks?: readonly { slug: string; name: string }[];
  /**
   * 인증이 실제로 동작하는가. 로그아웃 버튼을 그릴지 판정한다.
   *
   * 루트 레이아웃(서버)이 계산해 넘긴다 — 이 컴포넌트는 클라이언트라
   * 설정을 직접 읽을 수 없고, 읽어서도 안 된다.
   */
  authEnabled: boolean;
}

export function RouteShell({
  children,
  menuKeys,
  siteLinks,
  authEnabled,
}: RouteShellProps) {
  const pathname = usePathname();

  if (BARE_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
    return <>{children}</>;
  }

  const meta = resolveMeta(pathname, siteLinks ?? []);

  /*
   * 완료 알림 창을 **셸 바깥이 아니라 여기** 둔다. 쓰기 폼은 사이트 관리와 설정 양쪽에
   * 흩어져 있고, 그 전부가 이 래퍼 아래에 있다.
   */
  return (
    <NoticeProvider>
      <AppShell
        menuKeys={menuKeys}
        siteLinks={siteLinks}
        title={meta.title}
        backHref={meta.backHref}
        backLabel={meta.backLabel}
        maxWidth={meta.maxWidth}
        headerActions={<SignOutButton visible={authEnabled} />}
      >
        <PageTransition routeKey={pathname}>{children}</PageTransition>
      </AppShell>
    </NoticeProvider>
  );
}
