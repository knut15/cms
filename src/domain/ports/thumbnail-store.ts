import type { ThumbnailFile, ThumbnailImage } from "@/domain/site/thumbnail";

/**
 * 항목 썸네일 이미지를 두는 곳.
 *
 * **`SiteRepository` 와 나눠 둔 이유는 없을 수 있기 때문이다.** 글은 어느 모드에서나
 * 읽고 쓰지만 이미지는 사이트의 `public/` 이 손에 잡힐 때만 둘 수 있다 — 파일 모드와
 * GitHub 모드가 그렇고, 목·Supabase 모드에는 둘 데가 없다. 한 포트에 묶으면 그 둘이
 * "지원하지 않습니다" 를 던지는 메서드를 갖게 되고, 화면은 눌러 봐야 안 되는 것을 알게 된다.
 * 나눠 두면 `null` 인지 보는 것만으로 업로드를 내보일지 정할 수 있다.
 *
 * `path` 는 전부 **사이트 기준 절대 경로**다 (`/thumbnails/works/agent-lab.png`).
 * 구현이 그것을 자기 저장 위치로 푼다.
 */
export interface ThumbnailStore {
  /**
   * 이미지를 저장하고 사이트 기준 경로를 돌려준다.
   *
   * **같은 항목의 옛 이미지는 확장자가 달라도 치운다.** png 를 올렸다가 webp 로 바꾸면
   * 파일 이름이 달라져 둘 다 남고, 남은 쪽은 아무도 참조하지 않는 유령이 된다.
   */
  save(
    siteId: string,
    menuSlug: string,
    slug: string,
    image: ThumbnailImage,
  ): Promise<string>;

  /** 없는 것을 지우는 것은 오류가 아니다 — 결과 상태가 같다 */
  delete(siteId: string, path: string): Promise<void>;

  /** 미리보기가 쓴다. 없으면 `null` */
  read(siteId: string, path: string): Promise<ThumbnailFile | null>;
}
