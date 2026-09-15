import { getThumbnail } from "@/application";
import { createDashboardDeps } from "@/composition";

/**
 * 편집 화면의 썸네일 미리보기.
 *
 * **CMS 가 이미지를 직접 내보낸다.** 이미지는 사이트의 `public/` 에 있지만 그것이
 * 주소로 열리는 것은 사이트가 배포된 뒤의 일이고, 편집 중인 사람은 방금 올린 그림을
 * 지금 봐야 한다.
 *
 * 경로는 `?path=/thumbnails/<메뉴>/<주소>.<확장자>` 로 받고, 그 모양이 맞는지는
 * 도메인이 판정한다 (`isThumbnailPath`). 관리자 확인은 유스케이스가 한다.
 */
export async function GET(
  request: Request,
  context: { params: Promise<{ site: string }> },
): Promise<Response> {
  const { site } = await context.params;
  const path = new URL(request.url).searchParams.get("path");
  if (path === null) {
    return new Response("path 가 필요합니다", { status: 400 });
  }

  const file = await getThumbnail(createDashboardDeps(), {
    siteSlug: site,
    path,
  });
  if (file === null) {
    return new Response("찾을 수 없습니다", { status: 404 });
  }

  return new Response(new Uint8Array(file.bytes), {
    headers: {
      "Content-Type": file.contentType,
      // 관리 화면은 방금 바꾼 그림을 봐야 한다. 같은 주소에 다른 바이트가 온다
      "Cache-Control": "no-store",
    },
  });
}
