'use client'

import Link from 'next/link'
import { PointerHighlight } from "@/components/ui/pointer-highlight"
import { HoverBorderGradient } from "@/components/ui/hover-border-gradient";
import { useAuth } from '@/lib/auth-context'
import { MessageSquare, BarChart3, Users, ArrowRight, Star, Check, Zap } from 'lucide-react'

// ─────────────────────────────────────────────────────────────────────────────
// SmartcastLogo
// Concept: A minimal "S" letterform built from two offset, overlapping
// rounded rectangles — suggesting continuity, broadcast, and flow.
// No gradients on the mark itself. Pure geometry. The wordmark is tight,
// tracked, and confident — weight contrast between "smart" and "cast".
// ─────────────────────────────────────────────────────────────────────────────
function SmartcastLogo({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const cfg = {
    sm: { mark: 26, wordSize: 14, gap: 8 },
    md: { mark: 32, wordSize: 17, gap: 10 },
    lg: { mark: 42, wordSize: 22, gap: 13 },
  }[size]

  return (
    <div className="flex items-center" style={{ gap: cfg.gap }}>
      {/* ── Icon Mark ── */}
      <svg
        width={cfg.mark}
        height={cfg.mark}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id={`sc-bg-${size}`} x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#7c3aed" />
            <stop offset="100%" stopColor="#5b21b6" />
          </linearGradient>
          {/* Subtle top sheen */}
          <linearGradient id={`sc-sheen-${size}`} x1="0" y1="0" x2="0" y2="32" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.12" />
            <stop offset="50%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Base tile */}
        <rect width="32" height="32" rx="8" fill={`url(#sc-bg-${size})`} />
        {/* Sheen */}
        <rect width="32" height="32" rx="8" fill={`url(#sc-sheen-${size})`} />

        {/*
          The mark: a stylised signal / waveform "S"
          Three horizontal bars of descending width, staggered right,
          connected by a diagonal cut — reads as both "S" and a broadcast signal.
        */}

        {/* Top bar */}
        <rect x="8" y="7" width="16" height="3.5" rx="1.75" fill="white" fillOpacity="0.95" />

        {/* Middle bar — offset to suggest flow */}
        <rect x="8" y="14.25" width="16" height="3.5" rx="1.75" fill="white" fillOpacity="0.95" />

        {/* Bottom bar */}
        <rect x="8" y="21.5" width="16" height="3.5" rx="1.75" fill="white" fillOpacity="0.95" />

        {/* Right-side accent dot — signals "live" broadcast */}
        <circle cx="25.5" cy="8.75" r="2.5" fill="#c084fc" />
      </svg>

      {/* ── Wordmark ── */}
      <span
        style={{
          fontSize: cfg.wordSize,
          fontWeight: 700,
          letterSpacing: '-0.035em',
          lineHeight: 1,
          color: '#ffffff',
          fontFamily: 'system-ui, -apple-system, sans-serif',
          userSelect: 'none',
        }}
      >
        Smart
        <span style={{ color: '#a78bfa', fontWeight: 500 }}>cast</span>
      </span>
    </div>
  )
}

export default function LandingPage() {
  const { user } = useAuth()

  return (
    <div className="relative h-full w-full bg-slate-950">

      {/* Grid — pointer-events-none so it never blocks clicks */}
      <div className="pointer-events-none absolute inset-0 z-0 bg-[linear-gradient(to_right,#4f4f4f2e_1px,transparent_1px),linear-gradient(to_bottom,#4f4f4f2e_1px,transparent_1px)] bg-[size:14px_24px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)]" />

      {/* Content */}
      <div className="relative z-10 min-h-screen text-white">

        {/* Nav */}
        <nav className="flex items-center justify-between px-8 py-5 border-b border-white/[0.06]">
          <SmartcastLogo size="md" />
          <div className="flex items-center gap-5">
            {user ? (
              <Link
                href="/dashboard"
                className="bg-violet-600 hover:bg-violet-500 text-white px-5 py-2 rounded-lg text-sm font-semibold transition-colors"
              >
                Dashboard
              </Link>
            ) : (
              <>
                <Link href="/login" className="text-zinc-400 hover:text-white text-sm transition-colors">
                  Log in
                </Link>
                <Link
                  href="/signup"
                  className="bg-violet-600 hover:bg-violet-500 text-white px-5 py-2 rounded-lg text-sm font-semibold transition-colors"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </nav>

        {/* Hero */}
        <section className="px-8 py-24 min-h-screen text-center max-w-4xl mx-auto">
        <div className=" mb-8 flex justify-center text-center">
      <HoverBorderGradient
        containerClassName="rounded-full"
        as="button"
        className="dark:bg-violet-800 bg-white text-black dark:text-white flex items-center space-x-2"
      >
        
        <span className='font-light'>• AI-Powered Webinars</span>
      </HoverBorderGradient>
    </div>
        <h1 className="text-5xl md:text-6xl font-bold leading-[1.1] tracking-tight mb-6">
  Get maximum{' '}
  <span className="inline-block">
    <PointerHighlight
    
      rectangleClassName="border-violet-500 border-dotted border-2px  dark:border-violet-400"
      pointerClassName="text-violet-500"
    >
      <span className="italic font-extralight  text-violet-400">Conversion</span>
    </PointerHighlight>
  </span>
  <span className="inline-block">
  {' '}from your webinars</span>
</h1>
          {/* <p className="text-lg text-zinc-400 mb-10 max-w-2xl mx-auto leading-relaxed">
            Host live or recorded webinars with an AI agent that answers audience questions using your company data. Capture leads, drive conversions, and scale your business.
          </p> */}
          <div className="flex gap-3 justify-center">
            <Link
              href="/signup"
              className="bg-violet-600 hover:bg-violet-500 text-white px-7 py-3 rounded-lg font-semibold transition-colors flex items-center gap-2 text-sm"
            >
              Start Free <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="#demo"
              className="border border-white/10 hover:border-white/20 hover:bg-white/5 px-7 py-3 rounded-lg text-sm font-medium transition-colors text-zinc-300"
            >
              Watch Demo
            </Link>
          </div>
        </section>

        {/* Features */}
        <section className="px-8 py-20 max-w-6xl mx-auto">
          <h2 className="text-3xl font-bold text-center mb-3 tracking-tight">Everything you need for <span className="inline-block">
    <PointerHighlight
    
      rectangleClassName="border-violet-500 border-dotted border-2px  dark:border-violet-400"
      pointerClassName="text-violet-500"
    >
      <span className="italic font-extralight  text-violet-400">high-converting</span>
    </PointerHighlight>
  </span> webinars</h2>
          <p className="text-zinc-500 text-center mb-12 text-sm">Built for marketers, sales teams, and founders who need results.</p>
          <div className="grid md:grid-cols-3 gap-5">
            {[
              { icon: MessageSquare, title: 'AI Chat Assistant', desc: 'Your AI agent answers audience questions in real-time using your company data via RAG.' },
              { icon: BarChart3, title: 'Advanced Analytics', desc: 'Track views, engagement, conversions, and lead analytics with detailed dashboards.' },
              { icon: Users, title: 'Lead Generation', desc: 'Capture viewer information, track interactions, and export leads to your CRM.' },
              { icon: Zap, title: 'Smart CTAs', desc: 'Configure timed popup offers, contact forms, and purchase links during webinars.' },
              { icon: Star, title: 'Knowledge Base', desc: 'Upload PDFs, docs, and FAQs. AI uses your data to give accurate, contextual answers.' },
              { icon: Check, title: 'Stripe Integration', desc: 'Manage subscriptions, billing, and payments seamlessly with Stripe.' },
            ].map((f, i) => (
              <div key={i} className="bg-white/[0.03] border border-white/[0.07] rounded-xl p-6 hover:bg-white/[0.05] hover:border-violet-500/30 transition-all group">
                <div className="w-9 h-9 rounded-lg bg-violet-500/10 flex items-center justify-center mb-4 group-hover:bg-violet-500/20 transition-colors">
                  <f.icon className="w-4.5 h-4.5 text-violet-400" style={{ width: 18, height: 18 }} />
                </div>
                <h3 className="text-sm font-semibold mb-1.5 text-white">{f.title}</h3>
                <p className="text-zinc-500 text-sm leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Pricing */}
        <section className="px-8 py-20 max-w-5xl mx-auto" id="pricing">
          <h2 className="text-3xl font-bold text-center mb-3 tracking-tight">Simple, <span className="inline-block">
    <PointerHighlight
    
      rectangleClassName="border-violet-500 border-dotted border-2px  dark:border-violet-400"
      pointerClassName="text-violet-500"
    >
      <span className="italic font-extralight  text-violet-400">transparent </span>
    </PointerHighlight>
  </span> pricing</h2>
          <p className="text-zinc-500 text-center mb-12 text-sm">Start free, upgrade when you need more.</p>
          <div className="grid md:grid-cols-2 gap-6 max-w-3xl mx-auto">
            <div className="bg-white/[0.03] border border-white/[0.07] rounded-xl p-8">
              <div className="text-xs font-semibold text-zinc-500 tracking-widest uppercase mb-4">Free</div>
              <div className="text-4xl font-bold mb-1">$0</div>
              <div className="text-zinc-500 text-sm mb-7">per month</div>
              <ul className="space-y-3 mb-8">
                {['Up to 2 webinars', 'Limited document uploads', 'Basic AI queries', 'Basic analytics'].map((f, i) => (
                  <li key={i} className="flex items-center gap-2.5 text-sm text-zinc-400">
                    <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />{f}
                  </li>
                ))}
              </ul>
              <Link href="/signup" className="block text-center border border-white/10 hover:border-white/20 hover:bg-white/5 px-6 py-2.5 rounded-lg text-sm font-medium transition-colors">
                Get Started
              </Link>
            </div>
            <div className="relative bg-violet-600/[0.08] border border-violet-500/30 rounded-xl p-8">
              <div className="absolute -top-3 left-6 bg-violet-600 text-white text-xs px-3 py-1 rounded-full font-semibold tracking-wide">
                Most Popular
              </div>
              <div className="text-xs font-semibold text-violet-400 tracking-widest uppercase mb-4">Pro</div>
              <div className="text-4xl font-bold mb-1">$49</div>
              <div className="text-zinc-500 text-sm mb-7">per month</div>
              <ul className="space-y-3 mb-8">
                {['Unlimited webinars', 'Unlimited documents', 'Unlimited AI responses', 'Advanced analytics', 'CRM integration', 'Lead generation'].map((f, i) => (
                  <li key={i} className="flex items-center gap-2.5 text-sm text-zinc-300">
                    <Check className="w-3.5 h-3.5 text-violet-400 shrink-0" />{f}
                  </li>
                ))}
              </ul>
              <Link href="/signup" className="block text-center bg-violet-600 hover:bg-violet-500 px-6 py-2.5 rounded-lg text-sm font-semibold transition-colors">
                Start Pro Trial
              </Link>
            </div>
          </div>
        </section>

        {/* Testimonials */}
        <section className="px-8 py-20 max-w-5xl mx-auto">
          <h2 className="text-3xl font-bold text-center mb-12 tracking-tight">Trusted by businesses worldwide</h2>
          <div className="grid md:grid-cols-3 gap-5">
            {[
              { name: 'Sarah Johnson', role: 'Marketing Director', text: 'Smartcast transformed our webinar strategy. The AI agent handles questions flawlessly.' },
              { name: 'Michael Chen', role: 'CEO, TechCorp', text: 'Lead generation from webinars increased 3x since switching to Smartcast.' },
              { name: 'Emily Rodriguez', role: 'Sales Lead', text: 'The analytics dashboard gives us insights we never had before. Game changer.' },
            ].map((t, i) => (
              <div key={i} className="bg-white/[0.03] border border-white/[0.07] rounded-xl p-6">
                <div className="flex gap-0.5 mb-4">
                  {[...Array(5)].map((_, j) => (
                    <Star key={j} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  ))}
                </div>
                <p className="text-zinc-300 text-sm leading-relaxed mb-5">&ldquo;{t.text}&rdquo;</p>
                <div>
                  <div className="text-sm font-semibold text-white">{t.name}</div>
                  <div className="text-xs text-zinc-500 mt-0.5">{t.role}</div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Footer */}
        <footer className="border-t border-white/[0.06] px-8 py-8 flex flex-col items-center gap-3">
          <SmartcastLogo size="sm" />
          <p className="text-zinc-600 text-xs">&copy; 2026 Smartcast, Inc. All rights reserved.</p>
        </footer>
      </div>
    </div>
  )
}