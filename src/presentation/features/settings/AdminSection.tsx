import type { CSSProperties } from "react";

import type { AdminListDto } from "@/application";
import { listAdmins } from "@/application";
import { createDashboardDeps } from "@/composition";
import { Card } from "@/presentation/components/Card";
import { Skeleton } from "@/presentation/components/Skeleton";
import { StatusBadge } from "@/presentation/components/StatusBadge";
import { AdminForm } from "@/presentation/features/settings/AdminForm";
import { removeAdminAction } from "@/presentation/features/settings/admin-actions";
import { SettingsErrorRegion } from "@/presentation/features/settings/SettingsErrorRegion";
import { DeleteForm } from "@/presentation/features/site/DeleteForm";

const TITLE = "관리자";
const DESCRIPTION =
  "여기 있는 주소만 로그인할 수 있습니다. 없는 주소는 링크조차 받지 못합니다.";

const LIST_STYLE: CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: "var(--space-2)",
  listStyle: "none",
  margin: 0,
  padding: 0,
};

const ROW_STYLE: CSSProperties = {
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: "var(--space-3)",
  padding: "var(--space-2) var(--space-3)",
  border: "1px solid var(--color-border-subtle)",
  borderRadius: "var(--radius-md)",
  background: "var(--color-bg-surface)",
};

const EMAIL_STYLE: CSSProperties = {
  flex: "1 1 220px",
  minWidth: 0,
  fontSize: "var(--font-size-body-sm)",
  color: "var(--color-text-primary)",
  overflowWrap: "anywhere",
};

const NOTE_STYLE: CSSProperties = {
  margin: 0,
  fontSize: "var(--font-size-caption)",
  color: "var(--color-text-muted)",
};

export function AdminSkeleton({ className }: { className?: string }) {
  return (
    <Card title={TITLE} description={DESCRIPTION} className={className}>
      <Skeleton height={40} />
      <Skeleton height={40} />
    </Card>
  );
}

/**
 * 관리자 목록과 추가·제거.
 *
 * **여기서는 이메일 주소를 그대로 보여준다.** 다른 화면(`AuthSection`)이 등록 수만
 * 보여주는 것과 다른데, 관리하려면 무엇이 등록됐는지 보여야 하기 때문이다.
 * 이 카드는 이미 관리자로 통과한 사람만 본다.
 */
export async function AdminSection({ className }: { className?: string }) {
  const dto = await loadAdmins();
  if (dto === null) {
    return (
      <Card title={TITLE} description={DESCRIPTION} className={className}>
        <SettingsErrorRegion title="관리자 목록을 불러오지 못했습니다" />
      </Card>
    );
  }

  return (
    <Card title={TITLE} description={DESCRIPTION} className={className}>
      <div
        style={{ display: "flex", flexDirection: "column", gap: "var(--space-4)" }}
      >
        <AdminForm />

        <ul style={LIST_STYLE}>
          {dto.entries.map((entry) => (
            <li key={entry.email} style={ROW_STYLE}>
              <span style={EMAIL_STYLE}>{entry.email}</span>

              {entry.source === "env" ? (
                <>
                  <StatusBadge variant="inactive" label="설정에서 옴" size="sm" />
                  <span style={NOTE_STYLE}>
                    ADMIN_EMAILS 환경 변수 — 화면에서 지울 수 없습니다
                  </span>
                </>
              ) : (
                <DeleteForm
                  action={removeAdminAction}
                  id={entry.email}
                  label="제거"
                  confirmTitle={`${entry.email} 을(를) 관리자에서 뺍니다`}
                  confirmDetail="이 주소는 더 이상 로그인 링크를 받지 못합니다."
                />
              )}
            </li>
          ))}
        </ul>

        {dto.persistent ? null : (
          <p style={NOTE_STYLE}>
            ⚠️ 지금은 목 데이터 모드라 추가한 관리자가 <strong>서버를 다시 켜면
            사라집니다.</strong> 계속 두려면 데이터 원본을 Supabase 로 연결하세요.
          </p>
        )}
      </div>
    </Card>
  );
}

/** 조회 실패를 `null` 로 바꾼다. 잡는 대상은 이 await 하나로 좁힌다 */
async function loadAdmins(): Promise<AdminListDto | null> {
  try {
    return await listAdmins(createDashboardDeps());
  } catch {
    return null;
  }
}
