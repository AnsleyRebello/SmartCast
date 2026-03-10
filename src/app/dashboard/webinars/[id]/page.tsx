'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { useParams } from 'next/navigation'
import { apiFetch } from '@/lib/api-client'
import { useAuth } from '@/lib/auth-context'
import { toast } from 'sonner'
import { BarChart3, MessageSquare, Users, Eye, Link as LinkIcon, Video, PhoneOff, Monitor, Copy } from 'lucide-react'

interface Webinar {
  id: string
  title: string
  description: string
  status: string
  scheduled_date: string
  scheduled_time: string
  share_slug: string
  stream_call_id: string | null
  cta_label: string
  cta_type: string
  cta_link: string
  tags: string[]
  is_prerecorded: boolean
  ai_agents?: { name: string } | null
}

export default function WebinarDetailPage() {
  const params = useParams()
  const { user } = useAuth()
  const [webinar, setWebinar] = useState<Webinar | null>(null)
  const [loading, setLoading] = useState(true)
  const [isLive, setIsLive] = useState(false)
  const [goingLive, setGoingLive] = useState(false)
  const callContainerRef = useRef<HTMLDivElement>(null)
  const callSessionRef = useRef<boolean>(false)

  const load = useCallback(async () => {
    try {
      const data = await apiFetch(`/api/webinars/${params.id}`)
      setWebinar(data)
      setIsLive(data.status === 'live')
    } catch { /* ignore */ } finally {
      setLoading(false)
    }
  }, [params.id])

  useEffect(() => { load() }, [load])

  const goLive = async () => {
    if (!webinar || !user) return
    setGoingLive(true)
    try {
      // Get CometChat auth token from server
      const tokenData = await apiFetch('/api/stream', {
        method: 'POST',
        body: JSON.stringify({ action: 'token', userName: user.full_name || user.email }),
      })

      if (!tokenData.authToken || !tokenData.appId) {
        toast.error('CometChat is not configured. Add NEXT_PUBLIC_COMETCHAT_APP_ID, NEXT_PUBLIC_COMETCHAT_REGION, and COMETCHAT_API_KEY to .env.local')
        setGoingLive(false)
        return
      }

      // Dynamically import CometChat SDKs (avoid SSR issues)
      const { CometChat } = await import('@cometchat/chat-sdk-javascript')
      const { CometChatCalls } = await import('@cometchat/calls-sdk-javascript')

      // Initialize CometChat Chat SDK
      const appSettings = new CometChat.AppSettingsBuilder()
        .subscribePresenceForAllUsers()
        .setRegion(tokenData.region)
        .autoEstablishSocketConnection(true)
        .build()

      await CometChat.init(tokenData.appId, appSettings)

      // Initialize CometChat Calls SDK
      const callAppSettings = new CometChatCalls.CallAppSettingsBuilder()
        .setAppId(tokenData.appId)
        .setRegion(tokenData.region)
        .build()

      await CometChatCalls.init(callAppSettings)

      // Login the host user
      await CometChat.login(tokenData.authToken)

      // Use webinar ID as the session ID
      const sessionId = webinar.stream_call_id || webinar.id

      // Get logged in user for auth token
      const loggedInUser = await CometChat.getLoggedinUser()
      if (!loggedInUser) throw new Error('Failed to login to CometChat')

      const userAuthToken = loggedInUser.getAuthToken()

      // Generate call token
      const callTokenResponse = await CometChatCalls.generateToken(sessionId, userAuthToken)
      const callToken = callTokenResponse.token

      // Start the call session
      if (!callContainerRef.current) throw new Error('Call container not ready')

      const callListener = new CometChatCalls.OngoingCallListener({
        onUserListUpdated: () => {},
        onCallEnded: () => {
          callSessionRef.current = false
          setIsLive(false)
        },
        onError: (error: { message?: string }) => {
          console.error('Call error:', error)
          toast.error(`Call error: ${error?.message || 'Unknown error'}`)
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
      setIsLive(true)

      await CometChatCalls.startSession(callToken, callSettings, callContainerRef.current)
      callSessionRef.current = true

      // Update webinar status to live
      await apiFetch(`/api/webinars/${webinar.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'live', stream_call_id: sessionId }),
      })

      setWebinar(prev => prev ? { ...prev, status: 'live', stream_call_id: sessionId } : null)
      toast.success('You are now live!')
    } catch (err: unknown) {
      setIsLive(false)
      toast.error(err instanceof Error ? err.message : 'Failed to go live')
    } finally {
      setGoingLive(false)
    }
  }

  const endStream = async () => {
    try {
      // End CometChat call session
      if (callSessionRef.current) {
        const { CometChatCalls } = await import('@cometchat/calls-sdk-javascript')
        CometChatCalls.endSession()
        callSessionRef.current = false
      }

      // Logout from CometChat
      try {
        const { CometChat } = await import('@cometchat/chat-sdk-javascript')
        await CometChat.logout()
      } catch { /* ignore */ }

      setIsLive(false)

      if (webinar) {
        await apiFetch(`/api/webinars/${webinar.id}`, {
          method: 'PATCH',
          body: JSON.stringify({ status: 'completed' }),
        })
        setWebinar(prev => prev ? { ...prev, status: 'completed' } : null)
      }
      toast.success('Stream ended')
    } catch {
      toast.error('Failed to end stream')
    }
  }

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (callSessionRef.current) {
        import('@cometchat/calls-sdk-javascript').then(({ CometChatCalls }) => {
          CometChatCalls.endSession()
        }).catch(() => {})
      }
      import('@cometchat/chat-sdk-javascript').then(({ CometChat }) => {
        CometChat.logout()
      }).catch(() => {})
    }
  }, [])

  if (loading) return <div className="text-zinc-500">Loading...</div>
  if (!webinar) return <div className="text-zinc-500">Webinar not found</div>

  const shareUrl = `${typeof window !== 'undefined' ? window.location.origin : ''}/webinar/${webinar.share_slug}`

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">{webinar.title}</h1>
          <p className="text-zinc-500">{webinar.description}</p>
        </div>
        <div className="flex items-center gap-3">
          <span className={`text-sm px-3 py-1 rounded capitalize ${
            webinar.status === 'live' ? 'bg-green-600/20 text-green-400' :
            webinar.status === 'completed' ? 'bg-purple-600/20 text-purple-400' :
            'bg-zinc-700 text-zinc-300'
          }`}>{webinar.status}</span>
          {!isLive && webinar.status !== 'completed' && (
            <button onClick={goLive} disabled={goingLive}
              className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg text-sm transition disabled:opacity-50">
              <Video className="w-4 h-4" />
              {goingLive ? 'Starting...' : 'Go Live'}
            </button>
          )}
        </div>
      </div>

      {/* Persistent CometChat call container - always in the DOM */}
      <div style={{ display: isLive ? 'block' : 'none' }}>
        <div className="flex flex-col h-[calc(100vh-200px)]">
          {/* Host control bar */}
          <div className="flex items-center justify-between mb-4 bg-zinc-900 border border-zinc-800 rounded-xl p-3">
            <div className="flex items-center gap-3">
              <span className="bg-orange-600 text-white text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded">
                Host
              </span>
              <span className="text-zinc-600">|</span>
              <div className="w-2.5 h-2.5 bg-red-500 rounded-full animate-pulse" />
              <span className="text-sm font-medium text-red-400">LIVE</span>
            </div>
            <div className="flex items-center gap-3">
              <button onClick={endStream}
                className="flex items-center gap-1.5 bg-red-600 hover:bg-red-700 text-white px-3 py-1.5 rounded-lg text-sm font-medium transition">
                <PhoneOff className="w-3.5 h-3.5" /> End Stream
              </button>
            </div>
          </div>

          <div className="flex-1 rounded-xl overflow-hidden bg-zinc-950 border-2 border-orange-600/30 relative" style={{ minHeight: '400px' }}>
            {/* Host badge overlay */}
            <div className="absolute top-3 left-3 z-10 flex items-center gap-2 bg-black/70 backdrop-blur-sm rounded-lg px-3 py-1.5">
              <Monitor className="w-3.5 h-3.5 text-orange-400" />
              <span className="text-xs font-semibold text-orange-400">HOST VIEW</span>
            </div>
            <div ref={callContainerRef} style={{ width: '100%', height: '100%' }} />
          </div>
        </div>
      </div>

      {/* Stats & details when not live */}
      {!isLive && (
        <>
          {/* Stats */}
          <div className="grid grid-cols-4 gap-4 mb-8">
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
              <Eye className="w-5 h-5 text-zinc-500 mb-2" />
              <div className="text-2xl font-bold">0</div>
              <div className="text-zinc-500 text-sm">Views</div>
            </div>
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
              <MessageSquare className="w-5 h-5 text-zinc-500 mb-2" />
              <div className="text-2xl font-bold">0</div>
              <div className="text-zinc-500 text-sm">Questions</div>
            </div>
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
              <Users className="w-5 h-5 text-zinc-500 mb-2" />
              <div className="text-2xl font-bold">0</div>
              <div className="text-zinc-500 text-sm">Leads</div>
            </div>
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
              <BarChart3 className="w-5 h-5 text-zinc-500 mb-2" />
              <div className="text-2xl font-bold">0%</div>
              <div className="text-zinc-500 text-sm">Conversion</div>
            </div>
          </div>

          {/* Details + Share */}
          <div className="grid grid-cols-2 gap-6">
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6">
              <h3 className="font-semibold mb-4">Details</h3>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between"><span className="text-zinc-500">Date</span><span>{webinar.scheduled_date || 'Not set'}</span></div>
                <div className="flex justify-between"><span className="text-zinc-500">Time</span><span>{webinar.scheduled_time || 'Not set'}</span></div>
                <div className="flex justify-between"><span className="text-zinc-500">Type</span><span>{webinar.is_prerecorded ? 'Pre-recorded' : 'Live'}</span></div>
                <div className="flex justify-between"><span className="text-zinc-500">CTA</span><span>{webinar.cta_label || 'None'}</span></div>
                <div className="flex justify-between"><span className="text-zinc-500">AI Agent</span><span>{webinar.ai_agents?.name || 'None'}</span></div>
              </div>
            </div>
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6">
              <h3 className="font-semibold mb-4 flex items-center gap-2">
                <LinkIcon className="w-4 h-4" /> Share Link
              </h3>
              <div className="bg-zinc-800 rounded-lg px-4 py-3 text-sm text-zinc-300 break-all">{shareUrl}</div>
              <button onClick={() => { navigator.clipboard.writeText(shareUrl); toast.success('Link copied!') }}
                className="mt-3 text-purple-400 hover:text-purple-300 text-sm flex items-center gap-1">
                <Copy className="w-3.5 h-3.5" /> Copy link
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
