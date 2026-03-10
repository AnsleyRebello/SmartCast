'use client'

import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '@/lib/auth-context'
import { apiFetch } from '@/lib/api-client'
import { toast } from 'sonner'
import { Crown, Check, Zap, Building2, Loader2, CreditCard, ExternalLink, Receipt } from 'lucide-react'

interface Payment {
  id: string
  stripe_payment_id: string
  amount: number
  currency: string
  status: string
  description: string
  created_at: string
  plan_type: string
}

interface SubData {
  plan: string
  status: string
  current_period_end: string | null
  stripe_subscription_id: string | null
}

const PLANS = [
  {
    id: 'free',
    name: 'Free',
    price: 0,
    icon: Zap,
    color: 'from-zinc-600 to-zinc-700',
    border: 'border-zinc-700',
    badge: 'bg-zinc-700 text-zinc-300',
    features: [
      '1 webinar per month',
      'Up to 25 attendees',
      'Basic analytics',
      'Email support',
    ],
  },
  {
    id: 'pro',
    name: 'Pro',
    price: 49,
    priceId: process.env.NEXT_PUBLIC_STRIPE_PRO_PRICE_ID,
    icon: Crown,
    color: 'from-amber-500 to-orange-600',
    border: 'border-amber-500/40',
    badge: 'bg-amber-500/20 text-amber-400',
    popular: true,
    features: [
      'Unlimited webinars',
      'Up to 500 attendees',
      'Advanced analytics & reporting',
      'AI-powered Q&A assistant',
      'Custom branding',
      'Priority support',
    ],
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    price: 199,
    priceId: process.env.NEXT_PUBLIC_STRIPE_ENTERPRISE_PRICE_ID,
    icon: Building2,
    color: 'from-violet-500 to-purple-600',
    border: 'border-violet-500/40',
    badge: 'bg-violet-500/20 text-violet-400',
    features: [
      'Everything in Pro',
      'Unlimited attendees',
      'White-label solution',
      'API access',
      'Dedicated account manager',
      'SSO & advanced security',
      'Custom integrations',
    ],
  },
]

export default function SettingsPage() {
  const { user, subscription, refreshUser } = useAuth()
  const [subData, setSubData] = useState<SubData | null>(null)
  const [payments, setPayments] = useState<Payment[]>([])
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState<string | null>(null)

  const fetchData = useCallback(async () => {
    try {
      const data = await apiFetch('/api/stripe')
      setSubData(data.subscription)
      setPayments(data.payments || [])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    if (params.get('success') === 'true') {
      toast.success('Subscription activated successfully!')
      refreshUser()
      fetchData()
      window.history.replaceState({}, '', '/dashboard/settings')
    }
    if (params.get('canceled') === 'true') {
      toast.info('Payment canceled')
      window.history.replaceState({}, '', '/dashboard/settings')
    }
  }, [refreshUser, fetchData])

  const currentPlan = subData?.plan || subscription?.plan || 'free'

  // 🔥 FIXED: redirect to stripe
  const handleUpgrade = async (priceId: string) => {
    setActionLoading(priceId)
    try {
      const data = await apiFetch('/api/stripe', {
        method: 'POST',
        body: JSON.stringify({
          action: 'create_subscription',
          priceId,
        }),
      })

      console.log("Stripe response:", data)

      if (data.url) {
        window.location.href = data.url   // 🔥 THIS IS MAIN FIX
      } else {
        toast.error('Stripe checkout failed')
      }
    } catch (e: any) {
      toast.error(e.message || 'Payment failed')
    } finally {
      setActionLoading(null)
    }
  }

  // 🔥 FIXED billing portal
  const handlePortal = async () => {
    setActionLoading('portal')
    try {
      const data = await apiFetch('/api/stripe', {
        method: 'POST',
        body: JSON.stringify({ action: 'portal' }),
      })

      if (data.url) {
        window.location.href = data.url
      } else {
        toast.error('Portal failed')
      }
    } catch (e: any) {
      toast.error(e.message || 'Portal error')
    } finally {
      setActionLoading(null)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-6 h-6 animate-spin text-zinc-500" />
      </div>
    )
  }

  return (
    <div className="max-w-5xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">Billing & Plans</h1>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {PLANS.map((plan) => {
          const isCurrent = currentPlan === plan.id
          const Icon = plan.icon

          return (
            <div key={plan.id} className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
              <div className="flex items-center gap-3 mb-4">
                <Icon className="w-5 h-5 text-white" />
                <h3 className="text-white font-semibold">{plan.name}</h3>
              </div>

              <div className="text-3xl font-bold text-white mb-4">
                ${plan.price}<span className="text-zinc-500 text-sm">/month</span>
              </div>

              <ul className="space-y-2 mb-6">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-center gap-2 text-zinc-400 text-sm">
                    <Check className="w-4 h-4 text-emerald-500" />
                    {f}
                  </li>
                ))}
              </ul>

              {isCurrent ? (
                <div className="text-center text-sm text-zinc-400">Current Plan</div>
              ) : plan.id === 'free' ? null : (
                <button
                  onClick={() => handleUpgrade(plan.priceId!)}
                  disabled={!!actionLoading}
                  className="w-full bg-orange-600 hover:bg-orange-700 text-white py-2 rounded-lg"
                >
                  {actionLoading === plan.priceId ? (
                    <Loader2 className="w-4 h-4 animate-spin mx-auto" />
                  ) : (
                    `Get ${plan.name}`
                  )}
                </button>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
