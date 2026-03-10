import { NextRequest, NextResponse } from 'next/server'
import { getServiceSupabase } from '@/lib/supabase'
import { getAuthUser, unauthorized } from '@/lib/api-helpers'

// Export leads as JSON for CRM integration
export async function POST(req: NextRequest) {
  const auth = getAuthUser(req)
  if (!auth) return unauthorized()

  try {
    const body = await req.json()
    const { webhook_url, lead_ids } = body

    if (!webhook_url) {
      return NextResponse.json({ error: 'webhook_url required' }, { status: 400 })
    }

    const db = getServiceSupabase()
    let query = db.from('leads').select('*').eq('user_id', auth.userId)
    if (lead_ids?.length) {
      query = query.in('id', lead_ids)
    }

    const { data: leads, error } = await query
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    // Send to external CRM webhook
    const webhookRes = await fetch(webhook_url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ leads, source: 'smartcast', timestamp: new Date().toISOString() }),
    })

    return NextResponse.json({
      success: webhookRes.ok,
      leads_sent: leads?.length || 0,
      webhook_status: webhookRes.status,
    })
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Internal error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
