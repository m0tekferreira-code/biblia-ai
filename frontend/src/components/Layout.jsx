import { Outlet, NavLink } from 'react-router-dom'
import {
  LayoutDashboard, BookOpen, MessageSquare, Calendar, Hash, Sun, Moon, Info,
} from 'lucide-react'

const NAV = [
  { to: '/',           icon: LayoutDashboard, label: 'Início',      end: true },
  { to: '/explorador', icon: BookOpen,         label: 'Explorador'              },
  { to: '/agente',     icon: MessageSquare,    label: 'Agente IA'               },
  { to: '/cronograma', icon: Calendar,         label: 'Cronograma'              },
  { to: '/strongs',    icon: Hash,             label: "Strong's"                },
  { to: '/sobre',      icon: Info,             label: 'Sobre'                   },
]

export default function Layout({ dark, setDark }) {
  return (
    <div className="flex h-screen bg-gray-50 dark:bg-zinc-950 overflow-hidden">
      {/* Sidebar */}
      <aside className="w-56 flex flex-col shrink-0 border-r border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-950">
        {/* Logo */}
        <div className="flex items-center gap-2.5 px-4 py-5">
          <div className="w-8 h-8 gradient-bg rounded-lg flex items-center justify-center shrink-0">
            <BookOpen className="w-4 h-4 text-white" strokeWidth={2.5} />
          </div>
          <span className="text-[15px] font-semibold tracking-tight">
            <span className="gradient-text">Bíblia</span>
            <span className="text-gray-900 dark:text-white">.AI</span>
          </span>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-2 space-y-0.5">
          {NAV.map(({ to, icon: Icon, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-purple-50 text-purple-700 dark:bg-purple-900/20 dark:text-purple-300'
                    : 'text-gray-600 dark:text-zinc-400 hover:bg-gray-100 dark:hover:bg-zinc-800/60'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              {label}
            </NavLink>
          ))}
        </nav>

        {/* Footer */}
        <div className="p-2 pb-4 border-t border-gray-100 dark:border-zinc-800 mt-2">
          <button
            onClick={() => setDark(d => !d)}
            className="flex items-center gap-3 w-full px-3 py-2 rounded-xl text-sm font-medium text-gray-500 dark:text-zinc-500 hover:bg-gray-100 dark:hover:bg-zinc-800/60 transition-colors"
          >
            {dark
              ? <Sun className="w-4 h-4" />
              : <Moon className="w-4 h-4" />}
            {dark ? 'Tema claro' : 'Tema escuro'}
          </button>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 overflow-auto focus:outline-none">
        <Outlet />
      </main>
    </div>
  )
}
