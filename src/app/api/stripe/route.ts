import { NextRequest, NextResponse } from 'next/server'
import { getServiceSupabase } from '@/lib/supabase'
import { getAuthUser, unauthorized } from '@/lib/api-helpers'
import Stripe from 'stripe'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!)

const PRICE_TO_PLAN: Record<string, string> = {
  [process.env.NEXT_PUBLIC_STRIPE_PRO_PRICE_ID!]: 'pro',
  [process.env.NEXT_PUBLIC_STRIPE_ENTERPRISE_PRICE_ID!]: 'enterprise',
}

async function getOrCreateCustomer(userId: string) {
  const db = getServiceSupabase()
  const { data: user } = await db.from('users').select('*').eq('id', userId).single()
  if (!user) return null

  if (user.stripe_customer_id) return { customerId: user.stripe_customer_id, user }

  const customer = await stripe.customers.create({
    email: user.email,
    name: user.full_name || undefined,
    metadata: { user_id: user.id },
  })
  await db.from('users').update({ stripe_customer_id: customer.id }).eq('id', userId)
  return { customerId: customer.id, user: { ...user, stripe_customer_id: customer.id } }
}

export async function GET(req: NextRequest) {
  const auth = getAuthUser(req)
  if (!auth) return unauthorized()

  const db = getServiceSupabase()
  const { data: sub } = await db
    .from('subscriptions')
    .select('*')
    .eq('user_id', auth.userId)
    .single()

  const { data: payments } = await db
    .from('payments')
    .select('*')
    .eq('user_id', auth.userId)
    .order('created_at', { ascending: false })
    .limit(20)

  return NextResponse.json({
    subscription: sub || { plan: 'free', status: 'active' },
    payments: payments || [],
  })
}

export async function POST(req: NextRequest) {
  const auth = getAuthUser(req)
  if (!auth) return unauthorized()

  try {
    if (!process.env.STRIPE_SECRET_KEY) {
      return NextResponse.json({ error: 'Stripe is not configured' }, { status: 500 })
    }

    const result = await getOrCreateCustomer(auth.userId)
    if (!result) return unauthorized()
    const { customerId } = result

    const body = await req.json()
    const { action } = body

    if (action === 'create_subscription') {
      const { priceId } = body
      if (!priceId) {
        return NextResponse.json({ error: 'priceId is required' }, { status: 400 })
      }

      const plan = PRICE_TO_PLAN[priceId]
      if (!plan) {
        return NextResponse.json({ error: 'Invalid priceId' }, { status: 400 })
      }

      const session = await stripe.checkout.sessions.create({
        customer: customerId,
        mode: 'subscription',
        line_items: [{ price: priceId, quantity: 1 }],
        success_url: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard/settings?success=true`,
        cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard/settings?canceled=true`,
        metadata: { user_id: auth.userId, plan },
      })
      return NextResponse.json({ url: session.url })
    }

    if (action === 'create_one_time') {
      const { amount, description } = body
      if (!amount || amount < 100) {
        return NextResponse.json({ error: 'amount must be at least 100 (in cents)' }, { status: 400 })
      }

      const session = await stripe.checkout.sessions.create({
        customer: customerId,
        mode: 'payment',
        line_items: [{
          price_data: {
            currency: 'usd',
            product_data: { name: description || 'One-time payment' },
            unit_amount: amount,
          },
          quantity: 1,
        }],
        success_url: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard/settings?success=true`,
        cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard/settings?canceled=true`,
        metadata: { user_id: auth.userId },
      })
      return NextResponse.json({ url: session.url })
    }

    if (action === 'portal') {
      const session = await stripe.billingPortal.sessions.create({
        customer: customerId,
        return_url: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard/settings`,
      })
      return NextResponse.json({ url: session.url })
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Internal error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
