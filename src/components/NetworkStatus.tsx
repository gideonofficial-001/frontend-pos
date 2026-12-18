import { useState, useEffect, useCallback, useRef } from 'react'
import { Wifi, WifiOff, AlertTriangle } from 'lucide-react'
import { API_URL } from '@/api'

export function NetworkStatus() {
  const [status, setStatus] = useState<'online' | 'weak' | 'offline'>(() =>
    typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'online',
  )
  const inFlightRef = useRef(false)

  const checkConnectivity = useCallback(async () => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setStatus('offline')
      return
    }

    if (inFlightRef.current) return
    inFlightRef.current = true

    const controller = new AbortController()
    const timeoutId = window.setTimeout(() => controller.abort(), 4500)
    const start = performance.now()

    try {
      const response = await fetch(`${API_URL}/health/ping?_t=${Date.now()}`, {
        method: 'GET',
        cache: 'no-store',
        headers: {
          'Cache-Control': 'no-cache, no-store',
          Pragma: 'no-cache',
        },
        signal: controller.signal,
      })

      if (!response.ok) {
        setStatus('offline')
        return
      }

      const data = await response.json().catch(() => null)
      if (!data || data.ok !== true) {
        setStatus('offline')
        return
      }

      const elapsed = performance.now() - start
      const conn = (navigator as any).connection
      const isWeakMeta =
        conn &&
        (conn.effectiveType === '2g' ||
          conn.effectiveType === 'slow-2g' ||
          conn.saveData)

      if (isWeakMeta || elapsed >= 2000) {
        setStatus('weak')
      } else {
        setStatus('online')
      }
    } catch {
      setStatus('offline')
    } finally {
      window.clearTimeout(timeoutId)
      inFlightRef.current = false
    }
  }, [])

  useEffect(() => {
    const handleOffline = () => setStatus('offline')
    const handleNetworkError = () => {
      if (!navigator.onLine) {
        setStatus('offline')
      } else {
        checkConnectivity()
      }
    }
    const handleNetworkOk = () => {
      setStatus((prev) => (prev === 'offline' ? 'online' : prev))
    }
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        checkConnectivity()
      }
    }

    window.addEventListener('online', checkConnectivity)
    window.addEventListener('offline', handleOffline)
    window.addEventListener('focus', checkConnectivity)
    window.addEventListener('pos:network-error', handleNetworkError)
    window.addEventListener('pos:network-ok', handleNetworkOk)
    document.addEventListener('visibilitychange', handleVisibility)

    const conn = (navigator as any).connection
    if (conn) {
      conn.addEventListener('change', checkConnectivity)
    }

    checkConnectivity()
    const intervalId = window.setInterval(checkConnectivity, 12000)

    return () => {
      window.clearInterval(intervalId)
      window.removeEventListener('online', checkConnectivity)
      window.removeEventListener('offline', handleOffline)
      window.removeEventListener('focus', checkConnectivity)
      window.removeEventListener('pos:network-error', handleNetworkError)
      window.removeEventListener('pos:network-ok', handleNetworkOk)
      document.removeEventListener('visibilitychange', handleVisibility)
      if (conn) {
        conn.removeEventListener('change', checkConnectivity)
      }
    }
  }, [checkConnectivity])

  const config = {
    online: {
      icon: Wifi,
      color: 'text-emerald-600 dark:text-emerald-400',
      bg: 'bg-emerald-50 dark:bg-emerald-950/80 border-emerald-200 dark:border-emerald-700/50',
      text: 'Connected',
    },
    weak: {
      icon: AlertTriangle,
      color: 'text-amber-600 dark:text-amber-400',
      bg: 'bg-amber-50 dark:bg-amber-950/80 border-amber-200 dark:border-amber-700/50',
      text: 'Weak Connection',
    },
    offline: {
      icon: WifiOff,
      color: 'text-red-600 dark:text-red-400',
      bg: 'bg-red-50 dark:bg-red-950/80 border-red-200 dark:border-red-700/50',
      text: 'Not Connected',
    },
  }

  const { icon: Icon, color, bg, text } = config[status]

  return (
    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[100] flex justify-center pointer-events-none">
      <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full shadow-sm border ${bg} transition-all duration-300`}>
        <Icon className={`w-4 h-4 ${color}`} />
        <span className={`text-xs font-bold ${color}`}>{text}</span>
      </div>
    </div>
  )
}
