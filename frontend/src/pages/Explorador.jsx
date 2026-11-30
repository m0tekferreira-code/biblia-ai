import { useState, useEffect, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  Search, BookOpen, Sparkles, Languages, Loader2,
  AlertCircle, List, RefreshCw, ArrowLeft,
} from 'lucide-react'
import Markdown from 'react-markdown'
import { searchVerses, getVerse, compareTranslations, getChapter, chatStream } from '../api'

const VERSOES = ['ARA', 'ACF', 'NVI', 'KJV']
const TABS = [
  { id: 'explicacao', icon: Sparkles,  label: 'Explicação' },
  { id: 'capitulo',   icon: List,      label: 'Capítulo'   },
  { id: 'traducoes',  icon: Languages, label: 'Traduções'  },
]

// ── Mapa livro → abrev do banco ───────────────────────────────────────────────
const BOOK_MAP = {
  gn:'gn',ex:'ex',lv:'lv',nm:'nm',dt:'dt',js:'js',jz:'jz',rt:'rt',
  '1sm':'1sm','2sm':'2sm','1rs':'1rs','2rs':'2rs','1cr':'1cr','2cr':'2cr',
  ed:'ed',ne:'ne',et:'et','jó':'jó',sl:'sl',pv:'pv',ec:'ec',ct:'ct',
  is:'is',jr:'jr',lm:'lm',ez:'ez',dn:'dn',os:'os',jl:'jl',am:'am',
  ob:'ob',jn:'jn',mq:'mq',na:'na',hc:'hc',sf:'sf',ag:'ag',zc:'zc',ml:'ml',
  mt:'mt',mc:'mc',lc:'lc',jo:'jo',atos:'atos',rm:'rm',
  '1co':'1co','2co':'2co',gl:'gl',ef:'ef',fp:'fp',cl:'cl',
  '1ts':'1ts','2ts':'2ts','1tm':'1tm','2tm':'2tm',tt:'tt',fm:'fm',
  hb:'hb',tg:'tg','1pe':'1pe','2pe':'2pe',
  '1jo':'1jo','2jo':'2jo','3jo':'3jo',jd:'jd',ap:'ap',
  genesis:'gn',exodo:'ex',levitico:'lv',numeros:'nm',deuteronomio:'dt',
  josue:'js',juizes:'jz',rute:'rt',
  '1samuel':'1sm','2samuel':'2sm','1reis':'1rs','2reis':'2rs',
  '1cronicas':'1cr','2cronicas':'2cr',esdras:'ed',neemias:'ne',ester:'et',
  salmos:'sl',salmo:'sl',proverbios:'pv',eclesiastes:'ec',
  cantico:'ct',cantares:'ct',isaias:'is',jeremias:'jr',
  lamentacoes:'lm',ezequiel:'ez',daniel:'dn',oseias:'os',joel:'jl',
  amos:'am',obadias:'ob',jonas:'jn',miqueias:'mq',naum:'na',
  habacuque:'hc',sofonias:'sf',ageu:'ag',zacarias:'zc',malaquias:'ml',
  mateus:'mt',marcos:'mc',mr:'mc',lucas:'lc',joao:'jo',
  at:'atos',romanos:'rm',ro:'rm',
  '1corintios':'1co','2corintios':'2co',
  galatas:'gl',efesios:'ef',filipenses:'fp',colossenses:'cl',
  '1tessalonicenses':'1ts','2tessalonicenses':'2ts',
  '1timoteo':'1tm','2timoteo':'2tm',tito:'tt',filemom:'fm',
  hebreus:'hb',tiago:'tg','1pedro':'1pe','2pedro':'2pe',
  '1joao':'1jo','2joao':'2jo','3joao':'3jo',judas:'jd',apocalipse:'ap',
}

