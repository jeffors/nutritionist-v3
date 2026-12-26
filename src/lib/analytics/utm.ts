import { z } from 'zod'

export const UTM_STORAGE_KEY = 'utm_attribution_v1'
export const UTM_TTL_MS = 30 * 24 * 60 * 60 * 1000 // 30 days

export const TRACKED_UTM_PARAMS = [
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_content',
  'utm_term',
  'yclid',
] as const

export const ALL_UTM_FIELDS = [...TRACKED_UTM_PARAMS, 'landingPage', 'referrer'] as const

const MAX_PARAM_LENGTH = 255
const MAX_URL_LENGTH = 1000

const normalizeString = (maxLength: number) =>
  z.preprocess((val) => {
    if (typeof val !== 'string') return undefined
    const trimmed = val.trim()
    if (!trimmed) return undefined
    return trimmed.slice(0, maxLength)
  }, z.string().max(maxLength).optional())

export const utmSchema = z.object({
  utm_source: normalizeString(MAX_PARAM_LENGTH),
  utm_medium: normalizeString(MAX_PARAM_LENGTH),
  utm_campaign: normalizeString(MAX_PARAM_LENGTH),
  utm_content: normalizeString(MAX_PARAM_LENGTH),
  utm_term: normalizeString(MAX_PARAM_LENGTH),
  yclid: normalizeString(MAX_PARAM_LENGTH),
  landingPage: normalizeString(MAX_URL_LENGTH),
  referrer: normalizeString(MAX_URL_LENGTH),
})

export type UtmData = z.infer<typeof utmSchema>

interface StoredUtmRecord extends UtmData {
  savedAt: number
  expiresAt: number
}

type SearchParamsLike = Pick<URLSearchParams, 'get'>

export function hasUtmData(
  utm?: Partial<Record<(typeof ALL_UTM_FIELDS)[number], string | null | undefined>> | null,
): boolean {
  if (!utm) return false
  return ALL_UTM_FIELDS.some((key) => {
    const val = utm[key]
    return typeof val === 'string' && val.trim().length > 0
  })
}

export function sanitizeUtmData(raw: unknown): UtmData | undefined {
  if (!raw || typeof raw !== 'object') return undefined
  const parsed = utmSchema.safeParse(raw)
  if (!parsed.success) return undefined

  const cleaned: UtmData = {}
  for (const key of ALL_UTM_FIELDS) {
    const value = parsed.data[key]
    if (value) {
      cleaned[key] = value
    }
  }

  return hasUtmData(cleaned) ? cleaned : undefined
}

export function extractUtmFromSearchParams(searchParams: SearchParamsLike): UtmData {
  const result: UtmData = {}

  for (const key of TRACKED_UTM_PARAMS) {
    const rawValue = searchParams.get(key)
    if (rawValue) {
      const trimmed = rawValue.trim()
      if (trimmed) {
        result[key] = trimmed.slice(0, MAX_PARAM_LENGTH)
      }
    }
  }

  return result
}

export function getExternalReferrer(
  referrer: string = typeof document !== 'undefined' ? document.referrer : '',
  currentOrigin: string = typeof window !== 'undefined' ? window.location.origin : '',
): string | undefined {
  const trimmed = referrer.trim()
  if (!trimmed) return undefined

  try {
    const refUrl = new URL(trimmed)
    if (currentOrigin && refUrl.origin === currentOrigin) {
      return undefined
    }
    return trimmed.slice(0, MAX_URL_LENGTH)
  } catch {
    return undefined
  }
}

export function getStoredUtm(now: number = Date.now()): UtmData | null {
  if (typeof window === 'undefined') return null

  try {
    const raw = window.localStorage.getItem(UTM_STORAGE_KEY)
    if (!raw) return null

    const parsed = JSON.parse(raw) as Partial<StoredUtmRecord>
    if (typeof parsed.expiresAt !== 'number' || parsed.expiresAt <= now) {
      window.localStorage.removeItem(UTM_STORAGE_KEY)
      return null
    }

    const sanitized = sanitizeUtmData(parsed)
    if (!sanitized) {
      window.localStorage.removeItem(UTM_STORAGE_KEY)
      return null
    }

    return sanitized
  } catch {
    return null
  }
}

export function captureUtmFromUrl(
  searchParams: SearchParamsLike,
  pathname: string,
  options?: { now?: number; referrer?: string; currentOrigin?: string },
): UtmData | null {
  if (typeof window === 'undefined') return null

  const now = options?.now ?? Date.now()
  const extracted = extractUtmFromSearchParams(searchParams)
  const hasTrackedParams = TRACKED_UTM_PARAMS.some((key) => Boolean(extracted[key]))
  const externalReferrer = getExternalReferrer(options?.referrer, options?.currentOrigin)
  const landingPage = pathname.trim().slice(0, MAX_URL_LENGTH) || '/'

  // Last-touch model: overwrite stored attribution when any UTM/yclid param is present
  if (hasTrackedParams) {
    const record: StoredUtmRecord = {
      ...extracted,
      landingPage,
      ...(externalReferrer ? { referrer: externalReferrer } : {}),
      savedAt: now,
      expiresAt: now + UTM_TTL_MS,
    }

    try {
      window.localStorage.setItem(UTM_STORAGE_KEY, JSON.stringify(record))
    } catch {
      // Ignore storage quota or private mode errors
    }

    return sanitizeUtmData(record) ?? null
  }

  // No UTM in current URL: keep existing attribution if still valid
  const existing = getStoredUtm(now)
  if (existing) {
    return existing
  }

  // First visit without UTM, but with an external referrer: store referrer + landing page
  if (externalReferrer) {
    const record: StoredUtmRecord = {
      landingPage,
      referrer: externalReferrer,
      savedAt: now,
      expiresAt: now + UTM_TTL_MS,
    }

    try {
      window.localStorage.setItem(UTM_STORAGE_KEY, JSON.stringify(record))
    } catch {
      // Ignore storage errors
    }

    return sanitizeUtmData(record) ?? null
  }

  return null
}
