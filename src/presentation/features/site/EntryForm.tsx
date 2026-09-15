"use client";

import { useActionState, useState } from "react";

import type { ContentEntry } from "@/domain/site/entry";
import { ENTRY_SECTIONS, ENTRY_SECTION_LABEL } from "@/domain/site/entry";
import {
  createEntryAction,
  updateEntryAction,
} from "@/presentation/features/site/actions";
import { useNotifiedAction } from "@/presentation/features/notice/notice";
import type { FormState } from "@/presentation/features/site/form-state";
import { EMPTY_FORM_STATE } from "@/presentation/features/site/form-state";
import {
  FIELD,
  HINT,
  INPUT,
  LABEL,
  ROW,
  PREVIEW_PANE,
  PRIMARY_BUTTON,
  SECONDARY_BUTTON_LG,
  SELECT,
  STACK,
  STICKY_ACTIONS,
  TAB_BAR,
  TEXTAREA,
  messageStyle,
  tabButton,
} from "@/presentation/features/site/form-styles";
import { MarkdownPreview } from "@/presentation/features/site/MarkdownPreview";
import { ThumbnailField } from "@/presentation/features/site/ThumbnailField";

export interface EntryFormProps {
  /** 어느 사이트인가. 메뉴 슬러그가 사이트 안에서만 유일하므로 항상 함께 넘긴다 */
  siteSlug: string;
  /** 어느 메뉴의 항목인가. 추가할 때 대상이 되고, 수정할 때는 캐시 무효화 경로가 된다 */
  menuSlug: string;
  /** 수정 대상. 없으면 추가 폼이다 */
  entry?: ContentEntry;
  /**
   * 썸네일을 둘 데가 있는 배선인가. 목·Supabase 모드에는 없다.
   * 없으면 그 칸을 **아예 내보이지 않는다** — 눌러 본 뒤에 안 된다는 것을 알면 늦다.
   */
  canUploadThumbnail: boolean;
  /**
   * 창을 닫는 길. **창 안에서 쓸 때만 넘긴다** — 없으면 닫기 버튼을 그리지 않는다.
   * 페이지에 그대로 놓인 폼에는 닫을 것이 없다.
   */
  onCancel?: () => void;
  /**
   * 저장이 성공한 순간. 창 안에서 쓸 때 그 창을 닫는 데 쓴다.
   *
   * 성공 **여부만** 알린다 — 무엇을 할지는 부르는 쪽이 정한다. 폼이 직접 창을 닫으면
   * 창 없이 쓰는 자리(페이지에 그대로 놓인 추가 폼)에서는 부를 것이 없다.
   */
  onSaved?: () => void;
}

/**
 * 항목 추가·수정 폼.
 *
 * **한 컴포넌트가 두 가지를 다 한다.** 입력 항목과 검증 규칙이 완전히 같아서
 * 따로 만들면 한쪽에만 필드가 추가되는 일이 생긴다. 다른 것은 액션과 기본값뿐이다.
 *
 * **입력은 uncontrolled 다** (`defaultValue`). 그래서 저장 뒤 새 값을 반영하려면
 * 폼이 다시 마운트돼야 한다 — 호출부가 `key` 에 항목 id 와 `updatedAt` 을 함께 넣는다.
 * 그러지 않으면 상태 select 가 저장값과 어긋난 채 남는다.
 */
