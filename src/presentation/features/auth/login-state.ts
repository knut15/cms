/**
 * 로그인 폼의 결과 타입.
 *
 * **`actions.ts` 가 아니라 여기 있는 이유:** `"use server"` 파일은 async 함수만
 * export 할 수 있다. 상수를 그 파일에 두면 런타임에 `invalid-use-server-value`
 * 로 터진다 (`features/site/form-state.ts` 와 같은 이유).
 */
export interface LoginState {
  readonly ok: boolean;
  readonly message: string;
}

export const EMPTY_LOGIN_STATE: LoginState = { ok: false, message: "" };
