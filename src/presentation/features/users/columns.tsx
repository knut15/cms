import type { CSSProperties } from "react";

import type { ManagedApp } from "@/domain/app/app";
import type { ManagedUser, UserStatus } from "@/domain/user/user";
import { formatAbsolute } from "@/presentation/components/datetime";
import { RelativeTime } from "@/presentation/components/RelativeTime";
import { StatusBadge } from "@/presentation/components/StatusBadge";
import type {
  StatusVariant,
  TableColumn,
  TableRow,
} from "@/presentation/components/types";
import { USER_STATUS_LABEL } from "@/presentation/view-model/labels";

/**
 * `/users` 표의 **열 정의 단일 지점**.
 *
 * 관리 항목이 미확정이라(`.curvez/requirements.md` 미결 질문 1) 열 구성은 잠정이다
 * (`.curvez/design/screens/users.md` 의 table region note). 확정되면 이 파일만 고친다.
 */

const ROW_ID_KEY = "id";

export const USER_COLUMNS: TableColumn[] = [
  { key: "user", header: "사용자", align: "left" },
  { key: "app", header: "앱", align: "left" },
  { key: "status", header: "상태", align: "left" },
  { key: "lastSeenAt", header: "마지막 활동", align: "right", numeric: true },
  { key: "joinedAt", header: "가입일", align: "right", numeric: true },
];

/** 값은 계약(`UserStatus`)이, 라벨은 `labels.ts` 가 정본이다 (D-002·D-003) */
const USER_STATUS_VARIANT: Readonly<Record<UserStatus, StatusVariant>> = {
  active: "active",
  dormant: "inactive",
  blocked: "blocked",
};

/** 사용자 열은 표시 이름 + 식별자 2줄이다 (users.md table region note) */
const NAME_CELL_STYLE: CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: "var(--space-1)",
};

const IDENTIFIER_STYLE: CSSProperties = {
  fontFamily: "var(--font-family-mono)",
  fontSize: "var(--font-size-caption)",
  color: "var(--color-text-muted)",
};

export function userRowKey(row: TableRow): string {
  const value = row[ROW_ID_KEY];
  return typeof value === "string" ? value : "";
}

export function toUserRows(
  items: readonly ManagedUser[],
  apps: readonly ManagedApp[],
): TableRow[] {
  const appName = new Map(apps.map((app) => [app.id, app.name]));

  return items.map((user) => ({
    [ROW_ID_KEY]: user.id,
    user: (
      <span style={NAME_CELL_STYLE}>
        <span>{user.displayName}</span>
        <span style={IDENTIFIER_STYLE}>{user.email}</span>
      </span>
    ),
    app: user.appIds.map((id) => appName.get(id) ?? id).join(", "),
    status: (
      <StatusBadge
        variant={USER_STATUS_VARIANT[user.status]}
        label={USER_STATUS_LABEL[user.status]}
        size="sm"
        srPrefix
      />
    ),
    lastSeenAt:
      user.lastSeenAt === null ? "-" : <RelativeTime at={user.lastSeenAt} />,
    joinedAt: formatAbsolute(user.joinedAt),
  }));
}
