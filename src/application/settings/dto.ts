import type { ManagedApp } from "@/domain/app/app";
import type { DataSourceKind } from "@/domain/ports";
import type { IsoDateTime } from "@/domain/shared";

/** AC-012 — 목 데이터인지 Supabase 인지 화면이 명시한다 */
export interface DataSourceDto {
  readonly kind: DataSourceKind;
  readonly detail: string;
}

/** `/settings` 화면이 받는 전부 */
export interface SettingsDto {
  readonly generatedAt: IsoDateTime;
  readonly dataSource: DataSourceDto;
  readonly apps: readonly ManagedApp[];
}
