import type { AppId, IsoDateTime } from "@/domain/shared/identifiers";

export type AppStatus = "active" | "paused" | "error";

/** 관리 대상 앱. 필드는 화면을 그리는 데 필요한 최소치다 (관리 항목 미확정) */
export interface ManagedApp {
  readonly id: AppId;
  readonly name: string;
  readonly slug: string;
  readonly status: AppStatus;
  readonly description: string;
  readonly registeredAt: IsoDateTime;
}
