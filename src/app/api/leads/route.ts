import { NextRequest, NextResponse } from 'next/server'
import { getServiceSupabase } from '@/lib/supabase'
import { getAuthUser, unauthorized } from '@/lib/api-helpers'

export async function GET(req: NextRequest) {
  const auth = getAuthUser(req)
  if (!auth) return unauthorized()

  const db = getServiceSupabase()
  const { data, error } = await db
    .from('leads')
    .select('*, webinars(title)')
    .eq('user_id', auth.userId)
    .order('created_at', { ascending: false })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    if (!body.name || !body.email) {
      return NextResponse.json({ error: 'Name and email required' }, { status: 400 })
    }

    const db = getServiceSupabase()

    // If authenticated user is creating a lead manually
    const auth = getAuthUser(req)
    let userId = auth?.userId

    // If not authenticated, this is a public webinar viewer registering
    // We need user_id from the webinar owner
    if (!userId && body.webinar_id) {
      const { data: webinar } = await db.from('webinars').select('user_id').eq('id', body.webinar_id).single()
      userId = webinar?.user_id
    }
    // Allow passing user_id directly for public lead capture
    if (!userId && body.user_id) {
      userId = body.user_id
    }

    if (!userId) {
      return NextResponse.json({ error: 'Unable to determine owner' }, { status: 400 })
    }

    const { data, error } = await db.from('leads').insert({
      user_id: userId,
      name: body.name,
      email: body.email,
      phone: body.phone || null,
      webinar_id: body.webinar_id || null,
      status: body.status || 'new',
      tags: body.tags || [],
    }).select().single()

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json(data, { status: 201 })
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Internal error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
