import { Geist, Geist_Mono, Noto_Sans_Arabic, Noto_Sans_JP, Noto_Sans_SC } from 'next/font/google'
import './globals.css'

const geistSans = Geist({ subsets: ['latin'], variable: '--font-geist-sans' })
const geistMono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono' })
const notoSansArabic = Noto_Sans_Arabic({ subsets: ['arabic', 'latin'], variable: '--font-noto-sans-arabic' })
const notoSansJapanese = Noto_Sans_JP({ weight: '400', variable: '--font-noto-sans-jp', preload: false })
const notoSansChinese = Noto_Sans_SC({ weight: '400', variable: '--font-noto-sans-sc', preload: false })

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en" className={`${geistSans.variable} ${geistMono.variable} ${notoSansArabic.variable} ${notoSansJapanese.variable} ${notoSansChinese.variable} bg-background`}><body className="min-h-screen bg-background font-sans antialiased">{children}</body></html>
}
