import { ErrorPanel } from "@/presentation/components/ErrorPanel";

/**
 * 어느 라우트에도 걸리지 않은 주소의 404.
 *
 * `/apps/[appId]` 는 자기 세그먼트에 `not-found.tsx` 를 따로 갖고 있어 이 파일이 아니라
 * 그쪽이 쓰인다 — 앱을 못 찾은 것과 주소 자체가 없는 것은 다른 사실이다.
 */
export default function NotFound() {
  return (
    <ErrorPanel
      variant="notFound"
      title="요청한 화면을 찾을 수 없습니다"
      description="주소를 확인해 주세요."
      secondaryAction={{ label: "개요로 이동", href: "/" }}
    />
  );
}
