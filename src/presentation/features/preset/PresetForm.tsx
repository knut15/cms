"use client";

import type { CSSProperties } from "react";
import { useActionState, useEffect, useRef, useState } from "react";

import type { Preset } from "@/domain/preset/preset";
import { THUMBNAIL_MAX_BYTES, THUMBNAIL_TYPES } from "@/domain/site/thumbnail";
import { useNotifiedAction } from "@/presentation/features/notice/notice";
import { updatePresetAction } from "@/presentation/features/preset/actions";
import type { FormState } from "@/presentation/features/site/form-state";
import { EMPTY_FORM_STATE } from "@/presentation/features/site/form-state";
import {
  FIELD,
  HINT,
  INPUT,
  LABEL,
  PRIMARY_BUTTON,
  ROW,
  SECONDARY_BUTTON,
  SELECT,
  STACK,
  messageStyle,
} from "@/presentation/features/site/form-styles";
import { checkThumbnailFile } from "@/presentation/features/site/thumbnail-guard";

export interface PresetFormProps {
  siteSlug: string;
  /** 전부. 셀렉트로 고르는 대상이라 한 장이 아니라 목록을 받는다 */
  presets: readonly Preset[];
  canUploadPhoto: boolean;
  /** 저장이 끝난 순간. 창 안에서 쓸 때 그 창을 닫는 데 쓴다 */
  onSaved?: () => void;
}

const ACCEPT = Object.keys(THUMBNAIL_TYPES).join(",");
const EXTENSIONS = Object.values(THUMBNAIL_TYPES).join(" · ");
const MAX_MB = Math.round(THUMBNAIL_MAX_BYTES / 1024 / 1024);

/** `01-oslo` → `01`. 화면에 찍히는 번호이자 목록의 자리다 */
function numberOf(stem: string): string {
  return stem.split("-")[0];
}

/**
 * 프리셋 한 장을 고치는 폼.
 *
 * **셀렉트로 대상을 고른다.** 열두 장이 자리가 정해진 레코드라, 목록을 늘어놓고 하나씩
 * 펼치는 것보다 번호로 골라 한 장을 보는 쪽이 이 데이터의 모양에 맞는다.
 *
 * 고른 장이 바뀌면 **입력을 통째로 다시 마운트한다**(`key`). 입력값을 effect 로
 * 되돌리려 하면 그 장의 값이 한 박자 늦게 들어오고, React 도 그 방식을 막는다
 * (`react-hooks/set-state-in-effect`). 자리가 바뀐 것을 새 폼으로 보는 편이 정확하다.
 */
export function PresetForm({
  siteSlug,
  presets,
  canUploadPhoto,
  onSaved,
}: PresetFormProps) {
  const [stem, setStem] = useState(presets[0]?.stem ?? "");
  const selected = presets.find((preset) => preset.stem === stem) ?? presets[0];

  if (selected === undefined) {
    return <p style={HINT}>프리셋이 없습니다.</p>;
  }

  return (
    <PresetFields
      key={selected.stem}
      siteSlug={siteSlug}
      preset={selected}
      presets={presets}
      canUploadPhoto={canUploadPhoto}
      onSelect={setStem}
      onSaved={onSaved}
    />
  );
}

/**
 * 고른 한 장의 입력들. **부모가 `key` 로 갈아 끼우므로 uncontrolled 로 둔다** —
 * 마운트할 때 그 장의 값이 `defaultValue` 로 들어가고, 고르던 사진도 함께 버려진다.
 */
