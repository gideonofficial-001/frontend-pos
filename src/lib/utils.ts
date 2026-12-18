import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(amount: number | string | null | undefined): string {
  if (amount === null || amount === undefined) return 'KES 0.00'
  const num = typeof amount === 'string' ? parseFloat(amount) : amount
  return `KES ${num.toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

export function getNairobiDateString(date: string | Date = new Date()): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Nairobi',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(d)
}

export function formatDate(date: string | Date | null | undefined): string {
  if (!date) return '-'
  return new Date(date).toLocaleDateString('en-KE', {
    timeZone: 'Africa/Nairobi',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

export function formatDateTime(date: string | Date | null | undefined): string {
  if (!date) return '-'
  return new Date(date).toLocaleString('en-KE', {
    timeZone: 'Africa/Nairobi',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function formatRelativeTime(date: string | Date | null | undefined): string {
  if (!date) return '-'
  const now = new Date()
  const then = new Date(date)
  const diffInSeconds = Math.floor((now.getTime() - then.getTime()) / 1000)

  if (diffInSeconds < 60) return 'Just now'
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`
  if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d ago`
  return formatDate(date)
}

export function generateSaleCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let code = ''
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return code
}

function hashFingerprint(input: string): string {
  // Multi-seed FNV-1a digest so all characters contribute equally without truncation collisions
  const seeds = [0x811c9dc5, 0x01000193, 0x9e3779b9, 0x85ebca6b]
  return seeds
    .map((seed, idx) => {
      let h = seed >>> 0
      const str = `${idx}:${input}`
      for (let i = 0; i < str.length; i++) {
        h ^= str.charCodeAt(i)
        h = Math.imul(h, 0x01000193) >>> 0
      }
      return h.toString(16).padStart(8, '0')
    })
    .join('')
}

export function generateDeviceFingerprint(): string {
  let deviceUuid = ''
  const makeUuid = () =>
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : 'pos-dev-' + Math.random().toString(36).substring(2, 12) + '-' + Date.now().toString(36)

  try {
    deviceUuid = localStorage.getItem('pos_device_uuid') || ''
    if (!deviceUuid) {
      deviceUuid = makeUuid()
      localStorage.setItem('pos_device_uuid', deviceUuid)
    }
  } catch {
    try {
      deviceUuid = sessionStorage.getItem('pos_device_uuid') || ''
      if (!deviceUuid) {
        deviceUuid = makeUuid()
        sessionStorage.setItem('pos_device_uuid', deviceUuid)
      }
    } catch {
      deviceUuid = makeUuid()
    }
  }

  const nav = window.navigator
  const scr = window.screen
  const raw = [
    deviceUuid,
    nav.platform || '',
    scr.width,
    scr.height,
    scr.colorDepth || '',
    nav.language || '',
    nav.hardwareConcurrency || '',
    new Date().getTimezoneOffset(),
  ].join('|')

  return `fp2_${hashFingerprint(raw)}`
}