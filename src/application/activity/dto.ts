import type { ListDtoBase } from "@/application/dto";
import type { ActivityEvent } from "@/domain/activity/activity-event";
import type { ManagedApp } from "@/domain/app/app";
import type { AppId } from "@/domain/shared";

/** `/activity` 화면이 받는 전부 */
export interface ActivityFeedDto extends ListDtoBase {
  /** 시간 내림차순. 최대 `limit` 건 */
  readonly items: readonly ActivityEvent[];
  /** 필터 드롭다운이 앱 목록을 다시 조회하지 않도록 같이 담는다 */
  readonly apps: readonly ManagedApp[];
  readonly appliedAppIds: readonly AppId[];
  readonly limit: number;
  /** true 면 화면 하단에 "최근 N건만 표시합니다" 를 남긴다 */
  readonly truncated: boolean;
}