function PresetFields({
  siteSlug,
  preset,
  presets,
  canUploadPhoto,
  onSelect,
  onSaved,
}: {
  siteSlug: string;
  preset: Preset;
  presets: readonly Preset[];
  canUploadPhoto: boolean;
  onSelect: (stem: string) => void;
  onSaved?: () => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [picked, setPicked] = useState<{ url: string; name: string } | null>(
    null,
  );
  /** 받을 수 없는 파일을 골랐을 때의 문구 (`ThumbnailField` 와 같은 이유) */
  const [rejected, setRejected] = useState<string | null>(null);

  const [state, formAction, pending] = useActionState<FormState, FormData>(
    useNotifiedAction(updatePresetAction, onSaved),
    EMPTY_FORM_STATE,
  );

  /* 브라우저가 잡아 둔 자원이라 직접 놓아 줘야 한다 */
  useEffect(() => {
    if (picked === null) return;
    return () => URL.revokeObjectURL(picked.url);
  }, [picked]);

  const preview = picked?.url ?? photoUrl(siteSlug, preset.before);

  return (
    <form action={formAction} style={STACK}>
      <input type="hidden" name="siteSlug" value={siteSlug} />
      <input type="hidden" name="stem" value={preset.stem} />

      <div style={ROW}>
        <div style={{ ...FIELD, flex: "0 0 170px" }}>
          <label htmlFor="preset-stem" style={LABEL}>
            번호
          </label>
          <select
            id="preset-stem"
            value={preset.stem}
            onChange={(event) => onSelect(event.target.value)}
            style={SELECT}
            disabled={pending}
          >
            {presets.map((item) => (
              <option key={item.stem} value={item.stem}>
                {numberOf(item.stem)} · {item.name}
              </option>
            ))}
          </select>
        </div>

        <div style={{ ...FIELD, flex: "1 1 200px" }}>
          <label htmlFor="preset-name" style={LABEL}>
            이름
          </label>
          <input
            id="preset-name"
            name="name"
            type="text"
            required
            maxLength={20}
            defaultValue={preset.name}
            placeholder="레이캬비크"
            style={INPUT}
            disabled={pending}
          />
        </div>

        <div style={{ ...FIELD, flex: "1 1 200px" }}>
          <label htmlFor="preset-mood" style={LABEL}>
            날씨·시간대
          </label>
          <input
            id="preset-mood"
            name="mood"
            type="text"
            maxLength={20}
            defaultValue={preset.mood}
            placeholder="겨울 흐린 날"
            style={INPUT}
            disabled={pending}
          />
        </div>
      </div>

      <div style={FIELD}>
        <span style={LABEL}>사진 (보정 전)</span>

        <div style={PREVIEW_ROW}>
          {preview === "" ? (
            <span style={{ ...PREVIEW, ...EMPTY_PREVIEW }}>
              사이트가 가진 파일이라
              <br />
              여기서는 보이지 않습니다
            </span>
          ) : (
            /* eslint-disable-next-line @next/next/no-img-element --
               blob: 과 이 앱의 route 를 함께 그린다. next/image 는 blob: 을 최적화하지
               못하고, 편집 중에만 보이는 미리보기라 그럴 이유도 없다 */
            <img
              src={preview}
              alt={`${preset.name} 보정 전 사진`}
              style={PREVIEW}
            />
          )}

          <div style={{ minWidth: 0 }}>
            <p style={{ ...HINT, wordBreak: "break-all" }}>
              {picked?.name ?? preset.before}
            </p>

            {canUploadPhoto ? (
              <>
                <input
                  ref={fileRef}
                  id="preset-photo"
                  name="photo"
                  type="file"
                  accept={ACCEPT}
                  /* 버튼이 포커스를 받는다 (`ThumbnailField` 와 같은 이유) */
                  tabIndex={-1}
                  style={VISUALLY_HIDDEN}
                  disabled={pending}
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file === undefined) {
                      setPicked(null);
                      setRejected(null);
                      return;
                    }

                    // 서버 액션의 본문 상한에 걸리기 전에 여기서 막는다
                    const problem = checkThumbnailFile(file);
                    if (problem !== null) {
                      setRejected(problem);
                      setPicked(null);
                      event.target.value = "";
                      return;
                    }

                    setRejected(null);
                    setPicked({
                      url: URL.createObjectURL(file),
                      name: file.name,
                    });
                  }}
                />
                <button
                  type="button"
                  style={{ ...SECONDARY_BUTTON, marginTop: "var(--space-2)" }}
                  disabled={pending}
                  onClick={() => fileRef.current?.click()}
                >
                  사진 선택
                </button>
                <p style={HINT}>
                  {EXTENSIONS} · 최대 {MAX_MB}MB. 보정 후 사진은 바뀌지 않습니다
                  — 그쪽은 <code>presets/</code> 의 파이썬이 만듭니다.
                </p>

                {rejected === null ? null : (
                  <p role="status" aria-live="polite" style={messageStyle(false)}>
                    {rejected}
                  </p>
                )}
              </>
            ) : (
              <p style={HINT}>지금 배선에서는 사진을 둘 곳이 없습니다.</p>
            )}
          </div>
        </div>
      </div>

      <div style={FIELD}>
        <label htmlFor="preset-note" style={LABEL}>
          분위기 설명
        </label>
        <input
          id="preset-note"
          name="note"
          type="text"
          maxLength={60}
          defaultValue={preset.note}
          placeholder="색이 거의 지워진, 조용하고 축축한 겨울"
          style={INPUT}
          disabled={pending}
        />
        <p style={HINT}>사진 아래에 한 줄로 나옵니다. 60자까지입니다.</p>
      </div>

      <div
        style={{ display: "flex", alignItems: "center", gap: "var(--space-3)" }}
      >
        <button type="submit" style={PRIMARY_BUTTON} disabled={pending}>
          {pending ? "저장하는 중…" : "저장"}
        </button>

        {/* 실패만 그 자리에 남긴다. 성공은 완료 창이 알린다 */}
        {!state.ok && state.message !== "" ? (
          <p role="status" aria-live="polite" style={messageStyle(false)}>
            {state.message}
          </p>
        ) : null}
      </div>
    </form>
  );
}

