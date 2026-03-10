import { NextRequest, NextResponse } from 'next/server'
import { getServiceSupabase } from '@/lib/supabase'
import { hashPassword } from '@/lib/auth'

export async function POST(req: NextRequest) {
  try {
    const { email, token, newPassword } = await req.json()
    if (!email || !token || !newPassword) {
      return NextResponse.json({ error: 'Email, token, and new password are required' }, { status: 400 })
    }

    if (newPassword.length < 6) {
      return NextResponse.json({ error: 'Password must be at least 6 characters' }, { status: 400 })
    }

    const db = getServiceSupabase()
    const { data: user } = await db.from('users')
      .select('id, refresh_token, updated_at')
      .eq('email', email)
      .single()

    if (!user || user.refresh_token !== token) {
      return NextResponse.json({ error: 'Invalid or expired reset token' }, { status: 400 })
    }

    // Check if token is expired (stored in updated_at as expiry)
    const expiry = new Date(user.updated_at)
    if (expiry < new Date()) {
      return NextResponse.json({ error: 'Reset token has expired' }, { status: 400 })
    }

    const password_hash = await hashPassword(newPassword)
    await db.from('users').update({
      password_hash,
      refresh_token: null,
      updated_at: new Date().toISOString(),
    }).eq('id', user.id)

    return NextResponse.json({ message: 'Password reset successfully' })
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Internal error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
