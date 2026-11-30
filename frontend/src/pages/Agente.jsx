import { useState, useRef, useEffect } from 'react'
import { Send, Loader2, MessageSquare, Sparkles, Plus, Trash2, History, X } from 'lucide-react'
import Markdown from 'react-markdown'
import { chatStream } from '../api'

const SUGGESTIONS = [
  'O que Jesus ensinou sobre perdão?',
  'Qual o significado do Salmo 23?',
  'Como os primeiros cristãos viviam?',
  'Explique a parábola do filho pródigo.',
]

// ── LocalStorage helpers ──────────────────────────────────────────────────────
function loadHistory() {
  try { return JSON.parse(localStorage.getItem('biblia-ai-history') || '[]') }
  catch { return [] }
}
function saveHistory(list) {
  localStorage.setItem('biblia-ai-history', JSON.stringify(list))
}
function formatDate(ts) {
  const d = new Date(ts), now = new Date(), diff = now - d
  if (diff < 86_400_000) return d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
  if (diff < 604_800_000) return d.toLocaleDateString('pt-BR', { weekday: 'short' })
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })
}
function newId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6) }

// ── Markdown components ───────────────────────────────────────────────────────
const MD_COMPONENTS = {
  p:          ({ children }) => <p className="mb-2 last:mb-0 leading-relaxed">{children}</p>,
  strong:     ({ children }) => <strong className="font-semibold text-gray-900 dark:text-white">{children}</strong>,
  em:         ({ children }) => <em className="italic text-gray-600 dark:text-zinc-400">{children}</em>,
  h1:         ({ children }) => <p className="font-bold text-sm mb-1.5 mt-3 first:mt-0 text-gray-900 dark:text-white">{children}</p>,
  h2:         ({ children }) => <p className="font-bold text-sm mb-1 mt-2.5 first:mt-0 text-purple-700 dark:text-purple-300">{children}</p>,
  h3:         ({ children }) => <p className="font-semibold text-sm mb-1 mt-2 first:mt-0">{children}</p>,
  ul:         ({ children }) => <ul className="list-disc list-outside ml-4 space-y-0.5 mb-2">{children}</ul>,
  ol:         ({ children }) => <ol className="list-decimal list-outside ml-4 space-y-0.5 mb-2">{children}</ol>,
  li:         ({ children }) => <li className="leading-relaxed">{children}</li>,
  blockquote: ({ children }) => <blockquote className="border-l-2 border-purple-400 pl-3 italic text-gray-500 dark:text-zinc-400 my-2">{children}</blockquote>,
  code:       ({ children, className }) => className
    ? <pre className="bg-zinc-900 text-green-400 text-xs p-3 rounded-xl overflow-x-auto my-2 font-mono whitespace-pre-wrap">{children}</pre>
    : <code className="bg-gray-100 dark:bg-zinc-800 px-1.5 py-0.5 rounded text-xs font-mono text-purple-700 dark:text-purple-300">{children}</code>,
  hr: () => <hr className="border-gray-200 dark:border-zinc-700 my-3" />,
}

