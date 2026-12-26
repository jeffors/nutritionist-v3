import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render } from 'react-email'
import ConsultationEmail from 'emails/consultation'
import {
  UTM_STORAGE_KEY,
  UTM_TTL_MS,
  captureUtmFromUrl,
  getExternalReferrer,
  getStoredUtm,
  hasUtmData,
  sanitizeUtmData,
} from '@/lib/analytics/utm'
import {
  isMetrikaEnabled,
  parseMetrikaId,
  reachGoal,
  trackPageView,
} from '@/lib/analytics/metrika'

describe('UTM attribution utilities', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('captures standard UTM params, yclid, landingPage, and external referrer', () => {
    const now = 1_700_000_000_000
    const params = new URLSearchParams(
      'utm_source=yandex&utm_medium=cpc&utm_campaign=vesna&utm_content=ad1&utm_term=diet&yclid=987654',
    )

    const saved = captureUtmFromUrl(params, '/services', {
      now,
      referrer: 'https://ya.ru/search?text=nutriciolog',
      currentOrigin: 'https://galimova-larisa.ru',
    })

    expect(saved).toEqual({
      utm_source: 'yandex',
      utm_medium: 'cpc',
      utm_campaign: 'vesna',
      utm_content: 'ad1',
      utm_term: 'diet',
      yclid: '987654',
      landingPage: '/services',
      referrer: 'https://ya.ru/search?text=nutriciolog',
    })

    expect(getStoredUtm(now + 1000)).toEqual(saved)
  })

  it('ignores same-origin referrer', () => {
    expect(
      getExternalReferrer(
        'https://galimova-larisa.ru/about',
        'https://galimova-larisa.ru',
      ),
    ).toBeUndefined()
  })

  it('follows last-touch model: overwrites on new UTM, preserves on direct return', () => {
    const t0 = 1_700_000_000_000

    captureUtmFromUrl(new URLSearchParams('utm_source=vk&utm_campaign=first'), '/', {
      now: t0,
      referrer: '',
      currentOrigin: 'https://galimova-larisa.ru',
    })

    // Subsequent internal navigation / direct visit without UTM keeps first UTM
    const afterDirect = captureUtmFromUrl(new URLSearchParams(''), '/guides/menu', {
      now: t0 + 60_000,
      referrer: '',
      currentOrigin: 'https://galimova-larisa.ru',
    })
    expect(afterDirect).toEqual({
      utm_source: 'vk',
      utm_campaign: 'first',
      landingPage: '/',
    })

    // New visit with UTM overwrites previous attribution (last-touch)
    const afterSecondAd = captureUtmFromUrl(
      new URLSearchParams('utm_source=telegram&utm_campaign=second'),
      '/services',
      {
        now: t0 + 120_000,
        referrer: 'https://t.me/channel',
        currentOrigin: 'https://galimova-larisa.ru',
      },
    )
    expect(afterSecondAd).toEqual({
      utm_source: 'telegram',
      utm_campaign: 'second',
      landingPage: '/services',
      referrer: 'https://t.me/channel',
    })
  })

  it('expires stored UTM after 30 days', () => {
    const t0 = 1_700_000_000_000

    captureUtmFromUrl(new URLSearchParams('utm_source=yandex'), '/', {
      now: t0,
      referrer: '',
      currentOrigin: 'https://galimova-larisa.ru',
    })

    expect(getStoredUtm(t0 + UTM_TTL_MS - 1)).toEqual({
      utm_source: 'yandex',
      landingPage: '/',
    })
    expect(getStoredUtm(t0 + UTM_TTL_MS)).toBeNull()
    expect(window.localStorage.getItem(UTM_STORAGE_KEY)).toBeNull()
  })

  it('handles corrupted localStorage safely', () => {
    window.localStorage.setItem(UTM_STORAGE_KEY, '{not-valid-json')
    expect(getStoredUtm()).toBeNull()
  })

  it('sanitizes, trims, and truncates UTM payload safely', () => {
    const longSource = 'a'.repeat(400)
    const sanitized = sanitizeUtmData({
      utm_source: `  ${longSource}  `,
      utm_medium: '   ',
      utm_campaign: 'spring',
      extraField: 'ignored',
    })

    expect(sanitized).toEqual({
      utm_source: 'a'.repeat(255),
      utm_campaign: 'spring',
    })
    expect(sanitizeUtmData({ utm_source: '   ' })).toBeUndefined()
    expect(hasUtmData(sanitized)).toBe(true)
    expect(hasUtmData({})).toBe(false)
  })
})

