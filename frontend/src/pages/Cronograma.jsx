import { useState, useRef, useEffect } from 'react'
import { Calendar, Loader2, Sparkles, CheckCircle, Circle, AlertCircle, RotateCcw, Printer, Save } from 'lucide-react'
import Markdown from 'react-markdown'
import { studyPlanStream } from '../api'

const DURACAO_OPTS = [1, 2, 4, 6, 8]
const MINUTOS_OPTS = [10, 15, 20, 30, 45, 60]
const LS_KEY = 'biblia-cronograma-v1'

// ── Gera HTML standalone para impressão/PDF ───────────────────────────────────
function buildPrintHTML(weeks, done, objetivo, semanas, minutos) {
  const totalDays = weeks.reduce((s, w) => s + w.days.length, 0)
  const doneDays  = Object.values(done).filter(Boolean).length
  const pct       = totalDays ? Math.round((doneDays / totalDays) * 100) : 0
  const dateFmt   = new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })

  const weeksHTML = weeks.map((w, wi) => {
    const daysHTML = w.days.map((day, di) => {
      const key = `${wi}-${di}`
      const isDone = done[key]
      const cb = isDone
        ? `<span style="display:inline-flex;align-items:center;justify-content:center;width:14px;height:14px;border:1.5px solid #7c3aed;border-radius:3px;background:#7c3aed;color:white;font-size:9px;flex-shrink:0;margin-top:2px;">✓</span>`
        : `<span style="display:inline-block;width:14px;height:14px;border:1.5px solid #bbb;border-radius:3px;flex-shrink:0;margin-top:2px;"></span>`
      const titleStyle = isDone ? 'text-decoration:line-through;color:#aaa;' : 'color:#111;'
      const passagem = day.passagem
        ? `<span style="color:#7c3aed;font-weight:normal;"> (${day.passagem})</span>` : ''
      const reflexao = day.reflexao
        ? `<p style="margin:3px 0 0 0;font-size:9pt;color:#666;line-height:1.4;">${day.reflexao}</p>` : ''
      return `
        <div style="display:flex;align-items:flex-start;gap:10px;padding:8px 14px;border-bottom:0.5px solid #eee;">
          ${cb}
          <div>
            <p style="margin:0;font-size:10pt;font-weight:600;${titleStyle}">
              Dia ${day.num} — ${day.titulo}${passagem}
            </p>
            ${reflexao}
          </div>
        </div>`
    }).join('')
    return `
      <div style="border:1px solid #ddd;border-radius:8px;overflow:hidden;margin-bottom:14px;page-break-inside:avoid;">
        <div style="background:#f3f0ff;padding:8px 14px;border-bottom:1px solid #e0d9f7;">
          <p style="margin:0;font-size:10pt;font-weight:700;color:#5b21b6;">${w.title}</p>
        </div>
        ${daysHTML}
      </div>`
  }).join('')

  const progressBar = `
    <div style="margin-bottom:20px;">
      <div style="display:flex;justify-content:space-between;margin-bottom:5px;">
        <span style="font-size:9pt;color:#555;">Progresso</span>
        <span style="font-size:9pt;color:#555;">${doneDays}/${totalDays} dias concluídos · ${pct}%</span>
      </div>
      <div style="height:6px;background:#e9e9e9;border-radius:9999px;overflow:hidden;">
        <div style="height:100%;width:${pct}%;background:linear-gradient(90deg,#7c3aed,#a855f7);border-radius:9999px;"></div>
      </div>
    </div>`

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <title>Cronograma Bíblico — ${objetivo}</title>
  <style>
    * { box-sizing: border-box; }
    body { font-family: 'Georgia', serif; margin: 0; padding: 32px 40px; color: #111; background: white; }
    @media print {
      body { padding: 20px 28px; }
      @page { margin: 1.5cm 1.8cm; size: A4; }
    }
  </style>
</head>
<body>
  <!-- Cabeçalho -->
  <div style="border-bottom:2px solid #7c3aed;padding-bottom:14px;margin-bottom:22px;">
    <div style="display:flex;align-items:center;gap:10px;margin-bottom:6px;">
      <span style="font-size:18pt;font-weight:bold;color:#5b21b6;">📖 Cronograma de Estudo Bíblico</span>
    </div>
    <p style="margin:0;font-size:10pt;color:#555;">
      <strong>Tema:</strong> ${objetivo} &nbsp;·&nbsp;
      <strong>Duração:</strong> ${semanas} ${semanas === 1 ? 'semana' : 'semanas'} &nbsp;·&nbsp;
      <strong>Tempo diário:</strong> ${minutos} min &nbsp;·&nbsp;
      <strong>Gerado em:</strong> ${dateFmt}
    </p>
  </div>

  ${totalDays > 0 ? progressBar : ''}
  ${weeksHTML}

  <!-- Rodapé -->
  <div style="margin-top:28px;padding-top:12px;border-top:1px solid #ddd;text-align:center;">
    <p style="margin:0;font-size:8pt;color:#aaa;">Gerado por Bíblia.AI · bible.edsonferreirajr.com.br</p>
  </div>
</body>
</html>`
}

function printPlan(weeks, done, objetivo, semanas, minutos) {
  const html = buildPrintHTML(weeks, done, objetivo, semanas, minutos)
  const win  = window.open('', '_blank', 'width=800,height=900')
  if (!win) { alert('Permita popups para esta página gerar o PDF.'); return }
  win.document.write(html)
  win.document.close()
  win.focus()
  // Aguarda o layout renderizar antes de abrir o diálogo
  win.onload = () => { win.print() }
  // Fallback caso onload já tenha disparado
  setTimeout(() => { try { win.print() } catch {} }, 500)
}

// ── Persistência ──────────────────────────────────────────────────────────────
function loadSaved() {
  try {
    const raw = localStorage.getItem(LS_KEY)
    if (!raw) return null
    return JSON.parse(raw)
  } catch { return null }
}
function savePlan(data) {
  try { localStorage.setItem(LS_KEY, JSON.stringify(data)) } catch {}
}

// ── Parser ────────────────────────────────────────────────────────────────────
function parsePlan(text) {
  const weeks = []
  const sections = text.split(/(?=^#{1,2}\s)/m).filter(s => s.trim())
  for (const section of sections) {
    const lines = section.split('\n')
    const headerLine = lines[0].replace(/^#{1,2}\s+/, '').trim()
    if (!headerLine.toLowerCase().includes('semana')) continue
    const days = []
    let currentDay = null
    for (const line of lines.slice(1)) {
      const dayMatch = line.match(/^\*{1,2}Dia\s+(\d+)\*{0,2}[\s—\-:]+(.+)/i)
        || line.match(/^#{1,3}\s+Dia\s+(\d+)[\s—\-:]+(.+)/i)
      if (dayMatch) {
        if (currentDay) days.push(currentDay)
        const full = dayMatch[2].trim()
        const passMatch = full.match(/\(([^)]+)\)\s*$/)
        currentDay = {
          num: parseInt(dayMatch[1]),
          titulo: passMatch ? full.slice(0, full.lastIndexOf('(')).trim() : full,
          passagem: passMatch?.[1] || '',
          reflexao: '',
        }
      } else if (currentDay && line.trim() && !line.startsWith('#') && !line.match(/^\*{1,2}Dia/i)) {
        const cleaned = line.replace(/^[-*]\s+/, '').trim()
        if (cleaned) currentDay.reflexao = (currentDay.reflexao ? currentDay.reflexao + ' ' : '') + cleaned
      }
    }
    if (currentDay) days.push(currentDay)
    if (days.length > 0) weeks.push({ title: headerLine, days })
  }
  return weeks
}

// ── Markdown components (streaming preview) ───────────────────────────────────
const MD = {
  h1: ({ children }) => <p className="font-bold text-base text-purple-700 dark:text-purple-300 mt-5 mb-1 first:mt-0">{children}</p>,
  h2: ({ children }) => <p className="font-bold text-sm text-purple-600 dark:text-purple-400 mt-4 mb-1 first:mt-0">{children}</p>,
  p:  ({ children }) => <p className="text-sm text-gray-700 dark:text-zinc-300 mb-1.5 leading-relaxed">{children}</p>,
  strong: ({ children }) => <strong className="font-semibold text-gray-900 dark:text-white">{children}</strong>,
  li: ({ children }) => <li className="text-sm text-gray-700 dark:text-zinc-300 leading-relaxed">{children}</li>,
  ul: ({ children }) => <ul className="list-disc ml-4 mb-2 space-y-0.5">{children}</ul>,
}

// ── Plano interativo ──────────────────────────────────────────────────────────
function PlanView({ weeks, done, toggle }) {
  const totalDays = weeks.reduce((s, w) => s + w.days.length, 0)
  const doneDays  = Object.values(done).filter(Boolean).length
  const pct       = totalDays ? Math.round((doneDays / totalDays) * 100) : 0

  return (
    <div>
      <div className="flex items-center justify-between mb-2 no-print">
        <p className="text-sm font-semibold text-gray-900 dark:text-white">Seu plano</p>
        <span className="text-xs text-gray-500 dark:text-zinc-400">{doneDays}/{totalDays} dias · {pct}%</span>
      </div>
      <div className="h-1.5 bg-gray-100 dark:bg-zinc-800 rounded-full mb-5 overflow-hidden no-print">
        <div className="h-full gradient-bg rounded-full transition-all duration-500" style={{ width: `${pct}%` }} />
      </div>

      <div className="space-y-3 print-plan">
        {weeks.map((w, wi) => (
          <div key={wi} className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-2xl overflow-hidden print-week">
            <div className="px-4 py-2.5 bg-purple-50 dark:bg-purple-950/40 border-b border-gray-100 dark:border-zinc-800 print-week-header">
              <p className="text-xs font-bold text-purple-700 dark:text-purple-300">{w.title}</p>
            </div>
            {w.days.map((day, di) => {
              const key = `${wi}-${di}`
              const isDone = done[key]
              return (
                <button
                  key={di}
                  onClick={() => toggle(key)}
                  className={`w-full flex items-start gap-3 px-4 py-3 border-b border-gray-100 dark:border-zinc-800/60 last:border-0 text-left hover:bg-gray-50 dark:hover:bg-zinc-800/30 transition-colors print-day ${isDone ? 'opacity-50 print-done' : ''}`}
                >
                  <span className="print-checkbox shrink-0 mt-0.5">
                    {isDone
                      ? <CheckCircle className="w-4 h-4 text-purple-500" />
                      : <Circle className="w-4 h-4 text-gray-200 dark:text-zinc-700" />}
                  </span>
                  <div className={isDone ? 'line-through' : ''}>
                    <p className="text-sm font-medium text-gray-900 dark:text-white leading-tight">
                      Dia {day.num} — {day.titulo}
                      {day.passagem && <span className="font-normal text-purple-600 dark:text-purple-400"> ({day.passagem})</span>}
                    </p>
                    {day.reflexao && (
                      <p className="text-xs text-gray-400 dark:text-zinc-500 mt-0.5 leading-relaxed">{day.reflexao}</p>
                    )}
                  </div>
                </button>
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}

// ── Página principal ──────────────────────────────────────────────────────────
export default function Cronograma() {
  const saved = loadSaved()

  const [objetivo, setObjetivo] = useState(saved?.objetivo ?? '')
  const [semanas, setSemanas]   = useState(saved?.semanas ?? 4)
  const [minutos, setMinutos]   = useState(saved?.minutos ?? 20)
  const [phase, setPhase]       = useState(saved?.weeks?.length ? 'done' : 'idle')
  const [rawText, setRawText]   = useState(saved?.rawText ?? '')
  const [weeks, setWeeks]       = useState(saved?.weeks ?? [])
  const [done, setDone]         = useState(saved?.done ?? {})
  const [errMsg, setErrMsg]     = useState('')
  const [savedAt, setSavedAt]   = useState(saved ? Date.now() : null)
  const bottomRef               = useRef(null)

  // Auto-save quando o plano ou progresso mudam
  useEffect(() => {
    if (phase !== 'done' || (!weeks.length && !rawText)) return
    savePlan({ objetivo, semanas, minutos, rawText, weeks, done })
    setSavedAt(Date.now())
  }, [weeks, done, rawText])

  // Scroll automático durante o streaming
  useEffect(() => {
    if (phase === 'streaming') bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [rawText])


  async function generate() {
    if (!objetivo.trim() || phase === 'streaming') return
    setPhase('streaming')
    setRawText('')
    setWeeks([])
    setDone({})
    setErrMsg('')

    let accumulated = ''
    try {
      await studyPlanStream(objetivo, semanas, minutos, (chunk) => {
        accumulated += chunk
        setRawText(accumulated)
      })
      const parsed = parsePlan(accumulated)
      setWeeks(parsed)
      setRawText(accumulated)
      setPhase('done')
    } catch (e) {
      setErrMsg(e.message || 'Erro ao gerar o plano.')
      setPhase('error')
    }
  }

  function clearPlan() {
    setPhase('idle')
    setRawText('')
    setWeeks([])
    setDone({})
    setObjetivo('')
    setSavedAt(null)
    try { localStorage.removeItem(LS_KEY) } catch {}
  }

  const toggle = key => setDone(d => ({ ...d, [key]: !d[key] }))
  const isStreaming = phase === 'streaming'
  const hasPlan = phase === 'done' && (weeks.length > 0 || rawText)

  return (
    <div id="cronograma-root" className="max-w-2xl mx-auto px-4 py-5 md:px-6 md:py-8">

      {/* Cabeçalho — oculto na impressão */}
      <div className="mb-7 no-print">
        <h1 className="text-xl font-bold text-gray-900 dark:text-white mb-1">Cronograma de Estudo</h1>
        <p className="text-sm text-gray-500 dark:text-zinc-400">
          O agente monta um plano personalizado com base no seu objetivo.
        </p>
      </div>

      {/* Formulário — oculto na impressão */}
      <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-2xl p-5 mb-6 no-print">
        <label className="block text-xs font-semibold text-gray-700 dark:text-zinc-300 uppercase tracking-wider mb-2">
          O que você quer estudar?
        </label>
        <textarea
          value={objetivo}
          onChange={e => setObjetivo(e.target.value)}
          rows={2}
          placeholder="Ex: As cartas de Paulo, vida de Davi, Sermão da Montanha, Evangelhos..."
          className="w-full px-3 py-2.5 text-sm bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-400 dark:text-white resize-none mb-4"
          disabled={isStreaming}
        />
        <div className="grid grid-cols-2 gap-3 mb-5">
          <div>
            <label className="block text-xs font-semibold text-gray-600 dark:text-zinc-400 uppercase tracking-wider mb-1.5">
              Duração
            </label>
            <select
              value={semanas}
              onChange={e => setSemanas(Number(e.target.value))}
              disabled={isStreaming}
              className="w-full px-3 py-2 text-sm bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-400 dark:text-white disabled:opacity-50"
            >
              {DURACAO_OPTS.map(n => (
                <option key={n} value={n}>{n} {n === 1 ? 'semana' : 'semanas'}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 dark:text-zinc-400 uppercase tracking-wider mb-1.5">
              Tempo diário
            </label>
            <select
              value={minutos}
              onChange={e => setMinutos(Number(e.target.value))}
              disabled={isStreaming}
              className="w-full px-3 py-2 text-sm bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-400 dark:text-white disabled:opacity-50"
            >
              {MINUTOS_OPTS.map(n => (
                <option key={n} value={n}>{n} min/dia</option>
              ))}
            </select>
          </div>
        </div>
        <button
          onClick={generate}
          disabled={!objetivo.trim() || isStreaming}
          className="w-full flex items-center justify-center gap-2 py-2.5 gradient-bg text-white font-semibold rounded-xl text-sm disabled:opacity-50 transition-opacity"
        >
          {isStreaming
            ? <><Loader2 className="w-4 h-4 animate-spin" /> Gerando plano…</>
            : <><Sparkles className="w-4 h-4" /> Gerar Cronograma</>}
        </button>
      </div>

      {/* Erro */}
      {phase === 'error' && (
        <div className="flex items-start gap-2 p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/50 rounded-xl text-sm text-amber-700 dark:text-amber-400 mb-6 no-print">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          {errMsg}
        </div>
      )}

      {/* Preview durante o streaming */}
      {isStreaming && rawText && (
        <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-2xl p-5 mb-6 no-print">
          <div className="flex items-center gap-2 mb-4">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-purple-500" />
            <p className="text-xs font-semibold text-purple-600 dark:text-purple-400 uppercase tracking-wider">
              Gerando plano…
            </p>
          </div>
          <div className="text-sm text-gray-700 dark:text-zinc-300">
            <Markdown components={MD}>{rawText + '▌'}</Markdown>
          </div>
        </div>
      )}

      {/* Plano pronto */}
      {hasPlan && (
        <div>
          {/* Barra de ações — oculta na impressão */}
          <div className="flex items-center justify-between mb-5 no-print">
            <div className="flex items-center gap-1.5">
              {savedAt && (
                <span className="flex items-center gap-1 text-xs text-green-600 dark:text-green-400">
                  <Save className="w-3 h-3" />
                  Salvo automaticamente
                </span>
              )}
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => printPlan(weeks, done, objetivo, semanas, minutos)}
                className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-zinc-400 hover:text-purple-500 dark:hover:text-purple-400 transition-colors"
              >
                <Printer className="w-3.5 h-3.5" />
                Imprimir / PDF
              </button>
              <button
                onClick={clearPlan}
                className="flex items-center gap-1.5 text-xs text-gray-400 dark:text-zinc-500 hover:text-red-400 transition-colors"
              >
                <RotateCcw className="w-3 h-3" />
                Novo plano
              </button>
            </div>
          </div>

          {/* Plano interativo */}
          {weeks.length > 0 && (
            <PlanView weeks={weeks} done={done} toggle={toggle} />
          )}

          {/* Fallback markdown */}
          {weeks.length === 0 && rawText && (
            <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-2xl p-5">
              <Markdown components={MD}>{rawText}</Markdown>
            </div>
          )}
        </div>
      )}

      {/* Estado vazio */}
      {phase === 'idle' && (
        <div className="text-center py-10 no-print">
          <Calendar className="w-10 h-10 mx-auto mb-3 text-gray-200 dark:text-zinc-700" />
          <p className="text-sm text-gray-400 dark:text-zinc-500">Preencha o formulário para gerar seu plano</p>
        </div>
      )}

      <div ref={bottomRef} />
    </div>
  )
}
