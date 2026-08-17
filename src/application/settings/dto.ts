import type { ManagedApp } from "@/domain/app/app";
import type { AuthDescription, DataSourceKind } from "@/domain/ports";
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
  /**
   * 인증 설정 상태. **키도 이메일 주소도 담지 않는다** — 모드·설명·등록 수뿐이다.
   * 관리자 주소 목록을 화면에 뿌리면 그 자체가 표적 목록이 된다.
   */
  readonly auth: AuthDescription;
  readonly apps: readonly ManagedApp[];
}
