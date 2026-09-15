"use client";

import { useState } from "react";

import { EntryForm } from "@/presentation/features/site/EntryForm";
import { PRIMARY_BUTTON } from "@/presentation/features/site/form-styles";
import { Modal } from "@/presentation/features/site/Modal";

export interface NewEntryButtonProps {
  siteSlug: string;
  menuSlug: string;
  /** 사람이 읽는 메뉴 이름. 창 머리글에 쓴다 */
  menuLabel: string;
  siteName: string;
  canUploadThumbnail: boolean;
}

/**
 * 콘텐츠를 추가하는 버튼과 그 버튼이 여는 창.
 *
 * **폼을 페이지에 펼쳐 두지 않는다.** 추가 폼은 입력 열 몇 칸에 본문 미리보기까지 갖고
 * 있어, 목록 위에 상시로 두면 화면의 절반을 쓰면서 **글을 읽으러 온 사람에게도** 빈
 * 입력칸을 보인다. 이 화면에서 더 자주 하는 일은 있는 글을 고치는 쪽이다.
 *
 * 수정 창(`EntryRow`)과 같은 규칙이다 — 창이 닫히면 폼을 떼어 내고, 저장하면 창이 닫히며
 * 완료 알림이 뜬다. 폼을 붙여 둔 채로 두면 다음에 열 때 지난번에 적던 값이 남아 있다.
 */
export function NewEntryButton({
  siteSlug,
  menuSlug,
  menuLabel,
  siteName,
  canUploadThumbnail,
}: NewEntryButtonProps) {
  const [adding, setAdding] = useState(false);

  return (
    <>
      <button
        type="button"
        style={PRIMARY_BUTTON}
        onClick={() => setAdding(true)}
      >
        새 콘텐츠
      </button>

      <Modal
        open={adding}
        title="새 콘텐츠"
        description={`${siteName} · '${menuLabel}' 메뉴에 추가합니다`}
        onClose={() => setAdding(false)}
      >
        {adding ? (
          <EntryForm
            siteSlug={siteSlug}
            menuSlug={menuSlug}
            canUploadThumbnail={canUploadThumbnail}
            onCancel={() => setAdding(false)}
            onSaved={() => setAdding(false)}
          />
        ) : null}
      </Modal>
    </>
  );
}
