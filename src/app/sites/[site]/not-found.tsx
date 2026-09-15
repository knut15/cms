import { ErrorPanel } from "@/presentation/components/ErrorPanel";

/** 없는 사이트·메뉴 주소로 들어왔을 때. 화면의 `notFound()` 가 여기로 보낸다 */
export default function SiteNotFound() {
  return (
    <ErrorPanel
      variant="notFound"
      title="사이트 또는 메뉴를 찾을 수 없습니다"
      description="삭제되었거나 주소가 잘못되었습니다."
      secondaryAction={{ label: "사이트 목록으로", href: "/sites" }}
    />
  );
}
