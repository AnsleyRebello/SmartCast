'use client'

import { useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense } from 'react'

function AuthCallbackInner() {
  const router = useRouter()
  const params = useSearchParams()

  useEffect(() => {
    const token = params.get('token')
    if (token) {
      localStorage.setItem('smartcast_token', token)
      router.push('/dashboard')
    } else {
      router.push('/login?error=auth_failed')
    }
  }, [params, router])

  return (
    <div className="min-h-screen bg-black flex items-center justify-center">
      <div className="text-zinc-400">Signing you in...</div>
    </div>
  )
}

export default function AuthCallbackPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-black flex items-center justify-center"><div className="text-zinc-400">Loading...</div></div>}>
      <AuthCallbackInner />
    </Suspense>
  )
}
