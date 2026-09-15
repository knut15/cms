import type { MenuSetting } from "@/domain/cms-menu/menu-setting";
import type { CmsMenuRepository } from "@/domain/ports";

/**
 * 목 모드의 사이드바 구성 저장소.
 *
 * `site-store` 와 같은 이유로 상태를 `globalThis` 에 매단다 — 어댑터는 요청마다
 * 다시 만들어지므로 그 안에 상태를 두면 저장한 구성이 다음 요청에서 사라진다.
 *
 * **초기값은 빈 배열이다.** 기본 구성을 여기에 적지 않는다 —
 * 항목의 집합은 화면의 카탈로그가 정하고, 저장된 값이 없으면 그 순서를 그대로 쓴다.
 */

const STATE_KEY = Symbol.for("cms.menu.mock-state.v1");

type GlobalWithState = typeof globalThis & {
  [STATE_KEY]?: MenuSetting[];
};

function readState(): MenuSetting[] {
  const holder = globalThis as GlobalWithState;
  const existing = holder[STATE_KEY];
  if (existing !== undefined) {
    return existing;
  }
  const created: MenuSetting[] = [];
  holder[STATE_KEY] = created;
  return created;
}

export function createMockCmsMenuRepository(): CmsMenuRepository {
  return {
    listSettings: () => Promise.resolve([...readState()]),

    saveSettings: (settings) => {
      const state = readState();
      // 통째로 교체한다 (포트 계약). 배열 참조를 유지해야 globalThis 의 값이 따라온다
      state.length = 0;
      state.push(...settings);
      return Promise.resolve();
    },
  };
}
