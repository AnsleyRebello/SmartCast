'use client'

import { useEffect, useState, useCallback } from 'react'
import { useAuth } from '@/lib/auth-context'
import { apiFetch } from '@/lib/api-client'
import { Check, ArrowRight, Upload, Radio } from 'lucide-react'
import Link from 'next/link'

interface Lead {
  id: string
  name: string
  email: string
  status: string
  tags: string[]
  updated_at: string
}

export default function DashboardHome() {
  const { user, subscription } = useAuth()
  const [leads, setLeads] = useState<Lead[]>([])
  const [stats, setStats] = useState({ webinarCount: 0, leadCount: 0, agentCount: 0, totalViews: 0, conversionRate: 0 })
  const stripeConnected = !!user?.stripe_customer_id

  const loadData = useCallback(async () => {
    try {
      const [leadsData, statsData] = await Promise.all([
        apiFetch('/api/leads'),
        apiFetch('/api/analytics'),
      ])
      setLeads(leadsData.slice(0, 5))
      setStats(statsData)
    } catch {
      // Ignore errors on initial load
    }
  }, [])

  useEffect(() => { loadData() }, [loadData])

  const onboardingSteps = [
    { label: 'Connect Stripe', desc: 'Connect your Stripe account to start accepting payments.', done: stripeConnected, href: '/dashboard/settings' },
    { label: 'Create AI Agent', desc: 'Set up an AI agent to automate your webinar Q&A.', done: stats.agentCount > 0, href: '/dashboard/agents' },
    { label: 'Create a webinar', desc: 'Set up your first webinar to start collecting leads.', done: stats.webinarCount > 0, href: '/dashboard/webinars/new' },
  ]

  return (
    <div>
      <h1 className="text-3xl font-bold mb-2">Get maximum Conversion from your webinars</h1>
      <div className="mt-6 space-y-3 mb-10">
        {onboardingSteps.map((step, i) => (
          <Link key={i} href={step.href}
            className="flex items-center gap-3 group">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${step.done ? 'bg-green-600 text-white' : 'bg-purple-600 text-white'}`}>
              {step.done ? <Check className="w-4 h-4" /> : i + 1}
            </div>
            <div>
              <div className="text-white font-medium group-hover:text-purple-400 transition">{step.label}</div>
              <div className="text-zinc-500 text-sm">{step.desc}</div>
            </div>
            <ArrowRight className="w-4 h-4 text-zinc-600 ml-auto" />
          </Link>
        ))}
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-2 gap-4 mb-10">
        <Link href="/dashboard/webinars/new"
          className="border border-zinc-800 rounded-xl p-8 flex flex-col items-center justify-center hover:border-zinc-600 transition cursor-pointer">
          <Upload className="w-8 h-8 text-zinc-500 mb-3" />
          <span className="text-zinc-400">Browse or drag a pre-recorded webinar file</span>
        </Link>
        <Link href="/dashboard/webinars/new"
          className="border border-zinc-800 rounded-xl p-8 flex flex-col items-center justify-center hover:border-zinc-600 transition cursor-pointer">
          <Radio className="w-8 h-8 text-zinc-500 mb-3" />
          <span className="text-zinc-400">Browse or drag a pre-recorded webinar file</span>
        </Link>
      </div>

      {/* Stats + Leads */}
      <div className="grid grid-cols-2 gap-6">
        <div>
          <h2 className="text-xl font-semibold mb-4">See how far along are your conversions</h2>
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
              <div className="text-3xl font-bold">{stats.webinarCount}</div>
              <div className="text-zinc-500 text-sm">Total Webinars</div>
            </div>
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
              <div className="text-3xl font-bold">{stats.totalViews}</div>
              <div className="text-zinc-500 text-sm">Total Views</div>
            </div>
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
              <div className="text-3xl font-bold">{stats.conversionRate}%</div>
              <div className="text-zinc-500 text-sm">Conversion Rate</div>
            </div>
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
              <div className="text-3xl font-bold">{stats.leadCount}</div>
              <div className="text-zinc-500 text-sm">Total Leads</div>
            </div>
          </div>
        </div>
        <div>
          <h2 className="text-xl font-semibold mb-4">See the list of your current leads</h2>
          <div className="space-y-3">
            {leads.length === 0 ? (
              <div className="text-zinc-500 text-sm">No leads yet. Create a webinar to start capturing leads.</div>
            ) : (
              leads.map(lead => (
                <div key={lead.id} className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="font-medium">{lead.name}</div>
                      <div className="text-zinc-500 text-sm">{lead.email}</div>
                      <div className="flex gap-2 mt-2">
                        {lead.tags.map((tag, i) => (
                          <span key={i} className="text-xs bg-zinc-800 text-zinc-400 px-2 py-0.5 rounded">{tag}</span>
                        ))}
                      </div>
                    </div>
                    <div className="text-right">
                      <span className={`text-xs px-2 py-1 rounded ${lead.status === 'hot_lead' ? 'bg-orange-600/20 text-orange-400' : 'bg-zinc-800 text-zinc-400'}`}>
                        {lead.status === 'hot_lead' ? 'Hot Lead' : lead.status.charAt(0).toUpperCase() + lead.status.slice(1)}
                      </span>
                      <div className="text-zinc-600 text-xs mt-1">
                        Updated At: {new Date(lead.updated_at).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Plan indicator */}
      <div className="mt-8 text-sm text-zinc-600">
        Current plan: <span className="text-purple-400 font-medium">{subscription?.plan === 'pro' ? 'Pro' : 'Free'}</span>
      </div>
    </div>
  )
}
