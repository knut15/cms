"use client";

import { useActionState, useRef, useState } from "react";
import type { CSSProperties } from "react";
import Link from "next/link";

import {
  deleteNavigationAction,
  moveNavigationAction,
  renameNavigationAction,
  toggleNavigationHiddenAction,
  toggleNavigationLockedAction,
} from "@/presentation/features/site/actions";
import { ConfirmDialog } from "@/presentation/features/site/ConfirmDialog";
import { useNotifiedAction } from "@/presentation/features/notice/notice";
import type { FormState } from "@/presentation/features/site/form-state";
import { EMPTY_FORM_STATE } from "@/presentation/features/site/form-state";
import {
  DANGER_BUTTON,
  INPUT,
  PRIMARY_BUTTON,
  SECONDARY_BUTTON,
  messageStyle,
} from "@/presentation/features/site/form-styles";

/**
 * 메뉴 한 줄 — 순서·이름·주소·건수·삭제.
 *
 * **표(`DataTable`)를 쓰지 않는다.** 한 칸에 폼이 들어가는 순간 표의 정렬이
 * 무너진다(입력칸이 아래로 밀리고 버튼 글자가 줄바꿈된다). 행마다 독립된 폼이
 * 셋인 구조는 표가 아니라 카드가 담는 모양이다.
 *
 * 폼이 셋인 이유는 **하는 일이 셋이기 때문**이다. 하나로 합치면 이름만 고치려다
 * 순서까지 함께 저장되는 일이 생긴다.
 */

const ROW_STYLE: CSSProperties = {
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: "var(--space-3)",
  padding: "var(--space-3)",
  border: "1px solid var(--color-border-subtle)",
  borderRadius: "var(--radius-md)",
  background: "var(--color-bg-surface)",
};

/**
 * 잠금·숨기기·편집·삭제를 담는 칸. **안에서는 줄을 바꾸지 않는다**(`nowrap`).
 *
 * 부모 행이 `wrap` 이라 이 칸이 통째로 다음 줄로 내려간다 — 넷 중 몇 개만 떨어지는
 * 일이 없다. `flexShrink: 0` 은 눌려서 글자가 접히는 것을 막는다.
 *
 * **오른쪽으로 밀지 않는다.** 한 줄일 때 끝에 붙이려고 `margin-inline-start: auto` 를
 * 줬더니, 줄이 바뀌었을 때 그 줄에서도 오른쪽으로 밀려 앞이 텅 빈 채로 떠 있었다.
 * 읽는 차례는 왼쪽에서 오른쪽이라 새 줄도 왼쪽에서 시작하는 편이 맞다.
 */
const ACTION_GROUP: CSSProperties = {
  display: "flex",
  flexWrap: "nowrap",
  flexShrink: 0,
  alignItems: "center",
  gap: "var(--space-2)",
};

const MOVE_BUTTON: CSSProperties = {
  width: 28,
  height: 28,
  borderRadius: "var(--radius-md)",
  border: "1px solid var(--color-border-strong)",
  background: "transparent",
  color: "var(--color-text-secondary)",
  cursor: "pointer",
  lineHeight: 1,
};

/** 주소는 **읽는 값**이다. 링크처럼 보이면 눌러야 하는 것으로 오해된다 */
const SLUG_STYLE: CSSProperties = {
  flex: "0 0 auto",
  fontFamily: "var(--font-family-mono)",
  fontSize: "var(--font-size-body-sm)",
  color: "var(--color-text-secondary)",
};

/** 눌리지 않는 버튼. `<a>` 에는 disabled 가 없어 모양과 의미를 따로 준다 */
const DISABLED_STYLE: CSSProperties = {
  color: "var(--color-text-muted)",
  borderColor: "var(--color-border-subtle)",
  cursor: "not-allowed",
};

/** 상태 배지. 색만으로 말하지 않도록 글자로도 적는다 */
const BADGE_STYLE: CSSProperties = {
  flex: "0 0 auto",
  padding: "1px 6px",
  borderRadius: 4,
  border: "1px solid var(--color-border-strong)",
  fontSize: "var(--font-size-caption)",
  color: "var(--color-text-muted)",
  whiteSpace: "nowrap",
};

const COUNT_STYLE: CSSProperties = {
  flex: "1 1 auto",
  fontSize: "var(--font-size-caption)",
  color: "var(--color-text-muted)",
  fontVariantNumeric: "tabular-nums",
};

