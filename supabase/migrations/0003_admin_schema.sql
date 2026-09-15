-- 화면에서 관리하는 관리자 allowlist.
--
-- `ADMIN_EMAILS` 환경 변수와 **함께** 쓴다. 두 목록을 합친 것이 통과 대상이고,
-- 환경 변수 쪽은 앱이 고칠 수 없어 화면에서 지워지지 않는다 —
-- 이 표를 통째로 비워도 아무도 못 들어가는 상태가 생기지 않게 하는 안전장치다.
--
-- 아직 실제 Supabase 프로젝트에 적용해 검증한 적이 없다. 적용 전에 검토하라.

create table if not exists public.cms_admins (
  -- 소문자로 정규화해 저장한다. 대소문자만 다른 중복을 막는다
  email    text        primary key
             check (email = lower(email) and position('@' in email) > 1),
  added_at timestamptz not null default now()
);

-- RLS
--
-- **이 표에는 이메일 주소가 들어간다.** 정책을 붙이지 않고 RLS 만 켜면
-- anon·authenticated 키로는 한 줄도 읽히지 않는다. 서버가 secret 키로만 읽는다.
alter table public.cms_admins enable row level security;
