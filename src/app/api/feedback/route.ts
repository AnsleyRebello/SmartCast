import { NextRequest, NextResponse } from 'next/server'
import { getServiceSupabase } from '@/lib/supabase'
import { getAuthUser, unauthorized } from '@/lib/api-helpers'

export async function GET(req: NextRequest) {
  const auth = getAuthUser(req)
  if (!auth) return unauthorized()

  const db = getServiceSupabase()
  const { data, error } = await db
    .from('feedback')
    .select('*, webinars(title)')
    .eq('webinars.user_id', auth.userId)
    .order('created_at', { ascending: false })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    if (!body.webinar_id) {
      return NextResponse.json({ error: 'Webinar ID required' }, { status: 400 })
    }

    const db = getServiceSupabase()
    const { data, error } = await db.from('feedback').insert({
      webinar_id: body.webinar_id,
      viewer_name: body.viewer_name || null,
      viewer_email: body.viewer_email || null,
      rating: body.rating || null,
      comment: body.comment || null,
    }).select().single()

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json(data, { status: 201 })
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Internal error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
