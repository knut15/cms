import type { ManagedApp } from "@/domain/app/app";
import type { AppId } from "@/domain/shared/identifiers";

/** 앱 등록 정보 조회. 구현은 infrastructure 가 한다 */
export interface AppRepository {
  listApps(): Promise<readonly ManagedApp[]>;
  /** 없으면 null. 예외를 던지지 않는다 — 404 판정은 라우트가 한다 (AC-003) */
  findApp(id: AppId): Promise<ManagedApp | null>;
}
