import type { AppId, IsoDateTime } from "@/domain/shared/identifiers";

export type ActivityLevel = "info" | "warning" | "error";

export interface ActivityEvent {
  readonly id: string;
  readonly appId: AppId;
  readonly level: ActivityLevel;
  /** 'deploy' · 'stamp.issued' 처럼 자유 문자열. 관리 항목 미정이라 좁히지 않는다 */
  readonly kind: string;
  readonly message: string;
  readonly actor: string | null;
  readonly occurredAt: IsoDateTime;
}
