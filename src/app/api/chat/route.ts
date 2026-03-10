import { NextRequest, NextResponse } from 'next/server'
import { getServiceSupabase } from '@/lib/supabase'
import { getAuthUser } from '@/lib/api-helpers'
import OpenAI from 'openai'

export async function POST(req: NextRequest) {
  try {
    const { message, agentId, webinarId } = await req.json()
    if (!message || !agentId) {
      return NextResponse.json({ error: 'Message and agentId required' }, { status: 400 })
    }

    // Auth is optional - public webinar viewers can chat without auth
    const auth = getAuthUser(req)

    const db = getServiceSupabase()
    const { data: agent } = await db.from('ai_agents').select('*').eq('id', agentId).single()
    if (!agent) return NextResponse.json({ error: 'Agent not found' }, { status: 404 })

    // Get relevant context via RAG
    let context = ''
    if (process.env.OPENAI_API_KEY) {
      try {
        const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
        const embeddingRes = await openai.embeddings.create({
          model: 'text-embedding-3-small',
          input: message,
        })
        const queryEmbedding = embeddingRes.data[0].embedding

        const { data: docs } = await db.rpc('match_documents', {
          query_embedding: queryEmbedding,
          match_agent_id: agentId,
          match_threshold: 0.5,
          match_count: 5,
        })

        if (docs?.length) {
          context = '\n\nRelevant context from knowledge base:\n' + docs.map((d: { content: string }) => d.content).join('\n---\n')
        }
      } catch {
        // RAG lookup failed, continue without context
      }
    }

    // Generate AI response
    let aiResponse = 'I apologize, but I need an OpenAI API key to generate responses. Please configure it in your settings.'

    if (process.env.OPENAI_API_KEY) {
      const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
      const systemPrompt = (agent.system_prompt || 'You are a helpful assistant.') + context

      const completion = await openai.chat.completions.create({
        model: agent.model || 'gpt-4o',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: message },
        ],
        max_tokens: 500,
      })

      aiResponse = completion.choices[0]?.message?.content || 'I could not generate a response.'
    }

    // Store messages
    if (webinarId) {
      await db.from('chat_messages').insert([
        { webinar_id: webinarId, sender_type: 'viewer', message, sender_name: 'Viewer' },
        { webinar_id: webinarId, sender_type: 'ai', message: aiResponse, sender_name: agent.name },
      ])

      // Track question event
      if (auth) {
        await db.from('analytics_events').insert({
          user_id: auth.userId,
          webinar_id: webinarId,
          event_type: 'question',
          event_data: { question: message.slice(0, 200) },
        })
      } else {
        // For public viewers, track under webinar owner
        await db.from('analytics_events').insert({
          user_id: agent.user_id,
          webinar_id: webinarId,
          event_type: 'question',
          event_data: { question: message.slice(0, 200) },
        })
      }
    }

    return NextResponse.json({ response: aiResponse })
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Internal error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
