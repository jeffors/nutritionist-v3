export type MetrikaGoal = 'consultation_submit' | 'guide_order_submit'

export interface YandexMetrikaInitParams {
  clickmap?: boolean
  trackLinks?: boolean
  accurateTrackBounce?: boolean
  webvisor?: boolean
  defer?: boolean
  trackHash?: boolean
  ecommerce?: boolean | string
}

export interface YandexMetrikaHitOptions {
  referer?: string
  title?: string
  params?: Record<string, unknown>
}

export type YandexMetrikaFn = {
  (counterId: number, method: 'init', params: YandexMetrikaInitParams): void
  (counterId: number, method: 'hit', url: string, options?: YandexMetrikaHitOptions): void
  (
    counterId: number,
    method: 'reachGoal',
    target: string,
    params?: Record<string, unknown>,
  ): void
  (counterId: number, method: 'params', params: Record<string, unknown>): void
  a?: unknown[][]
  l?: number
}

declare global {
  interface Window {
    ym?: YandexMetrikaFn
    __YM_COUNTER_ID__?: number
  }
}

export function parseMetrikaId(raw?: string | null): number | null {
  if (!raw) return null
  const trimmed = raw.trim()
  if (!/^[1-9]\d*$/.test(trimmed)) return null
  const parsed = Number(trimmed)
  return Number.isSafeInteger(parsed) ? parsed : null
}

export function getMetrikaId(): number | null {
  if (typeof window !== 'undefined' && typeof window.__YM_COUNTER_ID__ === 'number') {
    return window.__YM_COUNTER_ID__
  }
  return parseMetrikaId(process.env.NEXT_PUBLIC_YANDEX_METRIKA_ID)
}

export function isMetrikaEnabled(
  counterId: number | null = getMetrikaId(),
  nodeEnv: string | undefined = process.env.NODE_ENV,
  debugFlag: string | undefined = process.env.NEXT_PUBLIC_YANDEX_METRIKA_DEBUG,
): boolean {
  if (!counterId) return false
  return nodeEnv === 'production' || debugFlag === 'true'
}

export function trackPageView(url: string, referer?: string): void {
  if (typeof window === 'undefined') return
  const counterId = getMetrikaId()
  if (!counterId || !isMetrikaEnabled(counterId) || typeof window.ym !== 'function') return

  window.ym(counterId, 'hit', url, {
    ...(referer ? { referer } : {}),
    title: document.title,
  })
}

export function reachGoal(goal: MetrikaGoal, params?: Record<string, unknown>): void {
  if (typeof window === 'undefined') return
  const counterId = getMetrikaId()
  if (!counterId || !isMetrikaEnabled(counterId) || typeof window.ym !== 'function') return

  if (params && Object.keys(params).length > 0) {
    window.ym(counterId, 'reachGoal', goal, params)
  } else {
    window.ym(counterId, 'reachGoal', goal)
  }
}
