"use client";

import { useActionState, useRef, useState } from "react";

import { ConfirmDialog } from "@/presentation/features/site/ConfirmDialog";
import { useNotifiedAction } from "@/presentation/features/notice/notice";
import type { FormState } from "@/presentation/features/site/form-state";
import { EMPTY_FORM_STATE } from "@/presentation/features/site/form-state";
import {
  DANGER_BUTTON,
  messageStyle,
} from "@/presentation/features/site/form-styles";

export interface DeleteFormProps {
  /** 서버 액션. 사이트·메뉴·항목 삭제가 모두 같은 모양이라 주입받는다 */
  action: (previous: FormState, formData: FormData) => Promise<FormState>;
  /** 지울 대상의 id */
  id: string;
  /** 무효화할 경로를 액션에 알려 주는 값. 사이트 삭제에는 없다 */
  siteSlug?: string;
  /** 항목 삭제에만 있다 */
  menuSlug?: string;
  label: string;
  /** 확인 창의 제목. 지우는 대상의 이름을 넣는다 */
  confirmTitle: string;
  /**
   * 확인 창에 적을 문장. **무엇이 몇 건 함께 사라지는지** 수치로 적는다.
   * 딸린 것이 없으면 생략한다.
   */
  confirmDetail?: string;
}

/**
 * 삭제 버튼. **누르면 바로 지우지 않고 확인 창을 연다.**
 *
 * 전에는 버튼 옆에 경고 문구만 적어 두고 한 번에 지웠다. 문구는 버튼을 누르기 전에
 * 읽어야 소용이 있는데, 위험한 버튼일수록 확인 없이 눌리는 쪽이 실제로 자주 일어난다.
 * 그래서 되돌릴 수 없는 동작 앞에 창을 세운다 — 무엇이 함께 사라지는지 그 창이 말한다.
 *
 * **폼을 `requestSubmit()` 으로 낸다.** `submit()` 은 React 의 액션 처리를 건너뛰어
 * 페이지가 통째로 이동한다.
 */
export function DeleteForm({
  action,
  id,
  siteSlug,
  menuSlug,
  label,
  confirmTitle,
  confirmDetail,
}: DeleteFormProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const [asking, setAsking] = useState(false);
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    useNotifiedAction(action),
    EMPTY_FORM_STATE,
  );

  return (
    <form
      ref={formRef}
      action={formAction}
      style={{ display: "flex", alignItems: "center", gap: "var(--space-2)" }}
    >
      <input type="hidden" name="id" value={id} />
      {siteSlug !== undefined ? (
        <input type="hidden" name="siteSlug" value={siteSlug} />
      ) : null}
      {menuSlug !== undefined ? (
        <input type="hidden" name="menuSlug" value={menuSlug} />
      ) : null}

      {/* 제출은 확인 창이 시킨다. 여기서 submit 이면 창을 거치지 않고 지워진다 */}
      <button
        type="button"
        style={DANGER_BUTTON}
        disabled={pending}
        onClick={() => setAsking(true)}
      >
        {pending ? "삭제 중…" : label}
      </button>

      {/* 실패만 그 자리에 남긴다. 무엇을 고쳐야 하는지는 버튼 옆에서 읽어야 한다 */}
      {!state.ok && state.message !== "" ? (
        <span role="status" aria-live="polite" style={messageStyle(false)}>
          {state.message}
        </span>
      ) : null}

      <ConfirmDialog
        open={asking}
        title={confirmTitle}
        confirmLabel={label}
        pending={pending}
        onCancel={() => setAsking(false)}
        onConfirm={() => {
          setAsking(false);
          formRef.current?.requestSubmit();
        }}
      >
        {confirmDetail ?? "이 항목을 삭제합니다."}
      </ConfirmDialog>
    </form>
  );
}
