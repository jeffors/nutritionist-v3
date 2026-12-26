import React, { Suspense } from 'react'
import './styles.css'
import { Inter, Merriweather } from 'next/font/google'
import { Footer } from '@/components/layout/Footer'
import Header from '@/components/layout/Header'
import { draftMode } from 'next/headers'
import { PreviewBanner } from '@/components/chrome/PreviewBanner'
import { CookieBanner } from '@/components/chrome/CookieBanner'
import { YandexMetrika } from '@/components/analytics/YandexMetrika'
import { isMetrikaEnabled, parseMetrikaId } from '@/lib/analytics/metrika'

const inter = Inter({ subsets: ['latin', 'cyrillic'], variable: '--font-inter' })
const merriweather = Merriweather({
  subsets: ['latin', 'cyrillic'],
  variable: '--font-merriweather',
  style: ['normal', 'italic'],
})
export const metadata = {
  metadataBase: new URL('https://galimova-larisa.ru/'),
  description:
    'Клинический нутрициолог с высшим медицинским образованием. Помогает людям обрести здоровье и энергию через осознанное питание.',
  title: 'Лариса Галимова - Сайт нутрициолога',
}

export default async function RootLayout(props: { children: React.ReactNode }) {
  const { children } = props
  const { isEnabled: isDraftMode } = await draftMode()
  const metrikaId = parseMetrikaId(process.env.NEXT_PUBLIC_YANDEX_METRIKA_ID)
  const metrikaEnabled = !isDraftMode && isMetrikaEnabled(metrikaId)

  return (
    <html lang="ru" className={`${inter.variable} ${merriweather.variable} antialiased`}>
      <body>
        <Suspense fallback={null}>
          <YandexMetrika counterId={metrikaId} enabled={metrikaEnabled} />
        </Suspense>
        {isDraftMode && <PreviewBanner currentPath="/" />}
        <Header />
        <main>{children}</main>
        <CookieBanner />
        <Footer />
      </body>
    </html>
  )
}
