import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AppDetailScreen } from "@/presentation/features/app-detail/AppDetailScreen";
import {
  loadAppDashboard,
  resolveAppPresence,
} from "@/presentation/features/app-detail/loader";

/**
 * `/apps/[appId]` — 앱 상세 (screen-id `app-detail`).
 *
 * `PageProps<'/apps/[appId]'>` 는 **전역 헬퍼**다. `next` 에서 import 하지 않는다
 * (`.curvez/research/nextjs-16.md` §2). `params` 는 Promise 라 await 한다.
 *
 * 존재 판정만 여기서 한다 (AC-003). 영역 안에서 `notFound()` 를 부르면 이미 스트리밍이
 * 시작된 뒤라 응답 상태 코드가 200 으로 나간다 — 404 를 내려면 첫 바이트를 흘리기 전에
 * 판정해야 한다. 조회 자체가 실패한 경우(`unknown`)는 404 로 내리지 않고 화면을 그려
 * 영역별 에러 패널이 재시도를 제공하게 한다 (AC-008).
 *
 * 여기서 부른 조회는 `loader.ts` 의 `cache()` 가 요청 단위로 memo 하므로
 * 각 영역이 다시 불러도 실제 조회는 요청당 한 번이다.
 */
export const dynamic = "force-dynamic";

export async function generateMetadata(
  props: PageProps<"/apps/[appId]">,
): Promise<Metadata> {
  const { appId } = await props.params;
  try {
    const dashboard = await loadAppDashboard(appId);
    // 없는 앱이면 제목을 지어내지 않는다. 404 화면의 제목은 not-found.tsx 가 갖는다
    return dashboard === null ? {} : { title: dashboard.app.name };
  } catch {
    return {};
  }
}

export default async function Page(props: PageProps<"/apps/[appId]">) {
  const { appId } = await props.params;

  if ((await resolveAppPresence(appId)) === "missing") {
    notFound();
  }

  return <AppDetailScreen appId={appId} />;
}
