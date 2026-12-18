import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import api, { authApi } from '@/api'
import { useAuthStore } from '@/store'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { toast } from 'sonner'
import {
  MapPin,
  Loader2,
  ShieldAlert,
  AlertCircle,
  Eye,
  EyeOff,
  Lock,
  Mail,
  MessageCircle,
  ArrowLeft,
} from 'lucide-react'
import { generateDeviceFingerprint } from '@/lib/utils'
import { Logo } from '@/components/Logo'

interface LocationData {
  latitude: number
  longitude: number
  accuracy: number
}

type LocationStatus = 'idle' | 'requesting' | 'granted' | 'denied' | 'unavailable'

interface LoginPayload {
  email: string
  password: string
  deviceFingerprint: string
  latitude?: number
  longitude?: number
  accuracy?: number
  deviceType?: string
  userAgent?: string
}

interface LockoutState {
  lockedUntil: number
  message: string
}

const LOCKOUT_STORAGE_KEY = 'pos_login_lockout'
const SUPPORT_WHATSAPP_RAW = '0796928551'
const SUPPORT_WHATSAPP_INTL = '254796928551'
const SUPPORT_EMAIL = 'kapyengadeux27@gmail.com'

function readStoredLockout(): LockoutState | null {
  try {
    const raw = localStorage.getItem(LOCKOUT_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as LockoutState
    if (parsed && typeof parsed.lockedUntil === 'number' && parsed.lockedUntil > Date.now()) {
      return parsed
    }
    localStorage.removeItem(LOCKOUT_STORAGE_KEY)
    return null
  } catch {
    return null
  }
}

function formatCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000))
  const mins = Math.floor(totalSec / 60)
  const secs = totalSec % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

