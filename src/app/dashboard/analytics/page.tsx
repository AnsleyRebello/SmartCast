'use client'

import { useState, useEffect, useCallback } from 'react'
import { apiFetch } from '@/lib/api-client'
import { BarChart3, Eye, Users, MessageSquare, TrendingUp, Zap } from 'lucide-react'

interface Stats {
  webinarCount: number
  leadCount: number
  agentCount: number
  totalViews: number
  totalQuestions: number
  totalConversions: number
  conversionRate: number
  engagementRate: number
}

export default function AnalyticsPage() {
  const [stats, setStats] = useState<Stats | null>(null)
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    try {
      const data = await apiFetch('/api/analytics')
      setStats(data)
    } catch { /* ignore */ } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  if (loading) return <div className="text-zinc-500">Loading...</div>

  const cards = [
    { icon: Eye, label: 'Total Views', value: stats?.totalViews ?? 0, color: 'text-blue-400' },
    { icon: Users, label: 'Total Leads', value: stats?.leadCount ?? 0, color: 'text-green-400' },
    { icon: MessageSquare, label: 'Questions Asked', value: stats?.totalQuestions ?? 0, color: 'text-yellow-400' },
    { icon: TrendingUp, label: 'Conversion Rate', value: `${stats?.conversionRate ?? 0}%`, color: 'text-purple-400' },
    { icon: BarChart3, label: 'Engagement Rate', value: `${stats?.engagementRate ?? 0}%`, color: 'text-cyan-400' },
    { icon: Zap, label: 'AI Agents', value: stats?.agentCount ?? 0, color: 'text-orange-400' },
  ]

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Analytics</h1>

      <div className="grid grid-cols-3 gap-4 mb-8">
        {cards.map((card, i) => (
          <div key={i} className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
            <div className="flex items-center gap-3 mb-3">
              <card.icon className={`w-5 h-5 ${card.color}`} />
              <span className="text-zinc-400 text-sm">{card.label}</span>
            </div>
            <div className="text-3xl font-bold">{card.value}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-6">
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6">
          <h3 className="font-semibold mb-4">Webinar Performance</h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-zinc-400 text-sm">Total Webinars</span>
              <span className="font-medium">{stats?.webinarCount ?? 0}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-zinc-400 text-sm">Avg Views per Webinar</span>
              <span className="font-medium">
                {stats?.webinarCount ? Math.round((stats.totalViews || 0) / stats.webinarCount) : 0}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-zinc-400 text-sm">Total Conversions</span>
              <span className="font-medium">{stats?.totalConversions ?? 0}</span>
            </div>
          </div>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6">
          <h3 className="font-semibold mb-4">AI Usage</h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-zinc-400 text-sm">Active AI Agents</span>
              <span className="font-medium">{stats?.agentCount ?? 0}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-zinc-400 text-sm">Questions Answered</span>
              <span className="font-medium">{stats?.totalQuestions ?? 0}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-zinc-400 text-sm">Engagement Rate</span>
              <span className="font-medium">{stats?.engagementRate ?? 0}%</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
