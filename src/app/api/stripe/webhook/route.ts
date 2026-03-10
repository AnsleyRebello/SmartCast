import { NextRequest, NextResponse } from 'next/server'
import { getServiceSupabase } from '@/lib/supabase'
import Stripe from 'stripe'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!)

const PRICE_TO_PLAN: Record<string, string> = {
  [process.env.NEXT_PUBLIC_STRIPE_PRO_PRICE_ID!]: 'pro',
  [process.env.NEXT_PUBLIC_STRIPE_ENTERPRISE_PRICE_ID!]: 'enterprise',
}

function getPlanFromPriceId(priceId: string): string {
  return PRICE_TO_PLAN[priceId] || 'free'
}

function getRoleFromPlan(plan: string): string {
  if (plan === 'enterprise') return 'enterprise_user'
  if (plan === 'pro') return 'pro_user'
  return 'free_user'
}

export async function POST(req: NextRequest) {
  if (!process.env.STRIPE_SECRET_KEY || !process.env.STRIPE_WEBHOOK_SECRET) {
    return NextResponse.json({ error: 'Not configured' }, { status: 500 })
  }

  const body = await req.text()
  const sig = req.headers.get('stripe-signature')
  if (!sig) return NextResponse.json({ error: 'No signature' }, { status: 400 })

  let event: Stripe.Event
  try {
    event = await stripe.webhooks.constructEventAsync(body, sig, process.env.STRIPE_WEBHOOK_SECRET!)
  } catch {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 })
  }

  const db = getServiceSupabase()

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session
        if (!session.customer || !session.subscription) break

        const customerId = typeof session.customer === 'string' ? session.customer : session.customer.id
        const subscriptionId = typeof session.subscription === 'string' ? session.subscription : session.subscription.id

        const { data: user } = await db.from('users').select('id').eq('stripe_customer_id', customerId).single()
        if (!user) break

        const sub = await stripe.subscriptions.retrieve(subscriptionId)
        const firstItem = sub.items.data[0]
        const priceId = firstItem?.price?.id || ''
        const plan = getPlanFromPriceId(priceId)

        await db.from('subscriptions').upsert({
          user_id: user.id,
          plan,
          status: 'active',
          stripe_subscription_id: subscriptionId,
          stripe_price_id: priceId,
          current_period_start: firstItem ? new Date(firstItem.current_period_start * 1000).toISOString() : null,
          current_period_end: firstItem ? new Date(firstItem.current_period_end * 1000).toISOString() : null,
          updated_at: new Date().toISOString(),
        }, { onConflict: 'user_id' })

        await db.from('users').update({ role: getRoleFromPlan(plan) }).eq('id', user.id)

        await db.from('payments').insert({
          user_id: user.id,
          stripe_payment_id: (session as unknown as Record<string, unknown>).payment_intent as string || session.id,
          amount: session.amount_total || 0,
          currency: session.currency || 'usd',
          status: 'succeeded',
          description: `Subscription: ${plan} plan`,
          stripe_customer_id: customerId,
          stripe_subscription_id: subscriptionId,
          plan_type: plan,
        })
        break
      }

      case 'customer.subscription.updated': {
        const sub = event.data.object as Stripe.Subscription
        const customerId = typeof sub.customer === 'string' ? sub.customer : sub.customer.id

        const { data: user } = await db.from('users').select('id').eq('stripe_customer_id', customerId).single()
        if (!user) break

        const firstItem = sub.items.data[0]
        const priceId = firstItem?.price?.id || ''
        const plan = getPlanFromPriceId(priceId)
        const status = sub.status === 'active' ? 'active' : sub.status === 'past_due' ? 'past_due' : sub.status

        await db.from('subscriptions').upsert({
          user_id: user.id,
          plan,
          status,
          stripe_subscription_id: sub.id,
          stripe_price_id: priceId,
          current_period_start: firstItem ? new Date(firstItem.current_period_start * 1000).toISOString() : null,
          current_period_end: firstItem ? new Date(firstItem.current_period_end * 1000).toISOString() : null,
          updated_at: new Date().toISOString(),
        }, { onConflict: 'user_id' })

        await db.from('users').update({ role: getRoleFromPlan(plan) }).eq('id', user.id)
        break
      }

      case 'customer.subscription.deleted': {
        const sub = event.data.object as Stripe.Subscription
        const customerId = typeof sub.customer === 'string' ? sub.customer : sub.customer.id

        const { data: user } = await db.from('users').select('id').eq('stripe_customer_id', customerId).single()
        if (!user) break

        await db.from('subscriptions').upsert({
          user_id: user.id,
          plan: 'free',
          status: 'canceled',
          stripe_subscription_id: null,
          stripe_price_id: null,
          current_period_start: null,
          current_period_end: null,
          updated_at: new Date().toISOString(),
        }, { onConflict: 'user_id' })

        await db.from('users').update({ role: 'free_user' }).eq('id', user.id)
        break
      }

      case 'invoice.payment_succeeded': {
        const invoice = event.data.object
        const customerId = typeof invoice.customer === 'string' ? invoice.customer : (invoice.customer as Stripe.Customer)?.id
        if (!customerId) break

        const { data: user } = await db.from('users').select('id').eq('stripe_customer_id', customerId).single()
        if (!user) break

        const invoiceAny = invoice as unknown as Record<string, unknown>
        const rawSub = invoiceAny.subscription
        const subId = typeof rawSub === 'string' ? rawSub : (rawSub as { id?: string })?.id || null
        const lines = invoiceAny.lines as { data?: Array<{ price?: { id?: string } }> } | undefined
        const priceId = lines?.data?.[0]?.price?.id || ''
        const plan = getPlanFromPriceId(priceId)

        await db.from('payments').insert({
          user_id: user.id,
          stripe_payment_id: (invoiceAny.payment_intent as string) || invoice.id,
          amount: invoice.amount_paid || 0,
          currency: invoice.currency || 'usd',
          status: 'succeeded',
          description: `Invoice: ${plan} plan`,
          stripe_customer_id: customerId,
          stripe_subscription_id: subId,
          plan_type: plan,
        })
        break
      }

      case 'invoice.payment_failed': {
        const invoice = event.data.object
        const customerId = typeof invoice.customer === 'string' ? invoice.customer : (invoice.customer as Stripe.Customer)?.id
        if (!customerId) break

        const { data: user } = await db.from('users').select('id').eq('stripe_customer_id', customerId).single()
        if (!user) break

        const invoiceAny = invoice as unknown as Record<string, unknown>
        const rawSub = invoiceAny.subscription
        const subId = typeof rawSub === 'string' ? rawSub : (rawSub as { id?: string })?.id || null
        const lines = invoiceAny.lines as { data?: Array<{ price?: { id?: string } }> } | undefined
        const priceId = lines?.data?.[0]?.price?.id || ''
        const plan = getPlanFromPriceId(priceId)

        await db.from('payments').insert({
          user_id: user.id,
          stripe_payment_id: (invoiceAny.payment_intent as string) || invoice.id,
          amount: invoice.amount_due || 0,
          currency: invoice.currency || 'usd',
          status: 'failed',
          description: `Failed: ${plan} plan`,
          stripe_customer_id: customerId,
          stripe_subscription_id: subId,
          plan_type: plan,
        })

        if (subId) {
          await db.from('subscriptions').update({
            status: 'past_due',
            updated_at: new Date().toISOString(),
          }).eq('user_id', user.id)
        }
        break
      }
    }

    return NextResponse.json({ received: true })
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Webhook processing error'
    console.error('Webhook error:', message)
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
