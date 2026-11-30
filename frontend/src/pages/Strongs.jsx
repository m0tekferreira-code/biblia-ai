import { useState } from 'react'
import { Search, Loader2, Hash, AlertCircle } from 'lucide-react'
import { getStrongs, searchStrongs } from '../api'

const QUICK = [
  { num: 'H7225', word: 'בְּרֵאשִׁית', hint: 'no princípio' },
  { num: 'H157',  word: 'אָהַב',       hint: 'amar'         },
  { num: 'G26',   word: 'ἀγάπη',       hint: 'amor'         },
  { num: 'G4102', word: 'πίστις',      hint: 'fé'           },
  { num: 'H7307', word: 'רוּחַ',       hint: 'espírito/vento'},
  { num: 'G5485', word: 'χάρις',       hint: 'graça'        },
]

export default function Strongs() {
  const [query, setQuery]   = useState('')
  const [result, setResult] = useState(null)
  const [loading, setLoad]  = useState(false)
  const [err, setErr]       = useState('')

  async function doSearch(q = query) {
    const t = q.trim()
    if (!t || loading) return
    setLoad(true); setResult(null); setErr('')
    try {
      let data
      if (/^[HhGg]\d+$/.test(t)) {
        data = await getStrongs(t.toUpperCase())
      } else {
        const r = await searchStrongs(t)
        data = r?.results?.[0] || r
      }
      if (data?.numero || data?.number) {
        setResult(data)
      } else {
        setErr('Nenhum resultado encontrado. Tente um número como H7225 ou G26.')
      }
    } catch {
      setErr('Erro na busca. Tente um número Strong\'s direto, como H7225 ou G26.')
    }
    setLoad(false)
  }

  const isHebrew = (result?.numero || result?.number || '').startsWith('H')
  const num      = result?.numero || result?.number || ''
  const word     = result?.palavra || result?.word || result?.original || ''
  const translit = result?.transliteracao || result?.transliteration || ''
  const def      = result?.definicao || result?.definition || result?.meaning || ''
  const root     = result?.raiz || result?.root || ''
  const occurs   = result?.ocorrencias || result?.occurrences || ''

  return (
    <div className="max-w-xl mx-auto px-4 py-5 md:px-6 md:py-8">
      <div className="mb-7">
        <h1 className="text-xl font-bold text-gray-900 dark:text-white mb-1">Concordância de Strong's</h1>
        <p className="text-sm text-gray-500 dark:text-zinc-400">
          Hebraico (H) e grego (G) originais de cada palavra bíblica.
        </p>
      </div>

      {/* Search */}
      <div className="flex gap-2 mb-4">
        <input
          value={query}
          onChange={e => setQuery(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && doSearch()}
          placeholder="Número (H7225, G26) ou palavra em português..."
          className="flex-1 min-w-0 px-4 py-3 text-sm bg-gray-100 dark:bg-zinc-800 rounded-xl border-0 focus:outline-none focus:ring-2 focus:ring-purple-400 dark:text-white placeholder-gray-400 dark:placeholder-zinc-500"
        />
        <button
          onClick={() => doSearch()}
          className="px-4 gradient-bg rounded-xl text-white shrink-0 flex items-center gap-2 text-sm font-medium"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
          Buscar
        </button>
      </div>

      {/* Quick access */}
      <div className="flex gap-2 flex-wrap mb-6">
        {QUICK.map(({ num: n, word: w, hint }) => (
          <button
            key={n}
            onClick={() => { setQuery(n); doSearch(n) }}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-lg text-sm hover:border-purple-300 dark:hover:border-purple-700 transition-colors group"
          >
            <span className="font-mono text-xs text-purple-600 dark:text-purple-400 font-semibold">{n}</span>
            <span className="font-serif text-gray-700 dark:text-zinc-300">{w}</span>
            <span className="text-xs text-gray-400 dark:text-zinc-500 hidden group-hover:inline">{hint}</span>
          </button>
        ))}
      </div>

      {err && (
        <div className="flex items-start gap-2 p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/50 rounded-xl text-sm text-amber-700 dark:text-amber-400 mb-4">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          {err}
        </div>
      )}

      {/* Result card */}
      {result && (
        <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-2xl overflow-hidden">
          {/* Card header */}
          <div className="flex items-center gap-3 px-5 py-4 border-b border-gray-100 dark:border-zinc-800 gradient-bg">
            <div className="w-9 h-9 bg-white/20 rounded-xl flex items-center justify-center">
              <Hash className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-sm font-bold text-white">{num}</p>
              <p className="text-xs text-white/70">{isHebrew ? 'Hebraico' : 'Grego'}</p>
            </div>
          </div>

          <div className="p-6">
            {/* Original word */}
            {word && (
              <div className="mb-4">
                <p
                  className="text-5xl text-gray-900 dark:text-white leading-none mb-1"
                  style={{ fontFamily: 'serif', direction: isHebrew ? 'rtl' : 'ltr' }}
                >
                  {word}
                </p>
                {translit && (
                  <p className="text-base text-gray-400 dark:text-zinc-400 italic">{translit}</p>
                )}
              </div>
            )}

            {/* Definition */}
            {def && (
              <div className="mb-4">
                <p className="text-xs font-semibold text-gray-400 dark:text-zinc-500 uppercase tracking-wider mb-1.5">Definição</p>
                <p className="text-sm text-gray-700 dark:text-zinc-300 leading-relaxed">{def}</p>
              </div>
            )}

            {/* Meta */}
            <div className="flex gap-4 flex-wrap">
              {root && (
                <div>
                  <p className="text-xs font-semibold text-gray-400 dark:text-zinc-500 uppercase tracking-wider mb-0.5">Raiz</p>
                  <p className="text-sm text-gray-700 dark:text-zinc-300 font-serif">{root}</p>
                </div>
              )}
              {occurs && (
                <div>
                  <p className="text-xs font-semibold text-gray-400 dark:text-zinc-500 uppercase tracking-wider mb-0.5">Ocorrências</p>
                  <p className="text-sm text-gray-700 dark:text-zinc-300">{occurs}×</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {!result && !err && !loading && (
        <div className="text-center py-12 text-gray-300 dark:text-zinc-700">
          <Hash className="w-10 h-10 mx-auto mb-3" />
          <p className="text-sm text-gray-400 dark:text-zinc-500">Digite H123 (hebraico) ou G123 (grego)</p>
          <p className="text-xs mt-1 text-gray-300 dark:text-zinc-600">Ou busque por palavra em português</p>
        </div>
      )}
    </div>
  )
}