export interface MenuRowProps {
  siteSlug: string;
  slug: string;
  label: string;
  /** true 면 사이트 메뉴에 나오지 않는다. 관리 화면에는 계속 보인다 */
  /**
   * 메뉴의 id. **슬러그가 아니다** — 슬러그는 사이트 안에서만 유일해서
   * 지울 대상을 가리키지 못한다(두 사이트가 모두 `docs` 를 가질 수 있다).
   */
  id: string;
  hidden: boolean;
  /** true 면 콘텐츠를 고칠 수 없다. `hidden` 과 별개 축이다 */
  locked: boolean;
  entryCount: number;
  publishedCount: number;
  /** 맨 위면 위로 못 간다 */
  first: boolean;
  /** 맨 아래면 아래로 못 간다 */
  last: boolean;
}

export function MenuRow({
  siteSlug,
  id,
  slug,
  label,
  hidden,
  locked,
  entryCount,
  publishedCount,
  first,
  last,
}: MenuRowProps) {
  const deleteFormRef = useRef<HTMLFormElement>(null);
  const [asking, setAsking] = useState(false);
  const [moveState, moveAction, moving] = useActionState<FormState, FormData>(
    useNotifiedAction(moveNavigationAction),
    EMPTY_FORM_STATE,
  );
  const [renameState, renameAction, renaming] = useActionState<
    FormState,
    FormData
  >(useNotifiedAction(renameNavigationAction), EMPTY_FORM_STATE);
  const [deleteState, deleteAction, deleting] = useActionState<
    FormState,
    FormData
  >(useNotifiedAction(deleteNavigationAction), EMPTY_FORM_STATE);
  const [hiddenState, hiddenAction, hiding] = useActionState<
    FormState,
    FormData
  >(useNotifiedAction(toggleNavigationHiddenAction), EMPTY_FORM_STATE);
  const [lockedState, lockedAction, locking] = useActionState<
    FormState,
    FormData
  >(useNotifiedAction(toggleNavigationLockedAction), EMPTY_FORM_STATE);


  // 셋 중 하나라도 실패하면 그 문구를 보여 준다. 성공 문구는 목록이 바뀌는 것으로 충분하다
  const failure = [
    moveState,
    renameState,
    deleteState,
    hiddenState,
    lockedState,
  ].find(
    (state) => !state.ok && state.message !== "",
  );

  return (
    <li style={{ display: "flex", flexDirection: "column", gap: "var(--space-2)" }}>
      <div style={ROW_STYLE}>
        <form action={moveAction} style={{ display: "flex", gap: 4 }}>
          <input type="hidden" name="siteSlug" value={siteSlug} />
          <input type="hidden" name="slug" value={slug} />
          <button
            type="submit"
            name="direction"
            value="up"
            style={MOVE_BUTTON}
            disabled={first || moving}
            aria-label={`${label} 위로`}
          >
            ↑
          </button>
          <button
            type="submit"
            name="direction"
            value="down"
            style={MOVE_BUTTON}
            disabled={last || moving}
            aria-label={`${label} 아래로`}
          >
            ↓
          </button>
        </form>

        <form
          action={renameAction}
          style={{ display: "flex", alignItems: "center", gap: "var(--space-2)" }}
        >
          <input type="hidden" name="siteSlug" value={siteSlug} />
          <input type="hidden" name="slug" value={slug} />
          <input
            name="label"
            type="text"
            required
            maxLength={40}
            defaultValue={label}
            aria-label={`${label} 메뉴 이름`}
            style={{ ...INPUT, width: 104, height: 32 }}
            disabled={renaming}
          />
          <button
            type="submit"
            style={{
              ...PRIMARY_BUTTON,
              height: 32,
              padding: "0 var(--space-3)",
            }}
            disabled={renaming}
          >
            {renaming ? "저장 중" : "이름 저장"}
          </button>
        </form>

        <span style={SLUG_STYLE}>/{slug}</span>

        {/* 상태를 배지로 먼저 말하고, 버튼은 그것을 바꾸는 수단으로 둔다.
            숨김과 잠금은 **다른 축**이라 배지도 따로다 */}
        {hidden ? <span style={BADGE_STYLE}>숨김</span> : null}
        {locked ? <span style={BADGE_STYLE}>편집 잠금</span> : null}

        {/* 폭이 빠듯해 숫자만 남긴다. 무엇을 세는지는 title 이 말한다 */}
        <span
          style={COUNT_STYLE}
          title={`콘텐츠 ${entryCount}건 중 공개 ${publishedCount}건`}
        >
          {entryCount} · {publishedCount}
        </span>

        {/*
          **버튼 넷을 한 덩어리로 묶는다.** 낱개로 두면 폭이 좁아질 때 둘만 남고 둘이
          다음 줄로 떨어져, 한 줄에 뭐가 있고 다음 줄에 뭐가 있는지 행마다 달라진다.
          묶어 두면 들어가면 넷 다 그 줄에, 안 들어가면 넷 다 다음 줄에 선다.
        */}
        <div style={ACTION_GROUP}>
          <form action={lockedAction}>
            <input type="hidden" name="siteSlug" value={siteSlug} />
            <input type="hidden" name="slug" value={slug} />
            <input
              type="hidden"
              name="locked"
              value={locked ? "false" : "true"}
            />
            <button
              type="submit"
              style={{ ...SECONDARY_BUTTON, whiteSpace: "nowrap" }}
              disabled={locking}
              aria-label={`${label} 편집 ${locked ? "허용" : "잠금"}`}
            >
              {locking ? "…" : locked ? "해제" : "잠금"}
            </button>
          </form>

          <form action={hiddenAction}>
            <input type="hidden" name="siteSlug" value={siteSlug} />
            <input type="hidden" name="slug" value={slug} />
            <input
              type="hidden"
              name="hidden"
              value={hidden ? "false" : "true"}
            />
            <button
              type="submit"
              style={{ ...SECONDARY_BUTTON, whiteSpace: "nowrap" }}
              disabled={hiding}
              aria-label={`${label} ${hidden ? "표시" : "숨기기"}`}
            >
              {hiding ? "…" : hidden ? "표시" : "숨기기"}
            </button>
          </form>

          {/*
            주소를 링크로 두면 그것이 콘텐츠 편집으로 가는 길인지 알 수 없다.
            가는 곳을 이름으로 말하는 버튼을 따로 둔다.

            **편집을 막는 것은 `locked` 뿐이다.** 사이트에서 감췄다고 못 고치게 하지 않는다 —
            감춰 두고 다듬는 것이 흔한 순서다. 화면 쪽도 같은 값을 본다.
          */}
          {locked ? (
            <span
              style={{ ...SECONDARY_BUTTON, ...DISABLED_STYLE }}
              aria-disabled="true"
              title="편집이 잠긴 메뉴입니다"
            >
              편집
            </span>
          ) : (
            <Link
              href={`/sites/${siteSlug}/${slug}`}
              style={SECONDARY_BUTTON}
              aria-label={`${label} 콘텐츠 편집`}
            >
              편집
            </Link>
          )}

          {/*
            **id 를 보낸다. 슬러그가 아니다.** 전에는 슬러그를 보냈는데, 메뉴 id 가
            `<사이트>/<메뉴>` 가 되면서 유스케이스가 대상을 찾지 못해 아무것도 지우지 않고
            "이미 삭제된 메뉴입니다" 만 돌려줬다.
          */}
          <form ref={deleteFormRef} action={deleteAction}>
            <input type="hidden" name="siteSlug" value={siteSlug} />
            <input type="hidden" name="id" value={id} />
            <button
              type="button"
              style={{ ...DANGER_BUTTON, whiteSpace: "nowrap" }}
              disabled={deleting}
              aria-label={`${label} 메뉴 삭제`}
              onClick={() => setAsking(true)}
            >
              {deleting ? "삭제 중" : "삭제"}
            </button>
          </form>
        </div>

        <ConfirmDialog
          open={asking}
          title={`'${label}' 메뉴를 삭제합니다`}
          confirmLabel="메뉴 삭제"
          pending={deleting}
          onCancel={() => setAsking(false)}
          onConfirm={() => {
            setAsking(false);
            deleteFormRef.current?.requestSubmit();
          }}
        >
          {entryCount === 0
            ? "이 메뉴에는 글이 없습니다."
            : `이 메뉴의 글 ${entryCount}건(공개 ${publishedCount}건)과 등록된 썸네일이 함께 사라집니다.`}
        </ConfirmDialog>
      </div>

      {/*
        실패 문구는 행 **아래**에 둔다. 버튼 옆에 붙이면 좁은 폭에서 버튼 글자가
        줄바꿈되어 무엇을 누르는 것인지 읽기 어려워진다.

        삭제 경고는 행마다 반복하지 않는다 — 목록 위에 한 번 적는다. 같은 말을
        다섯 줄에 걸쳐 두면 그 줄들은 읽히지 않고 자리만 차지한다.
      */}
      {failure !== undefined ? (
        <p
          role="status"
          aria-live="polite"
          style={{ ...messageStyle(false), margin: "0 0 0 var(--space-3)" }}
        >
          {failure.message}
        </p>
      ) : null}
    </li>
  );
}
