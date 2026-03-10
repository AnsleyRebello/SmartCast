import { NextRequest, NextResponse } from 'next/server'
import { getServiceSupabase } from '@/lib/supabase'
import { getAuthUser, unauthorized, badRequest } from '@/lib/api-helpers'

export async function GET(req: NextRequest) {
  const auth = getAuthUser(req)
  if (!auth) return unauthorized()

  const db = getServiceSupabase()
  const { data, error } = await db
    .from('ai_agents')
    .select('*')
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
    if (!body.name) return badRequest('Name is required')

    const db = getServiceSupabase()
    const { data, error } = await db.from('ai_agents').insert({
      user_id: auth.userId,
      name: body.name,
      first_message: body.first_message || 'Hi there, how can I help you today?',
      system_prompt: body.system_prompt || '',
      provider: body.provider || 'openai',
      model: body.model || 'gpt-4o',
    }).select().single()

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json(data, { status: 201 })
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Internal error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
