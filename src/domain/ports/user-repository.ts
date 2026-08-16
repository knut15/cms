import type { AppId } from "@/domain/shared/identifiers";
import type { ManagedUser, UserStatus } from "@/domain/user/user";

export interface UserRepository {
  /** `appIds` · `statuses` 가 빈 배열이면 각각 "전체" 다 */
  listUsers(query: {
    appIds: readonly AppId[];
    statuses: readonly UserStatus[];
  }): Promise<readonly ManagedUser[]>;
}
