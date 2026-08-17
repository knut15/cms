import { redirect } from "next/navigation";
import type { CSSProperties } from "react";

import { describeAuth, getSession } from "@/application";
import { createDashboardDeps } from "@/composition";
import { LoginForm } from "@/presentation/features/auth/LoginForm";

/**
 * `/login` — 매직 링크 로그인.
 *
 * `force-dynamic` 인 이유: 세션과 인증 설정을 요청 시점에 읽는다.
 * 이 화면이 정적으로 굳으면 빌드 시점의 설정이 영원히 남는다.
 */
export const dynamic = "force-dynamic";

const PAGE_STYLE: CSSProperties = {
  minHeight: "100dvh",
  display: "grid",
  placeItems: "center",
  padding: "var(--space-6)",
  background: "var(--color-bg-canvas)",
};

const CARD_STYLE: CSSProperties = {
  width: "100%",
  maxWidth: 400,
  display: "flex",
  flexDirection: "column",
  gap: "var(--space-5)",
  padding: "var(--space-6)",
  borderRadius: "var(--radius-lg)",
  border: "1px solid var(--color-border-subtle)",
  background: "var(--color-bg-surface)",
};

const NOTE_STYLE: CSSProperties = {
  margin: 0,
  fontSize: "var(--font-size-body-sm)",
  color: "var(--color-text-secondary)",
  lineHeight: 1.6,
};

const WARN_STYLE: CSSProperties = {
  ...NOTE_STYLE,
  padding: "var(--space-3)",
  borderRadius: "var(--radius-md)",
  background: "var(--color-bg-subtle)",
  color: "var(--color-accent-danger)",
};

export default async function Page(props: PageProps<"/login">) {
  const deps = createDashboardDeps();
  const session = await getSession(deps);
  const auth = describeAuth(deps);
  const params = await props.searchParams;

  // 이미 관리자로 로그인돼 있으면 로그인 화면을 보여줄 이유가 없다
  if (session.status === "authenticated") {
    redirect("/");
  }

  const rawNext = params.next;
  const next =
    typeof rawNext === "string" && rawNext.startsWith("/") && !rawNext.startsWith("//")
      ? rawNext
      : "";
  const denied = params.denied !== undefined;
  const expired = params.expired !== undefined;

  return (
    <main style={PAGE_STYLE}>
      <div style={CARD_STYLE}>
        <div>
          <h1 style={{ margin: 0, fontSize: "var(--font-size-title)" }}>앱 관리 CMS</h1>
          <p style={{ ...NOTE_STYLE, marginTop: "var(--space-2)" }}>
            등록된 관리자 주소로 로그인 링크를 보냅니다.
          </p>
        </div>

        {expired ? (
          <p style={WARN_STYLE} role="alert">
            로그인 링크가 만료되었거나 이미 사용되었습니다. 아래에서 다시 요청해 주세요.
          </p>
        ) : null}

        {denied ? (
          <p style={WARN_STYLE} role="alert">
            로그인은 되었지만 이 계정은 관리자로 등록되어 있지 않습니다. 다른 주소로
            시도하거나 관리자 목록에 추가해 주세요.
          </p>
        ) : null}

        {auth.mode === "disabled" ? (
          <p style={WARN_STYLE} role="alert">
            {auth.detail}
          </p>
        ) : (
          <LoginForm next={next} />
        )}

        <p style={NOTE_STYLE}>
          비밀번호가 없습니다. 메일로 받은 링크를 열면 로그인됩니다. 링크는 한 번만
          쓸 수 있고 일정 시간이 지나면 만료됩니다.
        </p>
      </div>
    </main>
  );
}
