'use client'

import { useState, useEffect, useCallback } from 'react'
import { apiFetch } from '@/lib/api-client'
import { toast } from 'sonner'
import { Users, Download, Plus } from 'lucide-react'

interface Lead {
  id: string
  name: string
  email: string
  phone: string | null
  status: string
  tags: string[]
  interaction_count: number
  created_at: string
  updated_at: string
  webinars?: { title: string } | null
}

export default function LeadsPage() {
  const [leads, setLeads] = useState<Lead[]>([])
  const [loading, setLoading] = useState(true)
  const [showAdd, setShowAdd] = useState(false)
  const [newLead, setNewLead] = useState({ name: '', email: '', phone: '', tags: '' })

  const load = useCallback(async () => {
    try {
      const data = await apiFetch('/api/leads')
      setLeads(data)
    } catch { /* ignore */ } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const addLead = async () => {
    if (!newLead.name || !newLead.email) {
      toast.error('Name and email required')
      return
    }
    try {
      const data = await apiFetch('/api/leads', {
        method: 'POST',
        body: JSON.stringify({
          ...newLead,
          tags: newLead.tags.split(',').map(t => t.trim()).filter(Boolean),
        }),
      })
      setLeads(prev => [data, ...prev])
      setShowAdd(false)
      setNewLead({ name: '', email: '', phone: '', tags: '' })
      toast.success('Lead added')
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Failed')
    }
  }

  const exportCSV = () => {
    const csv = [
      'Name,Email,Phone,Status,Tags,Created',
      ...leads.map(l => `"${l.name}","${l.email}","${l.phone || ''}","${l.status}","${l.tags.join('; ')}","${l.created_at}"`)
    ].join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'leads.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  const statusColors: Record<string, string> = {
    new: 'bg-blue-600/20 text-blue-400',
    hot_lead: 'bg-orange-600/20 text-orange-400',
    contacted: 'bg-yellow-600/20 text-yellow-400',
    converted: 'bg-green-600/20 text-green-400',
    lost: 'bg-red-600/20 text-red-400',
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Leads</h1>
        <div className="flex gap-2">
          <button onClick={exportCSV} className="flex items-center gap-2 border border-zinc-700 text-zinc-300 px-4 py-2 rounded-lg text-sm hover:bg-zinc-800 transition">
            <Download className="w-4 h-4" /> Export CSV
          </button>
          <button onClick={() => setShowAdd(true)} className="flex items-center gap-2 bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg text-sm transition">
            <Plus className="w-4 h-4" /> Add Lead
          </button>
        </div>
      </div>

      {/* Add lead modal */}
      {showAdd && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 w-full max-w-md">
            <h2 className="text-lg font-bold mb-4">Add Lead</h2>
            <div className="space-y-3">
              <input value={newLead.name} onChange={e => setNewLead(p => ({ ...p, name: e.target.value }))}
                placeholder="Name" className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2.5 text-white focus:outline-none" />
              <input value={newLead.email} onChange={e => setNewLead(p => ({ ...p, email: e.target.value }))}
                placeholder="Email" className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2.5 text-white focus:outline-none" />
              <input value={newLead.phone} onChange={e => setNewLead(p => ({ ...p, phone: e.target.value }))}
                placeholder="Phone (optional)" className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2.5 text-white focus:outline-none" />
              <input value={newLead.tags} onChange={e => setNewLead(p => ({ ...p, tags: e.target.value }))}
                placeholder="Tags (comma separated)" className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2.5 text-white focus:outline-none" />
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => setShowAdd(false)} className="border border-zinc-700 text-zinc-300 px-4 py-2 rounded-lg hover:bg-zinc-800 transition">Cancel</button>
              <button onClick={addLead} className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg transition">Add Lead</button>
            </div>
          </div>
        </div>
      )}

      {loading ? (
        <div className="text-zinc-500">Loading...</div>
      ) : leads.length === 0 ? (
        <div className="text-center py-20">
          <Users className="w-12 h-12 text-zinc-600 mx-auto mb-4" />
          <h2 className="text-lg font-medium mb-2">No leads yet</h2>
          <p className="text-zinc-500">Leads will appear here when viewers interact with your webinars.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {leads.map(lead => (
            <div key={lead.id} className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 flex items-center justify-between">
              <div>
                <div className="font-medium">{lead.name}</div>
                <div className="text-zinc-500 text-sm">{lead.email}</div>
                <div className="flex gap-2 mt-2">
                  {lead.tags.map((tag, i) => (
                    <span key={i} className="text-xs bg-zinc-800 text-zinc-400 px-2 py-0.5 rounded">{tag}</span>
                  ))}
                </div>
              </div>
              <div className="text-right">
                <span className={`text-xs px-2 py-1 rounded ${statusColors[lead.status] || 'bg-zinc-700 text-zinc-400'}`}>
                  {lead.status === 'hot_lead' ? 'Hot Lead' : lead.status.charAt(0).toUpperCase() + lead.status.slice(1)}
                </span>
                <div className="text-zinc-600 text-xs mt-1">
                  Updated At: {new Date(lead.updated_at).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
