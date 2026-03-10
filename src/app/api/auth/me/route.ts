import { NextRequest, NextResponse } from 'next/server'
import { getServiceSupabase } from '@/lib/supabase'
import { getAuthUser, unauthorized } from '@/lib/api-helpers'

export async function GET(req: NextRequest) {
  const auth = getAuthUser(req)
  if (!auth) return unauthorized()

  const db = getServiceSupabase()
  const { data: user } = await db.from('users').select('id, email, full_name, role, avatar_url, stripe_customer_id').eq('id', auth.userId).single()
  if (!user) return unauthorized()

  const { data: sub } = await db.from('subscriptions').select('plan, status').eq('user_id', user.id).single()

  return NextResponse.json({
    user,
    subscription: sub || { plan: 'free', status: 'active' },
  })
}
