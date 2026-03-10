import { NextRequest, NextResponse } from 'next/server'
import { getServiceSupabase } from '@/lib/supabase'
import { getAuthUser, unauthorized } from '@/lib/api-helpers'
import OpenAI from 'openai'

export async function POST(req: NextRequest) {
  const auth = getAuthUser(req)
  if (!auth) return unauthorized()

  try {
    const formData = await req.formData()
    const file = formData.get('file') as File | null
    const agentId = formData.get('agentId') as string | null

    if (!file) return NextResponse.json({ error: 'File is required' }, { status: 400 })
    if (!agentId) return NextResponse.json({ error: 'Agent ID is required' }, { status: 400 })

    const db = getServiceSupabase()

    // Read file content
    const buffer = Buffer.from(await file.arrayBuffer())
    let textContent = ''

    if (file.type === 'application/pdf') {
      const pdfParse = (await import('pdf-parse')).default
      const parsed = await pdfParse(buffer)
      textContent = parsed.text
    } else {
      textContent = buffer.toString('utf-8')
    }

    // Store document
    const { data: doc, error: docError } = await db.from('knowledge_documents').insert({
      user_id: auth.userId,
      agent_id: agentId,
      file_name: file.name,
      file_type: file.type,
      file_size: file.size,
      content: textContent,
      status: 'processing',
    }).select().single()

    if (docError) return NextResponse.json({ error: docError.message }, { status: 500 })

    // Generate embeddings if OpenAI key available
    if (process.env.OPENAI_API_KEY && textContent) {
      try {
        const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

        // Split text into chunks (~500 chars each)
        const chunks: string[] = []
        const words = textContent.split(/\s+/)
        let chunk = ''
        for (const word of words) {
          if ((chunk + ' ' + word).length > 500) {
            if (chunk) chunks.push(chunk.trim())
            chunk = word
          } else {
            chunk += ' ' + word
          }
        }
        if (chunk.trim()) chunks.push(chunk.trim())

        // Generate embeddings in batches
        for (let i = 0; i < chunks.length; i += 20) {
          const batch = chunks.slice(i, i + 20)
          const embeddingRes = await openai.embeddings.create({
            model: 'text-embedding-3-small',
            input: batch,
          })

          const inserts = embeddingRes.data.map((emb, idx) => ({
            document_id: doc.id,
            user_id: auth.userId,
            agent_id: agentId,
            content: batch[idx],
            embedding: JSON.stringify(emb.embedding),
            metadata: { file_name: file.name, chunk_index: i + idx },
          }))

          await db.from('document_embeddings').insert(inserts)
        }

        await db.from('knowledge_documents').update({ status: 'ready' }).eq('id', doc.id)
      } catch {
        await db.from('knowledge_documents').update({ status: 'error' }).eq('id', doc.id)
      }
    } else {
      await db.from('knowledge_documents').update({ status: 'ready' }).eq('id', doc.id)
    }

    return NextResponse.json({ document: doc }, { status: 201 })
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Internal error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

export async function GET(req: NextRequest) {
  const auth = getAuthUser(req)
  if (!auth) return unauthorized()

  const { searchParams } = new URL(req.url)
  const agentId = searchParams.get('agentId')

  const db = getServiceSupabase()
  let query = db.from('knowledge_documents').select('*').eq('user_id', auth.userId)
  if (agentId) query = query.eq('agent_id', agentId)

  const { data, error } = await query.order('created_at', { ascending: false })
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}
