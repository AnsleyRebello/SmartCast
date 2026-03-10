'use client'

import { useState, useEffect, useCallback } from 'react'
import { apiFetch } from '@/lib/api-client'
import { toast } from 'sonner'
import { Plus, Search, Trash2 } from 'lucide-react'
import { cn } from '@/lib/utils'

interface Agent {
  id: string
  name: string
  first_message: string
  system_prompt: string
  provider: string
  model: string
  created_at: string
}

export default function AgentsPage() {
  const [agents, setAgents] = useState<Agent[]>([])
  const [selected, setSelected] = useState<Agent | null>(null)
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  // Edit form
  const [editName, setEditName] = useState('')
  const [editFirstMsg, setEditFirstMsg] = useState('')
  const [editPrompt, setEditPrompt] = useState('')
  const [editProvider, setEditProvider] = useState('openai')
  const [editModel, setEditModel] = useState('gpt-4o')

  const load = useCallback(async () => {
    try {
      const data = await apiFetch('/api/agents')
      setAgents(data)
      if (data.length > 0 && !selected) {
        selectAgent(data[0])
      }
    } catch {
      // ignore
    } finally {
      setLoading(false)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => { load() }, [load])

  const selectAgent = (a: Agent) => {
    setSelected(a)
    setEditName(a.name)
    setEditFirstMsg(a.first_message)
    setEditPrompt(a.system_prompt || '')
    setEditProvider(a.provider)
    setEditModel(a.model)
  }

  const createAgent = async () => {
    try {
      const data = await apiFetch('/api/agents', {
        method: 'POST',
        body: JSON.stringify({ name: 'New Assistant' }),
      })
      setAgents(prev => [data, ...prev])
      selectAgent(data)
      toast.success('Agent created')
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Failed')
    }
  }

  const updateAgent = async () => {
    if (!selected) return
    setSaving(true)
    try {
      const data = await apiFetch(`/api/agents/${selected.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          name: editName,
          first_message: editFirstMsg,
          system_prompt: editPrompt,
          provider: editProvider,
          model: editModel,
        }),
      })
      setAgents(prev => prev.map(a => a.id === data.id ? data : a))
      setSelected(data)
      toast.success('Agent updated')
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Failed')
    } finally {
      setSaving(false)
    }
  }

  const deleteAgent = async (id: string) => {
    if (!confirm('Delete this agent?')) return
    try {
      await apiFetch(`/api/agents/${id}`, { method: 'DELETE' })
      setAgents(prev => prev.filter(a => a.id !== id))
      if (selected?.id === id) {
        setSelected(null)
      }
      toast.success('Agent deleted')
    } catch {
      toast.error('Failed to delete')
    }
  }

  const filtered = agents.filter(a => a.name.toLowerCase().includes(search.toLowerCase()))

  return (
    <div className="flex gap-0 -mx-6 -mt-6 min-h-[calc(100vh-3.5rem)]">
      {/* Left panel - agent list */}
      <div className="w-72 border-r border-zinc-800 flex flex-col">
        <div className="p-4 space-y-3">
          <button onClick={createAgent}
            className="w-full border border-zinc-700 text-white py-2 rounded-lg text-sm hover:bg-zinc-800 transition flex items-center justify-center gap-2">
            <Plus className="w-4 h-4" /> Create Assistant
          </button>
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
            <input value={search} onChange={e => setSearch(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-700 rounded-lg pl-9 pr-3 py-2 text-sm text-white focus:outline-none focus:border-purple-600"
              placeholder="Search Assistants" />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="p-4 text-zinc-500 text-sm">Loading...</div>
          ) : filtered.length === 0 ? (
            <div className="p-4 text-zinc-500 text-sm">No agents yet</div>
          ) : (
            filtered.map(a => (
              <div key={a.id} onClick={() => selectAgent(a)}
                className={cn(
                  'px-4 py-3 cursor-pointer border-b border-zinc-800/50 flex items-center justify-between group',
                  selected?.id === a.id ? 'bg-zinc-800/50' : 'hover:bg-zinc-800/30'
                )}>
                <span className="text-sm text-zinc-300">{a.name}</span>
                <button onClick={e => { e.stopPropagation(); deleteAgent(a.id) }}
                  className="opacity-0 group-hover:opacity-100 text-zinc-500 hover:text-red-400 transition">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Right panel - agent config */}
      <div className="flex-1 overflow-y-auto">
        {selected ? (
          <div className="p-6">
            <div className="flex items-center justify-between mb-1">
              <div className="flex items-center gap-2 text-zinc-500 text-sm">
                <span>MODEL</span>
              </div>
            </div>
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-2xl font-bold">Model</h2>
                <p className="text-zinc-500 text-sm">Configure the behavior of the assistant.</p>
              </div>
              <button onClick={updateAgent} disabled={saving}
                className="border border-zinc-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-zinc-800 transition disabled:opacity-50">
                {saving ? 'Saving...' : 'Update Assistant'}
              </button>
            </div>

            <div className="space-y-6">
              <div>
                <label className="block text-sm text-zinc-300 mb-1">First Message</label>
                <input value={editFirstMsg} onChange={e => setEditFirstMsg(e.target.value)}
                  className="w-full bg-zinc-800/50 border border-zinc-700 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-purple-600" />
              </div>
              <div>
                <label className="block text-sm text-zinc-300 mb-1">System Prompt</label>
                <textarea value={editPrompt} onChange={e => setEditPrompt(e.target.value)} rows={16}
                  className="w-full bg-zinc-800/50 border border-zinc-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-purple-600 font-mono text-sm leading-relaxed" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-zinc-300 mb-1">Provider</label>
                  <select value={editProvider} onChange={e => setEditProvider(e.target.value)}
                    className="w-full bg-zinc-800/50 border border-zinc-700 rounded-lg px-4 py-2.5 text-white focus:outline-none">
                    <option value="openai">openai</option>
                    <option value="anthropic">anthropic</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm text-zinc-300 mb-1">Model</label>
                  <select value={editModel} onChange={e => setEditModel(e.target.value)}
                    className="w-full bg-zinc-800/50 border border-zinc-700 rounded-lg px-4 py-2.5 text-white focus:outline-none">
                    <option value="gpt-4o">gpt-4o</option>
                    <option value="gpt-4o-mini">gpt-4o-mini</option>
                    <option value="gpt-3.5-turbo">gpt-3.5-turbo</option>
                  </select>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-center h-full text-zinc-500">
            Select an agent or create a new one
          </div>
        )}
      </div>
    </div>
  )
}
