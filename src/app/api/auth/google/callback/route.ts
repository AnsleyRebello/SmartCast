import { NextRequest, NextResponse } from 'next/server'
import { getServiceSupabase } from '@/lib/supabase'
import { signToken } from '@/lib/auth'

export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get('code')
  if (!code) {
    return NextResponse.redirect(`${process.env.NEXT_PUBLIC_APP_URL}/login?error=no_code`)
  }

  try {
    // Exchange code for tokens
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_CLIENT_ID!,
        client_secret: process.env.GOOGLE_CLIENT_SECRET!,
        redirect_uri: `${process.env.NEXT_PUBLIC_APP_URL}/api/auth/google/callback`,
        grant_type: 'authorization_code',
      }),
    })

    const tokenData = await tokenRes.json()
    if (!tokenData.access_token) {
      return NextResponse.redirect(`${process.env.NEXT_PUBLIC_APP_URL}/login?error=token_failed`)
    }

    // Get user info
    const userRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    })
    const googleUser = await userRes.json()

    if (!googleUser.email) {
      return NextResponse.redirect(`${process.env.NEXT_PUBLIC_APP_URL}/login?error=no_email`)
    }

    const db = getServiceSupabase()

    // Check if user exists
    const { data: existing } = await db.from('users').select('*').eq('email', googleUser.email).single()

    let user
    if (existing) {
      // Update google_id if not set
      if (!existing.google_id) {
        await db.from('users').update({
          google_id: googleUser.id,
          avatar_url: googleUser.picture || existing.avatar_url,
          email_verified: true,
        }).eq('id', existing.id)
      }
      user = existing
    } else {
      // Create new user
      const { data: newUser, error } = await db.from('users').insert({
        email: googleUser.email,
        full_name: googleUser.name || null,
        avatar_url: googleUser.picture || null,
        google_id: googleUser.id,
        auth_provider: 'google',
        role: 'free_user',
        email_verified: true,
      }).select().single()

      if (error || !newUser) {
        return NextResponse.redirect(`${process.env.NEXT_PUBLIC_APP_URL}/login?error=create_failed`)
      }

      // Create subscription
      await db.from('subscriptions').insert({
        user_id: newUser.id,
        plan: 'free',
        status: 'active',
      })

      user = newUser
    }

    const token = signToken({ userId: user.id, email: user.email, role: user.role })

    // Redirect to dashboard with token in URL hash (client-side picks it up)
    return NextResponse.redirect(`${process.env.NEXT_PUBLIC_APP_URL}/auth/callback?token=${token}`)
  } catch {
    return NextResponse.redirect(`${process.env.NEXT_PUBLIC_APP_URL}/login?error=server_error`)
  }
}