function resolveBook(raw) {
  const clean = raw.trim().replace(/\s+/g, '').toLowerCase()
  if (BOOK_MAP[clean]) return BOOK_MAP[clean]
  const noAcc = clean.normalize('NFD').replace(/[̀-ͯ]/g, '')
  return BOOK_MAP[noAcc] || clean
}

function parseRef(q) {
  const m = q.trim().match(
    /^(\d?\s*[a-záéíóúãõçñA-ZÁÉÍÓÚÃÕÇÑ]+(?:\s+[a-záéíóúãõçñA-ZÁÉÍÓÚÃÕÇÑ]+)?)\s+(\d+)[:\.,](\d+)/i
  )
  if (!m) return null
  return { livro: resolveBook(m[1]), cap: parseInt(m[2]), ver: parseInt(m[3]) }
}

// ── Markdown ──────────────────────────────────────────────────────────────────
const MD = {
  p:          ({ children }) => <p className="mb-2 last:mb-0 leading-relaxed">{children}</p>,
  strong:     ({ children }) => <strong className="font-semibold text-gray-900 dark:text-white">{children}</strong>,
  em:         ({ children }) => <em className="italic text-gray-500 dark:text-zinc-400">{children}</em>,
  h1:         ({ children }) => <p className="font-bold text-sm mb-1.5 mt-3 first:mt-0 text-gray-900 dark:text-white">{children}</p>,
  h2:         ({ children }) => <p className="font-bold text-sm mb-1 mt-3 first:mt-0 text-purple-700 dark:text-purple-300">{children}</p>,
  h3:         ({ children }) => <p className="font-semibold text-sm mb-1 mt-2 first:mt-0 text-gray-800 dark:text-zinc-200">{children}</p>,
  ul:         ({ children }) => <ul className="list-disc list-outside ml-4 space-y-0.5 mb-2">{children}</ul>,
  ol:         ({ children }) => <ol className="list-decimal list-outside ml-4 space-y-0.5 mb-2">{children}</ol>,
  li:         ({ children }) => <li className="leading-relaxed">{children}</li>,
  blockquote: ({ children }) => <blockquote className="border-l-2 border-purple-400 pl-3 italic text-gray-500 dark:text-zinc-400 my-2">{children}</blockquote>,
  code:       ({ children }) => <code className="bg-gray-100 dark:bg-zinc-800 px-1.5 py-0.5 rounded text-xs font-mono text-purple-700 dark:text-purple-300">{children}</code>,
  hr:         () => <hr className="border-gray-200 dark:border-zinc-700 my-3" />,
}