const Login = () => {
  const navigate = useNavigate()
  const { setAuth } = useAuthStore()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showForgotSupport, setShowForgotSupport] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [locationStatus, setLocationStatus] = useState<LocationStatus>('idle')
  const [locationWarning, setLocationWarning] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const [lockout, setLockout] = useState<LockoutState | null>(() => readStoredLockout())
  const [remainingMs, setRemainingMs] = useState<number>(() => {
    const stored = readStoredLockout()
    return stored ? Math.max(0, stored.lockedUntil - Date.now()) : 0
  })

  const applyLockout = useCallback((untilMs: number, message: string) => {
    const next: LockoutState = { lockedUntil: untilMs, message }
    try {
      localStorage.setItem(LOCKOUT_STORAGE_KEY, JSON.stringify(next))
    } catch {
      // ignore storage errors
    }
    setLockout(next)
    setRemainingMs(Math.max(0, untilMs - Date.now()))
  }, [])

  const clearLockout = useCallback(() => {
    try {
      localStorage.removeItem(LOCKOUT_STORAGE_KEY)
    } catch {
      // ignore
    }
    setLockout(null)
    setRemainingMs(0)
  }, [])

  // Sync lockout across tabs and check backend lockout status on mount (prevents new-tab / incognito bypass)
  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === LOCKOUT_STORAGE_KEY) {
        const updated = readStoredLockout()
        setLockout(updated)
        setRemainingMs(updated ? Math.max(0, updated.lockedUntil - Date.now()) : 0)
      }
    }
    window.addEventListener('storage', handleStorage)

    const verifyServerLockout = async () => {
      try {
        const fp = generateDeviceFingerprint()
        const res = await authApi.checkLockoutStatus(fp)
        if (res.data?.locked && res.data?.lockedUntil) {
          const untilMs = new Date(res.data.lockedUntil).getTime()
          if (untilMs > Date.now()) {
            applyLockout(
              untilMs,
              res.data.message ||
                'Sign-in has been temporarily locked due to too many failed login attempts.',
            )
          }
        }
      } catch {
        // Non-blocking if offline or rate-limited
      }
    }
    verifyServerLockout()

    return () => window.removeEventListener('storage', handleStorage)
  }, [applyLockout])

  // Countdown tick while locked out
  useEffect(() => {
    if (!lockout) return
    const tick = () => {
      const diff = lockout.lockedUntil - Date.now()
      if (diff <= 0) {
        clearLockout()
        setError(null)
      } else {
        setRemainingMs(diff)
      }
    }
    tick()
    const id = window.setInterval(tick, 1000)
    return () => window.clearInterval(id)
  }, [lockout, clearLockout])

  const isLockedOut = Boolean(lockout && lockout.lockedUntil > Date.now())

  const requestLocation = (): Promise<LocationData | null> =>
    new Promise((resolve) => {
      if (!navigator.geolocation) {
        setLocationStatus('unavailable')
        return resolve(null)
      }
      setLocationStatus('requesting')

      let settled = false
      const finish = (value: LocationData | null, status: LocationStatus) => {
        if (settled) return
        settled = true
        window.clearTimeout(hardTimer)
        setLocationStatus(status)
        resolve(value)
      }

      // Hard failsafe so stalled browser/PWA geolocation prompts never freeze sign-in
      const hardTimer = window.setTimeout(() => {
        finish(null, 'denied')
      }, 3500)

      try {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            finish(
              {
                latitude: pos.coords.latitude,
                longitude: pos.coords.longitude,
                accuracy: pos.coords.accuracy,
              },
              'granted',
            )
          },
          (err) => {
            console.warn('Location denied:', err.message)
            finish(null, 'denied')
          },
          { enableHighAccuracy: false, timeout: 3200, maximumAge: 60000 },
        )
      } catch {
        finish(null, 'unavailable')
      }
    })

  const getDeviceType = (): string => {
    const ua = navigator.userAgent
    if (/Mobi|Android/i.test(ua)) return 'mobile'
    if (/Tablet|iPad/i.test(ua)) return 'tablet'
    return 'desktop'
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    // Re-check cross-tab lockout before dispatching request
    const latestLock = readStoredLockout()
    if (latestLock) {
      setLockout(latestLock)
      setRemainingMs(Math.max(0, latestLock.lockedUntil - Date.now()))
      return
    }

    setIsLoading(true)
    setError(null)
    setLocationWarning(null)

    try {
      const location = await requestLocation()
      const deviceFingerprint = generateDeviceFingerprint()

      const payload: LoginPayload = {
        email: email.trim(),
        password,
        deviceFingerprint,
        deviceType: getDeviceType(),
        userAgent: navigator.userAgent,
      }

      if (location) {
        payload.latitude = location.latitude
        payload.longitude = location.longitude
        payload.accuracy = location.accuracy
      }

      const response = await api.post('/auth/login', payload)
      const data = response.data

      clearLockout()

      if (data.requiresDeviceAuth) {
        localStorage.setItem('pendingAuthEmail', email.trim())
        localStorage.setItem('deviceRequestId', data.deviceRequestId)
        navigate('/device-auth')
        return
      }

      const { user, access_token, locationWarning: warning } = data

      if (warning) {
        setLocationWarning(warning)
        toast.warning('Login Warning', { description: warning })
      }

      setAuth(user, access_token)

      if (locationStatus === 'granted') {
        toast.success('Login successful', { description: 'Device location recorded for monitoring.' })
      } else {
        toast.success('Login successful!')
      }

      if (user.role !== 'SUPER_ADMIN' && !user.branchId) {
        navigate('/unassigned')
        return
      }

      switch (user.role) {
        case 'SUPER_ADMIN':
          navigate('/admin/dashboard')
          break
        case 'OVERALL_MANAGER':
          navigate('/manager/dashboard')
          break
        case 'BRANCH_MANAGER':
          navigate('/branch/dashboard')
          break
        default:
          navigate('/')
      }
    } catch (err: any) {
      const errorData = err.response?.data

      if (errorData?.requiresDeviceAuth) {
        localStorage.setItem('pendingAuthEmail', email.trim())
        localStorage.setItem('deviceRequestId', errorData.deviceRequestId)
        toast.info('Unrecognized device. Authorization required.')
        navigate('/device-auth')
        return
      }

      const rawMsg =
        err.code === 'ECONNABORTED'
          ? 'Server took too long to respond (it may be waking up). Please try signing in again.'
          : errorData?.message || err.message || 'Login failed. Please try again.'
      const display = Array.isArray(rawMsg) ? rawMsg.join(' ') : rawMsg

      const isLockedResponse =
        Boolean(errorData?.locked) ||
        Boolean(errorData?.lockedUntil) ||
        err.response?.status === 429 ||
        display.toLowerCase().includes('locked')

      if (isLockedResponse) {
        const untilMs = errorData?.lockedUntil
          ? new Date(errorData.lockedUntil).getTime()
          : errorData?.retryAfterSeconds
          ? Date.now() + Number(errorData.retryAfterSeconds) * 1000
          : Date.now() + 10 * 60 * 1000
        applyLockout(untilMs, display)
      }

      setError(display)
      toast.error('Login Failed', { description: display })
    } finally {
      setIsLoading(false)
    }
  }

  const renderSupportButtons = (subject: string, whatsappText: string) => {
    const whatsappHref = `https://wa.me/${SUPPORT_WHATSAPP_INTL}?text=${encodeURIComponent(whatsappText)}`
    const mailHref = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(whatsappText)}`

    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition-colors"
        >
          <MessageCircle className="w-4 h-4 shrink-0" />
          WhatsApp ({SUPPORT_WHATSAPP_RAW})
        </a>
        <a
          href={mailHref}
          className="inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm transition-colors"
        >
          <Mail className="w-4 h-4 shrink-0" />
          Email Support
        </a>
      </div>
    )
  }

  return (
    <Card className="w-full shadow-xl">
      <CardHeader className="space-y-1">
        <div className="flex items-center justify-center mb-4">
          <Logo size="lg" variant="color" showText={false} />
        </div>
        <CardTitle className="text-2xl text-center">
          {isLockedOut
            ? 'Sign In Locked'
            : showForgotSupport
            ? 'Password Recovery & Support'
            : 'Welcome Back'}
        </CardTitle>
        <CardDescription className="text-center">
          {isLockedOut
            ? 'Maximum sign-in attempts exceeded'
            : showForgotSupport
            ? 'Contact support for password reset assistance'
            : 'Sign in to Njugush Enterprises POS'}
        </CardDescription>
      </CardHeader>

      <CardContent>
        {isLockedOut ? (
          <div className="space-y-4">
            <div className="flex flex-col items-center text-center gap-2.5 rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-destructive">
              <div className="w-12 h-12 rounded-full bg-destructive/15 flex items-center justify-center">
                <Lock className="w-6 h-6" />
              </div>
              <p className="text-sm font-semibold">
                {lockout?.message ||
                  'Your account/device has been locked due to too many failed sign-in attempts.'}
              </p>
              {remainingMs > 0 && (
                <p className="text-xs font-mono bg-background/70 px-3 py-1 rounded-full border border-destructive/30">
                  Retry available in {formatCountdown(remainingMs)}
                </p>
              )}
            </div>

            <div className="rounded-xl border border-border bg-muted/30 p-4 space-y-3">
              <div className="text-center space-y-1">
                <p className="text-sm font-semibold text-foreground">Need immediate access?</p>
                <p className="text-xs text-muted-foreground">
                  Reach out to our support team via WhatsApp or Email ({SUPPORT_EMAIL}).
                </p>
              </div>
              {renderSupportButtons(
                'POS Sign-In Lockout Support',
                `Hello Support, my Njugush POS account sign-in is locked${email ? ` (${email})` : ''}. Please assist me with unlocking access.`,
              )}
            </div>
          </div>
        ) : showForgotSupport ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-border bg-muted/30 p-4 space-y-3">
              <div className="space-y-1">
                <p className="text-sm font-semibold text-foreground">Forgot your password?</p>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  For store security, passwords are reset by the System Administrator or Support Desk. Contact support below using WhatsApp or Email to regain access.
                </p>
              </div>
              {renderSupportButtons(
                'POS Password Reset Request',
                `Hello Support, I forgot my Njugush POS password${email ? ` for ${email}` : ''}. Please help me reset my access.`,
              )}
              <p className="text-[11px] text-center text-muted-foreground pt-1">
                Email: <span className="font-medium text-foreground">{SUPPORT_EMAIL}</span>
              </p>
            </div>

            <Button
              type="button"
              variant="ghost"
              className="w-full text-muted-foreground hover:text-foreground"
              onClick={() => setShowForgotSupport(false)}
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Sign In
            </Button>
          </div>
        ) : (
          <>
            {locationWarning && (
              <div className="mb-4 flex items-start gap-2 rounded-md border border-amber-200 dark:border-emerald-500/40 bg-amber-50 dark:bg-emerald-950/20 p-3 text-sm text-amber-800 dark:text-emerald-300">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-emerald-400" />
                <span>{locationWarning}</span>
              </div>
            )}

            {error && (
              <div className="mb-4 flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="you@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  disabled={isLoading}
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">Password</Label>
                  <button
                    type="button"
                    onClick={() => setShowForgotSupport(true)}
                    className="text-xs font-medium text-primary hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pr-10"
                    required
                    disabled={isLoading}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    tabIndex={-1}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-start gap-2 rounded-lg border border-border/60 bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
                <MapPin
                  className={`h-4 w-4 shrink-0 mt-0.5 ${
                    locationStatus === 'granted'
                      ? 'text-green-500'
                      : locationStatus === 'denied'
                      ? 'text-amber-500'
                      : locationStatus === 'requesting'
                      ? 'animate-pulse text-blue-500'
                      : 'text-primary'
                  }`}
                />
                <span>
                  {locationStatus === 'idle' &&
                    'Location access is needed to monitor logged in devices and protect store accounts.'}
                  {locationStatus === 'requesting' &&
                    'Requesting location access to monitor logged in devices…'}
                  {locationStatus === 'granted' &&
                    'Location verified — logged in device monitoring active.'}
                  {locationStatus === 'denied' &&
                    'Location denied — using IP verification to monitor logged in devices.'}
                  {locationStatus === 'unavailable' &&
                    'Geolocation unsupported — using IP verification to monitor logged in devices.'}
                </span>
              </div>

              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Signing in…
                  </>
                ) : (
                  'Sign In'
                )}
              </Button>
            </form>
          </>
        )}
      </CardContent>

      <CardFooter>
        <p className="text-xs text-center text-muted-foreground w-full">
          Njugush Enterprises POS System · Location is used to monitor logged in devices
        </p>
      </CardFooter>
    </Card>
  )
}

export default Login
