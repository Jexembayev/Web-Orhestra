import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard,
  Server,
  Briefcase,
  BarChart3,
  Sliders,
  ShieldCheck,
  Network,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import clsx from 'clsx'
import { useState } from 'react'

const navItems = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/spots', label: 'SPOTs', icon: Server },
  { to: '/jobs', label: 'Jobs', icon: Briefcase },
  { to: '/results', label: 'Results', icon: BarChart3 },
  { to: '/parameters', label: 'Parameters', icon: Sliders },
  { to: '/admin', label: 'Admin', icon: ShieldCheck },
  { to: '/infrastructure', label: 'Infrastructure', icon: Network, disabled: true },
]

export function Sidebar() {
  const [collapsed, setCollapsed] = useState(false)

  return (
    <aside
      className={clsx(
        'h-screen sticky top-0 flex flex-col bg-surface-1 border-r border-border transition-all duration-200',
        collapsed ? 'w-14' : 'w-56'
      )}
    >
      <div className="flex items-center justify-between h-14 px-3 border-b border-border shrink-0">
        {!collapsed && (
          <div className="flex items-center gap-2 overflow-hidden">
            <div className="w-7 h-7 rounded-lg bg-blue-500/20 border border-blue-500/30 flex items-center justify-center shrink-0">
              <span className="text-blue-400 text-xs font-bold">O</span>
            </div>
            <span className="text-sm font-semibold text-gray-100 truncate">Orhestra</span>
          </div>
        )}
        {collapsed && (
          <div className="w-7 h-7 rounded-lg bg-blue-500/20 border border-blue-500/30 flex items-center justify-center mx-auto">
            <span className="text-blue-400 text-xs font-bold">O</span>
          </div>
        )}
        {!collapsed && (
          <button
            onClick={() => setCollapsed(true)}
            className="p-1 rounded text-gray-500 hover:text-gray-300 hover:bg-surface-2 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        )}
      </div>

      <nav className="flex-1 px-2 py-3 space-y-0.5 overflow-y-auto">
        {navItems.map(({ to, label, icon: Icon, end, disabled }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              clsx(
                'flex items-center gap-3 px-2 py-2 rounded-lg text-sm transition-colors',
                collapsed && 'justify-center',
                disabled && 'pointer-events-none opacity-40',
                isActive && !disabled
                  ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                  : 'text-gray-400 hover:text-gray-200 hover:bg-surface-2 border border-transparent'
              )
            }
            title={collapsed ? label : undefined}
          >
            <Icon className="w-4 h-4 shrink-0" />
            {!collapsed && <span className="truncate">{label}</span>}
            {!collapsed && disabled && (
              <span className="ml-auto text-[10px] text-gray-600 font-medium">SOON</span>
            )}
          </NavLink>
        ))}
      </nav>

      {collapsed && (
        <div className="px-2 pb-3">
          <button
            onClick={() => setCollapsed(false)}
            className="w-full flex items-center justify-center p-2 rounded-lg text-gray-500 hover:text-gray-300 hover:bg-surface-2 transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="px-3 py-3 border-t border-border shrink-0">
        <p className={clsx('text-gray-600 font-mono', collapsed ? 'text-center text-[8px]' : 'text-[10px]')}>
          {collapsed ? 'v0.1' : 'v0.1.0 · Orhestra'}
        </p>
      </div>
    </aside>
  )
}