// ── Página ────────────────────────────────────────────────────────────────────
export default function Explorador() {
  const [sp] = useSearchParams()

  const [query,       setQuery]     = useState(sp.get('q') || '')
  const [versao,      setVersao]    = useState('ARA')
  const [results,     setResults]   = useState([])
  const [searching,   setSearching] = useState(false)
  const [err,         setErr]       = useState('')

  const [selected,    setSelected]  = useState(null)
  const [verse,       setVerse]     = useState(null)
  const [loadingVerse,setLV]        = useState(false)
  const [tab,         setTab]       = useState('explicacao')

  const [expl,        setExpl]      = useState('')
  const [loadingExpl, setLE]        = useState(false)
  const [streamingExpl,setSE]       = useState(false)
  const explCancelRef               = useRef(false)

  const [chapter,     setChapter]   = useState([])
  const [loadingCap,  setLC]        = useState(false)

  const [trans,       setTrans]     = useState(null)
  const [loadingTrans,setLT]        = useState(false)

  // Mobile: 'search' mostra a coluna de busca; 'detail' mostra o conteúdo
  const [mobileView,  setMobileView] = useState('search')

  const verseRefs  = useRef({})
  const detailTopRef = useRef(null)

  useEffect(() => { if (sp.get('q')) doSearch(sp.get('q')) }, [])

  useEffect(() => {
    if (tab === 'capitulo' && selected && chapter.length > 0) {
      const key = selected.versiculo
      setTimeout(() => verseRefs.current[key]?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 100)
    }
  }, [chapter, tab])

  // ── Busca ─────────────────────────────────────────────────────────────────
  async function doSearch(q = query) {
    if (!q.trim()) return
    const ref = parseRef(q)
    if (ref) {
      setSearching(true); setErr('')
      try {
        const d = await getVerse(ref.livro, ref.cap, ref.ver, versao)
        if (d?.texto) {
          const r = { ...d, livro_abrev: d.livro_abrev || ref.livro }
          setResults([r])
          await selectVerse(r)
          setSearching(false)
          return
        }
      } catch {}
    }
    setSearching(true); setResults([]); setErr('')
    try {
      const d = await searchVerses(q, versao)
      const list = d.results || []
      setResults(list)
      if (list.length === 0) setErr('Nenhum resultado para esta busca.')
    } catch { setErr('Erro na busca. Verifique o backend.') }
    setSearching(false)
  }

  // ── Seleciona versículo ───────────────────────────────────────────────────
  async function selectVerse(r) {
    explCancelRef.current = true
    setSelected(r)
    setVerse(null)
    setExpl(''); setSE(false)
    setTrans(null)
    setChapter([])
    setTab('explicacao')
    setLV(true)
    setMobileView('detail')   // ← muda para tela de detalhe no mobile
    detailTopRef.current?.scrollIntoView()  // scroll para o topo do detalhe

    try {
      const d = await getVerse(r.livro_abrev, r.capitulo, r.versiculo, versao)
      setVerse(d)
    } catch { setVerse({ texto: r.texto }) }
    setLV(false)
    loadExpl(r)
  }

  function goBack() {
    setMobileView('search')
    explCancelRef.current = true
  }

  // ── Explicação IA ─────────────────────────────────────────────────────────
  async function loadExpl(r = selected) {
    if (!r) return
    explCancelRef.current = false
    setLE(true); setSE(false); setExpl('')
    const ref = `${r.livro_abrev} ${r.capitulo}:${r.versiculo} (${versao})`
    const messages = [{ role: 'user', content: `Explique a passagem ${ref}. Use markdown para formatar a resposta.` }]
    try {
      await chatStream(messages, (chunk) => {
        if (explCancelRef.current) return
        setExpl(prev => prev + chunk)
        setLE(false); setSE(true)
      })
    } catch {
      if (!explCancelRef.current) setExpl('Não foi possível gerar a explicação.')
    }
    if (!explCancelRef.current) setSE(false)
    setLE(false)
  }

  async function loadChapter(r = selected) {
    if (!r || chapter.length > 0) return
    setLC(true)
    try {
      const d = await getChapter(r.livro_abrev, r.capitulo, versao)
      setChapter(d.versiculos || [])
    } catch {}
    setLC(false)
  }

  async function loadTrans(r = selected) {
    if (!r || trans) return
    setLT(true)
    try {
      const d = await compareTranslations(r.livro_abrev, r.capitulo, r.versiculo)
      setTrans(Array.isArray(d) ? d : [])
    } catch { setTrans([]) }
    setLT(false)
  }

  function switchTab(t) {
    setTab(t)
    if (t === 'capitulo' && chapter.length === 0) loadChapter()
    if (t === 'traducoes' && !trans) loadTrans()
  }

  const isActive = (r) =>
    selected?.livro_abrev === r.livro_abrev &&
    selected?.capitulo   === r.capitulo &&
    selected?.versiculo  === r.versiculo

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="flex flex-col md:flex-row flex-1 md:overflow-hidden">

      {/* ══════════════════════════════════════════════════════════════════════
          PAINEL ESQUERDO — busca + resultados
          Mobile: tela inteira (escondida quando mobileView==='detail')
          Desktop: coluna fixa 288px
      ══════════════════════════════════════════════════════════════════════ */}
      <div className={`
        ${mobileView === 'detail' ? 'hidden md:flex' : 'flex'}
        flex-col w-full md:w-72 md:shrink-0
        border-b md:border-b-0 md:border-r border-gray-200 dark:border-zinc-800
        bg-white dark:bg-zinc-950
      `}>

        {/* Barra de busca — sticky no mobile */}
        <div className="sticky top-0 z-10 p-3 border-b border-gray-100 dark:border-zinc-800 space-y-2 bg-white dark:bg-zinc-950">
          <form onSubmit={e => { e.preventDefault(); doSearch() }} className="flex gap-2">
            <input
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Passagem, tema ou Jo 3:16…"
              className="flex-1 min-w-0 px-3 py-2.5 text-sm bg-gray-100 dark:bg-zinc-800 rounded-xl border-0 focus:outline-none focus:ring-2 focus:ring-purple-400 dark:text-white placeholder-gray-400 dark:placeholder-zinc-500"
            />
            <button
              type="submit"
              disabled={searching}
              aria-label="Buscar"
              className="p-2.5 gradient-bg rounded-xl text-white shrink-0 disabled:opacity-50"
            >
              {searching
                ? <Loader2 className="w-4 h-4 animate-spin" />
                : <Search className="w-4 h-4" />}
            </button>
          </form>

          <div className="flex gap-1.5">
            {VERSOES.map(v => (
              <button
                key={v}
                onClick={() => setVersao(v)}
                className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                  versao === v
                    ? 'gradient-bg text-white'
                    : 'bg-gray-100 dark:bg-zinc-800 text-gray-500 dark:text-zinc-400'
                }`}
              >
                {v}
              </button>
            ))}
          </div>
        </div>

        {/* Resultados */}
        <div className="md:flex-1 md:overflow-auto p-2 pb-4">
          {err && (
            <div className="flex items-center gap-2 p-3 text-xs text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20 rounded-xl m-1">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />{err}
            </div>
          )}

          {results.length === 0 && !searching && !err && (
            <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
              <div className="w-14 h-14 gradient-bg rounded-2xl flex items-center justify-center mb-4 opacity-70">
                <BookOpen className="w-7 h-7 text-white" />
              </div>
              <p className="text-sm font-semibold text-gray-700 dark:text-zinc-300 mb-1">Explorador Bíblico</p>
              <p className="text-xs text-gray-400 dark:text-zinc-500 leading-relaxed">
                Busque por tema, passagem ou palavra<br />
                <span className="text-purple-500 dark:text-purple-400">Ex: "amor", "João 3:16", "perdão"</span>
              </p>
            </div>
          )}

          {results.map((r, i) => (
            <button
              key={i}
              onClick={() => selectVerse(r)}
              className={`w-full text-left p-3 rounded-xl mb-1 transition-colors active:scale-[0.98] ${
                isActive(r)
                  ? 'bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800/60'
                  : 'hover:bg-gray-50 dark:hover:bg-zinc-800/50 border border-transparent'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-semibold text-purple-600 dark:text-purple-400">
                  {r.livro} {r.capitulo}:{r.versiculo}
                </span>
                {r.score != null && (
                  <span className="text-[10px] text-gray-400 dark:text-zinc-500">
                    {Math.round(r.score * 100)}%
                  </span>
                )}
              </div>
              <p className="text-xs text-gray-600 dark:text-zinc-300 leading-relaxed line-clamp-3">{r.texto}</p>
            </button>
          ))}
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          PAINEL DIREITO — detalhe do versículo
          Mobile: tela inteira (escondida quando mobileView==='search')
          Desktop: área principal flex-1
      ══════════════════════════════════════════════════════════════════════ */}
      <div
        ref={detailTopRef}
        className={`
          ${mobileView === 'search' ? 'hidden md:flex' : 'flex'}
          md:flex flex-col flex-1 md:overflow-auto bg-gray-50 dark:bg-zinc-950
        `}
      >

        {/* ── Barra de voltar (mobile only) ── */}
        <div className="md:hidden sticky top-0 z-10 flex items-center gap-3 px-4 py-3 bg-white dark:bg-zinc-950 border-b border-gray-200 dark:border-zinc-800 shrink-0">
          <button
            onClick={goBack}
            className="flex items-center gap-1.5 text-sm font-medium text-purple-600 dark:text-purple-400 -ml-1 py-1 px-2 rounded-lg hover:bg-purple-50 dark:hover:bg-purple-900/20 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Resultados
          </button>
          {selected && (
            <span className="text-xs font-semibold text-gray-500 dark:text-zinc-400 truncate">
              {selected.livro} {selected.capitulo}:{selected.versiculo}
            </span>
          )}
        </div>

        {/* ── Conteúdo ── */}
        {loadingVerse && (
          <div className="flex items-center justify-center flex-1 py-16">
            <Loader2 className="w-6 h-6 animate-spin text-purple-500" />
          </div>
        )}

        {!loadingVerse && !selected && (
          <div className="hidden md:flex flex-col items-center justify-center flex-1 text-center p-10">
            <div className="w-14 h-14 gradient-bg rounded-2xl flex items-center justify-center mb-4 opacity-80">
              <BookOpen className="w-7 h-7 text-white" />
            </div>
            <p className="text-sm font-semibold text-gray-900 dark:text-white mb-1">Explorador Bíblico</p>
            <p className="text-xs text-gray-400 dark:text-zinc-500 max-w-xs leading-relaxed">
              Busque por tema, palavra ou referência.<br />
              <span className="text-purple-500 dark:text-purple-400">Ex: "amor", "João 3:16"</span>
            </p>
          </div>
        )}

        {!loadingVerse && selected && (
          <div className="max-w-2xl mx-auto w-full px-4 py-5 md:px-8 md:py-8">

            {/* Cabeçalho da passagem */}
            <div className="mb-5">
              <span className="text-xs font-semibold text-purple-600 dark:text-purple-400 uppercase tracking-wider block mb-2">
                {selected.livro} {selected.capitulo}:{selected.versiculo} · {versao}
              </span>
              <blockquote className="text-lg md:text-xl font-medium text-gray-900 dark:text-white leading-relaxed pl-4 border-l-[3px] border-purple-400">
                {verse?.texto || selected.texto}
              </blockquote>
            </div>

            {/* Tabs */}
            <div className="border-b border-gray-200 dark:border-zinc-800 mb-5">
              <div className="flex">
                {TABS.map(({ id, icon: Icon, label }) => (
                  <button
                    key={id}
                    onClick={() => switchTab(id)}
                    className={`flex flex-1 md:flex-none items-center justify-center md:justify-start gap-1.5 px-3 md:px-4 py-2.5 text-xs md:text-sm font-medium border-b-2 transition-colors -mb-px ${
                      tab === id
                        ? 'border-purple-500 text-purple-600 dark:text-purple-400'
                        : 'border-transparent text-gray-500 dark:text-zinc-500 hover:text-gray-700 dark:hover:text-zinc-300'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Tab: Explicação IA */}
            {tab === 'explicacao' && (
              <div>
                {loadingExpl && (
                  <div className="flex items-center gap-3 text-sm text-gray-500 dark:text-zinc-400">
                    <Loader2 className="w-4 h-4 animate-spin text-purple-500 shrink-0" />
                    Consultando passagem…
                  </div>
                )}
                {!loadingExpl && expl && (
                  <div className="text-sm text-gray-700 dark:text-zinc-300">
                    <Markdown components={MD}>{streamingExpl ? expl + '▌' : expl}</Markdown>
                    {!streamingExpl && (
                      <button
                        onClick={() => loadExpl()}
                        className="mt-4 flex items-center gap-1.5 text-xs text-gray-400 dark:text-zinc-500 hover:text-purple-500 dark:hover:text-purple-400 transition-colors"
                      >
                        <RefreshCw className="w-3 h-3" /> Regerar
                      </button>
                    )}
                  </div>
                )}
                {!loadingExpl && !expl && (
                  <button
                    onClick={() => loadExpl()}
                    className="flex items-center gap-2 px-4 py-2.5 gradient-bg text-white rounded-xl text-sm font-medium"
                  >
                    <Sparkles className="w-4 h-4" /> Explicar com IA
                  </button>
                )}
              </div>
            )}

            {/* Tab: Capítulo */}
            {tab === 'capitulo' && (
              <div>
                {loadingCap && (
                  <div className="flex items-center gap-3 text-sm text-gray-500 dark:text-zinc-400">
                    <Loader2 className="w-4 h-4 animate-spin text-purple-500 shrink-0" />
                    Carregando capítulo…
                  </div>
                )}
                {!loadingCap && chapter.length > 0 && (
                  <div className="space-y-0.5">
                    {chapter.map((v) => {
                      const isHere = v.versiculo === selected?.versiculo
                      return (
                        <div
                          key={v.versiculo}
                          ref={el => verseRefs.current[v.versiculo] = el}
                          onClick={() => selectVerse({ ...v, livro_abrev: selected.livro_abrev })}
                          className={`flex gap-3 px-3 py-2.5 rounded-xl cursor-pointer transition-colors ${
                            isHere
                              ? 'bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800/50'
                              : 'hover:bg-white dark:hover:bg-zinc-900 active:bg-purple-50 dark:active:bg-purple-900/10'
                          }`}
                        >
                          <span className={`text-xs font-bold mt-0.5 w-6 shrink-0 text-right tabular-nums ${
                            isHere ? 'text-purple-500' : 'text-gray-300 dark:text-zinc-600'
                          }`}>
                            {v.versiculo}
                          </span>
                          <p className={`text-sm leading-relaxed ${
                            isHere ? 'text-gray-900 dark:text-white font-medium' : 'text-gray-600 dark:text-zinc-400'
                          }`}>
                            {v.texto}
                          </p>
                        </div>
                      )
                    })}
                  </div>
                )}
                {!loadingCap && chapter.length === 0 && (
                  <p className="text-sm text-gray-400 dark:text-zinc-500">Capítulo não disponível.</p>
                )}
              </div>
            )}

            {/* Tab: Traduções */}
            {tab === 'traducoes' && (
              <div>
                {loadingTrans && (
                  <div className="flex items-center gap-3 text-sm text-gray-500 dark:text-zinc-400">
                    <Loader2 className="w-4 h-4 animate-spin text-purple-500 shrink-0" />
                    Carregando traduções…
                  </div>
                )}
                {!loadingTrans && trans && trans.length > 0 && (
                  <div className="space-y-3">
                    {trans.map((t) => (
                      <div
                        key={t.versao}
                        className={`p-4 rounded-xl border ${
                          t.versao === versao
                            ? 'bg-purple-50 dark:bg-purple-900/15 border-purple-200 dark:border-purple-800/50'
                            : 'bg-white dark:bg-zinc-900 border-gray-200 dark:border-zinc-800'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <span className={`text-xs font-bold ${
                            t.versao === versao ? 'text-purple-600 dark:text-purple-400' : 'text-gray-500 dark:text-zinc-400'
                          }`}>{t.versao}</span>
                          {t.versao === versao && (
                            <span className="text-[10px] text-purple-500 dark:text-purple-400 bg-purple-100 dark:bg-purple-900/40 px-1.5 py-0.5 rounded-md font-medium">
                              atual
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-gray-800 dark:text-zinc-200 leading-relaxed">{t.texto}</p>
                      </div>
                    ))}
                  </div>
                )}
                {!loadingTrans && trans && trans.length === 0 && (
                  <p className="text-sm text-gray-400 dark:text-zinc-500">Traduções não disponíveis.</p>
                )}
              </div>
            )}

          </div>
        )}
      </div>
    </div>
  )
}
