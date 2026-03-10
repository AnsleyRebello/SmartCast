import { NextRequest, NextResponse } from 'next/server'
import { getServiceSupabase } from '@/lib/supabase'
import { getAuthUser, unauthorized } from '@/lib/api-helpers'

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = getAuthUser(req)
  if (!auth) return unauthorized()

  const { id } = await params
  const db = getServiceSupabase()
  const { data, error } = await db.from('webinars').select('*, ai_agents(*)').eq('id', id).eq('user_id', auth.userId).single()
  if (error || !data) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json(data)
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = getAuthUser(req)
  if (!auth) return unauthorized()

  const { id } = await params
  const body = await req.json()
  const db = getServiceSupabase()

  const { data, error } = await db.from('webinars').update({
    ...body,
    updated_at: new Date().toISOString(),
  }).eq('id', id).eq('user_id', auth.userId).select().single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = getAuthUser(req)
  if (!auth) return unauthorized()

  const { id } = await params
  const db = getServiceSupabase()
  const { error } = await db.from('webinars').delete().eq('id', id).eq('user_id', auth.userId)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ success: true })
}
