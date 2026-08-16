import type { ManagedApp } from "@/domain/app/app";
import type { ContentItem, ContentStatus } from "@/domain/content/content-item";
import { formatAbsolute } from "@/presentation/components/datetime";
import { StatusBadge } from "@/presentation/components/StatusBadge";
import type {
  StatusVariant,
  TableColumn,
  TableRow,
} from "@/presentation/components/types";
import { CONTENT_STATUS_LABEL } from "@/presentation/view-model/labels";

/**
 * `/content` 표의 **열 정의 단일 지점**.
 *
 * 관리 항목이 미확정이라(`.curvez/requirements.md` 미결 질문 1) 열 구성은 잠정이다
 * (`.curvez/design/screens/content.md` 의 table region note). 확정되면 이 파일만 고친다 —
 * `DataTable` 은 열을 prop 으로 받으므로 컴포넌트는 바뀌지 않는다.
 */

/** 행 객체에만 담는 키. 열에 없으므로 화면에 렌더되지 않는다 */
const ROW_ID_KEY = "id";

export const CONTENT_COLUMNS: TableColumn[] = [
  { key: "title", header: "제목", align: "left" },
  { key: "app", header: "앱", align: "left" },
  { key: "status", header: "상태", align: "left" },
  { key: "author", header: "작성자", align: "left" },
  { key: "updatedAt", header: "수정일", align: "right", numeric: true },
];

/**
 * 도메인 상태 → 뱃지 variant.
 *
 * 값은 계약(`ContentStatus`)이 정본이고 라벨은 `labels.ts` 가 정본이다
 * (`.curvez/decisions.md` D-002·D-003). variant 는 톤만 고른다 —
 * `CONTENT_STATUS_TONE` 의 positive/neutral 과 같은 톤을 내는 것으로 맞췄다.
 */
const CONTENT_STATUS_VARIANT: Readonly<Record<ContentStatus, StatusVariant>> = {
  published: "success",
  draft: "draft",
  archived: "inactive",
};

/** `rowKey` 용. 행 객체의 id 는 항상 문자열로 넣는다 */
export function contentRowKey(row: TableRow): string {
  const value = row[ROW_ID_KEY];
  return typeof value === "string" ? value : "";
}

export function toContentRows(
  items: readonly ContentItem[],
  apps: readonly ManagedApp[],
): TableRow[] {
  const appName = new Map(apps.map((app) => [app.id, app.name]));

  return items.map((item) => ({
    [ROW_ID_KEY]: item.id,
    title: item.title,
    app: appName.get(item.appId) ?? item.appId,
    status: (
      <StatusBadge
        variant={CONTENT_STATUS_VARIANT[item.status]}
        label={CONTENT_STATUS_LABEL[item.status]}
        size="sm"
        srPrefix
      />
    ),
    author: item.author ?? "-",
    updatedAt: formatAbsolute(item.updatedAt),
  }));
}
