/**
 * 폼 액션의 결과 타입.
 *
 * **`actions.ts` 가 아니라 여기 있는 이유:** `"use server"` 파일은 async 함수만
 * export 할 수 있다. 상수를 그 파일에 두면 빌드가 실패한다
 * (`invalid-use-server-value`).
 */
export interface FormState {
  readonly ok: boolean;
  readonly message: string;
}

export const EMPTY_FORM_STATE: FormState = { ok: false, message: "" };
