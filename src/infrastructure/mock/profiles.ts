import type { ActivityLevel } from "@/domain/activity/activity-event";
import type { ManagedApp } from "@/domain/app/app";
import type { MetricKey, MetricUnit } from "@/domain/metric/metric";

/**
 * 목 데이터의 **유일한 하드코딩 지점**이다.
 *
 * 등록 앱 2개(`weather` · `stamp`)와 앱마다의 지표 성격·이벤트 종류·콘텐츠 소재가 여기 있다.
 * 값 자체는 여기 있고, 값을 **만드는 규칙**은 `dataset.ts` 에 있다.
 * 앱을 늘리려면 `APP_PROFILES` 에 항목을 하나 더 넣으면 되고 나머지는 손대지 않는다.
 */

/** 지표 하나의 생성 규칙. 밋밋한 난수 대신 추세·주간 리듬·스파이크를 갖게 한다 */
export interface MetricProfile {
  readonly unit: MetricUnit;
  /** 창 시작일의 기준값 */
  readonly base: number;
  /** 창 전체에 걸친 상대 증가율. 음수면 우하향 */
  readonly growth: number;
  /** 완만한 파동의 진폭(비율). 값이 직선이 되지 않게 한다 */
  readonly wave: number;
  /** 잡음 폭(±비율) */
  readonly noise: number;
  /** 주말(토·일) 배율. 1 미만이면 주말에 줄어든다 */
  readonly weekendFactor: number;
  /** 스파이크 배율과 횟수. 창 안에서 한두 번만 튄다 */
  readonly spikeFactor: number;
  readonly spikeCount: number;
  readonly decimals: number;
  readonly min: number;
  readonly max: number;
}

/** 이벤트 한 종류. `{token}` · `{n}` · `{v}` 는 생성 시점에 치환된다 */
export interface EventKindProfile {
  readonly kind: string;
  readonly level: ActivityLevel;
  /** 뽑기 가중치. 클수록 자주 나온다 */
  readonly weight: number;
  readonly template: string;
  /** 이벤트를 일으킨 주체. `null` 이면 시스템이 한 일이라 actor 가 없다 */
  readonly actor: "ci" | "operator" | null;
}

export interface AppProfile {
  readonly app: ManagedApp;
  readonly metrics: Readonly<Record<MetricKey, MetricProfile>>;
  readonly eventKinds: readonly EventKindProfile[];
  /** 메시지·콘텐츠 제목의 `{token}` 자리에 들어가는 낱말 */
  readonly tokens: readonly string[];
  readonly contentTypes: readonly string[];
  readonly contentTitleSuffixes: readonly string[];
}

/** 운영자 이름. 이벤트 actor 와 콘텐츠 author 가 함께 쓴다 */
export const OPERATORS: readonly string[] = [
  "한지우",
  "오세훈",
  "정다인",
  "배수현",
  "노강민",
];

const WEATHER: AppProfile = {
  app: {
    id: "weather",
    name: "Weather",
    slug: "weather",
    status: "active",
    description: "날씨 조회 앱",
    registeredAt: "2025-03-11T02:15:00.000Z",
  },
  // 날씨 앱은 조회가 잦아 requests 가 크고, 리텐션은 낮다 — 필요할 때만 열어 보는 앱이다
  metrics: {
    activeUsers: {
      unit: "count",
      base: 7_200,
      growth: 0.22,
      wave: 0.05,
      noise: 0.05,
      weekendFactor: 0.88,
      spikeFactor: 1.25,
      spikeCount: 1,
      decimals: 0,
      min: 0,
      max: 1_000_000,
    },
    sessions: {
      unit: "count",
      base: 19_500,
      growth: 0.26,
      wave: 0.06,
      noise: 0.06,
      weekendFactor: 0.87,
      spikeFactor: 1.38,
      spikeCount: 1,
      decimals: 0,
      min: 0,
      max: 5_000_000,
    },
    requests: {
      unit: "count",
      base: 172_000,
      growth: 0.24,
      wave: 0.05,
      noise: 0.07,
      weekendFactor: 0.89,
      spikeFactor: 1.52,
      spikeCount: 1,
      decimals: 0,
      min: 0,
      max: 20_000_000,
    },
    errorRate: {
      unit: "percent",
      base: 0.55,
      growth: 0.04,
      wave: 0.12,
      noise: 0.3,
      weekendFactor: 1,
      spikeFactor: 3.8,
      spikeCount: 2,
      decimals: 2,
      min: 0.1,
      max: 3,
    },
    retention: {
      unit: "percent",
      base: 38.5,
      growth: 0.07,
      wave: 0.03,
      noise: 0.04,
      weekendFactor: 1,
      spikeFactor: 1.05,
      spikeCount: 0,
      decimals: 1,
      min: 5,
      max: 95,
    },
  },
  eventKinds: [
    {
      kind: "weather.station_synced",
      level: "info",
      weight: 8,
      template: "{token} 관측소 데이터 동기화 완료",
      actor: null,
    },
    {
      kind: "weather.alert_pushed",
      level: "warning",
      weight: 4,
      template: "{token} 호우 특보 푸시 {n}건 발송",
      actor: "operator",
    },
    {
      kind: "weather.fetch_failed",
      level: "error",
      weight: 3,
      template: "{token} 기상청 API 응답 실패 (재시도 {n}회)",
      actor: null,
    },
    {
      kind: "weather.cache_purged",
      level: "info",
      weight: 3,
      template: "{token} 예보 캐시 무효화",
      actor: "operator",
    },
    {
      kind: "deploy",
      level: "info",
      weight: 2,
      template: "weather-api {v} 배포 완료",
      actor: "ci",
    },
    {
      kind: "config.updated",
      level: "info",
      weight: 2,
      template: "예보 갱신 주기를 {n}분으로 변경",
      actor: "operator",
    },
  ],
  tokens: [
    "서울",
    "부산",
    "대구",
    "인천",
    "광주",
    "대전",
    "제주",
    "강릉",
    "전주",
    "창원",
  ],
  contentTypes: ["article", "alert-template", "region-guide", "push-message"],
  contentTitleSuffixes: [
    "주간 예보 카드",
    "호우 특보 안내문",
    "미세먼지 브리핑",
    "생활기상지수 가이드",
    "자외선 지수 안내",
    "기온 급강하 알림 문구",
  ],
};

