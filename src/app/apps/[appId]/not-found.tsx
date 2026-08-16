import { ErrorPanel } from "@/presentation/components/ErrorPanel";

/**
 * 존재하지 않는 `appId` 의 404 화면 (AC-003).
 *
 * `page.tsx` 가 `notFound()` 를 부르면 이 세그먼트가 렌더된다.
 * AppShell 은 `src/app/layout.tsx` 의 `RouteShell` 이 이미 감싸고 있으므로
 * 여기서는 content 안에 들어갈 패널만 그린다 — 사이드바와 헤더는 남는다.
 *
 * 문구·CTA 는 `.curvez/design/screens/app-detail.md` 의 state:error 원문 그대로다.
 * a11y announce 도 스펙대로 `assertive` 다 — 라우트가 바뀌며 시각 사용자에게는
 * 화면이 통째로 달라지지만, 스크린리더 사용자에게는 그 사실이 전달되지 않는다.
 */
export default function AppNotFound() {
  return (
    <>
      <span className="sr-only" role="alert" aria-live="assertive">
        요청한 앱을 찾을 수 없습니다
      </span>
      <ErrorPanel
        variant="notFound"
        title="요청한 앱을 찾을 수 없습니다"
        description="주소의 앱 ID 를 확인해 주세요."
        secondaryAction={{ label: "개요로 이동", href: "/" }}
      />
    </>
  );
}
