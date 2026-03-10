'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { useParams } from 'next/navigation'
import { Send, MessageSquare, Star, Zap, Phone, PhoneOff, Maximize, Eye } from 'lucide-react'
import { toast } from 'sonner'
import { v4 as uuidv4 } from 'uuid'

interface Webinar {
  id: string
  title: string
  description: string
  video_url: string | null
  stream_call_id: string | null
  status: string
  cta_label: string | null
  cta_type: string
  cta_link: string | null
  ai_agents?: { id: string; name: string; first_message: string; system_prompt: string } | null
  user_id: string
}

interface ChatMsg {
  role: 'user' | 'ai'
  text: string
}

export default function PublicWebinarPage() {
  const params = useParams()
  const [webinar, setWebinar] = useState<Webinar | null>(null)
  const [loading, setLoading] = useState(true)
  const [messages, setMessages] = useState<ChatMsg[]>([])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [showCta, setShowCta] = useState(false)
  const [showFeedback, setShowFeedback] = useState(false)
  const [rating, setRating] = useState(0)
  const [feedbackText, setFeedbackText] = useState('')
  const [viewerName, setViewerName] = useState('')
  const [viewerEmail, setViewerEmail] = useState('')
  const [registered, setRegistered] = useState(false)
  const [vapiActive, setVapiActive] = useState(false)
  const [vapiLoading, setVapiLoading] = useState(false)
  const vapiRef = useRef<ReturnType<typeof Object> | null>(null)
  const chatRef = useRef<HTMLDivElement>(null)
  const videoContainerRef = useRef<HTMLDivElement>(null)
  const callContainerRef = useRef<HTMLDivElement>(null)
  const callSessionRef = useRef<boolean>(false)
  const [inCall, setInCall] = useState(false)

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/webinars/public/${params.slug}`)
      if (!res.ok) throw new Error('Not found')
      const data = await res.json()
      setWebinar(data)
      if (data.ai_agents?.first_message) {
        setMessages([{ role: 'ai', text: data.ai_agents.first_message }])
      }
    } catch { /* ignore */ } finally {
      setLoading(false)
    }
  }, [params.slug])

  useEffect(() => { load() }, [load])

  // Join live stream as viewer using CometChat
  useEffect(() => {
    if (!webinar || !registered || webinar.status !== 'live' || !webinar.stream_call_id) return

    let cancelled = false

    const joinAsViewer = async () => {
      try {
        const viewerId = `viewer-${uuidv4()}`
        const res = await fetch('/api/stream/viewer-token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ viewerId, viewerName: viewerName || 'Viewer' }),
        })
        const data = await res.json()
        if (!data.authToken || !data.appId || cancelled) return

        // Dynamically import CometChat SDKs (avoid SSR issues)
        const { CometChat } = await import('@cometchat/chat-sdk-javascript')
        const { CometChatCalls } = await import('@cometchat/calls-sdk-javascript')

        if (cancelled) return

        // Initialize CometChat Chat SDK
        const appSettings = new CometChat.AppSettingsBuilder()
          .subscribePresenceForAllUsers()
          .setRegion(data.region)
          .autoEstablishSocketConnection(true)
          .build()

        await CometChat.init(data.appId, appSettings)

        // Initialize CometChat Calls SDK
        const callAppSettings = new CometChatCalls.CallAppSettingsBuilder()
          .setAppId(data.appId)
          .setRegion(data.region)
          .build()

        await CometChatCalls.init(callAppSettings)

        if (cancelled) return

        // Login as viewer
        await CometChat.login(data.authToken)

        // Get auth token for calls
        const loggedInUser = await CometChat.getLoggedinUser()
        if (!loggedInUser || cancelled) return

        const userAuthToken = loggedInUser.getAuthToken()
        const sessionId = webinar.stream_call_id!

        // Generate call token
        const callTokenResponse = await CometChatCalls.generateToken(sessionId, userAuthToken)
        const callToken = callTokenResponse.token

        if (cancelled || !callContainerRef.current) return

        // Join the call session
        const callListener = new CometChatCalls.OngoingCallListener({
          onUserListUpdated: () => {},
          onCallEnded: () => {
            callSessionRef.current = false
            setInCall(false)
          },
          onError: (error: { message?: string }) => {
            console.error('Call error:', error)
          },
          onMediaDeviceListUpdated: () => {},
          onUserMuted: () => {},
          onCallSwitchedToVideo: () => {},
          onScreenShareStarted: () => {},
          onScreenShareStopped: () => {},
          onRecordingStopped: () => {},
        })

        const callSettings = new CometChatCalls.CallSettingsBuilder()
          .enableDefaultLayout(true)
          .setIsAudioOnlyCall(false)
          .setCallListener(callListener)
          .build()

        // Make container visible before starting session (CometChat needs visible container)
        setInCall(true)

        await CometChatCalls.startSession(callToken, callSettings, callContainerRef.current)
        callSessionRef.current = true
      } catch {
        // CometChat not available, fall back to placeholder
      }
    }

    joinAsViewer()

    return () => {
      cancelled = true
      if (callSessionRef.current) {
        import('@cometchat/calls-sdk-javascript').then(({ CometChatCalls }) => {
          CometChatCalls.endSession()
        }).catch(() => {})
        callSessionRef.current = false
      }
      import('@cometchat/chat-sdk-javascript').then(({ CometChat }) => {
        CometChat.logout()
      }).catch(() => {})
      setInCall(false)
    }
  }, [webinar?.status, webinar?.stream_call_id, registered, viewerName])

  // Show CTA after 30 seconds
  useEffect(() => {
    if (!webinar?.cta_label) return
    const timer = setTimeout(() => setShowCta(true), 30000)
    return () => clearTimeout(timer)
  }, [webinar])

  useEffect(() => {
    chatRef.current?.scrollTo({ top: chatRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages])

  const register = async () => {
    if (!viewerName || !viewerEmail) {
      toast.error('Name and email required')
      return
    }
    try {
      await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: viewerName,
          email: viewerEmail,
          webinar_id: webinar?.id,
          user_id: webinar?.user_id,
        }),
      })
    } catch { /* ignore */ }
    setRegistered(true)
  }

  const sendMessage = async () => {
    if (!input.trim() || !webinar?.ai_agents) return
    const msg = input.trim()
    setInput('')
    setMessages(prev => [...prev, { role: 'user', text: msg }])
    setSending(true)

    try {
      const token = localStorage.getItem('smartcast_token')
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          message: msg,
          agentId: webinar.ai_agents.id,
          webinarId: webinar.id,
        }),
      })
      const data = await res.json()
      setMessages(prev => [...prev, { role: 'ai', text: data.response || data.error || 'No response' }])
    } catch {
      setMessages(prev => [...prev, { role: 'ai', text: 'Sorry, I encountered an error.' }])
    } finally {
      setSending(false)
    }
  }

  const startVoiceAgent = async () => {
    if (!webinar?.ai_agents) return
    setVapiLoading(true)
    try {
      // Dynamically import Vapi
      const { default: Vapi } = await import('@vapi-ai/web')
      const publicKey = process.env.NEXT_PUBLIC_VAPI_PUBLIC_KEY
      if (!publicKey) {
        toast.error('Vapi is not configured')
        setVapiLoading(false)
        return
      }

      const vapi = new Vapi(publicKey)
      vapiRef.current = vapi

      vapi.on('speech-start', () => {
        setMessages(prev => [...prev, { role: 'ai', text: '(AI is speaking...)' }])
      })

      vapi.on('message', (msg: { type: string; transcript?: string; role?: string }) => {
        if (msg.type === 'transcript' && msg.transcript) {
          const role = msg.role === 'assistant' ? 'ai' : 'user'
          setMessages(prev => {
            // Replace "(AI is speaking...)" or add new
            const last = prev[prev.length - 1]
            if (last && last.text === '(AI is speaking...)' && role === 'ai') {
              return [...prev.slice(0, -1), { role, text: msg.transcript! }]
            }
            return [...prev, { role, text: msg.transcript! }]
          })
        }
      })

      vapi.on('call-end', () => {
        setVapiActive(false)
        vapiRef.current = null
      })

      vapi.on('error', (err: Error) => {
        toast.error(`Voice agent error: ${err.message}`)
        setVapiActive(false)
      })

      // Start call with inline assistant config using OpenAI
      await vapi.start({
        model: {
          provider: 'openai',
          model: 'gpt-4o',
          messages: [
            {
              role: 'system',
              content: webinar.ai_agents.system_prompt || `You are ${webinar.ai_agents.name}, an AI assistant for the webinar "${webinar.title}". Be helpful, concise, and engaging.`,
            },
          ],
        },
        voice: {
          provider: 'azure',
          voiceId: 'andrew',
        },
        firstMessage: `Hi! I'm ${webinar.ai_agents.name}. How can I help you today?`,
        name: webinar.ai_agents.name,
      })

      setVapiActive(true)
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to start voice agent')
    } finally {
      setVapiLoading(false)
    }
  }

  const stopVoiceAgent = () => {
    if (vapiRef.current && typeof (vapiRef.current as { stop?: () => void }).stop === 'function') {
      (vapiRef.current as { stop: () => void }).stop()
    }
    setVapiActive(false)
    vapiRef.current = null
  }

  const submitFeedback = async () => {
    if (!webinar) return
    try {
      await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          webinar_id: webinar.id,
          viewer_name: viewerName,
          viewer_email: viewerEmail,
          rating,
          comment: feedbackText,
        }),
      })
      toast.success('Thank you for your feedback!')
      setShowFeedback(false)
    } catch {
      toast.error('Failed to submit feedback')
    }
  }

  if (loading) return <div className="min-h-screen bg-black flex items-center justify-center text-zinc-500">Loading...</div>
  if (!webinar) return <div className="min-h-screen bg-black flex items-center justify-center text-zinc-500">Webinar not found</div>

  if (!registered) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-8 w-full max-w-md">
          <div className="flex items-center gap-2 mb-6">
            <div className="w-8 h-8 bg-purple-600 rounded-lg flex items-center justify-center">
              <Zap className="w-5 h-5 text-white" />
            </div>
            <span className="text-lg font-bold text-white">Smartcast</span>
          </div>
          <h1 className="text-2xl font-bold text-white mb-2">{webinar.title}</h1>
          <p className="text-zinc-400 mb-6">{webinar.description}</p>
          {webinar.status === 'live' && (
            <div className="flex items-center gap-2 mb-4 bg-red-900/20 border border-red-800/30 rounded-lg p-3">
              <div className="w-2.5 h-2.5 bg-red-500 rounded-full animate-pulse" />
              <span className="text-red-400 text-sm font-medium">This webinar is LIVE now</span>
            </div>
          )}
          <div className="space-y-3">
            <input value={viewerName} onChange={e => setViewerName(e.target.value)}
              placeholder="Your name" className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-purple-600" />
            <input value={viewerEmail} onChange={e => setViewerEmail(e.target.value)} type="email"
              placeholder="Your email" className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-purple-600" />
            <button onClick={register} className="w-full bg-purple-600 hover:bg-purple-700 text-white py-2.5 rounded-lg font-medium transition">
              Join Webinar
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-black flex">
      {/* Main content */}
      <div className="flex-1 flex flex-col">
        <div className="h-14 border-b border-zinc-800 flex items-center px-6 justify-between">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-purple-600 rounded flex items-center justify-center">
              <Zap className="w-4 h-4 text-white" />
            </div>
            <span className="font-semibold text-white">{webinar.title}</span>
            {webinar.status === 'live' && (
              <>
                <span className="flex items-center gap-1.5 ml-3 bg-red-600/20 text-red-400 px-2 py-0.5 rounded text-xs font-medium">
                  <div className="w-1.5 h-1.5 bg-red-500 rounded-full animate-pulse" />
                  LIVE
                </span>
                <span className="bg-blue-600/20 text-blue-400 px-2 py-0.5 rounded text-xs font-medium">
                  VIEWER MODE
                </span>
              </>
            )}
          </div>
        </div>
        <div ref={videoContainerRef} className="flex-1 flex items-center justify-center bg-zinc-950 relative border-t border-blue-600/20">
          {/* Persistent CometChat call container - always in the DOM */}
          <div style={{ display: inCall ? 'block' : 'none', width: '100%', height: '100%', position: 'relative', minHeight: '400px' }}>
            {/* Viewer badge overlay */}
            <div className="absolute top-3 left-3 z-10 flex items-center gap-3">
              <div className="flex items-center gap-2 bg-black/70 backdrop-blur-sm rounded-lg px-3 py-1.5">
                <Eye className="w-3.5 h-3.5 text-blue-400" />
                <span className="text-xs font-semibold text-blue-400">VIEWER</span>
              </div>
              <div className="flex items-center gap-1.5 bg-black/70 backdrop-blur-sm rounded-lg px-3 py-1.5">
                <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                <span className="text-xs font-medium text-red-400">LIVE</span>
              </div>
            </div>

            {/* CometChat call container */}
            <div ref={callContainerRef} style={{ width: '100%', height: '100%' }} />

            {/* Viewer controls bar */}
            <div className="absolute bottom-0 left-0 right-0 z-10 bg-gradient-to-t from-black/80 to-transparent pt-10 pb-4 px-4">
              <div className="flex items-center justify-end">
                <button
                  onClick={() => {
                    if (videoContainerRef.current) {
                      if (document.fullscreenElement) {
                        document.exitFullscreen()
                      } else {
                        videoContainerRef.current.requestFullscreen()
                      }
                    }
                  }}
                  className="flex items-center gap-1.5 bg-zinc-800/80 text-white hover:bg-zinc-700/80 px-3 py-2 rounded-lg text-sm font-medium transition"
                >
                  <Maximize className="w-4 h-4" />
                  Fullscreen
                </button>
              </div>
            </div>
          </div>

          {/* Fallback content when not in call */}
          {!inCall && (
            webinar.video_url ? (
              <video src={webinar.video_url} controls className="max-w-full max-h-full" />
            ) : (
              <div className="text-center text-zinc-500">
                <div className="text-6xl mb-4">🎙</div>
                <p className="text-lg">Webinar content will appear here</p>
                {webinar.status === 'live' && (
                  <p className="text-sm mt-2 text-zinc-600">Connecting to live stream...</p>
                )}
              </div>
            )
          )}
        </div>
        <div className="border-t border-zinc-800 p-4 flex items-center gap-4">
          <button onClick={() => setShowFeedback(true)} className="text-zinc-400 hover:text-white text-sm flex items-center gap-1">
            <Star className="w-4 h-4" /> Leave Feedback
          </button>
          {/* Vapi Voice Agent Button */}
          {webinar.ai_agents && (
            <button
              onClick={vapiActive ? stopVoiceAgent : startVoiceAgent}
              disabled={vapiLoading}
              className={`flex items-center gap-1.5 text-sm px-3 py-1.5 rounded-lg transition ${
                vapiActive
                  ? 'bg-red-600/20 text-red-400 hover:bg-red-600/30'
                  : 'bg-purple-600/20 text-purple-400 hover:bg-purple-600/30'
              } disabled:opacity-50`}
            >
              {vapiActive ? <PhoneOff className="w-4 h-4" /> : <Phone className="w-4 h-4" />}
              {vapiLoading ? 'Connecting...' : vapiActive ? 'End Voice Chat' : 'Talk to AI Agent'}
            </button>
          )}
        </div>
      </div>

      {/* Chat sidebar */}
      <div className="w-80 border-l border-zinc-800 flex flex-col">
        <div className="h-14 border-b border-zinc-800 flex items-center px-4">
          <MessageSquare className="w-4 h-4 text-zinc-400 mr-2" />
          <span className="text-sm font-medium">Chat with AI</span>
        </div>
        <div ref={chatRef} className="flex-1 overflow-y-auto p-4 space-y-3">
          {messages.map((msg, i) => (
            <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[85%] px-3 py-2 rounded-lg text-sm ${
                msg.role === 'user' ? 'bg-purple-600 text-white' : 'bg-zinc-800 text-zinc-300'
              }`}>
                {msg.text}
              </div>
            </div>
          ))}
          {sending && (
            <div className="flex justify-start">
              <div className="bg-zinc-800 text-zinc-500 px-3 py-2 rounded-lg text-sm">Typing...</div>
            </div>
          )}
        </div>
        <div className="border-t border-zinc-800 p-3">
          <div className="flex gap-2">
            <input value={input} onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && sendMessage()}
              placeholder="Ask a question..."
              className="flex-1 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-purple-600" />
            <button onClick={sendMessage} disabled={sending}
              className="bg-purple-600 hover:bg-purple-700 text-white p-2 rounded-lg transition disabled:opacity-50">
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* CTA Popup */}
      {showCta && webinar.cta_label && (
        <div className="fixed bottom-6 right-6 z-50 bg-purple-600 text-white rounded-xl p-4 shadow-2xl max-w-xs animate-in slide-in-from-bottom">
          <button onClick={() => setShowCta(false)} className="absolute top-2 right-2 text-white/60 hover:text-white">&times;</button>
          <p className="font-medium mb-2">{webinar.cta_label}</p>
          {webinar.cta_link && (
            <a href={webinar.cta_link} target="_blank" rel="noopener noreferrer"
              className="inline-block bg-white text-purple-600 px-4 py-1.5 rounded-lg text-sm font-medium hover:bg-zinc-100 transition">
              {webinar.cta_type === 'buy_now' ? 'Buy Now' : 'Book a Call'}
            </a>
          )}
        </div>
      )}

      {/* Feedback Modal */}
      {showFeedback && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 w-full max-w-md">
            <h2 className="text-lg font-bold mb-4">Rate this webinar</h2>
            <div className="flex gap-1 mb-4">
              {[1, 2, 3, 4, 5].map(s => (
                <button key={s} onClick={() => setRating(s)}>
                  <Star className={`w-6 h-6 ${s <= rating ? 'fill-yellow-500 text-yellow-500' : 'text-zinc-600'}`} />
                </button>
              ))}
            </div>
            <textarea value={feedbackText} onChange={e => setFeedbackText(e.target.value)} rows={3}
              placeholder="Share your thoughts..."
              className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2.5 text-white focus:outline-none mb-4" />
            <div className="flex justify-end gap-3">
              <button onClick={() => setShowFeedback(false)} className="border border-zinc-700 text-zinc-300 px-4 py-2 rounded-lg hover:bg-zinc-800">Cancel</button>
              <button onClick={submitFeedback} className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg">Submit</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
