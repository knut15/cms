import type { AdminRepository } from "@/domain/ports";

/**
 * 목 모드의 관리자 저장소.
 *
 * `site-store` 와 같은 이유로 상태를 `globalThis` 에 매단다 — 어댑터는 요청마다
 * 다시 만들어지므로 그 안에 두면 추가한 관리자가 다음 요청에서 사라진다.
 *
 * **프로세스가 죽으면 전부 사라진다.** 그래서 화면이 "재시작하면 사라진다" 를
 * 명시한다 — 관리자를 추가해 놓고 안심하면 안 된다.
 */

interface AdminRow {
  email: string;
  addedAt: string;
}

const STATE_KEY = Symbol.for("cms.admins.mock-state.v1");

type GlobalWithState = typeof globalThis & {
  [STATE_KEY]?: AdminRow[];
};

function readState(): AdminRow[] {
  const holder = globalThis as GlobalWithState;
  const existing = holder[STATE_KEY];
  if (existing !== undefined) {
    return existing;
  }
  const created: AdminRow[] = [];
  holder[STATE_KEY] = created;
  return created;
}

export function createMockAdminRepository(
  now: () => Date,
): AdminRepository {
  return {
    listAdminEmails: () => Promise.resolve([...readState()]),

    addAdminEmail: (email) => {
      const state = readState();
      if (!state.some((row) => row.email === email)) {
        state.push({ email, addedAt: now().toISOString() });
      }
      return Promise.resolve();
    },

    removeAdminEmail: (email) => {
      const state = readState();
      const index = state.findIndex((row) => row.email === email);
      if (index !== -1) {
        state.splice(index, 1);
      }
      return Promise.resolve();
    },
  };
}
