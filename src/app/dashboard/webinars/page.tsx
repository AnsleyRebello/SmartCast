'use client'

import { useEffect, useState, useCallback } from 'react'
import { apiFetch } from '@/lib/api-client'
import Link from 'next/link'
import { Plus, Calendar, Eye, MoreVertical } from 'lucide-react'
import { toast } from 'sonner'

interface Webinar {
  id: string
  title: string
  description: string | null
  status: string
  scheduled_date: string | null
  scheduled_time: string | null
  is_prerecorded: boolean
  share_slug: string
  created_at: string
}

export default function WebinarsPage() {
  const [webinars, setWebinars] = useState<Webinar[]>([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    try {
      const data = await apiFetch('/api/webinars')
      setWebinars(data)
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Failed to load')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const deleteWebinar = async (id: string) => {
    if (!confirm('Delete this webinar?')) return
    try {
      await apiFetch(`/api/webinars/${id}`, { method: 'DELETE' })
      setWebinars(prev => prev.filter(w => w.id !== id))
      toast.success('Webinar deleted')
    } catch {
      toast.error('Failed to delete')
    }
  }

  const statusColors: Record<string, string> = {
    draft: 'bg-zinc-700 text-zinc-300',
    scheduled: 'bg-blue-600/20 text-blue-400',
    live: 'bg-green-600/20 text-green-400',
    completed: 'bg-purple-600/20 text-purple-400',
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Webinars</h1>
        <Link href="/dashboard/webinars/new"
          className="flex items-center gap-2 bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg text-sm transition">
          <Plus className="w-4 h-4" /> New Webinar
        </Link>
      </div>

      {loading ? (
        <div className="text-zinc-500">Loading...</div>
      ) : webinars.length === 0 ? (
        <div className="text-center py-20">
          <Calendar className="w-12 h-12 text-zinc-600 mx-auto mb-4" />
          <h2 className="text-lg font-medium mb-2">No webinars yet</h2>
          <p className="text-zinc-500 mb-4">Create your first webinar to get started.</p>
          <Link href="/dashboard/webinars/new"
            className="inline-flex items-center gap-2 bg-purple-600 hover:bg-purple-700 text-white px-6 py-2 rounded-lg transition">
            <Plus className="w-4 h-4" /> Create Webinar
          </Link>
        </div>
      ) : (
        <div className="grid gap-4">
          {webinars.map(w => (
            <div key={w.id} className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 flex items-center justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-1">
                  <Link href={`/dashboard/webinars/${w.id}`} className="text-lg font-medium hover:text-purple-400 transition">{w.title}</Link>
                  <span className={`text-xs px-2 py-0.5 rounded ${statusColors[w.status] || 'bg-zinc-700 text-zinc-400'}`}>
                    {w.status.charAt(0).toUpperCase() + w.status.slice(1)}
                  </span>
                </div>
                <p className="text-zinc-500 text-sm">{w.description || 'No description'}</p>
                {w.scheduled_date && (
                  <div className="flex items-center gap-1 text-zinc-500 text-sm mt-1">
                    <Calendar className="w-3 h-3" /> {w.scheduled_date} {w.scheduled_time}
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2">
                <Link href={`/webinar/${w.share_slug}`} className="text-zinc-500 hover:text-white p-2" title="Preview">
                  <Eye className="w-4 h-4" />
                </Link>
                <button onClick={() => deleteWebinar(w.id)} className="text-zinc-500 hover:text-red-400 p-2" title="More">
                  <MoreVertical className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
