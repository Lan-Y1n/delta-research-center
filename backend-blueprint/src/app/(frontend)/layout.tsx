import type { Metadata } from 'next'
import { ThemeProvider } from 'next-themes'
import React from 'react'
import './globals.css'

export const metadata: Metadata = {
  title: {
    default: '德尔塔研究中心 · DELTA RESEARCH CENTER',
    template: '%s · 德尔塔研究中心',
  },
  description: '德尔塔研究中心（Delta Research Center）— 基础科学前沿与跨域战略科研机构公开门户。',
  icons: {
    icon: '/favicon.svg',
  },
}

export default function FrontendRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <body className="min-h-screen antialiased selection:bg-klein selection:text-white">
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem>
          {children}
        </ThemeProvider>
      </body>
    </html>
  )
}
