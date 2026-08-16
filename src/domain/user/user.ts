import type { AppId, IsoDateTime } from "@/domain/shared/identifiers";

export type UserStatus = "active" | "dormant" | "blocked";

/** 화면 필터가 제시할 수 있는 상태의 전부 */
export const USER_STATUSES: readonly UserStatus[] = [
  "active",
  "dormant",
  "blocked",
];

const USER_STATUS_SET: ReadonlySet<string> = new Set<string>(USER_STATUSES);

/** 바깥에서 들어온 문자열이 유효한 상태인지 판정한다. 타입 단언을 쓰지 않는다 */
export function isUserStatus(value: string): value is UserStatus {
  return USER_STATUS_SET.has(value);
}

export interface ManagedUser {
  readonly id: string;
  readonly appIds: readonly AppId[];
  readonly displayName: string;
  readonly email: string;
  readonly status: UserStatus;
  readonly joinedAt: IsoDateTime;
  readonly lastSeenAt: IsoDateTime | null;
}
