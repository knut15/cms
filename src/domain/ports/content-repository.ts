import type { ContentItem, ContentStatus } from "@/domain/content/content-item";
import type { AppId } from "@/domain/shared/identifiers";

export interface ContentRepository {
  /** `appIds` · `statuses` 가 빈 배열이면 각각 "전체" 다 */
  listContent(query: {
    appIds: readonly AppId[];
    statuses: readonly ContentStatus[];
  }): Promise<readonly ContentItem[]>;
}
