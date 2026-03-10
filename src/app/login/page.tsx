'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/lib/auth-context'
import { Zap, Eye, EyeOff, Mail, Lock, ArrowRight } from 'lucide-react'
import { toast } from 'sonner'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [loading, setLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [showForgot, setShowForgot] = useState(false)
  const [forgotEmail, setForgotEmail] = useState('')
  const [forgotLoading, setForgotLoading] = useState(false)
  const [forgotSent, setForgotSent] = useState(false)
  const { login } = useAuth()
  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email.trim() || !password.trim()) {
      toast.error('Please fill in all fields')
      return
    }
    setLoading(true)
    const { error } = await login(email, password)
    setLoading(false)
    if (error) {
      toast.error(error)
    } else {
      router.push('/dashboard')
    }
  }

  const handleGoogleLogin = async () => {
    setGoogleLoading(true)
    try {
      const res = await fetch('/api/auth/google')
      const data = await res.json()
      if (data.url) {
        window.location.href = data.url
      } else {
        toast.error(data.error || 'Google login not available')
        setGoogleLoading(false)
      }
    } catch {
      toast.error('Failed to connect to Google')
      setGoogleLoading(false)
    }
  }

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!forgotEmail.trim()) {
      toast.error('Please enter your email')
      return
    }
    setForgotLoading(true)
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: forgotEmail }),
      })
      const data = await res.json()
      if (data.resetUrl) {
        // Dev mode: show link directly
        toast.success('Reset link generated (check console)')
        console.log('Reset URL:', data.resetUrl)
      }
      setForgotSent(true)
    } catch {
      toast.error('Something went wrong')
    } finally {
      setForgotLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-black flex">
      {/* Left side - branding */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-purple-900/30 via-black to-black items-center justify-center p-12">
        <div className="max-w-md">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-12 h-12 bg-purple-600 rounded-xl flex items-center justify-center">
              <Zap className="w-7 h-7 text-white" />
            </div>
            <span className="text-3xl font-bold text-white">Smartcast</span>
          </div>
          <h2 className="text-4xl font-bold text-white mb-4 leading-tight">
            AI-Powered Webinars That Convert
          </h2>
          <p className="text-zinc-400 text-lg mb-8">
            Create engaging webinars with AI agents, capture leads automatically, and boost your conversion rates.
          </p>
          <div className="space-y-4">
            {[
              'AI voice agents that answer questions live',
              'Automatic lead capture & CRM integration',
              'Real-time analytics & conversion tracking',
            ].map((f, i) => (
              <div key={i} className="flex items-center gap-3">
                <div className="w-6 h-6 bg-purple-600/20 rounded-full flex items-center justify-center shrink-0">
                  <div className="w-2 h-2 bg-purple-500 rounded-full" />
                </div>
                <span className="text-zinc-300">{f}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right side - form */}
      <div className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">
          {/* Mobile logo */}
          <div className="flex items-center gap-2 justify-center mb-8 lg:hidden">
            <div className="w-10 h-10 bg-purple-600 rounded-lg flex items-center justify-center">
              <Zap className="w-6 h-6 text-white" />
            </div>
            <span className="text-2xl font-bold text-white">Smartcast</span>
          </div>

          {showForgot ? (
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-8">
              <h1 className="text-2xl font-bold text-white mb-2">Forgot Password</h1>
              <p className="text-zinc-400 mb-6">
                {forgotSent
                  ? 'If an account exists with that email, a reset link has been sent.'
                  : 'Enter your email and we\'ll send you a reset link.'}
              </p>
              {forgotSent ? (
                <div className="space-y-4">
                  <div className="bg-green-900/20 border border-green-800/30 rounded-lg p-4 text-green-400 text-sm">
                    Check your email for the password reset link. The link expires in 1 hour.
                  </div>
                  <button onClick={() => { setShowForgot(false); setForgotSent(false) }}
                    className="w-full border border-zinc-700 text-zinc-300 py-2.5 rounded-lg hover:bg-zinc-800 transition">
                    Back to Sign In
                  </button>
                </div>
              ) : (
                <form onSubmit={handleForgotPassword} className="space-y-4">
                  <div>
                    <label className="block text-sm text-zinc-400 mb-1">Email</label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                      <input type="email" value={forgotEmail} onChange={e => setForgotEmail(e.target.value)} required
                        className="w-full bg-zinc-800 border border-zinc-700 rounded-lg pl-10 pr-4 py-2.5 text-white focus:outline-none focus:border-purple-600"
                        placeholder="you@example.com" />
                    </div>
                  </div>
                  <button type="submit" disabled={forgotLoading}
                    className="w-full bg-purple-600 hover:bg-purple-700 text-white py-2.5 rounded-lg font-medium transition disabled:opacity-50 flex items-center justify-center gap-2">
                    {forgotLoading ? 'Sending...' : 'Send Reset Link'}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button type="button" onClick={() => setShowForgot(false)}
                    className="w-full border border-zinc-700 text-zinc-300 py-2.5 rounded-lg hover:bg-zinc-800 transition">
                    Back to Sign In
                  </button>
                </form>
              )}
            </div>
          ) : (
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-8">
              <h1 className="text-2xl font-bold text-white mb-2">Welcome back</h1>
              <p className="text-zinc-400 mb-6">Sign in to your account</p>

              {/* Google OAuth */}
              <button onClick={handleGoogleLogin} disabled={googleLoading}
                className="w-full border border-zinc-700 text-white py-2.5 rounded-lg font-medium hover:bg-zinc-800 transition mb-4 flex items-center justify-center gap-3 disabled:opacity-50">
                <svg className="w-5 h-5" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                </svg>
                {googleLoading ? 'Connecting...' : 'Continue with Google'}
              </button>

              <div className="relative mb-4">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-zinc-800" />
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="bg-zinc-900 px-3 text-zinc-500">or continue with email</span>
                </div>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm text-zinc-400 mb-1">Email</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                    <input type="email" value={email} onChange={e => setEmail(e.target.value)} required
                      className="w-full bg-zinc-800 border border-zinc-700 rounded-lg pl-10 pr-4 py-2.5 text-white focus:outline-none focus:border-purple-600"
                      placeholder="you@example.com" />
                  </div>
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-sm text-zinc-400">Password</label>
                    <button type="button" onClick={() => { setShowForgot(true); setForgotEmail(email) }}
                      className="text-sm text-purple-500 hover:text-purple-400">
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                    <input type={showPw ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} required
                      className="w-full bg-zinc-800 border border-zinc-700 rounded-lg pl-10 pr-10 py-2.5 text-white focus:outline-none focus:border-purple-600"
                      placeholder="Enter your password" />
                    <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white">
                      {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                <button type="submit" disabled={loading}
                  className="w-full bg-purple-600 hover:bg-purple-700 text-white py-2.5 rounded-lg font-medium transition disabled:opacity-50 flex items-center justify-center gap-2">
                  {loading ? 'Signing in...' : 'Sign In'}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
              <p className="text-zinc-500 text-center mt-6 text-sm">
                Don&apos;t have an account?{' '}
                <Link href="/signup" className="text-purple-500 hover:text-purple-400 font-medium">Sign up</Link>
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
