import { useState, useEffect, useCallback } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from '@/store'
import { useThemeStore } from '@/store/theme'
import { UserRole } from '@/types'
import { SplashScreen } from '@/components/SplashScreen'
import { NetworkStatus } from '@/components/NetworkStatus'
import { ObsidianParticles } from '@/components/ObsidianParticles'

// Layouts
import MainLayout from '@/components/layout/MainLayout'
import AuthLayout from '@/components/layout/AuthLayout'

// Auth Pages
import Login from '@/pages/auth/Login'
import DeviceAuth from '@/pages/auth/DeviceAuth'

// Admin Pages
import AdminDashboard from '@/pages/admin/Dashboard'
import Users from '@/pages/admin/Users'
import Branches from '@/pages/admin/Branches'
import Inventory from '@/pages/admin/Inventory'
import Customers from '@/pages/admin/Customers'
import AuditLogs from '@/pages/admin/AuditLogs'
import AdminDevices from '@/pages/admin/Devices'
import AdminReturns from '@/pages/admin/returns'
import StockAdjustments from '@/pages/admin/StockAdjustments'

// Manager Pages
import ManagerDashboard from '@/pages/manager/Dashboard'
import Reports from '@/pages/manager/Reports'

// Branch Manager Pages
import BranchDashboard from '@/pages/branch/Dashboard'
import NewSale from '@/pages/branch/NewSale'
import Invoices from '@/pages/branch/Invoices'
import ReturnsPage from '@/pages/branch/Returns'
import SalesHistory from '@/pages/branch/SalesHistory'
import Expenses from '@/pages/branch/Expenses'
import TransfersPage from '@/pages/branch/TransfersPage'

// Shared Pages
import Notifications from '@/pages/shared/Notifications'
import Settings from '@/pages/shared/Settings'
import NotFound from '@/pages/NotFound'
import Closingstock from '@/pages/shared/Closingstock'
import UnassignedBranch from '@/pages/shared/UnassignedBranch'
import PrinterSetup from '@/pages/shared/PrinterSetup'

// Protected Route Component
const ProtectedRoute = ({ children, allowedRoles }: { children: React.ReactNode; allowedRoles?: UserRole[] }) => {
  const { isAuthenticated, user } = useAuthStore()

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  // If user is not super admin or overall manager and has no assigned branch, block access to protected branch routes
  if (user && user.role !== UserRole.SUPER_ADMIN && user.role !== UserRole.OVERALL_MANAGER && !user.branchId) {
    return <Navigate to="/unassigned" replace />
  }

  if (allowedRoles && user && !allowedRoles.includes(user.role as UserRole)) {
    if (user.role === UserRole.SUPER_ADMIN) return <Navigate to="/admin/dashboard" replace />
    if (user.role === UserRole.OVERALL_MANAGER) return <Navigate to="/manager/dashboard" replace />
    if (user.role === UserRole.BRANCH_MANAGER) return <Navigate to="/branch/dashboard" replace />
    return <Navigate to="/" replace />
  }

  return <>{children}</>
}

// Role-based redirect
const RoleRedirect = () => {
  const { isAuthenticated, user } = useAuthStore()

  if (!isAuthenticated) return <Navigate to="/login" replace />
  if (user?.role !== UserRole.SUPER_ADMIN && user?.role !== UserRole.OVERALL_MANAGER && !user?.branchId) {
    return <Navigate to="/unassigned" replace />
  }
  if (user?.role === UserRole.SUPER_ADMIN) return <Navigate to="/admin/dashboard" replace />
  if (user?.role === UserRole.OVERALL_MANAGER) return <Navigate to="/manager/dashboard" replace />
  if (user?.role === UserRole.BRANCH_MANAGER) return <Navigate to="/branch/dashboard" replace />
  return <Navigate to="/login" replace />
}

// Route specifically for unassigned users
const UnassignedRoute = () => {
  const { isAuthenticated, user } = useAuthStore()
  if (!isAuthenticated) return <Navigate to="/login" replace />
  if (user?.role === UserRole.SUPER_ADMIN || user?.role === UserRole.OVERALL_MANAGER || user?.branchId) {
    return <Navigate to="/" replace />
  }
  return <UnassignedBranch />
}

