import { createContext, useContext, useEffect, useState } from 'react'
import api from '../api'

const AuthContext = createContext(null)

// Текущий пользователь доступен любой странице через useAuth(); токен хранится в localStorage
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  // Пока сохранённый токен не проверен, страницы не показываются
  const [ready, setReady] = useState(!localStorage.getItem('token'))

  // При запуске сервер по токену возвращает пользователя (или 401, если токен истёк)
  useEffect(() => {
    if (!localStorage.getItem('token')) return
    api.get('/auth/me')
      .then(res => setUser(res.data))
      .catch(() => localStorage.removeItem('token'))
      .finally(() => setReady(true))
  }, [])

  function saveSession({ token, user }) {
    localStorage.setItem('token', token)
    setUser(user)
  }

  const login = (email, password) => api.post('/auth/login', { email, password }).then(res => saveSession(res.data))
  const register = form => api.post('/auth/register', form).then(res => saveSession(res.data))

  // Выход: токен удаляется, страница загружается заново с главной – всё состояние приложения сбрасывается
  function logout() {
    localStorage.removeItem('token')
    window.location.assign(import.meta.env.BASE_URL)
  }

  if (!ready) return <p className="notice">Загрузка…</p>
  return <AuthContext.Provider value={{ user, login, register, logout }}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)
