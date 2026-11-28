import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { errorText } from '../api'
import { useAuth } from '../context/AuthContext'

const FIELDS = [
  ['fullName', 'ФИО', 'text', 'name'],
  ['email', 'Email', 'email', 'email'],
  ['password', 'Пароль (не короче 8 символов, цифра и спецсимвол)', 'password', 'new-password'],
  ['birthDate', 'Дата рождения', 'date', 'bday'],
  ['phone', 'Телефон', 'tel', 'tel'],
]

// Регистрируются только пациенты; сервер сразу выдаёт токен
export default function Register() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ fullName: '', email: '', password: '', birthDate: '', phone: '' })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true)
    setError('')
    try {
      await register(form)
      navigate('/appointments/new')
    } catch (err) {
      setError(errorText(err))
      setSaving(false)
    }
  }

  return (
    <form className="page form" onSubmit={handleSubmit}>
      <h1>Регистрация пациента</h1>
      {FIELDS.map(([name, label, type, autoComplete]) => (
        <label key={name}>
          {label}
          <input type={type} value={form[name]} required autoComplete={autoComplete}
            placeholder={name === 'phone' ? '+375 29 123-45-67' : undefined}
            onChange={e => setForm({ ...form, [name]: e.target.value })} />
        </label>
      ))}
      {error && <p className="notice error" role="alert">{error}</p>}
      <button type="submit" disabled={saving}>{saving ? 'Регистрация…' : 'Зарегистрироваться'}</button>
      <p>Уже есть учётная запись? <Link to="/login">Вход</Link></p>
    </form>
  )
}
