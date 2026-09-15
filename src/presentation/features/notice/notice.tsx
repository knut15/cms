"use client";

import type { CSSProperties, ReactNode } from "react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

import type { FormState } from "@/presentation/features/site/form-state";
import { PRIMARY_BUTTON } from "@/presentation/features/site/form-styles";

/**
 * 쓰기가 끝났음을 알리는 창.
 *
 * **성공만 이 창으로 알린다.** 실패는 폼 옆에 그대로 둔다 — 무엇을 고쳐야 하는지는
 * 고칠 입력 옆에서 읽어야 하고, 창으로 띄우면 닫는 순간 그 문구가 사라진다.
 * 반대로 성공은 그 자리에 남길 이유가 없다. 특히 삭제는 **그 줄 자체가 사라져서**
 * 인라인 문구를 띄울 데가 없다.
 *
 * 창 하나를 트리 꼭대기에 두고 폼들이 그것을 부른다. 폼마다 창을 들면 같은 코드가
 * 여덟 벌이 되고, 두 개가 동시에 뜰 수도 있다.
 */

type Notify = (message: string) => void;

const NoticeContext = createContext<Notify>(() => {});

export function NoticeProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState<string | null>(null);

  const notify = useCallback<Notify>((next) => setMessage(next), []);

  return (
    <NoticeContext.Provider value={notify}>
      {children}
      <NoticeDialog message={message} onClose={() => setMessage(null)} />
    </NoticeContext.Provider>
  );
}

/** 직접 알릴 때. 폼 결과로 알릴 때는 `useNotifiedAction` 을 쓴다 */
export function useNotice(): Notify {
  return useContext(NoticeContext);
}

/** `useActionState` 가 받는 모양 */
type FormAction = (previous: FormState, formData: FormData) => Promise<FormState>;

/**
 * 액션을 감싸 **성공하면 알리는** 액션으로 만든다. `useActionState` 에 이것을 넘긴다.
 *
 * ```tsx
 * const [state, formAction, pending] = useActionState(
 *   useNotifiedAction(deleteEntryAction),
 *   EMPTY_FORM_STATE,
 * );
 * ```
 *
 * **결과를 effect 로 보지 않는 이유는 삭제 때문이다.** 지우고 나면 그 줄이 목록에서
 * 빠지면서 폼도 함께 언마운트되고, 그러면 결과를 보려던 effect 는 영영 돌지 않는다.
 * 실제로 삭제만 알림이 뜨지 않았다. 액션 안에서 부르면 언마운트보다 먼저 일어난다.
 *
 * `onSuccess` 는 알리기 **전에** 부른다 — 편집 창을 닫고 그 위에 알림이 뜨는 순서여야
 * 창 두 개가 겹치지 않는다. 콜백을 ref 에 담는 것은 부르는 쪽이 매번 새 함수를 넘기기
 * 때문이고, ref 갱신을 effect 에서 하는 것은 렌더 중 `current` 접근이 막혀 있기
 * 때문이다(`react-hooks/refs`).
 */
export function useNotifiedAction(
  action: FormAction,
  onSuccess?: () => void,
): FormAction {
  const notify = useNotice();
  const callback = useRef(onSuccess);

  useEffect(() => {
    callback.current = onSuccess;
  }, [onSuccess]);

  return useCallback(
    async (previous: FormState, formData: FormData) => {
      const result = await action(previous, formData);
      if (result.ok && result.message !== "") {
        callback.current?.();
        notify(result.message);
      }
      return result;
    },
    [action, notify],
  );
}

function NoticeDialog({
  message,
  onClose,
}: {
  message: string | null;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (dialog === null) return;

    if (message !== null && !dialog.open) {
      dialog.showModal();
    } else if (message === null && dialog.open) {
      dialog.close();
    }
  }, [message]);

  return (
    <dialog
      ref={ref}
      style={DIALOG}
      aria-labelledby="notice-message"
      onClose={onClose}
      onCancel={onClose}
    >
      <div style={BODY}>
        {/*
          `role="status"` 와 `aria-live` 로 읽어 준다. 창이 열리는 것만으로는
          화면을 보지 않는 사람에게 무엇이 끝났는지 전해지지 않는다.
        */}
        <p id="notice-message" role="status" aria-live="polite" style={TEXT}>
          {message}
        </p>

        <div style={ACTIONS}>
          {/* 창이 열리면 여기에 포커스가 간다. Enter 로 바로 닫을 수 있다 */}
          <button type="button" style={PRIMARY_BUTTON} onClick={onClose} autoFocus>
            확인
          </button>
        </div>
      </div>
    </dialog>
  );
}

/** 가운데 정렬·뒤쪽 어둡게·세로 배치는 `globals.css` 가 맡는다 */
const DIALOG: CSSProperties = {
  width: "min(380px, calc(100vw - var(--space-8) * 2))",
  padding: 0,
  boxShadow: "var(--shadow-popover)",
  border: "1px solid var(--color-border-subtle)",
  borderRadius: "var(--radius-lg)",
  background: "var(--color-bg-elevated)",
  color: "var(--color-text-primary)",
};

const BODY: CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: "var(--space-4)",
  padding: "var(--space-6)",
};

const TEXT: CSSProperties = {
  margin: 0,
  fontSize: "var(--font-size-body)",
  lineHeight: 1.6,
};

const ACTIONS: CSSProperties = {
  display: "flex",
  justifyContent: "flex-end",
};
