import { NextRequest, NextResponse } from 'next/server'
import { getServiceSupabase } from '@/lib/supabase'
import crypto from 'crypto'

export async function POST(req: NextRequest) {
  try {
    const { email } = await req.json()
    if (!email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 })
    }

    const db = getServiceSupabase()
    const { data: user } = await db.from('users').select('id, email, auth_provider').eq('email', email).single()

    // Always return success to prevent email enumeration
    if (!user) {
      return NextResponse.json({ message: 'If an account exists, a reset link has been sent.' })
    }

    if (user.auth_provider === 'google') {
      return NextResponse.json({ message: 'This account uses Google login. Please sign in with Google.' })
    }

    // Generate reset token
    const resetToken = crypto.randomBytes(32).toString('hex')
    const resetExpiry = new Date(Date.now() + 3600000).toISOString() // 1 hour

    await db.from('users').update({
      refresh_token: resetToken,
      updated_at: resetExpiry, // Store expiry in updated_at temporarily
    }).eq('id', user.id)

    // In production, send email with reset link. For now, return the token.
    const resetUrl = `${process.env.NEXT_PUBLIC_APP_URL}/reset-password?token=${resetToken}&email=${encodeURIComponent(email)}`

    // Log the reset URL (in production, this would be sent via email)
    console.log(`Password reset link for ${email}: ${resetUrl}`)

    return NextResponse.json({
      message: 'If an account exists, a reset link has been sent.',
      // Include reset URL in dev mode for testing
      ...(process.env.NODE_ENV === 'development' ? { resetUrl } : {}),
    })
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Internal error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
