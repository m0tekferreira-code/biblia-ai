const BASE = '/api'

async function req(path, opts = {}) {
  const r = await fetch(BASE + path, {
    headers: { 'Content-Type': 'application/json' },
    ...opts,
  })
  if (!r.ok) throw new Error(`HTTP ${r.status}`)
  return r.json()
}

export const searchVerses = (query, versao = 'ARA', k = 8) =>
  req('/search', { method: 'POST', body: JSON.stringify({ query, versao, k }) })

export const getVerse = (livro, cap, ver, versao = 'ARA') =>
  req(`/verse/${encodeURIComponent(livro)}/${cap}/${ver}?versao=${versao}`)

export const compareTranslations = (livro, cap, ver) =>
  req(`/compare/${encodeURIComponent(livro)}/${cap}/${ver}`)

export const explainPassage = (livro_abrev, capitulo, versiculo_ini, versao = 'ARA') =>
  req('/explain', { method: 'POST', body: JSON.stringify({ livro_abrev, capitulo, versiculo_ini, versao }) })

export const chat = (messages) =>
  req('/chat', { method: 'POST', body: JSON.stringify({ messages }) })

// Lê um endpoint SSE e chama onChunk a cada token
async function sseStream(url, body, onChunk) {
  const r = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!r.ok) throw new Error(`HTTP ${r.status}`)

  const reader = r.body.getReader()
  const decoder = new TextDecoder()
  let buf = ''
  let serverError = null

  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    buf += decoder.decode(value, { stream: true })

    const events = buf.split('\n\n')
    buf = events.pop() ?? ''

    for (const event of events) {
      for (const line of event.split('\n')) {
        if (!line.startsWith('data: ')) continue
        const data = line.slice(6).trim()
        if (data === '[DONE]') {
          if (serverError) throw new Error(serverError)
          return
        }
        if (!data) continue
        try {
          const j = JSON.parse(data)
          if (j.e) { serverError = j.e; continue }
          if (j.t) onChunk(j.t)
        } catch { /* ignora linha malformada */ }
      }
    }
  }

  if (serverError) throw new Error(serverError)
}

export const chatStream = (messages, onChunk) =>
  sseStream('/api/chat/stream', { messages }, onChunk)

export const studyPlanStream = (objetivo, semanas, minutos, onChunk) =>
  sseStream('/api/study-plan/stream', { objetivo, duracao_semanas: semanas, minutos_dia: minutos }, onChunk)

export const studyPlan = (objetivo, duracao_semanas, minutos_dia) =>
  req('/study-plan', { method: 'POST', body: JSON.stringify({ objetivo, duracao_semanas, minutos_dia }) })

export const getHistorical = (q) =>
  req(`/historical?q=${encodeURIComponent(q)}`)

export const getStrongs = (numero) =>
  req(`/strongs/${encodeURIComponent(numero)}`)

export const searchStrongs = (query, k = 6) =>
  req(`/strongs?q=${encodeURIComponent(query)}&k=${k}`)

export const getChapter = (livro, cap, versao = 'ARA') =>
  req(`/chapter/${encodeURIComponent(livro)}/${cap}?versao=${versao}`)

export const getBooks = () =>
  req('/books')

export const getHealth = () =>
  req('/health')
