import type { ActivityEvent } from "@/domain/activity/activity-event";
import type { AppId } from "@/domain/shared/identifiers";

export interface ActivityRepository {
  /** `appIds` 가 빈 배열이면 전체 앱이다. 시간 내림차순으로 최대 `limit` 건 */
  listEvents(query: {
    appIds: readonly AppId[];
    limit: number;
  }): Promise<readonly ActivityEvent[]>;
}
