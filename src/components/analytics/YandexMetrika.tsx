'use client'

import { useEffect, useRef } from 'react'
import { usePathname, useSearchParams } from 'next/navigation'
import Script from 'next/script'
import { trackPageView } from '@/lib/analytics/metrika'
import { captureUtmFromUrl } from '@/lib/analytics/utm'

interface YandexMetrikaProps {
  counterId: number | null
  enabled: boolean
}

export function YandexMetrika({ counterId, enabled }: YandexMetrikaProps) {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const searchString = searchParams.toString()
  const currentUrl = searchString ? `${pathname}?${searchString}` : pathname
  const prevUrlRef = useRef<string | null>(null)

  useEffect(() => {
    captureUtmFromUrl(new URLSearchParams(searchString), pathname)
  }, [pathname, searchString])

  useEffect(() => {
    if (!enabled || !counterId) return

    window.__YM_COUNTER_ID__ = counterId

    if (prevUrlRef.current === null) {
      prevUrlRef.current = currentUrl
      return
    }

    if (prevUrlRef.current === currentUrl) return

    const referer = `${window.location.origin}${prevUrlRef.current}`
    prevUrlRef.current = currentUrl

    const frameId = window.requestAnimationFrame(() => {
      trackPageView(currentUrl, referer)
    })

    return () => window.cancelAnimationFrame(frameId)
  }, [counterId, currentUrl, enabled])

  if (!enabled || !counterId) {
    return null
  }

  return (
    <>
      <Script id="yandex-metrika" strategy="afterInteractive">
        {`
          window.__YM_COUNTER_ID__ = ${counterId};
          (function(m,e,t,r,i,k,a){
            m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)};
            m[i].l=1*new Date();
            for (var j = 0; j < document.scripts.length; j++) { if (document.scripts[j].src === r) { return; } }
            k=e.createElement(t),a=e.getElementsByTagName(t)[0],k.async=1,k.src=r,a.parentNode.insertBefore(k,a);
          })(window, document, 'script', 'https://mc.yandex.ru/metrika/tag.js', 'ym');

          ym(${counterId}, 'init', {
            clickmap: true,
            trackLinks: true,
            accurateTrackBounce: true,
            webvisor: true
          });
        `}
      </Script>
      <noscript>
        <div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`https://mc.yandex.ru/watch/${counterId}`}
            style={{ position: 'absolute', left: '-9999px' }}
            alt=""
          />
        </div>
      </noscript>
    </>
  )
}