// ── Componente de mensagem ────────────────────────────────────────────────────
function Msg({ role, content, streaming }) {
  const isUser = role === 'user'
  const display = !isUser && streaming ? content + '▌' : content
  return (
    <div className={`flex gap-3 ${isUser ? 'flex-row-reverse' : ''}`}>
      <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 text-xs font-bold ${
        isUser
          ? 'bg-purple-100 dark:bg-purple-900/40 text-purple-600 dark:text-purple-300'
          : 'gradient-bg text-white'
      }`}>
        {isUser ? 'Eu' : <Sparkles className="w-4 h-4" />}
      </div>
      <div className={`max-w-xl px-4 py-3 rounded-2xl text-sm ${
        isUser
          ? 'bg-purple-50 dark:bg-purple-900/20 text-gray-900 dark:text-white rounded-tr-sm'
          : 'bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 text-gray-800 dark:text-zinc-200 rounded-tl-sm'
      }`}>
        {isUser
          ? <span className="whitespace-pre-wrap leading-relaxed">{content}</span>
          : <Markdown components={MD_COMPONENTS}>{display}</Markdown>
        }
      </div>
    </div>
  )
}

// ── Página principal ──────────────────────────────────────────────────────────
export default function Agente() {
  const [history,      setHistory]      = useState(() => loadHistory())
  const [currentId,    setCurrentId]    = useState(null)
  const [messages,     setMessages]     = useState([])
  const [input,        setInput]        = useState('')
  const [loading,      setLoading]      = useState(false)
  const [streaming,    setStreaming]     = useState(false)
  const [hoveredId,    setHoveredId]    = useState(null)
  const [showHistory,  setShowHistory]  = useState(false)  // drawer mobile

  const bottomRef      = useRef(null)
  const inputRef       = useRef(null)
  const streamingRef   = useRef(false)   // flag para o useEffect do localStorage
  // Referências do motor de digitação
  const bufRef         = useRef('')      // texto total recebido do stream
  const displayedRef   = useRef(0)      // quantos chars já foram mostrados
  const streamDoneRef  = useRef(false)  // stream terminou
  const timerRef       = useRef(null)   // setInterval do typewriter
  const chatIdRef      = useRef(null)   // id da conversa ativa (para o save final)
  const baseMsgsRef    = useRef([])     // mensagens antes da resposta (para o save final)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  // Persiste a conversa no localStorage — mas não durante o streaming (evita thrashing)
  useEffect(() => {
    if (!currentId || messages.length === 0 || streamingRef.current) return
    setHistory(prev => {
      const updated = prev.map(c =>
        c.id === currentId ? { ...c, messages, updatedAt: Date.now() } : c
      )
      saveHistory(updated)
      return updated
    })
  }, [messages, currentId])

  // Cleanup ao desmontar
  useEffect(() => () => stopTyping(), [])

  function stopTyping() {
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null }
  }

  function startNew() {
    stopTyping()
    setCurrentId(null)
    setMessages([])
    setInput('')
    setStreaming(false)
    setLoading(false)
    streamingRef.current = false
    inputRef.current?.focus()
  }

  function loadChat(id) {
    stopTyping()
    const conv = history.find(c => c.id === id)
    if (!conv) return
    setCurrentId(id)
    setMessages(conv.messages)
    setInput('')
    setStreaming(false)
    setLoading(false)
    streamingRef.current = false
  }

  function deleteChat(e, id) {
    e.stopPropagation()
    const updated = history.filter(c => c.id !== id)
    setHistory(updated)
    saveHistory(updated)
    if (currentId === id) startNew()
  }

  async function send(text = input) {
    const t = text.trim()
    if (!t || loading || streaming) return

    // Reinicia o motor de digitação
    stopTyping()
    bufRef.current = ''
    displayedRef.current = 0
    streamDoneRef.current = false

    const userMsg = { role: 'user', content: t }
    const newMessages = [...messages, userMsg]
    baseMsgsRef.current = newMessages

    // Exibe apenas a mensagem do usuário; O assistente aparece no 1º tick do timer
    setMessages(newMessages)
    setInput('')
    setLoading(true)
    setStreaming(false)
    inputRef.current?.focus()

    // Cria nova conversa no histórico se necessário
    let chatId = currentId
    if (!chatId) {
      chatId = newId()
      const title = t.length > 45 ? t.slice(0, 42) + '…' : t
      const newConv = { id: chatId, title, messages: newMessages, createdAt: Date.now(), updatedAt: Date.now() }
      setCurrentId(chatId)
      setHistory(prev => { const u = [newConv, ...prev]; saveHistory(u); return u })
    }
    chatIdRef.current = chatId
    streamingRef.current = true

    // ── Motor de digitação: 1 caractere a cada 30ms ───────────────────────────
    let assistantAdded = false
    timerRef.current = setInterval(() => {
      const buf  = bufRef.current
      const disp = displayedRef.current

      if (disp >= buf.length) {
        // Fila vazia — se o stream terminou, encerra tudo
        if (streamDoneRef.current) {
          stopTyping()
          streamingRef.current = false
          setStreaming(false)
          setLoading(false)
          // Salva conversa final uma única vez
          const finalMsgs = [...baseMsgsRef.current, { role: 'assistant', content: buf }]
          setHistory(prev => {
            const updated = prev.map(c =>
              c.id === chatIdRef.current ? { ...c, messages: finalMsgs, updatedAt: Date.now() } : c
            )
            saveHistory(updated)
            return updated
          })
        }
        return
      }

      const nextLen  = disp + 1
      displayedRef.current = nextLen
      const content  = buf.slice(0, nextLen)

      if (!assistantAdded) {
        // Primeiro caractere: adiciona o balão do assistente e esconde o spinner
        assistantAdded = true
        setLoading(false)
        setStreaming(true)
        setMessages(prev => [...prev, { role: 'assistant', content }])
      } else {
        setMessages(prev => {
          const msgs = [...prev]
          const last = msgs[msgs.length - 1]
          if (last?.role !== 'assistant') return prev
          return [...msgs.slice(0, -1), { ...last, content }]
        })
      }
    }, 30)   // 30ms/char ≈ 33 caracteres/s — ritmo confortável de leitura

    // ── Recebe o stream e acumula no buffer ───────────────────────────────────
    try {
      await chatStream(newMessages, (chunk) => {
        bufRef.current += chunk
      })
    } catch {
      stopTyping()
      setMessages([...newMessages, {
        role: 'assistant',
        content: 'Não foi possível conectar ao agente. Verifique se o backend está ativo.',
      }])
      streamingRef.current = false
      setStreaming(false)
      setLoading(false)
      return
    }

    // Sinaliza que o stream acabou; o timer drena o restante e faz cleanup
    streamDoneRef.current = true
  }

  const sortedHistory = [...history].sort((a, b) => b.updatedAt - a.updatedAt)

  return (
    <div className="flex flex-col flex-1 md:flex-row md:h-full md:overflow-hidden bg-gray-50 dark:bg-zinc-950">

      {/* ── Drawer de histórico (mobile overlay) ── */}
      {showHistory && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div className="absolute inset-0 bg-black/40" onClick={() => setShowHistory(false)} />
          <div className="relative w-72 max-w-[85vw] flex flex-col bg-white dark:bg-zinc-950 border-r border-gray-200 dark:border-zinc-800 h-full z-10">
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 dark:border-zinc-800">
              <span className="text-sm font-semibold text-gray-900 dark:text-white">Conversas</span>
              <button onClick={() => setShowHistory(false)} className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 dark:hover:bg-zinc-800">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3 border-b border-gray-100 dark:border-zinc-800">
              <button onClick={() => { startNew(); setShowHistory(false) }}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium gradient-bg text-white">
                <Plus className="w-4 h-4" /> Nova conversa
              </button>
            </div>
            <div className="flex-1 overflow-y-auto py-2">
              {sortedHistory.length === 0 ? (
                <div className="px-4 py-8 text-center">
                  <MessageSquare className="w-6 h-6 text-gray-300 dark:text-zinc-700 mx-auto mb-2" />
                  <p className="text-xs text-gray-400 dark:text-zinc-600">Nenhuma conversa ainda</p>
                </div>
              ) : (
                sortedHistory.map(conv => (
                  <div key={conv.id} onClick={() => { loadChat(conv.id); setShowHistory(false) }}
                    className={`flex items-start gap-2 mx-2 px-3 py-2.5 rounded-xl cursor-pointer transition-colors ${
                      currentId === conv.id ? 'bg-purple-50 dark:bg-purple-900/20' : 'hover:bg-gray-50 dark:hover:bg-zinc-800/60'
                    }`}>
                    <MessageSquare className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${currentId === conv.id ? 'text-purple-500' : 'text-gray-400'}`} />
                    <div className="flex-1 min-w-0">
                      <p className={`text-xs font-medium leading-snug truncate ${currentId === conv.id ? 'text-purple-700 dark:text-purple-300' : 'text-gray-700 dark:text-zinc-300'}`}>{conv.title}</p>
                      <p className="text-[10px] text-gray-400 dark:text-zinc-600 mt-0.5">{formatDate(conv.updatedAt)}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Painel de histórico (desktop sidebar) ── */}
      <div className="hidden md:flex w-56 shrink-0 flex-col border-r border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-950">
        <div className="p-3 border-b border-gray-100 dark:border-zinc-800">
          <button
            onClick={startNew}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium gradient-bg text-white hover:opacity-90 transition-opacity"
          >
            <Plus className="w-4 h-4 shrink-0" />
            Nova conversa
          </button>
        </div>

        <div className="flex-1 overflow-y-auto py-2">
          {sortedHistory.length === 0 ? (
            <div className="px-4 py-8 text-center">
              <MessageSquare className="w-6 h-6 text-gray-300 dark:text-zinc-700 mx-auto mb-2" />
              <p className="text-xs text-gray-400 dark:text-zinc-600">Nenhuma conversa ainda</p>
            </div>
          ) : (
            sortedHistory.map(conv => (
              <div
                key={conv.id}
                onClick={() => loadChat(conv.id)}
                onMouseEnter={() => setHoveredId(conv.id)}
                onMouseLeave={() => setHoveredId(null)}
                className={`group flex items-start gap-2 mx-2 px-3 py-2.5 rounded-xl cursor-pointer transition-colors ${
                  currentId === conv.id
                    ? 'bg-purple-50 dark:bg-purple-900/20'
                    : 'hover:bg-gray-50 dark:hover:bg-zinc-800/60'
                }`}
              >
                <MessageSquare className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${
                  currentId === conv.id ? 'text-purple-500' : 'text-gray-400 dark:text-zinc-500'
                }`} />
                <div className="flex-1 min-w-0">
                  <p className={`text-xs font-medium leading-snug truncate ${
                    currentId === conv.id
                      ? 'text-purple-700 dark:text-purple-300'
                      : 'text-gray-700 dark:text-zinc-300'
                  }`}>
                    {conv.title}
                  </p>
                  <p className="text-[10px] text-gray-400 dark:text-zinc-600 mt-0.5">
                    {formatDate(conv.updatedAt)}
                  </p>
                </div>
                {hoveredId === conv.id && (
                  <button
                    onClick={e => deleteChat(e, conv.id)}
                    className="shrink-0 p-0.5 text-gray-400 hover:text-red-500 dark:text-zinc-600 dark:hover:text-red-400 transition-colors"
                    title="Excluir"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {/* ── Área do chat ── */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <div className="flex items-center gap-3 px-4 md:px-6 py-3 md:py-4 border-b border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 shrink-0">
          {/* Botão de histórico — só no mobile */}
          <button onClick={() => setShowHistory(true)}
            className="md:hidden p-2 -ml-1 rounded-xl text-gray-400 hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors">
            <History className="w-5 h-5" />
          </button>
          <div className="w-8 h-8 gradient-bg rounded-xl flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-gray-900 dark:text-white leading-tight">Agente Bíblico</p>
            <p className="text-xs text-gray-400 dark:text-zinc-500 truncate">Raciocina com os ensinamentos e consulta a Bíblia em tempo real</p>
          </div>
          {/* Nova conversa — só no mobile */}
          <button onClick={startNew}
            className="md:hidden p-2 -mr-1 rounded-xl text-gray-400 hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors">
            <Plus className="w-5 h-5" />
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-auto px-4 md:px-6 py-4 md:py-6 space-y-4">
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <div className="w-14 h-14 gradient-bg rounded-2xl flex items-center justify-center mb-4">
                <MessageSquare className="w-7 h-7 text-white" />
              </div>
              <h2 className="text-base font-semibold text-gray-900 dark:text-white mb-1">
                O que você quer estudar?
              </h2>
              <p className="text-sm text-gray-400 dark:text-zinc-500 mb-6 max-w-sm">
                O agente consulta passagens, contexto histórico e Strong's para responder com profundidade.
              </p>
              <div className="grid grid-cols-2 gap-2 max-w-md w-full">
                {SUGGESTIONS.map(s => (
                  <button
                    key={s}
                    onClick={() => send(s)}
                    className="p-3 text-left text-sm text-gray-700 dark:text-zinc-300 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-xl hover:border-purple-300 dark:hover:border-purple-700 transition-colors"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((m, i) => {
              const isLast = i === messages.length - 1
              return (
                <Msg
                  key={i}
                  role={m.role}
                  content={m.content}
                  streaming={streaming && isLast && m.role === 'assistant'}
                />
              )
            })
          )}

          {/* Spinner — só enquanto espera o 1º caractere (tool calls em andamento) */}
          {loading && (
            <div className="flex gap-3">
              <div className="w-8 h-8 gradient-bg rounded-xl flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4 text-white" />
              </div>
              <div className="px-4 py-3 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-2xl rounded-tl-sm">
                <Loader2 className="w-4 h-4 animate-spin text-purple-500" />
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Input — sticky no mobile para ficar acima da bottom nav */}
        <div className="sticky bottom-16 md:static px-4 md:px-6 py-3 md:py-4 border-t border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 shrink-0">
          <form
            onSubmit={e => { e.preventDefault(); send() }}
            className="flex gap-2"
          >
            <input
              ref={inputRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              placeholder="Pergunte sobre qualquer passagem ou ensinamento..."
              className="flex-1 min-w-0 px-4 py-3 text-sm bg-gray-100 dark:bg-zinc-800 rounded-xl border-0 focus:outline-none focus:ring-2 focus:ring-purple-400 dark:text-white placeholder-gray-400 dark:placeholder-zinc-500"
            />
            <button
              type="submit"
              disabled={!input.trim() || loading || streaming}
              className="p-3 gradient-bg rounded-xl text-white disabled:opacity-40 transition-opacity shrink-0"
              aria-label="Enviar"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