function App() {
  const [showSplash, setShowSplash] = useState(true)
  const { theme } = useThemeStore()

  const handleSplashComplete = useCallback(() => {
    setShowSplash(false)
  }, [])

  // Failsafe so splash screen can never remain stuck even on throttled tabs
  useEffect(() => {
    const failsafe = window.setTimeout(() => setShowSplash(false), 2800)
    return () => window.clearTimeout(failsafe)
  }, [])

  useEffect(() => {
    const root = window.document.documentElement
    root.classList.remove('dark', 'theme-jungle', 'theme-pink', 'theme-aqua', 'theme-cyan', 'theme-sleek')
    if (theme === 'dark') {
      root.classList.add('dark')
    } else if (theme === 'jungle') {
      root.classList.add('dark', 'theme-jungle')
    } else if (theme === 'pink') {
      root.classList.add('dark', 'theme-pink')
    } else if (theme === 'aqua') {
      root.classList.add('dark', 'theme-aqua')
    } else if (theme === 'cyan') {
      root.classList.add('dark', 'theme-cyan')
    } else if (theme === 'obsidian-sleek' || (theme as string) === 'sleek-tech') {
      root.classList.add('dark', 'theme-sleek')
    }
  }, [theme])

  if (showSplash) {
    return <SplashScreen onComplete={handleSplashComplete} />
  }

  return (
    <>
      <NetworkStatus />
      {(theme === 'obsidian-sleek' || (theme as string) === 'sleek-tech') && <ObsidianParticles />}

      <Routes>
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<Login />} />
          <Route path="/device-auth" element={<DeviceAuth />} />
        </Route>

        <Route path="/" element={<RoleRedirect />} />
        <Route path="/unassigned" element={<UnassignedRoute />} />

        <Route element={<MainLayout />}>
          {/* Super Admin Routes */}
          <Route path="/admin/dashboard" element={<ProtectedRoute allowedRoles={[UserRole.SUPER_ADMIN]}><AdminDashboard /></ProtectedRoute>} />
          <Route path="/admin/users" element={<ProtectedRoute allowedRoles={[UserRole.SUPER_ADMIN]}><Users /></ProtectedRoute>} />
          <Route path="/admin/branches" element={<ProtectedRoute allowedRoles={[UserRole.SUPER_ADMIN]}><Branches /></ProtectedRoute>} />
          <Route path="/admin/audit-logs" element={<ProtectedRoute allowedRoles={[UserRole.SUPER_ADMIN]}><AuditLogs /></ProtectedRoute>} />
          <Route path="/admin/devices" element={<ProtectedRoute allowedRoles={[UserRole.SUPER_ADMIN]}><AdminDevices /></ProtectedRoute>} />
          <Route path="/admin/reports" element={<ProtectedRoute allowedRoles={[UserRole.SUPER_ADMIN]}><Reports /></ProtectedRoute>} />
          <Route path="/admin/expenses" element={<ProtectedRoute allowedRoles={[UserRole.SUPER_ADMIN]}><Expenses /></ProtectedRoute>} />

          {/* Admin & Manager Routes */}
          <Route path="/inventory" element={<ProtectedRoute allowedRoles={[UserRole.SUPER_ADMIN, UserRole.OVERALL_MANAGER, UserRole.BRANCH_MANAGER]}><Inventory /></ProtectedRoute>} />
          <Route path="/stock-adjustments" element={<ProtectedRoute allowedRoles={[UserRole.SUPER_ADMIN, UserRole.OVERALL_MANAGER, UserRole.BRANCH_MANAGER]}><StockAdjustments /></ProtectedRoute>} />
          <Route path="/customers" element={<ProtectedRoute allowedRoles={[UserRole.SUPER_ADMIN, UserRole.OVERALL_MANAGER]}><Customers /></ProtectedRoute>} />
          <Route path="/admin/invoices" element={<ProtectedRoute allowedRoles={[UserRole.SUPER_ADMIN, UserRole.OVERALL_MANAGER]}><Invoices /></ProtectedRoute>} />
          <Route path="/admin/sales-history" element={<ProtectedRoute allowedRoles={[UserRole.SUPER_ADMIN, UserRole.OVERALL_MANAGER]}><SalesHistory /></ProtectedRoute>} />
          <Route path="/admin/returns" element={<ProtectedRoute allowedRoles={[UserRole.SUPER_ADMIN]}><AdminReturns /></ProtectedRoute>} />

          <Route path="/manager/dashboard" element={<ProtectedRoute allowedRoles={[UserRole.OVERALL_MANAGER]}><ManagerDashboard /></ProtectedRoute>} />
          <Route path="/manager/reports" element={<ProtectedRoute allowedRoles={[UserRole.OVERALL_MANAGER]}><Reports /></ProtectedRoute>} />

          {/* Branch Manager Routes */}
          <Route path="/branch/dashboard" element={<ProtectedRoute allowedRoles={[UserRole.BRANCH_MANAGER]}><BranchDashboard /></ProtectedRoute>} />
          <Route path="/branch/new-sale" element={<ProtectedRoute allowedRoles={[UserRole.BRANCH_MANAGER]}><NewSale /></ProtectedRoute>} />
          <Route path="/branch/invoices" element={<ProtectedRoute allowedRoles={[UserRole.BRANCH_MANAGER]}><Invoices /></ProtectedRoute>} />
          <Route path="/branch/returns" element={<ProtectedRoute allowedRoles={[UserRole.BRANCH_MANAGER]}><ReturnsPage /></ProtectedRoute>} />
          <Route path="/branch/sales-history" element={<ProtectedRoute allowedRoles={[UserRole.BRANCH_MANAGER]}><SalesHistory /></ProtectedRoute>} />
          <Route path="/branch/expenses" element={<ProtectedRoute allowedRoles={[UserRole.BRANCH_MANAGER, UserRole.SUPER_ADMIN]}><Expenses /></ProtectedRoute>} />
          <Route path="/branch/transfers" element={<ProtectedRoute allowedRoles={[UserRole.BRANCH_MANAGER]}><TransfersPage /></ProtectedRoute>} />
          <Route path="/branch/reports" element={<ProtectedRoute allowedRoles={[UserRole.BRANCH_MANAGER]}><Reports /></ProtectedRoute>} />
          <Route path="/admin/transfers" element={<ProtectedRoute allowedRoles={[UserRole.SUPER_ADMIN, UserRole.OVERALL_MANAGER]}><TransfersPage /></ProtectedRoute>} />
          <Route path="/reports" element={<ProtectedRoute allowedRoles={[UserRole.SUPER_ADMIN, UserRole.OVERALL_MANAGER, UserRole.BRANCH_MANAGER]}><Reports /></ProtectedRoute>} />

          {/* Shared Routes */}
          <Route path="/closing-stock" element={<ProtectedRoute><Closingstock /></ProtectedRoute>} />
          <Route path="/printer-setup" element={<ProtectedRoute><PrinterSetup /></ProtectedRoute>} />
          <Route path="/notifications" element={<ProtectedRoute><Notifications /></ProtectedRoute>} />
          <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  )
}

export default App
