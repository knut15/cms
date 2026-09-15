import type { Metadata } from "next";

import { describeAuth } from "@/application";
import { createDashboardDeps } from "@/composition";
import { RouteShell } from "@/presentation/components/RouteShell";
import { loadShellNav } from "@/presentation/features/shell/load-shell-nav";
import { THEME_INIT_SCRIPT } from "@/presentation/hooks/theme-storage";

import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "앱 관리 CMS",
    template: "%s · 앱 관리 CMS",
  },
  description:
    "등록된 앱의 지표·콘텐츠·사용자·활동을 한곳에서 확인하는 관리자 대시보드",
};

/**
 * 루트 레이아웃.
 *
 * **이 파일에 `"use client"` 를 붙이지 않는다.** 붙이면 그 아래 전 트리가 클라이언트가 되어
 * 서버에서 끝낼 수 있는 데이터 조회까지 번들로 넘어간다. 인터랙션이 필요한 부분은
 * `RouteShell`(얇은 클라이언트 래퍼)이 맡고, `children`(각 라우트)은 서버 컴포넌트로 남는다.
 *
 * `<head>` 의 인라인 스크립트는 FOUC 방지용이다. 서버는 사용자의 테마 선택을 모르므로
 * 첫 페인트가 OS 설정으로 그려졌다가 하이드레이션 뒤에 뒤집히면서 화면 전체가 깜빡인다.
 * `next/script` 의 `beforeInteractive` 는 "하이드레이션을 막지 않는다" 고만 보장할 뿐
 * 첫 페인트보다 먼저 실행된다는 보장이 없어, 파싱 시점에 동기 실행되는
 * `dangerouslySetInnerHTML` 인라인 스크립트를 썼다.
 *
 * `<html>` 의 `suppressHydrationWarning` 이 그 스크립트의 짝이다.
 * 스크립트가 하이드레이션 **전에** `data-theme` 을 붙이므로 서버가 보낸 HTML 과
 * 클라이언트가 기대하는 속성이 달라진다. 이 속성이 없으면 React 는 그것을
 * 하이드레이션 오류로 보고 가장 가까운 경계부터 클라이언트 렌더로 복구하는데,
 * 그 과정에서 화면이 깜빡이고 **같은 경계 안의 다른 인라인 스크립트 보정까지 사라진다**
 * (스크립트는 React 가 DOM 을 다시 만들 때 재실행되지 않는다).
 * 근거: `node_modules/next/dist/docs/01-app/02-guides/preventing-flash-before-hydration.md`
 *
 * **기본 `data-theme` 을 서버에서 찍지 않는다.** 문서 예시는 `data-theme="light"` 를 박아 두지만,
 * 이 프로젝트의 CSS 는 **속성이 없는 상태 = `prefers-color-scheme` 을 따른다** 로 설계돼 있다.
 * 기본값을 박으면 "시스템" 선택이 영영 라이트로 고정된다.
 */
export default async function RootLayout({ children }: LayoutProps<"/">) {
  // 로그아웃 버튼을 그릴지만 정한다. 세션 자체는 화면 가드와 유스케이스가 본다
  const authEnabled = describeAuth(createDashboardDeps()).mode !== "disabled";
  // 사이드바 구성과 사이트 목록. 실패해도 기본값으로 떨어지고 화면은 뜬다
  const { menuKeys, siteLinks } = await loadShellNav();

  return (
    <html lang="ko" className="h-full" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body>
        <RouteShell
          authEnabled={authEnabled}
          menuKeys={menuKeys}
          siteLinks={siteLinks}
        >
          {children}
        </RouteShell>
      </body>
    </html>
  );
}
