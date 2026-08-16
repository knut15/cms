import type { ManagedApp } from "@/domain/app/app";
import type { AppId } from "@/domain/shared";

/**
 * 앱 → 계열 색 토큰(`--chart-series-N`) 고정 배정.
 *
 * 앱 목록의 순서를 그대로 따른다 — 같은 앱이 화면마다 다른 색을 갖지 않게 하기 위해서다.
 * 토큰은 6개뿐이라 7번째부터는 다시 1로 돈다(`globals.css` 의 `--chart-series-1..6`).
 *
 * **색만으로 정보를 전달하지 않는다.** 이 토큰은 항상 앱 이름 텍스트와 함께 쓴다
 * (`.curvez/design/screens/activity.md` feed region note).
 */
const SERIES_COUNT = 6;

export function buildAppSeriesTokens(
  apps: readonly ManagedApp[],
): ReadonlyMap<AppId, string> {
  return new Map(
    apps.map((app, index) => [app.id, `--chart-series-${(index % SERIES_COUNT) + 1}`]),
  );
}
