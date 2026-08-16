import type { AppId, IsoDateTime } from "@/domain/shared/identifiers";

export type ContentStatus = "published" | "draft" | "archived";

/** 화면 필터가 제시할 수 있는 상태의 전부 */
export const CONTENT_STATUSES: readonly ContentStatus[] = [
  "published",
  "draft",
  "archived",
];

const CONTENT_STATUS_SET: ReadonlySet<string> = new Set<string>(
  CONTENT_STATUSES,
);

/**
 * 바깥에서 들어온 문자열(URL 검색 파라미터 등)이 유효한 상태인지 판정한다.
 * 타입 단언 대신 이 가드를 쓴다 — 틀렸을 때 런타임에 조용히 넘어가지 않는다.
 */
export function isContentStatus(value: string): value is ContentStatus {
  return CONTENT_STATUS_SET.has(value);
}

export interface ContentItem {
  readonly id: string;
  readonly appId: AppId;
  readonly title: string;
  /** 관리 항목 미정. 자유 문자열 */
  readonly type: string;
  readonly status: ContentStatus;
  readonly updatedAt: IsoDateTime;
  readonly author: string | null;
}
