import type { Metadata } from 'next'
import { Playfair_Display, Inter } from 'next/font/google'
import './globals.css'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { cn } from "@/lib/utils";

const playfairDisplay = Playfair_Display({
  subsets: ['latin'],
  weight: ['400', '600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-display',
  display: 'swap',
})

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
  display: 'swap',
})

export const metadata: Metadata = {
  title: { default: 'Fork It', template: '%s · Fork It' },
  description: 'Your household recipe manager',
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  return (
    <html lang="en" className={cn(playfairDisplay.variable, inter.variable, "font-sans")}>
      <body>
        {user && <AppNav />}
        <main className={user ? 'pt-14' : ''}>
          {children}
        </main>
      </body>
    </html>
  )
}

function AppNav() {
  return (
    <header
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 50,
        height: '56px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 1.5rem',
        background: 'rgba(250, 247, 244, 0.92)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        borderBottom: '1px solid var(--border)',
      }}
    >
      {/* Logo */}
      <Link
        href="/"
        style={{
          fontFamily: 'var(--font-display)',
          fontStyle: 'italic',
          fontWeight: 400,
          fontSize: '1.35rem',
          letterSpacing: '-0.02em',
          color: 'var(--text)',
          textDecoration: 'none',
          lineHeight: 1,
        }}
      >
        Fork It
      </Link>

      {/* Nav links */}
      <nav style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
        <Link href="/" className="nav-link">Recipes</Link>
        <Link href="/import" className="nav-link">Import</Link>
        <Link href="/plan" className="nav-link">Plan</Link>
        <Link href="/shopping" className="nav-link">Shopping</Link>
        <Link href="/household" className="nav-link">Household</Link>
      </nav>
    </header>
  )
}
