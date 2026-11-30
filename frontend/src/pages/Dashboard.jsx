import { useNavigate } from 'react-router-dom'
import { BookOpen, MessageSquare, Calendar, Hash, ArrowRight, Sparkles, Layers } from 'lucide-react'

const FEATURES = [
  {
    to: '/explorador',
    icon: BookOpen,
    title: 'Explorador',
    desc: 'Leia qualquer passagem com explicação da IA, comparação de traduções e hebraico/grego original.',
  },
  {
    to: '/agente',
    icon: MessageSquare,
    title: 'Agente IA',
    desc: 'Converse com um agente que raciocina com os ensinamentos e consulta a Bíblia em tempo real.',
  },
  {
    to: '/cronograma',
    icon: Calendar,
    title: 'Cronograma',
    desc: 'Gere um plano de estudo personalizado com base no seu objetivo e tempo disponível.',
  },
  {
    to: '/strongs',
    icon: Hash,
    title: "Strong's",
    desc: 'Consulte o hebraico e grego original de cada palavra via Concordância de Strong.',
  },
]

const STATS = [
  { value: '31.104', label: 'versículos indexados (ARA)' },
  { value: '14.297', label: "entradas Strong's (H+G)" },
  { value: '4', label: 'versões bíblicas' },
]

export default function Dashboard() {
  const navigate = useNavigate()

  return (
    <div className="min-h-full">
      {/* Hero */}
      <div className="gradient-bg px-8 pt-12 pb-10 text-white">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 bg-white/15 backdrop-blur-sm rounded-full px-3 py-1 text-sm mb-5">
            <Sparkles className="w-3.5 h-3.5" />
            Estudo bíblico com inteligência artificial
          </div>
          <h1 className="text-3xl font-bold mb-3 leading-snug">
            Estude a Bíblia com profundidade<br />de scholar
          </h1>
          <p className="text-white/80 leading-relaxed mb-8 max-w-lg">
            Hebraico e grego originais, contexto histórico e arqueológico, comparação de traduções — tudo em uma interface.
          </p>
          <div className="flex gap-3">
            <button
              onClick={() => navigate('/explorador')}
              className="px-5 py-2.5 bg-white text-purple-700 font-semibold rounded-xl text-sm hover:bg-purple-50 transition-colors"
            >
              Explorar passagens
            </button>
            <button
              onClick={() => navigate('/agente')}
              className="px-5 py-2.5 bg-white/15 hover:bg-white/25 text-white font-medium rounded-xl text-sm transition-colors backdrop-blur-sm"
            >
              Falar com o agente
            </button>
          </div>
        </div>
      </div>

      <div className="px-8 py-8">
        {/* Feature cards */}
        <h2 className="text-sm font-semibold text-gray-500 dark:text-zinc-400 uppercase tracking-wider mb-4">
          O que você quer fazer?
        </h2>
        <div className="grid grid-cols-2 gap-3 mb-8">
          {FEATURES.map(({ to, icon: Icon, title, desc }) => (
            <button
              key={to}
              onClick={() => navigate(to)}
              className="text-left p-5 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-2xl hover:border-purple-300 dark:hover:border-purple-800 hover:shadow-sm transition-all group"
            >
              <div className="flex items-start justify-between mb-3">
                <div className="w-9 h-9 gradient-bg rounded-xl flex items-center justify-center">
                  <Icon className="w-4 h-4 text-white" strokeWidth={2.5} />
                </div>
                <ArrowRight className="w-4 h-4 text-gray-300 dark:text-zinc-600 group-hover:text-purple-500 group-hover:translate-x-0.5 transition-all mt-0.5" />
              </div>
              <h3 className="font-semibold text-gray-900 dark:text-white text-sm mb-1">{title}</h3>
              <p className="text-xs text-gray-500 dark:text-zinc-400 leading-relaxed">{desc}</p>
            </button>
          ))}
        </div>

        {/* Stats */}
        <div className="p-5 bg-purple-50 dark:bg-purple-950/30 border border-purple-100 dark:border-purple-900/40 rounded-2xl">
          <div className="flex items-center gap-2 mb-4">
            <Layers className="w-4 h-4 text-purple-600 dark:text-purple-400" />
            <span className="text-sm font-semibold text-purple-700 dark:text-purple-300">Base de dados</span>
          </div>
          <div className="grid grid-cols-3 gap-4">
            {STATS.map(({ value, label }) => (
              <div key={label}>
                <p className="text-xl font-bold text-gray-900 dark:text-white">{value}</p>
                <p className="text-xs text-gray-500 dark:text-zinc-400 mt-0.5 leading-snug">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
