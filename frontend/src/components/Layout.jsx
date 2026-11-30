import { Outlet, NavLink, useLocation } from 'react-router-dom'
import {
  LayoutDashboard, BookOpen, MessageSquare, Calendar, Hash, Sun, Moon, Info,
} from 'lucide-react'

const NAV = [
  { to: '/',           icon: LayoutDashboard, label: 'Início',      end: true  },
  { to: '/explorador', icon: BookOpen,         label: 'Explorador'              },
  { to: '/agente',     icon: MessageSquare,    label: 'Agente'                  },
  { to: '/cronograma', icon: Calendar,         label: 'Cronograma'              },
  { to: '/strongs',    icon: Hash,             label: "Strong's"                },
]

const PAGE_TITLES = {
  '/':           'Início',
  '/explorador': 'Explorador',
  '/agente':     'Agente IA',
  '/cronograma': 'Cronograma',
  '/strongs':    "Dicionário Strong's",
  '/sobre':      'Sobre',
}

export default function Layout({ dark, setDark }) {
  const { pathname } = useLocation()
  const pageTitle = PAGE_TITLES[pathname] ?? 'Bíblia.AI'

  return (
    <div className="flex h-screen bg-gray-50 dark:bg-zinc-950 overflow-hidden">

      {/* ── Sidebar (desktop only) ── */}
      <aside className="hidden md:flex w-56 flex-col shrink-0 border-r border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-950">
        <div className="flex items-center gap-2.5 px-4 py-5">
          <div className="w-8 h-8 gradient-bg rounded-lg flex items-center justify-center shrink-0">
            <BookOpen className="w-4 h-4 text-white" strokeWidth={2.5} />
          </div>
          <span className="text-[15px] font-semibold tracking-tight">
            <span className="gradient-text">Bíblia</span>
            <span className="text-gray-900 dark:text-white">.AI</span>
          </span>
        </div>

        <nav className="flex-1 px-2 space-y-0.5">
          {[...NAV, { to: '/sobre', icon: Info, label: 'Sobre' }].map(({ to, icon: Icon, label, end }) => (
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

        <div className="p-2 pb-4 border-t border-gray-100 dark:border-zinc-800 mt-2">
          <button
            onClick={() => setDark(d => !d)}
            className="flex items-center gap-3 w-full px-3 py-2 rounded-xl text-sm font-medium text-gray-500 dark:text-zinc-500 hover:bg-gray-100 dark:hover:bg-zinc-800/60 transition-colors"
          >
            {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            {dark ? 'Tema claro' : 'Tema escuro'}
          </button>
        </div>
      </aside>

      {/* ── Área principal ── */}
      <div className="flex-1 flex flex-col overflow-hidden">

        {/* Top bar (mobile only) */}
        <header className="md:hidden flex items-center justify-between px-4 h-14 shrink-0 bg-white dark:bg-zinc-950 border-b border-gray-200 dark:border-zinc-800">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 gradient-bg rounded-lg flex items-center justify-center">
              <BookOpen className="w-3.5 h-3.5 text-white" strokeWidth={2.5} />
            </div>
            <span className="text-sm font-semibold tracking-tight">
              <span className="gradient-text">Bíblia</span>
              <span className="text-gray-900 dark:text-white">.AI</span>
            </span>
          </div>

          <span className="text-sm font-semibold text-gray-700 dark:text-zinc-200 absolute left-1/2 -translate-x-1/2">
            {pageTitle}
          </span>

          <button
            onClick={() => setDark(d => !d)}
            className="w-8 h-8 flex items-center justify-center rounded-full text-gray-500 dark:text-zinc-400 hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors"
          >
            {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </header>

        {/* Conteúdo */}
        {/* Mobile: overflow-auto (página rola). Desktop: overflow-hidden (Agente controla o próprio scroll) */}
        <main className="flex-1 overflow-auto md:overflow-hidden overscroll-contain focus:outline-none">
          {/* Mobile: min-h-full + pb-20 libera espaço para a bottom nav. Desktop: h-full para o Agente funcionar */}
          <div className="min-h-full md:h-full pb-20 md:pb-0 flex flex-col">
            <Outlet />
          </div>
        </main>

        {/* ── Bottom Navigation (mobile only) ── */}
        <nav
          className="md:hidden fixed bottom-0 inset-x-0 bg-white/95 dark:bg-zinc-950/95 backdrop-blur-md border-t border-gray-200 dark:border-zinc-800 z-50"
          style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
        >
          <div className="flex items-center justify-around h-16">
            {NAV.map(({ to, icon: Icon, label, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center gap-0.5 px-3 py-1 rounded-2xl transition-all active:scale-95 ${
                    isActive ? 'text-purple-600 dark:text-purple-400' : 'text-gray-400 dark:text-zinc-500'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span className={`flex items-center justify-center w-10 h-6 rounded-full transition-colors ${isActive ? 'bg-purple-100 dark:bg-purple-900/40' : ''}`}>
                      <Icon className="w-5 h-5" strokeWidth={isActive ? 2.5 : 1.8} />
                    </span>
                    <span className={`text-[10px] font-medium leading-none ${isActive ? 'font-semibold' : ''}`}>
                      {label}
                    </span>
                  </>
                )}
              </NavLink>
            ))}
          </div>
        </nav>

      </div>
    </div>
  )
}