describe('Yandex Metrika utilities', () => {
  const originalEnv = { ...process.env }

  beforeEach(() => {
    delete window.ym
    delete window.__YM_COUNTER_ID__
  })

  afterEach(() => {
    process.env = { ...originalEnv }
  })

  it('validates counter ID strictly as positive integer', () => {
    expect(parseMetrikaId('12345678')).toBe(12345678)
    expect(parseMetrikaId(' 98765 ')).toBe(98765)
    expect(parseMetrikaId('')).toBeNull()
    expect(parseMetrikaId('0')).toBeNull()
    expect(parseMetrikaId('-123')).toBeNull()
    expect(parseMetrikaId('12345; alert(1)')).toBeNull()
  })

  it('enables only in production or when debug flag is explicitly true', () => {
    expect(isMetrikaEnabled(123456, 'production', 'false')).toBe(true)
    expect(isMetrikaEnabled(123456, 'development', 'false')).toBe(false)
    expect(isMetrikaEnabled(123456, 'development', 'true')).toBe(true)
    expect(isMetrikaEnabled(null, 'production', 'true')).toBe(false)
  })

  it('calls window.ym for reachGoal and trackPageView when enabled', () => {
    const ymMock = vi.fn()
    window.ym = ymMock
    window.__YM_COUNTER_ID__ = 99999999
    process.env.NEXT_PUBLIC_YANDEX_METRIKA_DEBUG = 'true'
    document.title = 'Услуги нутрициолога'

    trackPageView('/services?utm_source=vk', 'https://galimova-larisa.ru/')
    expect(ymMock).toHaveBeenCalledWith(99999999, 'hit', '/services?utm_source=vk', {
      referer: 'https://galimova-larisa.ru/',
      title: 'Услуги нутрициолога',
    })

    reachGoal('consultation_submit', { service: 'Консультация', utm_source: 'vk' })
    expect(ymMock).toHaveBeenCalledWith(99999999, 'reachGoal', 'consultation_submit', {
      service: 'Консультация',
      utm_source: 'vk',
    })
  })

  it('is a safe no-op when window.ym is absent or disabled', () => {
    window.__YM_COUNTER_ID__ = 99999999
    process.env.NEXT_PUBLIC_YANDEX_METRIKA_DEBUG = 'false'

    expect(() => reachGoal('guide_order_submit', { guide: 'Детокс' })).not.toThrow()
    expect(() => trackPageView('/guides')).not.toThrow()
  })
})

describe('ConsultationEmail UTM rendering', () => {
  it('renders UTM block when UTM fields are provided', async () => {
    const html = await render(
      ConsultationEmail({
        url: 'https://example.com/admin',
        name: 'Анна',
        phone: '+7 900 123-45-67',
        email: 'anna@example.com',
        messenger: 'telegram',
        service: 'Консультация',
        request: 'Хочу на консультацию по питанию',
        utm: {
          utm_source: 'yandex',
          utm_campaign: 'vesna',
          landingPage: '/services',
        },
      }),
    )

    expect(html).toContain('Источник перехода (UTM)')
    expect(html).toContain('utm_source')
    expect(html).toContain('yandex')
    expect(html).toContain('vesna')
    expect(html).toContain('/services')
  })

  it('omits UTM block when no UTM fields are provided', async () => {
    const html = await render(
      ConsultationEmail({
        url: 'https://example.com/admin',
        name: 'Анна',
        phone: '+7 900 123-45-67',
        email: 'anna@example.com',
        messenger: 'telegram',
        service: 'Консультация',
        request: 'Хочу на консультацию по питанию',
      }),
    )

    expect(html).not.toContain('Источник перехода (UTM)')
  })
})