const STAMP: AppProfile = {
  app: {
    id: "stamp",
    name: "Stamp",
    slug: "stamp",
    status: "active",
    description: "스탬프 적립 앱",
    registeredAt: "2025-09-02T05:40:00.000Z",
  },
  // 스탬프 앱은 재방문이 핵심이라 retention 이 높고 계속 오른다. 요청 수는 날씨 앱보다 훨씬 작다
  metrics: {
    activeUsers: {
      unit: "count",
      base: 2_600,
      growth: 0.35,
      wave: 0.05,
      noise: 0.06,
      weekendFactor: 0.74,
      spikeFactor: 1.3,
      spikeCount: 1,
      decimals: 0,
      min: 0,
      max: 1_000_000,
    },
    sessions: {
      unit: "count",
      base: 6_100,
      growth: 0.38,
      wave: 0.07,
      noise: 0.07,
      weekendFactor: 0.72,
      spikeFactor: 1.45,
      spikeCount: 1,
      decimals: 0,
      min: 0,
      max: 5_000_000,
    },
    requests: {
      unit: "count",
      base: 20_500,
      growth: 0.33,
      wave: 0.06,
      noise: 0.08,
      weekendFactor: 0.73,
      spikeFactor: 1.4,
      spikeCount: 1,
      decimals: 0,
      min: 0,
      max: 20_000_000,
    },
    errorRate: {
      unit: "percent",
      base: 0.92,
      growth: -0.28,
      wave: 0.14,
      noise: 0.28,
      weekendFactor: 1,
      spikeFactor: 2.9,
      spikeCount: 1,
      decimals: 2,
      min: 0.1,
      max: 3,
    },
    retention: {
      unit: "percent",
      base: 57.5,
      growth: 0.15,
      wave: 0.02,
      noise: 0.03,
      weekendFactor: 1,
      spikeFactor: 1.04,
      spikeCount: 0,
      decimals: 1,
      min: 5,
      max: 95,
    },
  },
  eventKinds: [
    {
      kind: "stamp.issued",
      level: "info",
      weight: 10,
      template: "{token} 스탬프 {n}개 적립",
      actor: null,
    },
    {
      kind: "stamp.redeemed",
      level: "info",
      weight: 6,
      template: "{token} 리워드 교환 {n}건 처리",
      actor: null,
    },
    {
      kind: "stamp.fraud_blocked",
      level: "warning",
      weight: 3,
      template: "{token} 중복 적립 시도 {n}건 차단",
      actor: null,
    },
    {
      kind: "stamp.campaign_started",
      level: "info",
      weight: 2,
      template: "{token} 주말 2배 적립 캠페인 시작",
      actor: "operator",
    },
    {
      kind: "stamp.sync_failed",
      level: "error",
      weight: 2,
      template: "{token} POS 연동 동기화 실패 (대기 {n}건)",
      actor: null,
    },
    {
      kind: "deploy",
      level: "info",
      weight: 2,
      template: "stamp-web {v} 배포 완료",
      actor: "ci",
    },
  ],
  tokens: [
    "성수 로스터리",
    "합정 베이커리",
    "판교 카페",
    "해운대 분식",
    "서면 디저트",
    "연남 브런치",
    "광안리 커피",
    "세종 티하우스",
    "수원 델리",
    "일산 도넛",
  ],
  contentTypes: ["campaign", "coupon", "notice", "reward-rule"],
  contentTitleSuffixes: [
    "주말 2배 적립 안내",
    "신규 가입 쿠폰",
    "리워드 교환 안내",
    "적립 규정 개정 공지",
    "시즌 스탬프북",
    "친구 초대 이벤트",
  ],
};

/** 등록된 앱. 순서가 화면의 기본 정렬 순서다 */
export const APP_PROFILES: readonly AppProfile[] = [WEATHER, STAMP];

/** 사용자 이름 생성용. 성 10 × 이름 12 = 120 조합이라 46명이 겹치지 않는다 */
export const SURNAMES: readonly { readonly korean: string; readonly roman: string }[] =
  [
    { korean: "김", roman: "kim" },
    { korean: "이", roman: "lee" },
    { korean: "박", roman: "park" },
    { korean: "최", roman: "choi" },
    { korean: "정", roman: "jung" },
    { korean: "강", roman: "kang" },
    { korean: "조", roman: "cho" },
    { korean: "윤", roman: "yoon" },
    { korean: "장", roman: "jang" },
    { korean: "임", roman: "lim" },
  ];

export const GIVEN_NAMES: readonly { readonly korean: string; readonly roman: string }[] =
  [
    { korean: "민준", roman: "minjun" },
    { korean: "서연", roman: "seoyeon" },
    { korean: "도윤", roman: "doyun" },
    { korean: "하은", roman: "haeun" },
    { korean: "지호", roman: "jiho" },
    { korean: "수아", roman: "sua" },
    { korean: "예준", roman: "yejun" },
    { korean: "채원", roman: "chaewon" },
    { korean: "시우", roman: "siwoo" },
    { korean: "유진", roman: "yujin" },
    { korean: "건우", roman: "gunwoo" },
    { korean: "지안", roman: "jian" },
  ];
