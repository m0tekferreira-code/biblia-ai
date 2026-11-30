import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import Explorador from './pages/Explorador'
import Agente from './pages/Agente'
import Cronograma from './pages/Cronograma'
import Strongs from './pages/Strongs'
import Sobre from './pages/Sobre'

export default function App() {
  const [dark, setDark] = useState(() => localStorage.getItem('theme') === 'dark')

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
    localStorage.setItem('theme', dark ? 'dark' : 'light')
  }, [dark])

  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout dark={dark} setDark={setDark} />}>
          <Route index element={<Dashboard />} />
          <Route path="explorador" element={<Explorador />} />
          <Route path="agente" element={<Agente />} />
          <Route path="cronograma" element={<Cronograma />} />
          <Route path="strongs" element={<Strongs />} />
          <Route path="sobre" element={<Sobre />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
