/**
 * 시드 기반 결정적 의사난수.
 *
 * **표준 난수(전역 난수 함수)를 쓰지 않는다.** 서버 렌더에서 만든 값과 이후 렌더 값이 달라지면
 * 화면이 새로고침마다 흔들리고 하이드레이션 불일치가 난다. 같은 시드는 언제나 같은 수열을 낸다.
 *
 * 알고리즘은 mulberry32 다 — 상태가 32비트 하나뿐이라 구현이 짧고, 주기가 2^32 라
 * 목 데이터 규모(수천 건)에서는 반복이 보이지 않는다. 암호용이 아니다.
 */

/** mulberry32. 같은 seed 는 같은 수열을 낸다. 반환값은 [0, 1) */
export function createRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

/** FNV-1a 32비트. 문자열 키를 시드 숫자로 바꾼다 */
export function hashSeed(text: string): number {
  let hash = 0x811c9dc5;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
}

/** [min, max) 정수 */
export function intBetween(
  random: () => number,
  min: number,
  max: number,
): number {
  if (max <= min) {
    return min;
  }
  return min + Math.floor(random() * (max - min));
}

/** 목록에서 하나를 고른다. 빈 목록이면 fallback */
export function pick<T>(random: () => number, items: readonly T[], fallback: T): T {
  if (items.length === 0) {
    return fallback;
  }
  return items[intBetween(random, 0, items.length)];
}

/** Fisher-Yates. 원본을 바꾸지 않는다 */
export function shuffle<T>(items: readonly T[], random: () => number): readonly T[] {
  const result = items.slice();
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swap = intBetween(random, 0, index + 1);
    const held = result[index];
    result[index] = result[swap];
    result[swap] = held;
  }
  return result;
}

/**
 * 가중치대로 값을 배분한 뒤 섞는다.
 *
 * 확률 추첨이 아니라 **개수 배분**이라 값마다 최소 1건이 보장된다.
 * 추첨으로 하면 40명 중 `blocked` 가 0명이 나오는 실행이 생기고, 그때 화면의 상태 필터가 빈다.
 */
export function distribute<T>(
  count: number,
  weights: readonly { readonly value: T; readonly weight: number }[],
  random: () => number,
): readonly T[] {
  if (count <= 0 || weights.length === 0) {
    return [];
  }
  const total = weights.reduce((sum, one) => sum + one.weight, 0);
  const pool: T[] = [];
  for (const one of weights) {
    const share = Math.max(1, Math.round((count * one.weight) / total));
    for (let index = 0; index < share; index += 1) {
      pool.push(one.value);
    }
  }
  while (pool.length < count) {
    pool.push(weights[0].value);
  }
  return shuffle(pool.slice(0, count), random);
}
