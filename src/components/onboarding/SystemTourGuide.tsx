import { useEffect, useMemo, useRef, useState, useCallback } from 'react'
import { useTourStore } from '@/store/tour'
import { useAuthStore, useSidebarStore } from '@/store'
import { UserRole } from '@/types'
import { Button } from '@/components/ui/button'
import {
  X, ChevronRight, ChevronLeft, LayoutDashboard, ShoppingCart,
  PackageSearch, PackageCheck, SlidersHorizontal, FileText, History,
  RotateCcw, Receipt, ArrowLeftRight, Smartphone, BarChart3, Bell,
  Palette, Settings, Users, Building2, Check, type LucideIcon
} from 'lucide-react'

interface TourStep {
  id: string
  selector: string
  title: string
  description: string
  icon: LucideIcon
}

interface TargetRect {
  top: number
  left: number
  width: number
  height: number
  right: number
  bottom: number
}

const TOUR_STORAGE_KEY = 'pos_spotlight_tour_completed'

export function SystemTourGuide() {
  const { user } = useAuthStore()
  const { setMobileOpen, collapsed } = useSidebarStore()
  const { isOpen, currentStep, openTour, closeTour, nextStep, prevStep, setStep } = useTourStore()

  const [targetRect, setTargetRect] = useState<TargetRect | null>(null)
  const [tooltipSize, setTooltipSize] = useState({ width: 300, height: 155 })
  const tooltipRef = useRef<HTMLDivElement | null>(null)

  const candidateSteps = useMemo<TourStep[]>(() => {
    if (!user) return []

    if (user.role === UserRole.SUPER_ADMIN) {
      return [
        {
          id: 'dashboard',
          selector: '[data-tour="nav-/admin/dashboard"]',
          title: 'Dashboard',
          description: 'Overview of daily sales, revenue, and branch performance.',
          icon: LayoutDashboard,
        },
        {
          id: 'users',
          selector: '[data-tour="nav-/admin/users"]',
          title: 'Users',
          description: 'Create and manage staff accounts and role permissions.',
          icon: Users,
        },
        {
          id: 'branches',
          selector: '[data-tour="nav-/admin/branches"]',
          title: 'Branches',
          description: 'Add, edit, and oversee store branches.',
          icon: Building2,
        },
        {
          id: 'inventory',
          selector: '[data-tour="nav-/inventory"]',
          title: 'Inventory',
          description: 'Monitor live stock levels across all branches.',
          icon: PackageSearch,
        },
        {
          id: 'stock-adjustments',
          selector: '[data-tour="nav-/stock-adjustments"]',
          title: 'Stock Adjustments',
          description: 'Log and audit stock corrections for damages or discrepancies.',
          icon: SlidersHorizontal,
        },
        {
          id: 'closing-stock',
          selector: '[data-tour="nav-/closing-stock"]',
          title: 'Closing Stock',
          description: 'Review daily end-of-shift physical stock counts.',
          icon: PackageCheck,
        },
        {
          id: 'returns',
          selector: '[data-tour="nav-/admin/returns"]',
          title: 'Returns',
          description: 'Review and approve customer return requests.',
          icon: RotateCcw,
        },
        {
          id: 'expenses',
          selector: '[data-tour="nav-/admin/expenses"]',
          title: 'Expenses',
          description: 'Approve branch expenses and petty cash entries.',
          icon: Receipt,
        },
        {
          id: 'transfers',
          selector: '[data-tour="nav-/admin/transfers"]',
          title: 'Transfers',
          description: 'Controls branch-to-branch stock transfers and transfer histories.',
          icon: ArrowLeftRight,
        },
        {
          id: 'devices',
          selector: '[data-tour="nav-/admin/devices"]',
          title: 'Devices',
          description: 'Generate 6-digit login OTP codes and revoke device access.',
          icon: Smartphone,
        },
        {
          id: 'reports',
          selector: '[data-tour="nav-/admin/reports"]',
          title: 'Reports',
          description: 'View sales summaries, expenses, and daily cash reconciliation.',
          icon: BarChart3,
        },
        {
          id: 'notifications',
          selector: '[data-tour="nav-/notifications"]',
          title: 'Notifications',
          description: 'Alerts for pending approvals, device requests, and updates.',
          icon: Bell,
        },
        {
          id: 'theme',
          selector: '[data-tour="theme-toggle"]',
          title: 'Theme Switcher',
          description: 'Switch color themes quickly including Dark Cyan and Jungle.',
          icon: Palette,
        },
        {
          id: 'settings',
          selector: '[data-tour="nav-/settings"]',
          title: 'Settings',
          description: 'Manage your profile, password, printer, or replay this tour.',
          icon: Settings,
        },
      ]
    }

    if (user.role === UserRole.OVERALL_MANAGER) {
      return [
        {
          id: 'dashboard',
          selector: '[data-tour="nav-/manager/dashboard"]',
          title: 'Dashboard',
          description: 'Overview of store-wide operations and branch performance.',
          icon: LayoutDashboard,
        },
        {
          id: 'inventory',
          selector: '[data-tour="nav-/inventory"]',
          title: 'Inventory',
          description: 'Track stock levels and product availability across branches.',
          icon: PackageSearch,
        },
        {
          id: 'stock-adjustments',
          selector: '[data-tour="nav-/stock-adjustments"]',
          title: 'Stock Adjustments',
          description: 'Log and inspect branch stock adjustments.',
          icon: SlidersHorizontal,
        },
        {
          id: 'closing-stock',
          selector: '[data-tour="nav-/closing-stock"]',
          title: 'Closing Stock',
          description: 'Monitor end-of-shift physical stock counts.',
          icon: PackageCheck,
        },
        {
          id: 'invoices',
          selector: '[data-tour="nav-/admin/invoices"]',
          title: 'Invoices',
          description: 'View and manage customer credit invoices.',
          icon: FileText,
        },
        {
          id: 'sales-history',
          selector: '[data-tour="nav-/admin/sales-history"]',
          title: 'Sales History',
          description: 'Browse completed sales and payment details across branches.',
          icon: History,
        },
        {
          id: 'transfers',
          selector: '[data-tour="nav-/admin/transfers"]',
          title: 'Transfers',
          description: 'View completed branch-to-branch transfer histories.',
          icon: ArrowLeftRight,
        },
        {
          id: 'reports',
          selector: '[data-tour="nav-/manager/reports"]',
          title: 'Reports',
          description: 'View branch sales, expenses, and cash submission receipts.',
          icon: BarChart3,
        },
        {
          id: 'notifications',
          selector: '[data-tour="nav-/notifications"]',
          title: 'Notifications',
          description: 'Receive real-time store alerts and system updates.',
          icon: Bell,
        },
        {
          id: 'theme',
          selector: '[data-tour="theme-toggle"]',
          title: 'Theme Switcher',
          description: 'Cycle interface themes including Dark Cyan and Obsidian.',
          icon: Palette,
        },
        {
          id: 'settings',
          selector: '[data-tour="nav-/settings"]',
          title: 'Settings',
          description: 'Manage your account, themes, and replay this tour.',
          icon: Settings,
        },
      ]
    }

    if (user.role === UserRole.BRANCH_MANAGER) {
      return [
        {
          id: 'dashboard',
          selector: '[data-tour="nav-/branch/dashboard"]',
          title: 'Dashboard',
          description: 'Your branch summary, daily sales totals, and pending tasks.',
          icon: LayoutDashboard,
        },
        {
          id: 'new-sale',
          selector: '[data-tour="nav-/branch/new-sale"]',
          title: 'New Sale',
          description: 'Process checkouts, type item quantities directly, and print receipts.',
          icon: ShoppingCart,
        },
        {
          id: 'inventory',
          selector: '[data-tour="nav-/inventory"]',
          title: 'Inventory',
          description: 'Check current stock quantities in your branch.',
          icon: PackageSearch,
        },
        {
          id: 'stock-adjustments',
          selector: '[data-tour="nav-/stock-adjustments"]',
          title: 'Stock Adjustments',
          description: 'Record stock corrections for damages or shrinkage.',
          icon: SlidersHorizontal,
        },
        {
          id: 'closing-stock',
          selector: '[data-tour="nav-/closing-stock"]',
          title: 'Closing Stock',
          description: 'Submit daily end-of-shift physical stock counts.',
          icon: PackageCheck,
        },
        {
          id: 'returns',
          selector: '[data-tour="nav-/branch/returns"]',
          title: 'Returns',
          description: 'Submit customer product return requests for approval.',
          icon: RotateCcw,
        },
        {
          id: 'expenses',
          selector: '[data-tour="nav-/branch/expenses"]',
          title: 'Expenses',
          description: 'Log daily branch expenses and petty cash spending.',
          icon: Receipt,
        },
        {
          id: 'transfers',
          selector: '[data-tour="nav-/branch/transfers"]',
          title: 'Transfers',
          description: 'Controls branch-to-branch stock transfers and transfer histories.',
          icon: ArrowLeftRight,
        },
        {
          id: 'reports',
          selector: '[data-tour="nav-/branch/reports"]',
          title: 'Reports',
          description: 'Check branch sales and live daily cash submission receipt.',
          icon: BarChart3,
        },
        {
          id: 'notifications',
          selector: '[data-tour="nav-/notifications"]',
          title: 'Notifications',
          description: 'Alerts for incoming transfers and approval updates.',
          icon: Bell,
        },
        {
          id: 'theme',
          selector: '[data-tour="theme-toggle"]',
          title: 'Theme Switcher',
          description: 'Switch between light and dark interface color themes.',
          icon: Palette,
        },
        {
          id: 'settings',
          selector: '[data-tour="nav-/settings"]',
          title: 'Settings',
          description: 'Update your account, printer setup, or replay this tour.',
          icon: Settings,
        },
      ]
    }

    return []
  }, [user])

  // Keep only steps whose target element exists in the current DOM
  const activeSteps = useMemo(() => {
    if (!isOpen) return candidateSteps
    return candidateSteps.filter((step) => Boolean(document.querySelector(step.selector)))
  }, [candidateSteps, isOpen, user?.role])

  // Auto-launch tour once on first login
  useEffect(() => {
    if (user && candidateSteps.length > 0) {
      const hasCompletedTour = localStorage.getItem(TOUR_STORAGE_KEY)
      if (!hasCompletedTour) {
        const timer = window.setTimeout(() => openTour(0), 450)
        return () => window.clearTimeout(timer)
      }
    }
  }, [user, candidateSteps.length, openTour])

  const handleDismiss = useCallback(() => {
    localStorage.setItem(TOUR_STORAGE_KEY, 'true')
    closeTour()
    if (window.innerWidth < 1024) {
      setMobileOpen(false)
    }
  }, [closeTour, setMobileOpen])

  const safeStepIndex = Math.min(currentStep, Math.max(0, activeSteps.length - 1))
  const activeStep = activeSteps[safeStepIndex]
  const isFirst = safeStepIndex === 0
  const isLast = safeStepIndex >= activeSteps.length - 1

  // Keep step index in bounds if role changes
  useEffect(() => {
    if (isOpen && currentStep >= activeSteps.length && activeSteps.length > 0) {
      setStep(activeSteps.length - 1)
    }
  }, [isOpen, currentStep, activeSteps.length, setStep])

  // Open mobile sidebar while touring sidebar items, then track target bounds
  useEffect(() => {
    if (!isOpen || !activeStep) {
      setTargetRect(null)
      return
    }

    if (window.innerWidth < 1024) {
      setMobileOpen(true)
    }

    const measure = () => {
      const el = document.querySelector(activeStep.selector) as HTMLElement | null
      if (!el) {
        setTargetRect(null)
        return
      }
      const r = el.getBoundingClientRect()
      setTargetRect({
        top: r.top,
        left: r.left,
        width: r.width,
        height: r.height,
        right: r.right,
        bottom: r.bottom,
      })
    }

    // Scroll target nav item into view inside the sidebar first
    const targetEl = document.querySelector(activeStep.selector) as HTMLElement | null
    if (targetEl) {
      targetEl.scrollIntoView({ behavior: 'auto', block: 'center' })
    }

    measure()

    // Track slide-in/collapse CSS transitions smoothly for 400ms
    let rafId = 0
    const startTime = performance.now()
    const trackTransition = () => {
      measure()
      if (performance.now() - startTime < 420) {
        rafId = window.requestAnimationFrame(trackTransition)
      }
    }
    rafId = window.requestAnimationFrame(trackTransition)

    window.addEventListener('resize', measure)
    window.addEventListener('scroll', measure, true)

    return () => {
      window.cancelAnimationFrame(rafId)
      window.removeEventListener('resize', measure)
      window.removeEventListener('scroll', measure, true)
    }
  }, [isOpen, activeStep, collapsed, setMobileOpen])

  // Update tooltip dimensions after render so smart positioning never overflows viewport
  useEffect(() => {
    if (tooltipRef.current && isOpen) {
      const r = tooltipRef.current.getBoundingClientRect()
      if (r.width > 0 && r.height > 0) {
        setTooltipSize({ width: r.width, height: r.height })
      }
    }
  }, [isOpen, safeStepIndex, targetRect])

  // Keyboard shortcuts
  useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'Enter') {
        e.preventDefault()
        if (isLast) handleDismiss()
        else nextStep()
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        if (!isFirst) prevStep()
      } else if (e.key === 'Escape') {
        e.preventDefault()
        handleDismiss()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, isFirst, isLast, nextStep, prevStep, handleDismiss])

  if (!isOpen || !activeStep) return null

  const IconComponent = activeStep.icon

  // Compute non-overlapping popover coordinates next to the highlighted element
  const computeTooltipLayout = () => {
    const vw = window.innerWidth
    const vh = window.innerHeight
    const margin = 12
    const gap = 14
    const cardW = Math.min(tooltipSize.width || 300, vw - margin * 2)
    const cardH = tooltipSize.height || 155

    if (!targetRect) {
      return {
        style: {
          top: Math.max(margin, (vh - cardH) / 2),
          left: Math.max(margin, (vw - cardW) / 2),
        },
        placement: 'center' as const,
      }
    }

    // Desktop / tablet: place to the right of the highlighted sidebar item
    if (vw >= 640 && vw - targetRect.right >= cardW + gap + margin) {
      const idealTop = targetRect.top + targetRect.height / 2 - cardH / 2
      const clampedTop = Math.max(margin, Math.min(idealTop, vh - cardH - margin))
      return {
        style: {
          top: clampedTop,
          left: targetRect.right + gap,
        },
        placement: 'right' as const,
        arrowOffsetTop: Math.max(18, Math.min(targetRect.top + targetRect.height / 2 - clampedTop, cardH - 18)),
      }
    }

    // Narrow mobile: place below or above whichever has enough space
    const spaceBelow = vh - targetRect.bottom
    const spaceAbove = targetRect.top

    if (spaceBelow >= cardH + gap + margin || spaceBelow >= spaceAbove) {
      const clampedTop = Math.min(targetRect.bottom + gap, vh - cardH - margin)
      const clampedLeft = Math.max(margin, Math.min(targetRect.left, vw - cardW - margin))
      return {
        style: {
          top: clampedTop,
          left: clampedLeft,
        },
        placement: 'bottom' as const,
        arrowOffsetLeft: Math.max(20, Math.min(targetRect.left + 24 - clampedLeft, cardW - 20)),
      }
    }

    const clampedTop = Math.max(margin, targetRect.top - cardH - gap)
    const clampedLeft = Math.max(margin, Math.min(targetRect.left, vw - cardW - margin))
    return {
      style: {
        top: clampedTop,
        left: clampedLeft,
      },
      placement: 'top' as const,
      arrowOffsetLeft: Math.max(20, Math.min(targetRect.left + 24 - clampedLeft, cardW - 20)),
    }
  }

  const layout = computeTooltipLayout()

  return (
    <>
      {/* Click-blocker overlay so user interacts with tour controls instead of triggering routes behind */}
      <div
        className="fixed inset-0 z-[59]"
        aria-hidden="true"
        onClick={(e) => e.stopPropagation()}
      />

      {/* Spotlight cutout: dims everything else while leaving the highlighted icon bright */}
      {targetRect ? (
        <div
          className="fixed z-[60] pointer-events-none rounded-lg transition-all duration-200 ease-out"
          style={{
            top: targetRect.top - 4,
            left: targetRect.left - 4,
            width: targetRect.width + 8,
            height: targetRect.height + 8,
            boxShadow:
              '0 0 0 9999px rgba(0, 0, 0, 0.72), 0 0 0 2px hsl(var(--primary)), 0 0 20px 3px hsl(var(--primary) / 0.5), inset 0 0 12px hsl(var(--primary) / 0.18)',
          }}
        />
      ) : (
        <div className="fixed inset-0 z-[60] bg-black/70 pointer-events-none" />
      )}

      {/* Compact Coach-Mark Tooltip */}
      <div
        ref={tooltipRef}
        role="dialog"
        aria-label={`${activeStep.title} tour tip`}
        className="fixed z-[70] w-[290px] sm:w-[310px] bg-card text-card-foreground border border-primary/40 shadow-2xl rounded-xl p-4 transition-all duration-200 ease-out"
        style={layout.style}
      >
        {/* Pointer Arrow */}
        {layout.placement === 'right' && (
          <div
            className="absolute -left-2 w-3.5 h-3.5 rotate-45 bg-card border-l border-b border-primary/40"
            style={{ top: (layout.arrowOffsetTop ?? 24) - 7 }}
          />
        )}
        {layout.placement === 'bottom' && (
          <div
            className="absolute -top-2 w-3.5 h-3.5 rotate-45 bg-card border-l border-t border-primary/40"
            style={{ left: (layout.arrowOffsetLeft ?? 24) - 7 }}
          />
        )}
        {layout.placement === 'top' && (
          <div
            className="absolute -bottom-2 w-3.5 h-3.5 rotate-45 bg-card border-r border-b border-primary/40"
            style={{ left: (layout.arrowOffsetLeft ?? 24) - 7 }}
          />
        )}

        {/* Header */}
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="p-1.5 rounded-md bg-primary/15 text-primary shrink-0">
              <IconComponent className="w-4 h-4" />
            </div>
            <h3 className="font-semibold text-sm text-foreground truncate">{activeStep.title}</h3>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-[11px] font-medium text-muted-foreground tabular-nums">
              {safeStepIndex + 1}/{activeSteps.length}
            </span>
            <button
              onClick={handleDismiss}
              className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
              aria-label="Close tour"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Short Explanation */}
        <p className="text-xs sm:text-sm text-muted-foreground leading-snug mb-3.5">
          {activeStep.description}
        </p>

        {/* Controls */}
        <div className="flex items-center justify-between gap-2 pt-2 border-t border-border/60">
          <button
            onClick={handleDismiss}
            className="text-xs text-muted-foreground hover:text-foreground font-medium transition-colors"
          >
            Skip
          </button>

          <div className="flex items-center gap-1.5">
            {!isFirst && (
              <Button variant="outline" size="sm" onClick={prevStep} className="h-7 px-2.5 text-xs">
                <ChevronLeft className="w-3.5 h-3.5 mr-0.5" /> Back
              </Button>
            )}
            {isLast ? (
              <Button
                size="sm"
                onClick={handleDismiss}
                className="h-7 px-3 text-xs bg-primary text-primary-foreground font-semibold"
              >
                <Check className="w-3.5 h-3.5 mr-1" /> Done
              </Button>
            ) : (
              <Button
                size="sm"
                onClick={nextStep}
                className="h-7 px-3 text-xs bg-primary text-primary-foreground font-semibold"
              >
                Next <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
              </Button>
            )}
          </div>
        </div>
      </div>
    </>
  )
}
