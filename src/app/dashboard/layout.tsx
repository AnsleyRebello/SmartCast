'use client'

import { useAuth } from '@/lib/auth-context'
import { useRouter, usePathname } from 'next/navigation'
import { useEffect } from 'react'
import Link from 'next/link'
import { Home, Radio, Users, Sparkles, Settings, Zap, Plus, BarChart3 } from 'lucide-react'
import { cn } from '@/lib/utils'

const navItems = [
  { href: '/dashboard', icon: Home, label: 'Home' },
  { href: '/dashboard/webinars', icon: Radio, label: 'Webinars' },
  { href: '/dashboard/leads', icon: Users, label: 'Leads' },
  { href: '/dashboard/agents', icon: Sparkles, label: 'Ai-Agents' },
  { href: '/dashboard/analytics', icon: BarChart3, label: 'Analytics' },
  { href: '/dashboard/settings', icon: Settings, label: 'Settings' },
]

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth()
  const router = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    if (!loading && !user) router.push('/login')
  }, [user, loading, router])

  if (loading) {
    return <div className="min-h-screen bg-black flex items-center justify-center"><div className="text-zinc-500">Loading...</div></div>
  }

  if (!user) return null

  const currentLabel = navItems.find(n => pathname === n.href || (n.href !== '/dashboard' && pathname.startsWith(n.href)))?.label || 'Home'

  return (
    <div className="min-h-screen bg-black flex">
      {/* Sidebar */}
      <aside className="w-16 border-r border-zinc-800 flex flex-col items-center py-4 gap-1 fixed h-full bg-black z-50">
        <Link href="/" className="mb-6">
          <div className="w-8 h-8 flex items-center justify-center text-zinc-400 hover:text-white">
            <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 2L2 7l10 5 10-5-10-5z" />
              <path d="M2 17l10 5 10-5" />
              <path d="M2 12l10 5 10-5" />
            </svg>
          </div>
        </Link>
        {navItems.map(item => {
          const active = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href))
          return (
            <Link key={item.href} href={item.href}
              className={cn(
                'w-10 h-10 rounded-lg flex items-center justify-center transition-colors',
                active ? 'bg-purple-600 text-white' : 'text-zinc-500 hover:text-white hover:bg-zinc-800'
              )}
              title={item.label}
            >
              <item.icon className="w-5 h-5" />
            </Link>
          )
        })}
        <div className="mt-auto mb-4">
          <div className="w-8 h-8 rounded-full bg-purple-600 flex items-center justify-center text-white text-sm font-medium">
            {user.full_name?.[0]?.toUpperCase() || user.email[0].toUpperCase()}
          </div>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 ml-16">
        {/* Top bar */}
        <header className="h-14 border-b border-zinc-800 flex items-center justify-between px-6 sticky top-0 bg-black/80 backdrop-blur-sm z-40">
          <div className="bg-zinc-800 px-4 py-1.5 rounded-lg text-sm text-zinc-300">{currentLabel}</div>
          <div className="flex items-center gap-3">
            <Link href="/dashboard/agents"
              className="w-9 h-9 rounded-lg bg-purple-600 flex items-center justify-center text-white hover:bg-purple-700 transition">
              <Zap className="w-4 h-4" />
            </Link>
            <Link href="/dashboard/webinars/new"
              className="flex items-center gap-2 bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-white px-4 py-2 rounded-lg text-sm transition">
              <Plus className="w-4 h-4" /> Create Webinar
            </Link>
          </div>
        </header>
        <div className="p-6">
          {children}
        </div>
      </main>
    </div>
  )
}
