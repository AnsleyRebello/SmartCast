import { NextRequest, NextResponse } from 'next/server'

const COMETCHAT_APP_ID = process.env.NEXT_PUBLIC_COMETCHAT_APP_ID
const COMETCHAT_REGION = process.env.NEXT_PUBLIC_COMETCHAT_REGION || 'us'
const COMETCHAT_API_KEY = process.env.COMETCHAT_API_KEY

function getBaseUrl() {
  return `https://${COMETCHAT_APP_ID}.api-${COMETCHAT_REGION}.cometchat.io/v3`
}

export async function POST(req: NextRequest) {
  if (!COMETCHAT_APP_ID || !COMETCHAT_API_KEY) {
    return NextResponse.json(
      { error: 'CometChat is not configured' },
      { status: 500 }
    )
  }

  try {
    const body = await req.json()
    const { viewerId, viewerName } = body

    if (!viewerId) {
      return NextResponse.json({ error: 'viewerId required' }, { status: 400 })
    }

    const baseUrl = getBaseUrl()

    // Create or get viewer user
    const createRes = await fetch(`${baseUrl}/users`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: COMETCHAT_API_KEY!,
        accept: 'application/json',
      },
      body: JSON.stringify({
        uid: viewerId,
        name: viewerName || 'Viewer',
      }),
    })

    if (!createRes.ok) {
      const err = await createRes.json().catch(() => ({}))
      if (err?.error?.code !== 'ERR_UID_ALREADY_EXISTS') {
        throw new Error(err?.error?.message || 'Failed to create viewer user')
      }
    }

    // Generate auth token
    const tokenRes = await fetch(`${baseUrl}/users/${viewerId}/auth_tokens`, {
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
      throw new Error(err?.error?.message || 'Failed to generate viewer token')
    }

    const tokenData = await tokenRes.json()
    return NextResponse.json({
      authToken: tokenData.data.authToken,
      appId: COMETCHAT_APP_ID,
      region: COMETCHAT_REGION,
    })
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'CometChat error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
