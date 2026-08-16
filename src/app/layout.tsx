import type { Metadata } from "next";

import { RouteShell } from "@/presentation/components/RouteShell";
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
 */
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="h-full">
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body>
        <RouteShell>{children}</RouteShell>
      </body>
    </html>
  );
}
