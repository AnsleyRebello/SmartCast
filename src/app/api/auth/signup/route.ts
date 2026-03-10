import { NextRequest, NextResponse } from 'next/server'
import { getServiceSupabase } from '@/lib/supabase'
import { hashPassword, signToken } from '@/lib/auth'

export async function POST(req: NextRequest) {
  try {
    const { email, password, fullName } = await req.json()
    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required' }, { status: 400 })
    }

    const db = getServiceSupabase()

    const { data: existing } = await db.from('users').select('id').eq('email', email).single()
    if (existing) {
      return NextResponse.json({ error: 'Email already registered' }, { status: 400 })
    }

    const password_hash = await hashPassword(password)
    const { data: user, error } = await db.from('users').insert({
      email,
      password_hash,
      full_name: fullName || null,
      role: 'free_user',
      email_verified: false,
      auth_provider: 'email',
    }).select().single()

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    await db.from('subscriptions').insert({
      user_id: user.id,
      plan: 'free',
      status: 'active',
    })

    const token = signToken({ userId: user.id, email: user.email, role: user.role })

    return NextResponse.json({
      token,
      user: { id: user.id, email: user.email, full_name: user.full_name, role: user.role, avatar_url: null, stripe_customer_id: null },
      subscription: { plan: 'free', status: 'active' },
    })
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Internal error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
