import { NextRequest, NextResponse } from 'next/server'
import { getServiceSupabase } from '@/lib/supabase'
import { getAuthUser, unauthorized, badRequest } from '@/lib/api-helpers'
import { v4 as uuidv4 } from 'uuid'

export async function GET(req: NextRequest) {
  const auth = getAuthUser(req)
  if (!auth) return unauthorized()

  const db = getServiceSupabase()
  const { data, error } = await db
    .from('webinars')
    .select('*, ai_agents(name)')
    .eq('user_id', auth.userId)
    .order('created_at', { ascending: false })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

export async function POST(req: NextRequest) {
  const auth = getAuthUser(req)
  if (!auth) return unauthorized()

  try {
    const body = await req.json()
    if (!body.title) return badRequest('Title is required')

    const db = getServiceSupabase()
    const slug = `${body.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${uuidv4().slice(0, 8)}`

    const { data, error } = await db.from('webinars').insert({
      user_id: auth.userId,
      title: body.title,
      description: body.description || null,
      scheduled_date: body.scheduled_date || null,
      scheduled_time: body.scheduled_time || null,
      time_period: body.time_period || 'AM',
      status: body.scheduled_date ? 'scheduled' : 'draft',
      video_url: body.video_url || null,
      is_prerecorded: body.is_prerecorded || false,
      cta_label: body.cta_label || null,
      cta_type: body.cta_type || 'book_a_call',
      cta_link: body.cta_link || null,
      tags: body.tags || [],
      agent_id: body.agent_id || null,
      share_slug: slug,
    }).select().single()

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json(data, { status: 201 })
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Internal error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
