import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { errorText } from '../api'
import { useAuth } from '../context/AuthContext'

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [form, setForm] = useState({ email: '', password: '' })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  // Страница, с которой пользователя отправили на вход (её запоминает ProtectedRoute)
  const from = location.state?.from || '/appointments'

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true)
    setError('')
    try {
      await login(form.email, form.password)
      navigate(from, { replace: true })
    } catch (err) {
      setError(errorText(err)) // 401 – неверный пароль, 423 – вход заблокирован
      setSaving(false)
    }
  }

  return (
    <form className="page form" onSubmit={handleSubmit}>
      <h1>Вход</h1>
      <label>
        Email
        <input type="email" value={form.email} required autoComplete="username"
          onChange={e => setForm({ ...form, email: e.target.value })} />
      </label>
      <label>
        Пароль
        <input type="password" value={form.password} required autoComplete="current-password"
          onChange={e => setForm({ ...form, password: e.target.value })} />
      </label>
      {error && <p className="notice error" role="alert">{error}</p>}
      <button type="submit" disabled={saving}>{saving ? 'Вход…' : 'Войти'}</button>
      <p>Нет учётной записи? <Link to="/register">Регистрация</Link></p>
    </form>
  )
}