/**
 * 사이트의 `public/` 파일을 CMS 화면에서 본다.
 *
 * 썸네일 경로(`/thumbnails/…`)는 CMS 의 미리보기 route 가 내보내지만, 그 밖의 경로
 * (`/demo/…` 같은 원래 파일)는 **사이트가 직접 서빙하는 주소**라 CMS 가 읽을 수 없다.
 * 그때는 빈 자리에 그 사실을 적는다 — 없는 그림을 지어내지 않는다.
 */
function photoUrl(siteSlug: string, path: string): string {
  return path.startsWith("/thumbnails/")
    ? `/sites/${siteSlug}/thumbnail?path=${encodeURIComponent(path)}`
    : "";
}

const PREVIEW_ROW: CSSProperties = {
  display: "flex",
  alignItems: "flex-start",
  gap: "var(--space-4)",
  flexWrap: "wrap",
};

/** 사이트 화면의 비율(`860/1152`)을 그대로 쓴다 — 세로로 긴 사진이다 */
const PREVIEW: CSSProperties = {
  display: "block",
  width: 150,
  aspectRatio: "860 / 1152",
  objectFit: "contain",
  borderRadius: "var(--radius-md)",
  border: "1px solid var(--color-border-strong)",
  background: "var(--color-bg-canvas)",
};

const EMPTY_PREVIEW: CSSProperties = {
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  padding: "var(--space-3)",
  textAlign: "center",
  lineHeight: 1.5,
  fontSize: "var(--font-size-caption)",
  color: "var(--color-text-muted)",
};

/** 파일 입력을 화면에서만 감춘다 (`ThumbnailField` 와 같은 이유) */
const VISUALLY_HIDDEN: CSSProperties = {
  position: "absolute",
  width: 1,
  height: 1,
  padding: 0,
  margin: -1,
  overflow: "hidden",
  clipPath: "inset(50%)",
  whiteSpace: "nowrap",
  border: 0,
};
