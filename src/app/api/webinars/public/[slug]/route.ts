import { NextRequest, NextResponse } from 'next/server'
import { getServiceSupabase } from '@/lib/supabase'

export async function GET(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const db = getServiceSupabase()

  const { data: webinar } = await db
    .from('webinars')
    .select('*, ai_agents(*)')
    .eq('share_slug', slug)
    .single()

  if (!webinar) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  // Track view
  await db.from('analytics_events').insert({
    user_id: webinar.user_id,
    webinar_id: webinar.id,
    event_type: 'view',
    event_data: {},
  })

  return NextResponse.json(webinar)
}
