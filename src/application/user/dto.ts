import type { ListDtoBase } from "@/application/dto";
import type { ManagedApp } from "@/domain/app/app";
import type { AppId } from "@/domain/shared";
import type { ManagedUser, UserStatus } from "@/domain/user/user";

/** `/users` 화면이 받는 전부 (AC-005, AC-006) */
export interface UserListDto extends ListDtoBase {
  readonly items: readonly ManagedUser[];
  /** 필터 드롭다운이 앱 목록을 다시 조회하지 않도록 같이 담는다 */
  readonly apps: readonly ManagedApp[];
  readonly appliedAppIds: readonly AppId[];
  /** 유효하지 않은 값이 걸러진 뒤의 상태 목록 */
  readonly appliedStatuses: readonly UserStatus[];
}