export function EntryForm({
  siteSlug,
  menuSlug,
  entry,
  canUploadThumbnail,
  onCancel,
  onSaved,
}: EntryFormProps) {
  const editing = entry !== undefined;
  /**
   * 본문만 controlled 다. 미리보기가 **지금 입력 중인 값**을 그려야 하기 때문이다.
   * 나머지 입력은 uncontrolled 로 둔다 — 상태로 옮길 이유가 없다.
   */
  const [body, setBody] = useState(entry?.body ?? "");
  const [preview, setPreview] = useState(false);
  // 저장되면 창을 닫고(`onSaved`) 그 위에 완료 알림을 띄운다
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    useNotifiedAction(editing ? updateEntryAction : createEntryAction, onSaved),
    EMPTY_FORM_STATE,
  );

  const fieldId = (name: string) =>
    `entry-${entry?.id ?? `new-${menuSlug}`}-${name}`;

  return (
    <form action={formAction} style={STACK}>
      <input type="hidden" name="siteSlug" value={siteSlug} />
      <input type="hidden" name="menuSlug" value={menuSlug} />
      {editing ? <input type="hidden" name="id" value={entry.id} /> : null}

      <div style={FIELD}>
        <label htmlFor={fieldId("slug")} style={LABEL}>
          주소 (파일 이름)
        </label>
        <input
          id={fieldId("slug")}
          name="slug"
          type="text"
          required
          maxLength={60}
          defaultValue={entry?.slug ?? ""}
          placeholder="my-project"
          style={INPUT}
          disabled={pending}
        />
        <p style={HINT}>
          소문자·숫자·하이픈만. <code>content/{menuSlug}/&lt;주소&gt;.mdx</code> 파일이
          됩니다. 바꾸면 글의 주소도 바뀝니다.
        </p>
      </div>

      <div style={FIELD}>
        <label htmlFor={fieldId("title")} style={LABEL}>
          제목
        </label>
        <input
          id={fieldId("title")}
          name="title"
          type="text"
          required
          maxLength={120}
          defaultValue={entry?.title ?? ""}
          placeholder="항목 제목"
          style={INPUT}
          disabled={pending}
        />
      </div>

      <div style={FIELD}>
        <label htmlFor={fieldId("summary")} style={LABEL}>
          요약
        </label>
        <input
          id={fieldId("summary")}
          name="summary"
          type="text"
          maxLength={300}
          defaultValue={entry?.summary ?? ""}
          placeholder="목록에 한 줄로 보이는 설명"
          style={INPUT}
          disabled={pending}
        />
      </div>

      <div style={FIELD}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "var(--space-3)",
          }}
        >
          <label htmlFor={fieldId("body")} style={LABEL}>
            본문 (마크다운)
          </label>

          <div style={TAB_BAR}>
            <button
              type="button"
              style={tabButton(!preview)}
              aria-pressed={!preview}
              onClick={() => setPreview(false)}
            >
              작성
            </button>
            <button
              type="button"
              style={tabButton(preview)}
              aria-pressed={preview}
              onClick={() => setPreview(true)}
            >
              미리보기
            </button>
          </div>
        </div>

        {/*
          미리보기 중에도 textarea 를 **DOM 에서 빼지 않는다.** 빼면 폼 제출에
          본문이 실리지 않아 저장하는 순간 본문이 비워진다.
        */}
        <textarea
          id={fieldId("body")}
          name="body"
          value={body}
          onChange={(event) => setBody(event.target.value)}
          placeholder={"# 제목\n\n**굵게**, [링크](https://example.com)\n\n- 목록"}
          style={{ ...TEXTAREA, display: preview ? "none" : undefined }}
          disabled={pending}
        />

        {preview ? (
          <div style={PREVIEW_PANE}>
            <MarkdownPreview source={body} />
          </div>
        ) : null}
      </div>

      <div style={ROW}>
        <div style={{ ...FIELD, flex: "0 0 160px" }}>
          <label htmlFor={fieldId("status")} style={LABEL}>
            상태
          </label>
          <select
            id={fieldId("status")}
            name="status"
            defaultValue={entry?.status ?? "draft"}
            style={SELECT}
            disabled={pending}
          >
            <option value="draft">초안</option>
            <option value="published">공개</option>
          </select>
        </div>

        <div style={{ ...FIELD, flex: "0 0 180px" }}>
          <label htmlFor={fieldId("section")} style={LABEL}>
            섹션
          </label>
          <select
            id={fieldId("section")}
            name="section"
            defaultValue={entry?.section ?? ""}
            style={SELECT}
            disabled={pending}
          >
            {/* 빈 값이 "고르지 않음" 이다. 도메인이 그 값을 null 로 바꾼다 */}
            <option value="">— 고르지 않음 —</option>
            {ENTRY_SECTIONS.map((section) => (
              <option key={section} value={section}>
                {ENTRY_SECTION_LABEL[section]}
              </option>
            ))}
          </select>
        </div>

        <div style={{ ...FIELD, flex: "1 1 180px" }}>
          <label htmlFor={fieldId("category")} style={LABEL}>
            카테고리
          </label>
          {/* 섹션과 달리 **직접 입력한다** — 분류는 쓰면서 늘어나는 종류라
              미리 등록해야 쓸 수 있게 하면 글 쓰다 말고 설정 화면으로 가야 한다 */}
          <input
            id={fieldId("category")}
            name="category"
            type="text"
            maxLength={30}
            defaultValue={entry?.category ?? ""}
            placeholder="예: 웹앱, 개발 도구, 실험"
            style={INPUT}
            disabled={pending}
          />
        </div>
      </div>

      <div style={ROW}>
        <div style={{ ...FIELD, flex: "1 1 260px" }}>
          <label htmlFor={fieldId("link")} style={LABEL}>
            링크 (works)
          </label>
          <input
            id={fieldId("link")}
            name="link"
            type="url"
            defaultValue={entry?.link ?? ""}
            placeholder="https://example.com"
            style={INPUT}
            disabled={pending}
          />
        </div>

        <div style={{ ...FIELD, flex: "0 0 180px" }}>
          <label htmlFor={fieldId("progress")} style={LABEL}>
            진행 상태 (labs)
          </label>
          <input
            id={fieldId("progress")}
            name="progress"
            type="text"
            maxLength={30}
            defaultValue={entry?.progress ?? ""}
            placeholder="예: 진행 중"
            style={INPUT}
            disabled={pending}
          />
        </div>
      </div>

      <div style={FIELD}>
        <label htmlFor={fieldId("tags")} style={LABEL}>
          태그
        </label>
        <input
          id={fieldId("tags")}
          name="tags"
          type="text"
          defaultValue={entry?.tags.join(", ") ?? ""}
          placeholder="쉼표로 구분 — 예: next-js, supabase"
          style={INPUT}
          disabled={pending}
        />
        <p style={HINT}>
          쉼표로 구분합니다. 태그당 20자, 항목당 10개까지입니다. 발행일은 공개로
          저장하는 시점에 자동으로 기록됩니다.
        </p>
      </div>

      {canUploadThumbnail ? (
        <ThumbnailField
          siteSlug={siteSlug}
          current={entry?.thumbnail ?? null}
          fieldId={fieldId}
          disabled={pending}
        />
      ) : null}

      {/*
        저장 줄은 창 바닥에 붙는다. 실패 문구는 버튼 **위**에 쌓는다 —
        옆에 두면 문구가 있고 없고에 따라 버튼이 좌우로 움직인다.
      */}
      <div style={STICKY_ACTIONS}>
        {!state.ok && state.message !== "" ? (
          <p role="status" aria-live="polite" style={messageStyle(false)}>
            {state.message}
          </p>
        ) : null}

        <div style={{ display: "flex", gap: "var(--space-2)" }}>
          {onCancel === undefined ? null : (
            <button
              type="button"
              style={SECONDARY_BUTTON_LG}
              disabled={pending}
              onClick={onCancel}
            >
              닫기
            </button>
          )}

          <button type="submit" style={PRIMARY_BUTTON} disabled={pending}>
            {pending ? "저장하는 중…" : editing ? "수정 저장" : "항목 추가"}
          </button>
        </div>
      </div>
    </form>
  );
}
