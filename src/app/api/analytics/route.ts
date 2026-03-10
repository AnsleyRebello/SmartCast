import { NextRequest, NextResponse } from 'next/server'
import { getServiceSupabase } from '@/lib/supabase'
import { getAuthUser, unauthorized } from '@/lib/api-helpers'

export async function GET(req: NextRequest) {
  const auth = getAuthUser(req)
  if (!auth) return unauthorized()

  const db = getServiceSupabase()

  const { data: webinars } = await db.from('webinars').select('id').eq('user_id', auth.userId)
  const webinarCount = webinars?.length || 0

  const { data: leads } = await db.from('leads').select('id').eq('user_id', auth.userId)
  const leadCount = leads?.length || 0

  const { data: events } = await db.from('analytics_events').select('event_type').eq('user_id', auth.userId)
  const totalViews = events?.filter(e => e.event_type === 'view').length || 0
  const totalQuestions = events?.filter(e => e.event_type === 'question').length || 0
  const totalConversions = events?.filter(e => e.event_type === 'conversion').length || 0

  const { data: agents } = await db.from('ai_agents').select('id').eq('user_id', auth.userId)
  const agentCount = agents?.length || 0

  const conversionRate = totalViews > 0 ? ((totalConversions / totalViews) * 100).toFixed(1) : '0'

  return NextResponse.json({
    webinarCount,
    leadCount,
    agentCount,
    totalViews,
    totalQuestions,
    totalConversions,
    conversionRate: parseFloat(conversionRate),
    engagementRate: totalViews > 0 ? parseFloat(((totalQuestions / totalViews) * 100).toFixed(1)) : 0,
  })
}
