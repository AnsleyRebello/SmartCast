'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { apiFetch } from '@/lib/api-client'
import { toast } from 'sonner'
import { Check, ArrowRight } from 'lucide-react'

interface Agent {
  id: string
  name: string
}

const steps = ['Basic Information', 'CTA', 'Additional information']

export default function NewWebinarPage() {
  const router = useRouter()
  const [step, setStep] = useState(0)
  const [agents, setAgents] = useState<Agent[]>([])
  const [loading, setLoading] = useState(false)

  const [form, setForm] = useState({
    title: '',
    description: '',
    scheduled_date: '',
    scheduled_time: '12:00',
    time_period: 'AM',
    is_prerecorded: false,
    cta_label: '',
    cta_type: 'book_a_call' as 'book_a_call' | 'buy_now',
    tags: '',
    agent_id: '',
    cta_link: '',
  })

  const loadAgents = useCallback(async () => {
    try {
      const data = await apiFetch('/api/agents')
      setAgents(data)
    } catch { /* ignore */ }
  }, [])

  useEffect(() => { loadAgents() }, [loadAgents])

  const [errors, setErrors] = useState<Record<string, string>>({})

  const validateStep0 = () => {
    const e: Record<string, string> = {}
    if (!form.title.trim()) e.title = 'Title is required'
    if (!form.description.trim()) e.description = 'Description is required'
    if (!form.scheduled_date) e.scheduled_date = 'Date is required'
    if (!form.scheduled_time) e.scheduled_time = 'Time is required'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const validateStep1 = () => {
    const e: Record<string, string> = {}
    if (!form.cta_label.trim()) e.cta_label = 'CTA label is required'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const next = () => {
    if (step === 0 && !validateStep0()) return
    if (step === 1 && !validateStep1()) return
    setStep(s => Math.min(s + 1, 2))
  }

  const submit = async () => {
    setLoading(true)
    try {
      await apiFetch('/api/webinars', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          tags: form.tags.split(',').map(t => t.trim()).filter(Boolean),
          agent_id: form.agent_id || null,
        }),
      })
      toast.success('Webinar created!')
      router.push('/dashboard/webinars')
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-8">
        {/* Step indicator */}
        <div className="flex gap-6 mb-8">
          {steps.map((s, i) => (
            <div key={i} className="flex items-start gap-3">
              <div className={`w-7 h-7 rounded-full flex items-center justify-center text-sm shrink-0 ${
                i < step ? 'bg-purple-600 text-white' : i === step ? 'bg-purple-600 text-white' : 'bg-zinc-700 text-zinc-400'
              }`}>
                {i < step ? <Check className="w-4 h-4" /> : i + 1}
              </div>
              <div>
                <div className={`font-medium text-sm ${i <= step ? 'text-white' : 'text-zinc-500'}`}>{s}</div>
                <div className="text-xs text-zinc-500">
                  {i === 0 && 'Please fill out the standard info needed for your webinar'}
                  {i === 1 && 'Please provide the end-point for your customers through your webinar'}
                  {i === 2 && 'Please fill out information about additional options if necessary'}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Step 0: Basic Info */}
        {step === 0 && (
          <div className="space-y-4">
            <h2 className="text-xl font-bold mb-1">Basic Information</h2>
            <p className="text-zinc-500 text-sm mb-4">Please fill out the standard info needed for your webinar</p>
            <div>
              <label className="block text-sm text-zinc-300 mb-1">Webinar name *</label>
              <input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                className={`w-full bg-zinc-800 border ${errors.title ? 'border-red-500' : 'border-zinc-700'} rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-purple-600`}
                placeholder="Enter webinar name" />
              {errors.title && <p className="text-red-500 text-xs mt-1">{errors.title}</p>}
            </div>
            <div>
              <label className="block text-sm text-zinc-300 mb-1">Description *</label>
              <textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={3}
                className={`w-full bg-zinc-800 border ${errors.description ? 'border-red-500' : 'border-zinc-700'} rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-purple-600`}
                placeholder="Tell customers what your webinar is about" />
              {errors.description && <p className="text-red-500 text-xs mt-1">{errors.description}</p>}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-zinc-300 mb-1">Webinar Date *</label>
                <input type="date" value={form.scheduled_date} onChange={e => setForm(f => ({ ...f, scheduled_date: e.target.value }))}
                  className={`w-full bg-zinc-800 border ${errors.scheduled_date ? 'border-red-500' : 'border-zinc-700'} rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-purple-600`} />
                {errors.scheduled_date && <p className="text-red-500 text-xs mt-1">{errors.scheduled_date}</p>}
              </div>
              <div className="flex gap-2">
                <div className="flex-1">
                  <label className="block text-sm text-zinc-300 mb-1">Webinar Time *</label>
                  <input type="text" value={form.scheduled_time} onChange={e => setForm(f => ({ ...f, scheduled_time: e.target.value }))}
                    className={`w-full bg-zinc-800 border ${errors.scheduled_time ? 'border-red-500' : 'border-zinc-700'} rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-purple-600`}
                    placeholder="12:00" />
                </div>
                <div className="w-20">
                  <label className="block text-sm text-zinc-300 mb-1">&nbsp;</label>
                  <select value={form.time_period} onChange={e => setForm(f => ({ ...f, time_period: e.target.value }))}
                    className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-2 py-2.5 text-white focus:outline-none">
                    <option>AM</option><option>PM</option>
                  </select>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3 text-zinc-400 text-sm">
              <span>Uploading a video makes this webinar pre-recorded.</span>
              <label className="cursor-pointer bg-zinc-800 border border-zinc-700 px-4 py-2 rounded-lg hover:bg-zinc-700 transition text-white text-sm">
                Upload File
                <input type="file" className="hidden" accept="video/*" onChange={() => setForm(f => ({ ...f, is_prerecorded: true }))} />
              </label>
            </div>
          </div>
        )}

        {/* Step 1: CTA */}
        {step === 1 && (
          <div className="space-y-4">
            <h2 className="text-xl font-bold mb-1">CTA</h2>
            <p className="text-zinc-500 text-sm mb-4">Please provide the end-point for your customers through your webinar</p>
            <div>
              <label className="block text-sm text-zinc-300 mb-1">CTA Label *</label>
              <input value={form.cta_label} onChange={e => setForm(f => ({ ...f, cta_label: e.target.value }))}
                className={`w-full bg-zinc-800 border ${errors.cta_label ? 'border-red-500' : 'border-zinc-700'} rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-purple-600`}
                placeholder="Grab this limited time discount!" />
              {errors.cta_label && <p className="text-red-500 text-xs mt-1">{errors.cta_label}</p>}
            </div>
            <div>
              <label className="block text-sm text-zinc-300 mb-1">Tags</label>
              <input value={form.tags} onChange={e => setForm(f => ({ ...f, tags: e.target.value }))}
                className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-purple-600"
                placeholder="e.g. PU, Marketing" />
            </div>
            <div>
              <label className="block text-sm text-zinc-300 mb-1">CTA Type</label>
              <div className="grid grid-cols-2 gap-3">
                <button onClick={() => setForm(f => ({ ...f, cta_type: 'book_a_call' }))}
                  className={`border rounded-lg py-2.5 text-sm transition ${form.cta_type === 'book_a_call' ? 'border-purple-600 bg-purple-600/10 text-purple-400' : 'border-zinc-700 text-zinc-400 hover:border-zinc-500'}`}>
                  Book a Call
                </button>
                <button onClick={() => setForm(f => ({ ...f, cta_type: 'buy_now' }))}
                  className={`border rounded-lg py-2.5 text-sm transition ${form.cta_type === 'buy_now' ? 'border-purple-600 bg-purple-600/10 text-purple-400' : 'border-zinc-700 text-zinc-400 hover:border-zinc-500'}`}>
                  Buy Now
                </button>
              </div>
            </div>
            <div>
              <label className="block text-sm text-zinc-300 mb-1">Attach an Product</label>
              <select value={form.agent_id} onChange={e => setForm(f => ({ ...f, agent_id: e.target.value }))}
                className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2.5 text-white focus:outline-none">
                <option value="">Select an agent</option>
                {agents.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
              </select>
            </div>
          </div>
        )}

        {/* Step 2: Additional */}
        {step === 2 && (
          <div className="space-y-4">
            <h2 className="text-xl font-bold mb-1">Additional information</h2>
            <p className="text-zinc-500 text-sm mb-4">Please fill out information about additional options if necessary</p>
            <div>
              <label className="block text-sm text-zinc-300 mb-1">CTA Link</label>
              <input value={form.cta_link} onChange={e => setForm(f => ({ ...f, cta_link: e.target.value }))}
                className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-purple-600"
                placeholder="https://..." />
            </div>
            <div>
              <label className="block text-sm text-zinc-300 mb-1">AI Agent</label>
              <select value={form.agent_id} onChange={e => setForm(f => ({ ...f, agent_id: e.target.value }))}
                className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2.5 text-white focus:outline-none">
                <option value="">Select an agent</option>
                {agents.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
              </select>
            </div>
          </div>
        )}

        {/* Navigation */}
        <div className="flex justify-between mt-8">
          {step > 0 ? (
            <button onClick={() => setStep(s => s - 1)} className="border border-zinc-700 text-zinc-300 px-6 py-2 rounded-lg hover:bg-zinc-800 transition">
              Back
            </button>
          ) : (
            <button onClick={() => router.back()} className="border border-zinc-700 text-zinc-300 px-6 py-2 rounded-lg hover:bg-zinc-800 transition">
              Cancel
            </button>
          )}
          {step < 2 ? (
            <button onClick={next} className="bg-white text-black px-6 py-2 rounded-lg font-medium hover:bg-zinc-200 transition flex items-center gap-2">
              Next <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button onClick={submit} disabled={loading}
              className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-2 rounded-lg font-medium transition disabled:opacity-50">
              {loading ? 'Creating...' : 'Create Webinar'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
