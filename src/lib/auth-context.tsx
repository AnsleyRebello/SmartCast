'use client'

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'

interface User {
  id: string
  email: string
  full_name: string | null
  role: string
  avatar_url: string | null
  stripe_customer_id: string | null
}

interface Subscription {
  plan: string
  status: string
}

interface AuthContextType {
  user: User | null
  subscription: Subscription | null
  loading: boolean
  login: (email: string, password: string) => Promise<{ error?: string }>
  signup: (email: string, password: string, fullName: string) => Promise<{ error?: string }>
  logout: () => void
  refreshUser: () => Promise<void>
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  subscription: null,
  loading: true,
  login: async () => ({}),
  signup: async () => ({}),
  logout: () => {},
  refreshUser: async () => {},
})

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [subscription, setSubscription] = useState<Subscription | null>(null)
  const [loading, setLoading] = useState(true)

  const refreshUser = useCallback(async () => {
    try {
      const token = localStorage.getItem('smartcast_token')
      if (!token) {
        setUser(null)
        setSubscription(null)
        setLoading(false)
        return
      }
      const res = await fetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (res.ok) {
        const data = await res.json()
        setUser(data.user)
        setSubscription(data.subscription)
      } else {
        localStorage.removeItem('smartcast_token')
        setUser(null)
        setSubscription(null)
      }
    } catch {
      setUser(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refreshUser()
  }, [refreshUser])

  const login = async (email: string, password: string) => {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    })
    const data = await res.json()
    if (!res.ok) return { error: data.error }
    localStorage.setItem('smartcast_token', data.token)
    setUser(data.user)
    setSubscription(data.subscription)
    return {}
  }

  const signup = async (email: string, password: string, fullName: string) => {
    const res = await fetch('/api/auth/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, fullName }),
    })
    const data = await res.json()
    if (!res.ok) return { error: data.error }
    localStorage.setItem('smartcast_token', data.token)
    setUser(data.user)
    setSubscription(data.subscription)
    return {}
  }

  const logout = () => {
    localStorage.removeItem('smartcast_token')
    setUser(null)
    setSubscription(null)
  }

  return (
    <AuthContext.Provider value={{ user, subscription, loading, login, signup, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
