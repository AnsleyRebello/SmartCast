import { NextRequest, NextResponse } from 'next/server'
import { getAuthUser, unauthorized } from '@/lib/api-helpers'

const COMETCHAT_APP_ID = process.env.NEXT_PUBLIC_COMETCHAT_APP_ID
const COMETCHAT_REGION = process.env.NEXT_PUBLIC_COMETCHAT_REGION || 'us'
const COMETCHAT_API_KEY = process.env.COMETCHAT_API_KEY

function getBaseUrl() {
  return `https://${COMETCHAT_APP_ID}.api-${COMETCHAT_REGION}.cometchat.io/v3`
}

async function createOrGetUser(uid: string, name: string) {
  const baseUrl = getBaseUrl()

  // Try to create user; if already exists, that's fine
  const createRes = await fetch(`${baseUrl}/users`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: COMETCHAT_API_KEY!,
      accept: 'application/json',
    },
    body: JSON.stringify({ uid, name }),
  })

  if (!createRes.ok) {
    const err = await createRes.json().catch(() => ({}))
    // ERR_UID_ALREADY_EXISTS means user already exists, which is fine
    if (err?.error?.code !== 'ERR_UID_ALREADY_EXISTS') {
      throw new Error(err?.error?.message || 'Failed to create CometChat user')
    }
  }

  // Generate auth token
  const tokenRes = await fetch(`${baseUrl}/users/${uid}/auth_tokens`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: COMETCHAT_API_KEY!,
      accept: 'application/json',
    },
    body: JSON.stringify({ force: true }),
  })

  if (!tokenRes.ok) {
    const err = await tokenRes.json().catch(() => ({}))
    throw new Error(err?.error?.message || 'Failed to generate auth token')
  }

  const tokenData = await tokenRes.json()
  return tokenData.data.authToken
}

export async function POST(req: NextRequest) {
  const auth = getAuthUser(req)
  if (!auth) return unauthorized()

  if (!COMETCHAT_APP_ID || !COMETCHAT_API_KEY) {
    return NextResponse.json(
      { error: 'CometChat is not configured. Add NEXT_PUBLIC_COMETCHAT_APP_ID, NEXT_PUBLIC_COMETCHAT_REGION, and COMETCHAT_API_KEY to .env.local' },
      { status: 500 }
    )
  }

  try {
    const body = await req.json()
    const { action, userName } = body

    if (action === 'token') {
      const uid = `host-${auth.userId}`
      const authToken = await createOrGetUser(uid, userName || 'Host')
      return NextResponse.json({
        authToken,
        appId: COMETCHAT_APP_ID,
        region: COMETCHAT_REGION,
      })
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'CometChat error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
