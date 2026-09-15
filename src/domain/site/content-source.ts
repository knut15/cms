/**
 * 사이트 글이 지금 **어디에 저장되는가**.
 *
 * 값 세 개가 전부 다른 곳을 가리킨다 — 배포된 CMS 에서 이 표시를 못 보면
 * 글을 썼는데 어디로 갔는지 알 수 없다.
 */
export type ContentSourceKind = "github" | "files" | "none";

export interface ContentSourceInfo {
  readonly kind: ContentSourceKind;
  /**
   * 사람이 읽는 설명. 저장소·브랜치·경로처럼 **확인에 필요한 것만** 담는다.
   * **토큰을 넣지 않는다** — 이 문구는 화면에 그대로 나가고 캡처로 새어 나갈 수 있다.
   */
  readonly detail: string;
}
